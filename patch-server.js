// server.js 패치 스크립트
const { execSync } = require('child_process');

const host = 'root@10.126.126.1';
const serverFile = '/root/gostop/server.js';

// 읽기
const src = execSync(`ssh ${host} "cat ${serverFile}"`, { encoding: 'utf8' });
const lines = src.split('\n');

// =============================================
// 수정 시작
// =============================================

// 1. start_game에 mode 전파 및 matgo 제한
const startGameEnd = lines.findIndex(l => l.trim() === 'broadcast(room);');
const gameStartIdx = lines.findIndex(l => l.trim() === "pendingHandCard: null,");
if (gameStartIdx >= 0) {
  // mode 전파 추가
  if (!lines[gameStartIdx + 1].includes('mode:')) {
    lines.splice(gameStartIdx + 1, 0, '      mode: room.mode || \'gostop\',');
  }
}

// 2. afterDeckCard - 맞고 모드면 자동 종료
const adcIdx = lines.findIndex(l => l.includes("if (score >= 3 && !allEmpty)"));
if (adcIdx >= 0) {
  // 맞고 체크 라인 추가
  if (!lines[adcIdx - 1].includes('matgo')) {
    lines.splice(adcIdx, 0, '  // 맞고 모드: 3점 이상이면 자동 종료');
    lines.splice(adcIdx + 1, 0, "  if (room.mode === 'matgo') {");
    lines.splice(adcIdx + 2, 0, '    endGame(room, pid);');
    lines.splice(adcIdx + 3, 0, '    return;');
    lines.splice(adcIdx + 4, 0, '  }');
  }
}

// 3. game_over emit에 mode + jjotScore 추가
const gameOverIdx = lines.findIndex(l => l.includes('io.to(room.id).emit("game_over"'));
if (gameOverIdx >= 0) {
  lines[gameOverIdx] = lines[gameOverIdx].replace(
    'io.to(room.id).emit("game_over", { winner, nameMap, results, playerScores, deltas })',
    'io.to(room.id).emit("game_over", { winner, nameMap, results, playerScores, deltas, mode: room.mode || \'gostop\' })'
  );
}

// 4. calcScore 함수 시그니처 변경 + jjot 점수 추가
const calcScoreIdx = lines.findIndex(l => l.trim().startsWith('function calcScore(captured)'));
if (calcScoreIdx >= 0) {
  lines[calcScoreIdx] = lines[calcScoreIdx].replace(
    'function calcScore(captured)',
    'function calcScore(captured, room, pid)'
  );
}

// calcScore return 전에 jjot 점수 추가
const calcReturnIdx = lines.findIndex(l => l.includes('return { score, breakdown, counts:'));
if (calcReturnIdx >= 0) {
  if (!lines[calcReturnIdx - 1].includes('jjotCount')) {
    lines.splice(calcReturnIdx, 0, '  // 쪽 점수 추가');
    lines.splice(calcReturnIdx + 1, 0, '  if (room && room.game && room.game.jjotCount && room.game.jjotCount[pid]) {');
    lines.splice(calcReturnIdx + 2, 0, '    score += room.game.jjotCount[pid];');
    lines.splice(calcReturnIdx + 3, 0, '  }');
  }
}

// 5. broadcast 내 calcScore 호출부에 room, pid 전달
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === "scores[p] = calcScore(game.captured[p]);") {
    lines[i] = lines[i].replace(
      "calcScore(game.captured[p])",
      "calcScore(game.captured[p], room, p)"
    );
  }
  if (lines[i].trim() === "const { score } = calcScore(game.captured[pid]);") {
    lines[i] = lines[i].replace(
      "calcScore(game.captured[pid])",
      "calcScore(game.captured[pid], room, pid)"
    );
  }
  if (lines[i].trim() === "const { score, breakdown, counts } = calcScore(game.captured[pid]);") {
    lines[i] = lines[i].replace(
      "calcScore(game.captured[pid])",
      "calcScore(game.captured[pid], room, pid)"
    );
  }
}

