'use client'
import { useState } from 'react'

const steps = [
  {
    step: 1,
    emoji: '📝',
    title: '1단계: 회원가입',
    detail: '처음이면 가입부터!',
    items: [
      '① https://fx.kbizhub.com 에 접속',
      '② 오른쪽 위 "회원가입" 버튼 클릭',
      '③ 이메일, 아이디, 비밀번호 입력',
      '④ "회원가입" 버튼 누르면 끝!',
    ],
    tips: '⭐ 비밀번호는 꼭 기억하세요!',
  },
  {
    step: 2,
    emoji: '🆔',
    title: '2단계: KYC 인증',
    detail: '신분증 인증 = 안전한 거래',
    items: [
      '① 로그인 후 위에 "KYC" 버튼 클릭',
      '② 여권 또는 주민등록증 준비',
      '③ 사진 찍어서 업로드',
      '④ 관리자가 확인하면 인증 완료!',
    ],
    tips: '⭐ 인증되면 뱃지 🏅가 생겨요!',
  },
  {
    step: 3,
    emoji: '💰',
    title: '3단계: 광고 보고 고르기',
    detail: '사고팔고 싶은 광고를 선택!',
    items: [
      '① 메인화면에 "P2P 거래" 보임',
      '② 위에 💚매수/💛매도 선택',
      '③ 금액 입력 (예: 100,000원)',
      '④ 통화 선택 (🇲🇲MMK / 🇻🇳VND)',
      '⑤ 마음에 드는 판매자 클릭!',
    ],
    tips: '⭐ 평점 ⭐이 높은 판매자가 좋아요!',
  },
  {
    step: 4,
    emoji: '🤝',
    title: '4단계: 주문하기',
    detail: '광고 클릭 → 주문 생성!',
    items: [
      '① 금액 확인 후 "구매하기" 클릭',
      '② 에스크로 코드 (ZP-XXXX) 자동 생성',
      '③ 판매자와 채팅방 오픈!',
    ],
    tips: '⭐ 에스크로 = 안전장치! 돈이 보호돼요.',
  },
  {
    step: 5,
    emoji: '🏦',
    title: '5단계: 송금하기',
    detail: '판매자 계좌로 돈을 보내요!',
    items: [
      '① 채팅방에서 판매자 계좌 확인',
      '② 은행 앱으로 계좌이체',
      '③ 송금 확인증 스크린샷 찍기',
      '④ 채팅방에서 "📎 사진" 업로드!',
    ],
    tips: '⭐ 꼭! 이체확인증을 올려야 해요!',
  },
  {
    step: 6,
    emoji: '🤖',
    title: '6단계: AI가 확인!',
    detail: 'UAE AI가 자동으로 확인해줘요',
    items: [
      '① 스크린샷 올리면 AI가 분석',
      '② ✅ 일치 → 정상 진행!',
      '③ ❌ 불일치 → 관리자 도움 요청',
    ],
    tips: '⭐ AI가 금액과 이름을 자동 확인!',
  },
  {
    step: 7,
    emoji: '✅',
    title: '7단계: 거래 완료!',
    detail: '판매자가 확인하면 끝!',
    items: [
      '① 판매자가 입금 확인',
      '② "거래 완료" 버튼 누름',
      '③ IPFS 블록체인에 영구 저장!',
    ],
    tips: '⭐ 완료되면 영원히 기록돼요!',
  },
  {
    step: 8,
    emoji: '⭐',
    title: '8단계: 리뷰 남기기',
    detail: '좋았으면 별점 주기!',
    items: [
      '① 거래 후 리뷰 작성 가능',
      '② 별 1~5점 중 선택',
      '③ 짧은 코멘트도 OK!',
    ],
    tips: '⭐ 다음 사람을 위해 리뷰 남겨주세요!',
  },
]

const problems = [
  { emoji: '💬', title: '궁금한 게 있어요', desc: '오른쪽 아래 💬 상담 버튼 → 텔레그램 봇으로 문의!' },
  { emoji: '⚠️', title: '분쟁이 생겼어요', desc: '주문 채팅방에서 "분쟁 제기" → 관리자가 해결!' },
  { emoji: '⏰', title: '24시간 지났어요', desc: '자동으로 분쟁 상태가 됩니다! 걱정 마세요!' },
  { emoji: '🔐', title: '안전한가요?', desc: 'KYC + 에스크로 + IPFS 블록체인 = 3중 안전장치!' },
]

