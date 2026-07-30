'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '../../lib/toast'

export default function RegisterPage() {
  const router = useRouter()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', username: '', password: '', name: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = '유효한 이메일을 입력해주세요'
    if (!form.username || form.username.length < 4 || form.username.length > 20) errs.username = '아이디는 4~20자로 입력해주세요'
    if (!/^[a-zA-Z0-9_]+$/.test(form.username)) errs.username = '아이디는 영문, 숫자, 밑줄만 가능합니다'
    if (!form.password || form.password.length < 8) errs.password = '비밀번호는 8자 이상이어야 합니다'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    setLoading(false)
    if (res.ok) {
      toast('success', '✅ 회원가입 완료! 로그인해주세요.')
      router.push('/login')
      router.refresh()
    } else {
      const d = await res.json()
      toast('error', d.error || '회원가입에 실패했습니다')
    }
  }

  return (
    <div className="max-w-[420px] mx-auto mt-16">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-[var(--fg)] mb-1">회원가입</h1>
        <p className="text-sm text-[var(--fg-muted)] mb-8">ZeroP2P 계정 만들기</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-email" className="block text-sm text-[var(--fg-muted)] mb-1.5">이메일 *</label>
            <input id="reg-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="example@email.com" required autoComplete="email" disabled={loading}
              className={`input${errors.email ? ' border-[var(--sell)]' : ''}`} />
            {errors.email && <p className="text-xs text-[var(--sell)] mt-1">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="reg-username" className="block text-sm text-[var(--fg-muted)] mb-1.5">아이디 *</label>
            <input id="reg-username" type="text" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
              placeholder="영문/숫자 4-20자" required autoComplete="username" disabled={loading}
              className={`input${errors.username ? ' border-[var(--sell)]' : ''}`} />
            {errors.username && <p className="text-xs text-[var(--sell)] mt-1">{errors.username}</p>}
          </div>
          <div>
            <label htmlFor="reg-password" className="block text-sm text-[var(--fg-muted)] mb-1.5">비밀번호 *</label>
            <input id="reg-password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="8자 이상" required autoComplete="new-password" disabled={loading}
              className={`input${errors.password ? ' border-[var(--sell)]' : ''}`} />
            {errors.password && <p className="text-xs text-[var(--sell)] mt-1">{errors.password}</p>}
          </div>
          <div>
            <label htmlFor="reg-name" className="block text-sm text-[var(--fg-muted)] mb-1.5">이름</label>
            <input id="reg-name" type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="실명 입력 (KYC 인증용)" autoComplete="name" disabled={loading} className="input" />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-sm text-[var(--fg-muted)] mb-1.5">전화번호</label>
            <input id="reg-phone" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
              placeholder="+82 10-1234-5678" autoComplete="tel" disabled={loading} className="input" />
          </div>

          <button type="submit" disabled={loading}
            className="btn btn-primary w-full justify-center py-3 h-auto text-base mt-2">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-[#0B0E11]/30 border-t-[#0B0E11] rounded-full animate-spin" aria-hidden="true" />
                가입중...
              </span>
            ) : '가입하기'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[var(--border)] text-center">
          <p className="text-sm text-[var(--fg-muted)]">
            이미 계정이 있으신가요?{' '}
            <a href="/login" className="text-[var(--accent)] hover:underline font-medium">로그인</a>
          </p>
        </div>
      </div>
    </div>
  )
}
