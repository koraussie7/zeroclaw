'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '../lib/toast'

type Ad = {
  id: number; type: string; fromCurrency: string; toCurrency: string
  price: number; minAmount: number; maxAmount: number
  paymentMethod: string; status: string; paymentTerms?: string
  user: { id: number; username: string; name?: string; totalTrades: number; completionRate: number; kycStatus: string; avgRating: number }
}

const CURRENCIES = [
  { code: 'MMK', flag: '🇲🇲', name: '미얀마 짯' },
  { code: 'VND', flag: '🇻🇳', name: '베트남 동' },
  { code: 'THB', flag: '🇹🇭', name: '태국 밧' }
]

const PAYMENT_FILTERS = ['전체', '계좌이체', '카카오페이', '토스', '네이버페이', '삼성페이']

function formatPayment(method: string) {
  const map: Record<string, string> = {
    'BANK_TRANSFER': '계좌이체',
    'KAKAO_PAY': '카카오페이',
    'TOSS': '토스',
    'NAVER_PAY': '네이버페이',
    'SAMSUNG_PAY': '삼성페이',
  }
  return map[method] || method
}

export default function AdsPage() {
  const [user, setUser] = useState<any>(null)
  const [ads, setAds] = useState<Ad[]>([])
  const [tab, setTab] = useState<'BUY' | 'SELL'>('BUY')
  const [currency, setCurrency] = useState('MMK')
  const [amount, setAmount] = useState('')
  const [payFilter, setPayFilter] = useState('전체')
  const [loadingAds, setLoadingAds] = useState(true)
  const [creatingId, setCreatingId] = useState<number | null>(null)
  const [showVerified, setShowVerified] = useState(false)
  const [verifiedList, setVerifiedList] = useState<any[]>([])
  const [verifiedLoading, setVerifiedLoading] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [contactSubmitting, setContactSubmitting] = useState(false)
  const [contactMsg, setContactMsg] = useState('')

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault()
    setContactSubmitting(true); setContactMsg('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName, email: contactEmail,
          phone: contactPhone, message: contactMessage
        })
      })
      if (res.ok) {
        setContactMsg('✅ 문의가 접수되었습니다! 빠른 시일 내에 답변드리겠습니다.')
        setContactName(''); setContactEmail(''); setContactPhone(''); setContactMessage('')
        setTimeout(() => setShowContact(false), 2000)
      } else {
        const d = await res.json()
        setContactMsg('❌ ' + (d.error || '전송 실패'))
      }
    } catch { setContactMsg('❌ 네트워크 오류') }
    setContactSubmitting(false)
  }

  async function loadVerifiedCompanies() {
    if (verifiedList.length > 0) { setShowVerified(true); return }
    setVerifiedLoading(true)
    try {
      const res = await fetch('/api/verified-companies')
      if (res.ok) setVerifiedList(await res.json())
    } catch {}
    setVerifiedLoading(false)
    setShowVerified(true)
  }

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(setUser) : setUser(null))
    fetch('/api/ads').then(r => r.json()).then(d => {
      setAds(Array.isArray(d) ? d : d.ads || [])
      setLoadingAds(false)
    }).catch(() => setLoadingAds(false))
  }, [])

  const filteredAds = ads.filter(a => {
    if (a.type !== tab) return false
    if (a.toCurrency !== currency) return false
    if (payFilter !== '전체' && formatPayment(a.paymentMethod) !== payFilter) return false
    return true
  })

  async function createOrder(ad: Ad) {
    if (!user) { window.location.href = '/login'; return }
    if (!amount || parseFloat(amount) < ad.minAmount || parseFloat(amount) > ad.maxAmount) {
      alert(`금액은 ${ad.minAmount.toLocaleString()}~${ad.maxAmount.toLocaleString()} KRW`)
      return
    }
    setCreatingId(ad.id)
    const res = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adId: ad.id, amount: parseFloat(amount) })
    })
    setCreatingId(null)
    if (res.ok) {
      window.location.href = '/orders'
    } else {
      const d = await res.json()
      alert(d.error || '거래 생성 실패')
    }
  }

  function formatRate(price: number) { return price.toFixed(4) }

  const buyRate = filteredAds.length > 0
    ? `1 KRW = ${formatRate(filteredAds[0].price)} ${currency}`
    : '—'

  return (
    <div>
      {/* Verified Companies Button */}
      <button onClick={loadVerifiedCompanies}
        className="w-full mb-3 px-4 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
        style={{ background: 'linear-gradient(135deg, #1a3a5c, #1e4d7a)', color: '#60a5fa', border: '1px solid rgba(96, 165, 250, 0.2)' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        인증업체 리스트 ({verifiedList.length > 0 ? verifiedList.length : '...'})
      </button>

      {/* Stats Bar */}
      <div className="stats-bar" role="region" aria-label="거래 통계">
        <div className="stat-item">
          <span className="stat-label">실시간 시세</span>
          <span className="stat-value accent">{buyRate}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">활성 광고</span>
          <span className="stat-value green">{filteredAds.length}</span>
        </div>
      </div>

      {/* Trade Header */}
      <div className="trade-header">
        <div className="buy-sell-toggle" role="tablist" aria-label="매수/매도 선택">
          <button role="tab" aria-selected={tab === 'BUY'} onClick={() => { setTab('BUY'); setAmount('') }}
            className={`buy-sell-btn buy${tab === 'BUY' ? ' active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            구매
          </button>
          <button role="tab" aria-selected={tab === 'SELL'} onClick={() => { setTab('SELL'); setAmount('') }}
            className={`buy-sell-btn sell${tab === 'SELL' ? ' active' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            판매
          </button>
        </div>

        <div className="amount-input-wrap">
          <label htmlFor="amount-input" className="sr-only">금액 입력</label>
          <input id="amount-input" type="number" value={amount} onChange={e => setAmount(e.target.value)}
            className="amount-input" placeholder="금액 입력" min="0" />
          <span className="amount-currency">KRW</span>
        </div>

        <div className="currency-pills" role="radiogroup" aria-label="통화 선택">
          {CURRENCIES.map(c => (
            <button key={c.code} role="radio" aria-checked={currency === c.code} onClick={() => setCurrency(c.code)}
              className={`currency-pill${currency === c.code ? ' active' : ''}`}>
              <span className="flag" aria-hidden="true">{c.flag}</span> {c.code}
            </button>
          ))}
        </div>
      </div>

      {/* Payment Filters */}
      <div className="payment-filters" role="radiogroup" aria-label="결제 수단 필터">
        {PAYMENT_FILTERS.map(f => (
          <button key={f} role="radio" aria-checked={payFilter === f} onClick={() => setPayFilter(f)}
            className={`filter-chip${payFilter === f ? ' active' : ''}`}>{f}</button>
        ))}
      </div>

      {/* Merchant Table */}
      {loadingAds ? (
        <div className="merchant-table" aria-label="로딩 중">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="table-row">
              <div className="flex flex-col gap-2"><div className="skeleton w-40 h-5" /><div className="skeleton w-56 h-3" /></div>
              <div className="skeleton w-20 h-5" /><div className="skeleton w-28 h-5" />
              <div className="flex gap-1"><div className="skeleton w-14 h-5" /><div className="skeleton w-14 h-5" /></div>
              <div className="skeleton w-full h-9 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="merchant-table">
          <div className="no-ads">
            <div className="no-ads-icon">📭</div>
            <p className="text-lg font-medium mb-1">현재 {currency} {tab === 'BUY' ? '구매' : '판매'} 광고가 없습니다</p>
            {user ? (
              <p className="text-sm text-[var(--fg-muted)]"><a href="/ads/create" className="text-[var(--accent)] hover:underline">광고를 등록</a>해보세요</p>
            ) : (
              <p className="text-sm text-[var(--fg-muted)]"><a href="/login" className="text-[var(--accent)] hover:underline">로그인</a>하고 거래를 시작하세요</p>
            )}
          </div>
        </div>
      ) : (
        <div className="merchant-table" role="table" aria-label="거래 광고 목록">
          <div className="table-header" role="row">
            <span role="columnheader">판매자</span>
            <span role="columnheader">가격</span>
            <span role="columnheader">거래 한도</span>
            <span role="columnheader">결제 수단</span>
            <span role="columnheader">거래</span>
          </div>
          {filteredAds.map((ad, i) => (
            <div key={ad.id} className="table-row animate-fade-in" role="row" style={{ animationDelay: `${i * 30}ms` }}>
              <div className="merchant-info" role="cell">
                <div className="merchant-name">
                  {ad.user.name || ad.user.username}
                  {ad.user.kycStatus === 'VERIFIED' && <span className="verified-badge" aria-label="인증 완료">✓</span>}
                </div>
                <div className="merchant-stats">
                  <span>⭐ {(ad.user.avgRating || 0).toFixed(1)}</span>
                  <span>{ad.user.totalTrades || 0}건 완료</span>
                  <span>{(ad.user.completionRate || 0)}%</span>
                </div>
              </div>
              <div className={`price-cell ${tab === 'BUY' ? 'buy-price' : 'sell-price'}`} role="cell">
                {formatRate(ad.price)}<span className="price-unit"> {currency}/KRW</span>
              </div>
              <div className="limit-cell" role="cell">₩{ad.minAmount.toLocaleString()} ~ ₩{ad.maxAmount.toLocaleString()}</div>
              <div className="payment-methods" role="cell">
                <span className="payment-tag">{formatPayment(ad.paymentMethod)}</span>
                {ad.paymentTerms && <span className="payment-tag">{ad.paymentTerms}</span>}
              </div>
              <button role="cell" onClick={() => { if (!user) { window.location.href = '/login'; return } setAmount(String(ad.minAmount)); createOrder(ad) }}
                disabled={creatingId === ad.id}
                className={`action-btn ${tab === 'BUY' ? 'buy' : 'sell'}`}
                aria-label={`${tab === 'BUY' ? '구매' : '판매'} - ${ad.user.name || ad.user.username}`}>
                {creatingId === ad.id ? (
                  <span className="flex items-center justify-center gap-1">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-label="처리 중" />
                  </span>
                ) : tab === 'BUY' ? '구매' : '판매'}
              </button>
            </div>
          ))}
        </div>
      )}

      {user && (
        <div className="mt-4 text-center">
          <a href="/ads/create" className="btn btn-ghost btn-sm">+ 광고 등록하기</a>
        </div>
      )}

      {/* Verified Companies Modal */}
      {showVerified && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowVerified(false)}>
          <div className="w-full max-w-md rounded-2xl overflow-hidden animate-fade-in"
            style={{ background: '#151f35', border: '1px solid rgba(148,163,184,0.12)' }}
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
              <h2 className="text-lg font-bold text-[var(--fg)]">✅ 인증업체</h2>
              <button onClick={() => setShowVerified(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-sm"
                style={{ background: 'rgba(148,163,184,0.1)', color: '#94a3b8', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
            {verifiedLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-6 h-6 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
              </div>
            ) : verifiedList.length === 0 ? (
              <div className="text-center py-12 text-[var(--fg-muted)]">
                <p className="text-4xl mb-2">🕊️</p>
                <p className="text-sm">아직 인증된 업체가 없습니다</p>
              </div>
            ) : (
              <div className="px-3 py-2 space-y-2 max-h-96 overflow-y-auto">
                {verifiedList.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl transition-all"
                    style={{ background: 'rgba(15,23,42,0.4)', border: '1px solid rgba(148,163,184,0.06)' }}>
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold shrink-0"
                      style={{ background: 'linear-gradient(135deg, #1a3a5c, #1e4d7a)', color: '#60a5fa' }}>
                      {(c.name || c.username || '?')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[var(--fg)] truncate">{c.name || c.username}</span>
                        <span className="text-green-400 text-xs shrink-0">✓ 인증</span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-[var(--fg-muted)]">
                        <span>⭐ {(c.avgRating || 0).toFixed(1)}</span>
                        <span>거래 {c.totalTrades || 0}건</span>
                        <span>{(c.completionRate || 0)}%</span>
                        {c._count?.ads > 0 && <span>광고 {c._count.ads}개</span>}
                      </div>
                    </div>
                    <a href={c.id ? `/orders?userId=${c.id}` : '#'}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                      style={{ background: 'var(--accent)', color: '#0B0E11', textDecoration: 'none' }}>
                      거래하기
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Consultation Button */}
      <button onClick={() => setShowContact(true)}
        className="fixed top-4 right-4 w-14 h-14 rounded-full shadow-lg flex items-center justify-center z-40 transition-all hover:scale-110 active:scale-95"
        style={{ background: 'linear-gradient(135deg, #19ce60, #0da54a)', border: 'none', cursor: 'pointer' }}
        title="문의하기">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
      </button>

      {/* Contact Form Modal */}
      {showContact && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-12 overflow-y-auto"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowContact(false)}>
          <div className="w-full max-w-md rounded-2xl shadow-2xl animate-fade-in"
            style={{ background: '#151f35', border: '1px solid rgba(148,163,184,0.12)' }}
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
              <h2 className="text-lg font-bold text-[var(--fg)]">💬 문의하기</h2>
              <button onClick={() => setShowContact(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-sm"
                style={{ background: 'rgba(148,163,184,0.1)', color: '#94a3b8', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleContactSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-[var(--fg-muted)] mb-1.5">이름 *</label>
                <input type="text" value={contactName} onChange={e => setContactName(e.target.value)} required
                  className="input" placeholder="이름을 입력하세요" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--fg-muted)] mb-1.5">이메일</label>
                  <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)}
                    className="input" placeholder="email@example.com" />
                </div>
                <div>
                  <label className="block text-xs text-[var(--fg-muted)] mb-1.5">전화번호</label>
                  <input type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)}
                    className="input" placeholder="010-0000-0000" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--fg-muted)] mb-1.5">문의 내용 *</label>
                <textarea value={contactMessage} onChange={e => setContactMessage(e.target.value)} required rows={4}
                  className="input resize-none" placeholder="문의하실 내용을 입력하세요..." style={{ fontFamily: 'inherit' }} />
              </div>
              <button type="submit" disabled={contactSubmitting}
                className="w-full py-3 rounded-xl text-sm font-bold transition-all"
                style={{ background: 'linear-gradient(135deg, #19ce60, #0da54a)', color: '#fff', border: 'none', cursor: 'pointer' }}>
                {contactSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    보내는 중...
                  </span>
                ) : '📨 문의 보내기'}
              </button>
              {contactMsg && (
                <div className={`p-3 rounded-lg text-sm ${contactMsg.includes('✅') ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                  {contactMsg}
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}


