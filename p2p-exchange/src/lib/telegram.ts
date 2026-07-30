// Telegram Bot notification utility
// 관리자 텔레그램 봇 — 주문/KYC/분쟁 알림 전송

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || ''

/**
 * Send a message to the admin Telegram chat
 */
export async function sendAdminMessage(text: string): Promise<boolean> {
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
    console.log('[Telegram] Skipped — no token or chat ID configured')
    return false
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: ADMIN_CHAT_ID,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      }),
      signal: AbortSignal.timeout(8000)
    })

    if (!res.ok) {
      const err = await res.text()
      console.error('[Telegram] API error:', err)
      return false
    }
    return true
  } catch (err: any) {
    console.error('[Telegram] Send failed:', err.message)
    return false
  }
}

/**
 * Format order notification
 */
export function orderNotification(type: string, data: {
  id: number
  escrowId: string
  amount: number
  currency: string
  buyerName: string
  sellerName: string
  reason?: string
}): string {
  const emojis: Record<string, string> = {
    NEW_ORDER: '📦',
    PROOF_UPLOADED: '💳',
    COMPLETED: '✅',
    CANCELLED: '❌',
    DISPUTE: '⚠️',
    ADMIN_RESOLVE: '⚖️'
  }

  const emoji = emojis[type] || '🔔'
  const time = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })

  return [
    `<b>${emoji} ZeroP2P 알림</b>`,
    `━━━━━━━━━━━━━━━━`,
    `<b>유형:</b> ${type}`,
    `<b>주문:</b> #${data.id} (${data.escrowId})`,
    `<b>금액:</b> ${data.amount.toLocaleString()} ${data.currency}`,
    `<b>구매자:</b> ${data.buyerName}`,
    `<b>판매자:</b> ${data.sellerName}`,
    data.reason ? `<b>사유:</b> ${data.reason}` : '',
    `━━━━━━━━━━━━━━━━`,
    `<i>${time}</i>`,
    `<a href="https://fx.kbizhub.com/admin">👉 관리자 페이지</a>`
  ].filter(Boolean).join('\n')
}

/**
 * Format KYC notification
 */
export function kycNotification(data: {
  userId: number
  userName: string
  userEmail: string
  docType: string
}): string {
  const time = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })

  return [
    `<b>🆔 새로운 KYC 신청</b>`,
    `━━━━━━━━━━━━━━━━`,
    `<b>사용자:</b> ${data.userName} (${data.userEmail})`,
    `<b>문서 유형:</b> ${data.docType}`,
    `<b>시간:</b> ${time}`,
    `━━━━━━━━━━━━━━━━`,
    `<a href="https://fx.kbizhub.com/admin">👉 검토하기</a>`
  ].join('\n')
}