// 6. jjot/shake 소켓 이벤트 추가 (create_room 바로 전)
const createRoomIdx = lines.findIndex(l => l.includes('socket.on("create_room"'));
if (createRoomIdx >= 0 && !lines[createRoomIdx - 2]?.includes('check_actions')) {
  const jjotEvents = [
    '',
    '  // ─── 쪽 / 흔들기 이벤트 ────────────────────────────────────────────',
    '  socket.on(\'check_actions\', () => {',
    '    const room = rooms[socket.roomId];',
    '    if (!room || room.state !== \'playing\' || !room.game) return;',
    '    const game = room.game;',
    '    const pid = socket.id;',
    '    if (pid !== game.playerIds[game.turnIdx]) return;',
    '    if (game.phase !== \'play\') return;',
    '    const possible = checkJjotShake(game.hands[pid], game.field);',
    '    socket.emit(\'available_actions\', { jjot: possible.jjot, shake: possible.shake });',
    '  });',
    '',
    '  socket.on(\'jjot\', ({ month }) => {',
    '    const room = rooms[socket.roomId];',
    '    if (!room || room.state !== \'playing\' || !room.game) return;',
    '    const game = room.game;',
    '    const pid = socket.id;',
    '    if (pid !== game.playerIds[game.turnIdx]) return;',
    '    if (game.phase !== \'play\') return;',
    '    const hand = game.hands[pid];',
    '    const handMatches = hand.filter(c => c.month === month);',
    '    if (handMatches.length < 2) return socket.emit(\'err\', \'쪽을 할 수 없습니다.\');',
    '    const fieldMatches = game.field.filter(c => c.month === month);',
    '    if (fieldMatches.length < 1) return socket.emit(\'err\', \'필드에 같은 월 카드가 없습니다.\');',
    '    const rmCards = handMatches.slice(0, 2);',
    '    rmCards.forEach(c => { const idx = hand.findIndex(h => h.id === c.id); if (idx >= 0) hand.splice(idx, 1); });',
    '    const fieldCard = fieldMatches[0];',
    '    game.field = game.field.filter(c => c.id !== fieldCard.id);',
    '    game.captured[pid].push(...rmCards, fieldCard);',
    '    game.jjotCount = game.jjotCount || {};',
    '    game.jjotCount[pid] = (game.jjotCount[pid] || 0) + 3;',
    '    io.to(room.id).emit(\'chat\', { system: true, msg: `🃏 ${socket.playerName}이(가) 쪽! (${month}월 3점 획득!)` });',
    '    game.lastPlay = { jjot: true, month };',
    '    game.phase = \'deck\';',
    '    game.pendingHandCard = null;',
    '    processDeckCard(room, pid);',
    '  });',
    '',
    '  socket.on(\'shake\', ({ month }) => {',
    '    const room = rooms[socket.roomId];',
    '    if (!room || room.state !== \'playing\' || !room.game) return;',
    '    const game = room.game;',
    '    const pid = socket.id;',
    '    if (pid !== game.playerIds[game.turnIdx]) return;',
    '    if (game.phase !== \'play\') return;',
    '    const hand = game.hands[pid];',
    '    const handMatches = hand.filter(c => c.month === month);',
    '    if (handMatches.length < 2) return socket.emit(\'err\', \'흔들기를 할 수 없습니다.\');',
    '    game.shaken = game.shaken || {};',
    '    if (!game.shaken[pid]) game.shaken[pid] = [];',
    '    game.shaken[pid].push(month);',
    '    const otherPlayers = room.players.filter(p => p.id !== pid);',
    '    otherPlayers.forEach(p => {',
    '      const sock = io.sockets.sockets.get(p.id);',
    '      if (sock) sock.emit(\'opponent_shake\', { name: socket.playerName, month });',
    '    });',
    '    io.to(room.id).emit(\'chat\', { system: true, msg: `👋 ${socket.playerName}이(가) 흔들었다! (${month}월)` });',
    '    socket.emit(\'chat\', { system: true, msg: `👋 ${month}월을 흔들었습니다!` });',
    '    nextTurn(room);',
    '    broadcast(room);',
    '  });',
    '',
  ];
  lines.splice(createRoomIdx, 0, ...jjotEvents);
}

// 7. endGame에서 맞고 모드 점수 배율 적용
const egScoreCalcIdx = lines.findIndex(l => l.includes('const mult = Math.pow(2, game.goCount[pid]);'));
if (egScoreCalcIdx >= 0) {
  // 맞고 배율 계산 라인 추가
  const matgoMult = `    const matgoMult = room.mode === 'matgo' ? (score >= 14 ? 3 : score >= 7 ? 2 : 1) : 1;`;
  if (!lines[egScoreCalcIdx + 1].includes('matgoMult')) {
    lines.splice(egScoreCalcIdx + 1, 0, matgoMult);
  }
}
// results에서 mult 대신 matgoMult 사용
const totalIdx = lines.findIndex(l => l.includes('results[pid] = { score, total: score * mult, mult, breakdown'));
if (totalIdx >= 0) {
  lines[totalIdx] = lines[totalIdx].replace(
    'results[pid] = { score, total: score * mult, mult, breakdown, counts, goCount: game.goCount[pid] }',
    'results[pid] = { score, total: score * mult * matgoMult, mult, matgoMult, breakdown, counts, goCount: game.goCount[pid] }'
  );
}

// =============================================
// 쓰기
// =============================================
const result = lines.join('\n');

// 임시 파일로 저장 후 SSH로 전송
const fs = require('fs');
const os = require('os');
const tmpFile = `/tmp/server-patched-${Date.now()}.js`;
fs.writeFileSync(tmpFile, result, 'utf8');

// scp로 전송
execSync(`scp ${tmpFile} ${host}:${serverFile}`, { stdio: 'inherit' });
console.log('✅ server.js 패치 완료!');
console.log(`📊 ${src.split('\n').length} → ${lines.length} 라인`);

// 백업 남기기
execSync(`ssh ${host} "cp ${serverFile} ${serverFile}.patchbak"`, { stdio: 'inherit' });
console.log('done');