export default function GuidePage() {
  const [openStep, setOpenStep] = useState<number | null>(1)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="text-6xl mb-4">📖</div>
        <h1 className="text-3xl font-bold text-white mb-2">ZeroP2P 사용설명서</h1>
        <p className="text-[var(--fg-muted)] text-lg">
          어린이도 할 수 있는 쉬운 P2P 거래! 🎯
        </p>
        <div className="flex items-center justify-center gap-2 mt-3 text-sm text-[var(--fg-muted)]">
          <span>⏱ 소요시간: 5분</span>
          <span className="w-1 h-1 rounded-full bg-[var(--fg-muted)]" />
          <span>🛡 3중 안전장치</span>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
        {[
          { emoji: '📝', label: '회원가입', time: '1분' },
          { emoji: '🆔', label: 'KYC 인증', time: '1분' },
          { emoji: '💰', label: '거래하기', time: '3분' },
          { emoji: '✅', label: '정산 완료', time: '즉시' },
        ].map((s, i) => (
          <div key={i} className="bg-[var(--surface)] rounded-xl p-4 text-center border border-[var(--border)]">
            <div className="text-3xl mb-1">{s.emoji}</div>
            <div className="text-white font-semibold text-sm">{s.label}</div>
            <div className="text-[var(--accent)] text-xs font-bold">{s.time}</div>
          </div>
        ))}
      </div>

      {/* Warning Banner */}
      <div className="bg-[var(--surface)] border border-[var(--sell)]/20 rounded-2xl p-5 mb-8">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h3 className="text-white font-bold mb-1">🚨 사기 예방 꿀팁</h3>
            <ul className="text-sm text-[var(--fg-muted)] space-y-1">
              <li>✅ 절대 채팅방 밖에서 거래하지 마세요!</li>
              <li>✅ 에스크로 코드 없이 먼저 송금하지 마세요!</li>
              <li>✅ KYC 인증된 유저하고만 거래하세요!</li>
              <li>✅ 문제 생기면 즉시 💬 상담 버튼!</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Step-by-step Guide */}
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
        🎯 쉬운 8단계 거래 방법
      </h2>
      <div className="space-y-3">
        {steps.map((s) => (
          <div key={s.step} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenStep(openStep === s.step ? null : s.step)}
              className="w-full flex items-center justify-between p-5 text-left hover:bg-[var(--surface-2)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{s.emoji}</span>
                <div>
                  <h3 className="text-white font-bold text-lg">{s.title}</h3>
                  <p className="text-[var(--fg-muted)] text-sm">{s.detail}</p>
                </div>
              </div>
              <span className={`text-[var(--fg-muted)] transition-transform ${openStep === s.step ? 'rotate-180' : ''}`}>
                ▼
              </span>
            </button>
            {openStep === s.step && (
              <div className="px-5 pb-5 pt-0 border-t border-[var(--border)]">
                <ul className="space-y-2 mt-4">
                  {s.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-[var(--fg-muted)]">
                      <span className="text-[var(--accent)] mt-0.5">▶</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {s.tips && (
                  <div className="mt-3 bg-[var(--accent)]/10 rounded-xl px-4 py-2.5 border border-[var(--accent)]/20">
                    <span className="text-[var(--accent)] font-bold text-sm">{s.tips}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Troubleshooting */}
      <h2 className="text-2xl font-bold text-white mb-6 mt-10 flex items-center gap-2">
        🆘 문제가 생겼을 때
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {problems.map((p, i) => (
          <div key={i} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">{p.emoji}</span>
              <h3 className="text-white font-bold">{p.title}</h3>
            </div>
            <p className="text-[var(--fg-muted)] text-sm">{p.desc}</p>
          </div>
        ))}
      </div>

      {/* Footer CTA */}
      <div className="mt-10 text-center">
        <a
          href="/"
          className="btn btn-primary btn-lg"
        >
          🚀 P2P 거래 시작하기
        </a>
        <p className="text-[var(--fg-muted)] text-xs mt-3">
          아직도 모르겠다면? 오른쪽 아래 💬 상담 버튼 눌러주세요!
        </p>
      </div>
    </div>
  )
}
