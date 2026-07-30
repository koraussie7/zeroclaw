import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, createToken } from '@/lib/auth'

const IS_DEV = process.env.NODE_ENV !== 'production'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: '이메일과 비밀번호를 입력해주세요' }, { status: 400 })
    }
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !(await verifyPassword(password, user.password))) {
      return NextResponse.json({ error: '이메일 또는 비밀번호가 올바르지 않습니다' }, { status: 401 })
    }

    const token = await createToken({ id: user.id, email: user.email, role: user.role })
    const res = NextResponse.json({
      id: user.id, email: user.email, username: user.username, name: user.name, role: user.role, kycStatus: user.kycStatus
    })
    res.cookies.set('token', token, { httpOnly: true, secure: !IS_DEV, sameSite: 'lax', maxAge: 604800, path: '/' })
    return res
  } catch {
    return NextResponse.json({ error: '로그인에 실패했습니다' }, { status: 500 })
  }
}
