'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '../../lib/toast'

export default function LoginPage() {
  const router = useRouter()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    setLoading(false)
    if (res.ok) {
      toast('success', '✅ 로그인되었습니다!')
      router.push('/')
      router.refresh()
    } else {
      const d = await res.json()
      toast('error', d.error || '로그인에 실패했습니다')
    }
  }

  return (
    <div className="max-w-[420px] mx-auto mt-16">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-[var(--fg)] mb-1">로그인</h1>
        <p className="text-sm text-[var(--fg-muted)] mb-8">ZeroP2P 계정으로 로그인</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="block text-sm text-[var(--fg-muted)] mb-1.5">이메일</label>
            <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="example@email.com" required autoComplete="email" disabled={loading}
              className="input" />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm text-[var(--fg-muted)] mb-1.5">비밀번호</label>
            <input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required autoComplete="current-password" disabled={loading}
              className="input" />
          </div>

          <button type="submit" disabled={loading}
            className="btn btn-primary w-full justify-center py-3 h-auto text-base">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-[#0B0E11]/30 border-t-[#0B0E11] rounded-full animate-spin" aria-hidden="true" />
                로그인중...
              </span>
            ) : '로그인'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[var(--border)] text-center">
          <p className="text-sm text-[var(--fg-muted)]">
            계정이 없으신가요?{' '}
            <a href="/register" className="text-[var(--accent)] hover:underline font-medium">회원가입</a>
          </p>
        </div>
      </div>
    </div>
  )
}
