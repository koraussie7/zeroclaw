'use client'
import { useEffect, useState } from 'react'
import './globals.css'
import { ToastProvider } from '../lib/toast'

function LayoutSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="binance-header" style={{ flexDirection: 'column', alignItems: 'stretch', padding: '0 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
          <div className="flex items-center">
            <span className="binance-logo" style={{ fontSize: '18px' }}>ZeroP2P</span>
          </div>
          <div className="skeleton w-20 h-8 rounded-lg" />
        </div>
      </header>
      <main className="binance-container">
        <div className="animate-fade-in">{/* children rendered on client */}</div>
      </main>
    </div>
  )
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(setUser) : setUser(null))
  }, [])

  const navItems = [
    { href: '/', label: '🏠 P2P 거래' },
    { href: '/guide', label: '📖 사용설명서', accent: true },
    { href: '/orders', label: '📋 주문 내역', needAuth: true },
    { href: '/ads/create', label: '📢 광고 등록', needAuth: true },
    { href: '/kyc', label: '🆔 KYC 인증', needAuth: true },
  ]

  if (!mounted) {
    return <LayoutSkeleton />
  }

  return (
    <ToastProvider>
      <script async src="https://www.googletagmanager.com/gtag/js?id=G-9WNQE4LV48" />
      <script dangerouslySetInnerHTML={{__html:`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-9WNQE4LV48',{send_page_view:true});`}}></script>

      <a href="#main-content" style={{position:'absolute',left:'-9999px',top:'auto',width:'1px',height:'1px',overflow:'hidden',zIndex:10000}} onFocus={(e)=>{e.currentTarget.style.position='fixed';e.currentTarget.style.left='10px';e.currentTarget.style.top='10px';e.currentTarget.style.width='auto';e.currentTarget.style.height='auto';e.currentTarget.style.background='var(--accent)';e.currentTarget.style.color='#0b0e11';e.currentTarget.style.padding='8px 16px';e.currentTarget.style.borderRadius='8px';e.currentTarget.style.fontWeight='600';e.currentTarget.style.zIndex='10000'}} onBlur={(e)=>{e.currentTarget.style.position='absolute';e.currentTarget.style.left='-9999px';e.currentTarget.style.width='1px';e.currentTarget.style.height='1px'}}>
        본문으로 건너뛰기
      </a>

      <div style={{ position: 'sticky', top: 0, zIndex: 9997, background: 'var(--bg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', borderBottom: '1px solid var(--border)' }}>
          <a href="/" style={{ fontSize: '20px', fontWeight: 800, color: '#f0b90b', textDecoration: 'none', letterSpacing: '-0.5px', whiteSpace: 'nowrap' }}>
            ⚡ ZeroP2P
          </a>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {user ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 600, fontSize: '13px', border: '1px solid var(--border)' }}>
                    {(user.name || user.username || '?').charAt(0)}
                  </div>
                  <span style={{ color: '#e8edf5', fontSize: '13px', fontWeight: 500, display: 'none' }} className="user-name-desk">
                    {user.name || user.username}
                    {user.kycStatus === 'VERIFIED' && <span style={{ marginLeft: '4px' }}>🏅</span>}
                  </span>
                </div>
                <button onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/' }} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: '#e8edf5', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, fontFamily: 'inherit' }}>
                  로그아웃
                </button>
              </>
            ) : (
              <div style={{ display: 'flex', gap: '6px' }}>
                <a href="/login" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: '#e8edf5', padding: '6px 14px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>로그인</a>
                <a href="/register" style={{ background: '#f0b90b', border: 'none', color: '#0b0e11', padding: '6px 14px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 700 }}>회원가입</a>
              </div>
            )}
          </div>
        </div>

        <nav aria-label="메인 네비게이션" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', overflowX: 'auto', whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)', scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}>
          {navItems.map((item, i) => {
            const disabled = item.needAuth && !user
            return (
              <a key={i} href={disabled ? '#' : item.href} onClick={e => { if (disabled) e.preventDefault() }}
                aria-disabled={disabled}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '7px 14px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 600, flexShrink: 0, background: item.accent ? 'rgba(240, 185, 11, 0.1)' : 'transparent', color: disabled ? '#475569' : item.accent ? '#f0b90b' : '#e8edf5', border: item.accent ? '1px solid rgba(240, 185, 11, 0.2)' : 'none', cursor: disabled ? 'default' : 'pointer', transition: 'background 0.15s' }}>
                {item.label}
              </a>
            )
          })}
          {user?.role === 'ADMIN' && (
            <a href="/admin" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '7px 14px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 600, flexShrink: 0, color: '#f6465d', border: '1px solid rgba(246, 70, 93, 0.2)', background: 'rgba(246, 70, 93, 0.08)' }}>
              ⚙️ 관리자
            </a>
          )}
        </nav>
      </div>

      <main id="main-content" className="binance-container" style={{ paddingTop: '12px' }}>
        <div className="animate-slide-up">{children}</div>
      </main>

      <a href="https://t.me/fxdadakrw_bot" target="_blank" rel="noopener noreferrer" aria-label="텔레그램 고객 상담"
        style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999, display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #2AABEE, #229ED9)', color: '#fff', padding: '12px 18px', borderRadius: '50px', textDecoration: 'none', fontWeight: 600, fontSize: '14px', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(42, 171, 238, 0.35)', transition: 'all 0.2s ease', cursor: 'pointer', border: 'none' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span style={{ display: 'none' }} className="support-txt">상담</span>
      </a>

      <style>{`
        .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
        @media (min-width: 600px) {
          .user-name-desk { display: inline !important; }
          .support-txt { display: inline !important; }
        }
        .binance-container {
          max-width: 1200px;
          margin: 0 auto;
          padding-left: 16px;
          padding-right: 16px;
        }
      `}</style>
    </ToastProvider>
  )
}
