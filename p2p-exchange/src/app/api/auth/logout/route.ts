import { NextResponse } from 'next/server'

const IS_DEV = process.env.NODE_ENV !== 'production'

export async function POST() {
  const res = NextResponse.json({ success: true })
  res.cookies.set('token', '', { httpOnly: true, secure: !IS_DEV, sameSite: 'lax', maxAge: 0, path: '/' })
  return res
}
