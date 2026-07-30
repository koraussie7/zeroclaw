import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || ''

async function sendTelegram(text: string) {
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) return
  try {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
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
  } catch (err: any) {
    console.error('[Contact] TG send error:', err.message)
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, message } = await req.json()

    if (!name || !message) {
      return NextResponse.json({ error: '이름과 문의 내용을 입력해주세요' }, { status: 400 })
    }

    const contact = await prisma.contactMessage.create({
      data: { name, email, phone, message }
    })

    // Notify admin via Telegram
    const esc = (s: string) => s.replace(/[<>&"]/g, (c: string) => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'})[c]||c)
    const tgMsg = [
      `💬 <b>새 문의 접수 #${contact.id}</b>`,
      `👤 이름: ${esc(name)}`,
      email ? `📧 이메일: ${email}` : '',
      phone ? `📞 연락처: ${phone}` : '',
      `📝 내용:\n${esc(message)}`
    ].filter(Boolean).join('\n')

    await sendTelegram(tgMsg)

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
