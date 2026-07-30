'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: '입금 대기', color: 'tag-warning' },
  PROOF_UPLOADED: { label: '입금 확인중', color: 'tag-info' },
  COMPLETED: { label: '완료', color: 'tag-success' },
  CANCELLED: { label: '취소', color: 'tag-warning' },
  DISPUTE: { label: '⚠️ 분쟁', color: 'tag-danger' },
  ADMIN_REFUND: { label: '환불완료', color: 'tag-info' },
  ADMIN_RELEASE: { label: '해제완료', color: 'tag-info' }
}

export default function AdminPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [tab, setTab] = useState('kyc')
  const [kycDocs, setKycDocs] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [ads, setAds] = useState<any[]>([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(u => {
      setUser(u); if (u.role !== 'ADMIN') router.push('/')
    }) : router.push('/login'))
    loadKyc(); loadOrders(); loadAds()
  }, [])

  async function loadAds() {
    const res = await fetch('/api/ads/admin')
    if (res.ok) setAds(await res.json())
  }

  async function loadKyc() {
    const res = await fetch('/api/admin/kyc')
    if (res.ok) setKycDocs(await res.json())
  }

  async function loadOrders() {
    const res = await fetch('/api/orders')
    if (res.ok) setOrders(await res.json())
  }

  async function handleKyc(docId: number, status: string, reason?: string) {
    const res = await fetch('/api/admin/kyc', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docId, status, rejectReason: reason })
    })
    if (res.ok) { setMsg('✅ 처리 완료'); loadKyc() }
    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
  }

  async function resolveDispute(orderId: number, winner: string) {
    const note = prompt('해결 메모 (선택):')
    const fd = new FormData()
    fd.append('orderId', String(orderId))
    fd.append('action', 'ADMIN_RESOLVE')
    fd.append('winner', winner)
    fd.append('note', note || '')
    const res = await fetch('/api/orders', { method: 'PATCH', body: fd })
    if (res.ok) { setMsg(`✅ ${winner === 'BUYER' ? '구매자' : '판매자'} 승리`); loadOrders() }
    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
  }

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-bold text-[var(--fg)] mb-1">👑 관리자 페이지</h1>
      <p className="text-sm text-[var(--fg-muted)] mb-6">ZeroP2P 플랫폼 관리</p>

      {msg && (
        <div className="mb-4 p-3 rounded-lg text-sm bg-[var(--surface-3)] text-[var(--fg)] border border-[var(--border)]">
          {msg}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {[
          { key: 'kyc', label: '🆔 KYC', count: kycDocs.length },
          { key: 'orders', label: '📋 주문' },
          { key: 'disputes', label: '⚠️ 분쟁', count: orders.filter(o => o.status === 'DISPUTE').length },
          { key: 'stats', label: '📊 통계' },
          { key: 'ads', label: '📢 광고', count: ads.length }
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t.key
                ? 'bg-[var(--accent)] text-[#0B0E11]'
                : 'bg-[var(--surface-3)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}>
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-xs"
                style={{ background: tab === t.key ? '#0B0E11' : 'var(--sell)', color: tab === t.key ? 'var(--accent)' : '#fff' }}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* KYC Tab */}
      {tab === 'kyc' && (
        <div className="space-y-3">
          {kycDocs.length === 0 ? (
            <div className="text-center py-12 text-[var(--fg-muted)]">
              <p className="text-4xl mb-3">✅</p>
              <p>검토 대기 중인 KYC가 없습니다</p>
            </div>
          ) : kycDocs.map((doc: any) => (
            <div key={doc.id} className="card p-5">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg font-semibold text-[var(--fg)]">{doc.user.name || doc.user.username}</span>
                    <span className="tag tag-info">{doc.docType}</span>
                  </div>
                  <p className="text-sm text-[var(--fg-muted)]">{doc.user.email}</p>
                  <p className="text-sm text-[var(--fg-muted)]">문서번호: {doc.docNumber || '—'}</p>
                  {doc.ocrData && (
                    <div className="mt-3 p-3 rounded-lg bg-[var(--bg)] text-xs text-[var(--fg)]">
                      <p className="font-medium text-[var(--buy)] mb-1">🤖 OCR 자동 추출:</p>
                      <pre className="whitespace-pre-wrap">{JSON.stringify(JSON.parse(doc.ocrData), null, 2)}</pre>
                    </div>
                  )}
                  <p className="text-xs text-[var(--fg-muted)] mt-2">{new Date(doc.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleKyc(doc.id, 'VERIFIED')}
                    className="btn btn-sm" style={{ background: 'var(--buy)', color: '#fff' }}>✅ 승인</button>
                  <button onClick={() => { const r = prompt('거절 사유:'); if(r) handleKyc(doc.id, 'REJECTED', r) }}
                    className="btn btn-sm" style={{ background: 'var(--sell)', color: '#fff' }}>❌ 거절</button>
                </div>
              </div>
              {doc.frontPath && (
                <a href={doc.frontPath} target="_blank" className="mt-3 inline-block text-xs text-[var(--accent)] hover:underline">
                  📸 신분증 이미지 보기
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-2">
          {orders.length === 0 ? (
            <div className="text-center py-12 text-[var(--fg-muted)]">
              <p className="text-4xl mb-3">📋</p>
              <p>거래 내역이 없습니다</p>
            </div>
          ) : orders.map(order => (
            <div key={order.id} className="card p-4 text-sm">
              <div className="flex items-start gap-3">
                <span className={`tag ${STATUS_MAP[order.status]?.color || ''} shrink-0`}>
                  {STATUS_MAP[order.status]?.label || order.status}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--fg)]">#{order.id}</span>
                    <span className="text-xs text-[var(--fg-muted)]">🔐 {order.escrowId}</span>
                    <button onClick={async () => {
                      if (!confirm(`정말 주문 #${order.id}를 삭제하시겠습니까?`)) return
                      const fd = new FormData()
                      fd.append('orderId', String(order.id))
                      fd.append('action', 'DELETE_ORDER')
                      const res = await fetch('/api/orders', { method: 'PATCH', body: fd })
                      if (res.ok) { setMsg('🗑️ 삭제 완료'); loadOrders() }
                      else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
                    }} className="ml-2 px-1.5 py-0.5 rounded text-xs" style={{ background: 'var(--sell)', color: '#fff', border: 'none', cursor: 'pointer' }} title="삭제">🗑️</button>
                  </div>
                  <p className="mt-0.5 text-[var(--fg)]">
                    {order.amount.toLocaleString()} KRW @ {order.rate} → {(order.rate * order.amount).toLocaleString()} {order.ad?.toCurrency || ''}
                  </p>
                  <p className="text-xs text-[var(--fg-muted)] mt-1">
                    구매자: {order.buyer?.name || order.buyer?.username || '?'} ·
                    판매자: {order.advertiser?.name || order.advertiser?.username || '?'}
                  </p>
                  {order.disputeReason && <p className="text-xs mt-1" style={{ color: 'var(--sell)' }}>분쟁: {order.disputeReason}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Disputes Tab */}
      {tab === 'disputes' && (
        <div className="space-y-3">
          {orders.filter(o => o.status === 'DISPUTE').length === 0 ? (
            <div className="text-center py-12 text-[var(--fg-muted)]">
              <p className="text-4xl mb-3">✅</p>
              <p>분쟁이 없습니다</p>
            </div>
          ) : orders.filter(o => o.status === 'DISPUTE').map(order => (
            <div key={order.id} className="card p-5" style={{ borderColor: 'var(--sell)' }}>
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tag tag-danger">⚠️ 분쟁</span>
                    <span className="text-xs text-[var(--fg-muted)]">🔐 {order.escrowId}</span>
                  </div>
                  <p className="font-semibold text-[var(--fg)] mt-2 text-base">
                    {order.amount.toLocaleString()} KRW · {order.ad?.toCurrency || ''} {(order.rate * order.amount).toLocaleString()}
                  </p>
                  <p className="text-sm text-[var(--fg-muted)] mt-1">
                    🧑 구매자: {order.buyer?.name || order.buyer?.username || '?'}<br />
                    🧑 판매자: {order.advertiser?.name || order.advertiser?.username || '?'}
                  </p>
                  <div className="mt-3 p-3 rounded-lg bg-[var(--surface-3)] text-sm">
                    <p className="font-medium" style={{ color: 'var(--sell)' }}>분쟁 사유:</p>
                    <p className="text-[var(--fg)] mt-1">{order.disputeReason}</p>
                  </div>
                  {order.paidProof && (
                    <a href={order.paidProof} target="_blank" className="mt-2 inline-block text-xs text-[var(--accent)] hover:underline">
                      📸 입금 증빙 이미지
                    </a>
                  )}
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button onClick={() => resolveDispute(order.id, 'BUYER')}
                  className="flex-1 py-2.5 rounded-lg text-sm font-medium transition-all"
                  style={{ background: 'var(--buy)', color: '#fff' }}>
                  ⚖️ 구매자 승리 (환불)
                </button>
                <button onClick={() => resolveDispute(order.id, 'SELLER')}
                  className="flex-1 py-2.5 rounded-lg text-sm font-medium transition-all"
                  style={{ background: 'var(--accent)', color: '#0B0E11' }}>
                  ⚖️ 판매자 승리 (해제)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats Tab */}
      {tab === 'stats' && (
        <div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            {[
              { value: orders.length, label: '총 거래', accent: 'var(--fg)' },
              { value: orders.filter(o => o.status === 'COMPLETED').length, label: '완료', accent: 'var(--buy)' },
              { value: orders.filter(o => o.status === 'DISPUTE').length, label: '분쟁', accent: 'var(--sell)' },
              { value: kycDocs.length, label: 'KYC 대기', accent: 'var(--accent)' }
            ].map((s, i) => (
              <div key={i} className="card p-5 text-center">
                <p className="text-3xl font-bold" style={{ color: s.accent }}>{s.value}</p>
                <p className="text-sm text-[var(--fg-muted)] mt-1">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="card p-5 text-center">
            <p className="text-3xl font-bold" style={{ color: 'var(--buy)' }}>
              {orders.length > 0 ? Math.round(orders.filter(o => o.status === 'COMPLETED' || o.status === 'ADMIN_REFUND' || o.status === 'ADMIN_RELEASE').length / orders.length * 100) : 0}%
            </p>
            <p className="text-sm text-[var(--fg-muted)] mt-1">거래 완료율</p>
          </div>
        </div>
      )}

      {/* Ads Tab */}
      {tab === 'ads' && (
        <div className="space-y-3">
          {ads.length === 0 ? (
            <div className="text-center py-12 text-[var(--fg-muted)]">
              <p className="text-4xl mb-3">📢</p>
              <p>등록된 광고가 없습니다</p>
            </div>
          ) : ads.map(ad => (
            <div key={ad.id} className="card p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`tag ${ad.status === 'ACTIVE' ? 'tag-success' : 'tag-warning'}`}>
                      {ad.status === 'ACTIVE' ? '활성' : '비활성'}
                    </span>
                    <span className="font-medium text-[var(--fg)]">#{ad.id}</span>
                    <span className="text-xs text-[var(--fg-muted)]">{ad.user?.name || ad.user?.username || '?'}</span>
                  </div>
                  <p className="text-[var(--fg)]">
                    <span className={ad.type === 'BUY' ? 'text-[var(--buy)]' : 'text-[var(--sell)]'}>
                      {ad.type === 'BUY' ? '🟢 구매' : '🔴 판매'}
                    </span>
                    {' '}{ad.fromCurrency} → {ad.toCurrency} · @ {ad.price}
                  </p>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                    {ad.minAmount?.toLocaleString()} ~ {ad.maxAmount?.toLocaleString()} KRW · {ad.paymentMethod}
                    {ad._count?.orders > 0 && ` · 거래 ${ad._count.orders}건`}
                  </p>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                    등록: {new Date(ad.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={async () => {
                    const res = await fetch('/api/ads', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ id: ad.id, action: 'TOGGLE_STATUS' })
                    })
                    if (res.ok) { setMsg('✅ 상태 변경 완료'); loadAds() }
                    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
                  }} className="px-2.5 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--surface-3)', color: 'var(--fg)', border: 'none', cursor: 'pointer' }}>
                    {ad.status === 'ACTIVE' ? '⏸️ 비활성' : '▶️ 활성'}
                  </button>
                  <button onClick={async () => {
                    if (!confirm(`정말 광고 #${ad.id}를 삭제하시겠습니까?`)) return
                    const res = await fetch('/api/ads', {
                      method: 'DELETE',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ id: ad.id })
                    })
                    if (res.ok) { setMsg('🗑️ 광고 삭제 완료'); loadAds() }
                    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
                  }} className="px-2.5 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--sell)', color: '#fff', border: 'none', cursor: 'pointer' }} title="삭제">
                    🗑️ 삭제
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
