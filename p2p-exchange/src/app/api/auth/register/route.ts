import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createToken } from '@/lib/auth'

const IS_DEV = process.env.NODE_ENV !== 'production'

export async function POST(req: NextRequest) {
  try {
    const { email, username, password, name, phone } = await req.json()

    // Server-side validation
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: '유효한 이메일을 입력해주세요' }, { status: 400 })
    }
    if (!username || username.length < 4 || username.length > 20 || !/^[a-zA-Z0-9_]+$/.test(username)) {
      return NextResponse.json({ error: '아이디는 영문/숫자/밑줄 4~20자로 입력해주세요' }, { status: 400 })
    }
    if (!password || password.length < 8) {
      return NextResponse.json({ error: '비밀번호는 8자 이상이어야 합니다' }, { status: 400 })
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] }
    })
    if (existing) {
      return NextResponse.json({ error: '이미 사용 중인 이메일 또는 아이디입니다' }, { status: 400 })
    }

    const hashed = await hashPassword(password)
    const user = await prisma.user.create({
      data: { email, username, password: hashed, name: name || null, phone: phone || null }
    })

    const token = await createToken({ id: user.id, email: user.email, role: user.role })
    const res = NextResponse.json({
      id: user.id, email: user.email, username: user.username, name: user.name, role: user.role
    })
    res.cookies.set('token', token, { httpOnly: true, secure: !IS_DEV, sameSite: 'lax', maxAge: 604800, path: '/' })
    return res
  } catch {
    return NextResponse.json({ error: '회원가입에 실패했습니다' }, { status: 500 })
  }
}
