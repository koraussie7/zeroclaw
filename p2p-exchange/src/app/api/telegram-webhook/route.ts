// Telegram Bot Webhook — Receive & forward user messages to admin
// POST /api/telegram-webhook

import { NextRequest, NextResponse } from 'next/server'

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || ''

async function sendTelegram(chatId: string | number, text: string, extra: any = {}) {
  try {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', ...extra }),
      signal: AbortSignal.timeout(8000),
    })
  } catch (err: any) {
    console.error('[TG Webhook] send error:', err.message)
  }
}

function safe(str: string) {
  return str.replace(/[&<>"]/g, (c: string) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c)
}

export async function POST(req: NextRequest) {
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
    return NextResponse.json({ ok: false, error: 'Bot not configured' })
  }

  try {
    const update = await req.json()

    // Ignore non-message updates & bot's own messages
    if (!update.message || update.message.from?.is_bot) {
      return NextResponse.json({ ok: true })
    }

    const msg = update.message
    const chat = msg.chat
    const from = msg.from
    const text = msg.text || ''
    const chatId = chat.id
    const userId = from?.id
    const userName = from?.first_name || ''
    const userLast = from?.last_name || ''
    const username = from?.username ? `@${from.username}` : ''
    const fullName = `${userName}${userLast ? ' ' + userLast : ''}`.trim()

    // /start command → welcome message
    if (text.startsWith('/start')) {
      await sendTelegram(chatId, 
        `👋 <b>ZeroP2P 고객센터</b>\n\n` +
        `안녕하세요! ${safe(fullName)}님, ZeroP2P 고객센터입니다.\n\n` +
        `💡 <b>이용 방법</b>\n` +
        `• 문의사항을 이 채팅에 보내주세요\n` +
        `• 관리자가 확인 후 답변드립니다\n` +
        `• 운영 시간: 09:00~22:00 (KST)\n\n` +
        `📌 <b>자주 묻는 질문</b>\n` +
        `• https://fx.kbizhub.com 에서 회원가입\n` +
        `• KYC 인증 후 거래 가능\n` +
        `• 분쟁 발생 시 관리자에게 문의\n\n` +
        `💬 문의 내용을 보내주시면 빠르게 답변드리겠습니다!`
      )
      return NextResponse.json({ ok: true })
    }

    // Forward user message to admin
    const userInfo = [
      `<b>💬 유저 상담 메시지</b>`,
      `━━━━━━━━━━━━━━━━`,
      `<b>유저:</b> ${safe(fullName)}`,
      username ? `<b>ID:</b> ${username}` : '',
      `<b>Chat ID:</b> <code>${chatId}</code>`,
      `<b>User ID:</b> <code>${userId}</code>`,
      `━━━━━━━━━━━━━━━━`,
      `<b>메시지:</b>`,
      safe(text),
      `━━━━━━━━━━━━━━━━`,
      `<i>${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</i>`,
    ].filter(Boolean).join('\n')

    await sendTelegram(ADMIN_CHAT_ID, userInfo)

    // Auto-reply to user
    await sendTelegram(chatId,
      `✅ <b>${safe(fullName)}</b>님, 문의가 접수되었습니다!\n\n` +
      `관리자가 확인 후 빠르게 답변드리겠습니다. 🙏\n\n` +
      `📋 <b>내용:</b> ${safe(text).slice(0, 100)}${text.length > 100 ? '...' : ''}`
    )

    // If message contains an image, forward it too
    if (msg.photo && msg.photo.length > 0) {
      const fileId = msg.photo[msg.photo.length - 1].file_id
      try {
        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: ADMIN_CHAT_ID,
            photo: fileId,
            caption: `🖼 ${safe(fullName)}님이 보낸 이미지`,
          }),
          signal: AbortSignal.timeout(8000),
        })
      } catch {}
    }

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    console.error('[TG Webhook] error:', err.message)
    return NextResponse.json({ ok: false, error: err.message })
  }
}
