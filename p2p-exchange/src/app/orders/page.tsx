'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

type OrderUser = { id: number; username: string; name: string; kycLevel: number; avgRating: number; totalTrades: number }
type OrderMsg = { id: number; message: string; msgType: string; imageUrl: string | null; createdAt: string; sender: { id: number; username: string; name: string } }

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: '입금 대기중', color: 'bg-yellow-100 text-yellow-700' },
  PROOF_UPLOADED: { label: '입금 확인중', color: 'bg-blue-100 text-blue-700' },
  COMPLETED: { label: '✅ 완료', color: 'bg-green-100 text-green-700' },
  CANCELLED: { label: '❌ 취소됨', color: 'bg-gray-100 text-gray-500' },
  DISPUTE: { label: '⚠️ 분쟁', color: 'bg-red-100 text-red-700' },
  ADMIN_REFUND: { label: '⚖️ 환불 (관리자)', color: 'bg-purple-100 text-purple-700' },
  ADMIN_RELEASE: { label: '⚖️ 해제 (관리자)', color: 'bg-purple-100 text-purple-700' }
}

export default function OrdersPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [selectedOrder, setSelectedOrder] = useState<number | null>(null)
  const [messages, setMessages] = useState<OrderMsg[]>([])
  const [chatInput, setChatInput] = useState('')
  const [msg, setMsg] = useState('')
  const [reviewModal, setReviewModal] = useState<{ orderId: number; targetName: string } | null>(null)
  const [rating, setRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(setUser) : router.push('/login'))
    fetchOrders()
  }, [])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  function fetchOrders() {
    fetch('/api/orders').then(r => r.json()).then(setOrders)
  }

  async function loadChat(orderId: number) {
    setSelectedOrder(orderId)
    const res = await fetch(`/api/chat?orderId=${orderId}`)
    if (res.ok) setMessages(await res.json())
  }

  async function sendMessage() {
    if (!chatInput.trim() || !selectedOrder) return
    const fd = new FormData()
    fd.append('orderId', String(selectedOrder))
    fd.append('message', chatInput)
    await fetch('/api/chat', { method: 'POST', body: fd })
    setChatInput('')
    loadChat(selectedOrder)
  }

  async function sendImage(file: File) {
    if (!selectedOrder) return
    const fd = new FormData()
    fd.append('orderId', String(selectedOrder))
    fd.append('image', file)
    await fetch('/api/chat', { method: 'POST', body: fd })
    loadChat(selectedOrder)
  }

  async function updateOrder(orderId: number, action: string, extra?: Record<string, string>) {
    const fd = new FormData()
    fd.append('orderId', String(orderId))
    fd.append('action', action)
    if (extra) Object.entries(extra).forEach(([k, v]) => fd.append(k, v))

    const res = await fetch('/api/orders', { method: 'PATCH', body: fd })
    if (res.ok) { setMsg('✅ 처리 완료'); fetchOrders() }
    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
  }

  async function uploadProof(orderId: number) {
    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.accept = 'image/*'
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0]
      if (!file) return
      const fd = new FormData()
      fd.append('orderId', String(orderId))
      fd.append('action', 'UPLOAD_PROOF')
      fd.append('proofImage', file)
      const res = await fetch('/api/orders', { method: 'PATCH', body: fd })
      if (res.ok) { setMsg('✅ 증빙 업로드 완료! 판매자가 확인 중입니다.'); fetchOrders() }
      else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
    }
    fileInput.click()
  }

  async function submitReview() {
    if (!reviewModal) return
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: reviewModal.orderId, rating, comment: reviewComment })
    })
    if (res.ok) { setMsg('✅ 리뷰 등록 완료!'); setReviewModal(null); fetchOrders() }
    else { const d = await res.json(); setMsg(`❌ ${d.error}`) }
  }

  function otherParty(order: any): OrderUser {
    return user?.id === order.buyer.id ? order.advertiser : order.buyer
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">📋 주문 내역</h1>
      {msg && <p className="text-sm mb-3 p-2 bg-blue-50 text-blue-700 rounded">{msg}</p>}

      <div className="flex gap-4 flex-wrap lg:flex-nowrap">
        {/* Order List */}
        <div className="w-full lg:w-1/2 space-y-2">
          {orders.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-lg">거래 내역이 없습니다</p>
              <p className="text-sm mt-1">거래소에서 첫 거래를 시작해보세요</p>
            </div>
          ) : orders.map(order => (
            <div key={order.id}
              onClick={() => loadChat(order.id)}
              className={`bg-white border rounded-xl p-3 cursor-pointer hover:shadow-sm transition ${selectedOrder === order.id ? 'ring-2 ring-blue-400' : ''}`}>
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_MAP[order.status]?.color || ''}`}>
                      {STATUS_MAP[order.status]?.label || order.status}
                    </span>
                    <span className="text-xs text-gray-400">🔐 {order.escrowId}</span>
                  </div>
                  <p className="font-semibold">
                    {order.ad.type === 'BUY' ? '🟢 매수' : '🔴 매도'} · {order.amount.toLocaleString()} KRW → {order.total.toLocaleString()} {order.ad.toCurrency}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    상대: {otherParty(order).name || otherParty(order).username}
                    {otherParty(order).kycLevel > 0 && ` 🏅Lv${otherParty(order).kycLevel}`}
                    {otherParty(order).avgRating > 0 && ` ⭐${otherParty(order).avgRating.toFixed(1)}`}
                    · 거래 {otherParty(order).totalTrades}회
                  </p>
                  <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleString()}</p>
                </div>
              </div>

              {/* Action Buttons */}
              {selectedOrder === order.id && (
                <div className="mt-2 pt-2 border-t flex gap-1.5 flex-wrap">
                  {order.status === 'PENDING' && user?.id === order.buyer.id && (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); uploadProof(order.id) }}
                        className="px-2 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700">📸 증빙 업로드</button>
                      <button onClick={(e) => { e.stopPropagation(); updateOrder(order.id, 'CONFIRM_PAID') }}
                        className="px-2 py-1 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700">💰 입금 완료</button>
                      <button onClick={(e) => { e.stopPropagation(); const r = prompt('취소 사유:'); if(r) updateOrder(order.id, 'CANCEL', {reason: r}) }}
                        className="px-2 py-1 text-xs border rounded-lg hover:bg-gray-50">취소</button>
                    </>
                  )}
                  {order.status === 'PROOF_UPLOADED' && user?.id === order.advertiser.id && (
                    <button onClick={(e) => { e.stopPropagation(); updateOrder(order.id, 'COMPLETE') }}
                      className="px-2 py-1 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700">✅ 입금 확인 완료</button>
                  )}
                  {(order.status === 'PENDING' || order.status === 'PROOF_UPLOADED') && (user?.id === order.buyer.id || user?.id === order.advertiser.id) && (
                    <button onClick={(e) => { e.stopPropagation(); const r = prompt('분쟁 사유:'); if(r) updateOrder(order.id, 'DISPUTE', {reason: r}) }}
                      className="px-2 py-1 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700">⚠️ 분쟁 제기</button>
                  )}
                  {order.status === 'DISPUTE' && user?.role === 'ADMIN' && (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); const n = prompt('메모:'); updateOrder(order.id, 'ADMIN_RESOLVE', {winner: 'BUYER', note: n || ''}) }}
                        className="px-2 py-1 text-xs bg-purple-600 text-white rounded-lg">⚖️ 구매자 승</button>
                      <button onClick={(e) => { e.stopPropagation(); const n = prompt('메모:'); updateOrder(order.id, 'ADMIN_RESOLVE', {winner: 'SELLER', note: n || ''}) }}
                        className="px-2 py-1 text-xs bg-purple-600 text-white rounded-lg">⚖️ 판매자 승</button>
                    </>
                  )}
                  {order.status === 'COMPLETED' && !order.review && (
                    <button onClick={(e) => { e.stopPropagation(); setReviewModal({orderId: order.id, targetName: otherParty(order).name || otherParty(order).username}) }}
                      className="px-2 py-1 text-xs bg-yellow-500 text-white rounded-lg">⭐ 리뷰 작성</button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Chat Panel */}
        <div className="w-full lg:w-1/2">
          {selectedOrder ? (
            <div className="bg-white border rounded-xl h-[500px] flex flex-col">
              <div className="p-3 border-b bg-gray-50 font-semibold text-sm flex justify-between">
                <span>💬 채팅</span>
                <span className="text-xs text-gray-400">
                  {orders.find(o => o.id === selectedOrder)?.escrowId}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {messages.map(m => (
                  <div key={m.id} className={`flex ${m.sender.id === user?.id ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                      m.msgType === 'SYSTEM' ? 'bg-gray-100 text-gray-500 text-xs text-center w-full' :
                      m.sender.id === user?.id ? 'bg-blue-600 text-white' : 'bg-gray-100'
                    }`}>
                      {m.msgType === 'SYSTEM' ? (
                        <p className="text-xs">{m.message}</p>
                      ) : (
                        <>
                          <p className="text-xs opacity-70 mb-0.5">{m.sender.name || m.sender.username}</p>
                          {m.msgType === 'IMAGE' && m.imageUrl ? (
                            <img src={m.imageUrl} alt="chat" className="max-w-[200px] rounded-lg" />
                          ) : (
                            <p>{m.message}</p>
                          )}
                        </>
                      )}
                      <p className={`text-[10px] mt-0.5 opacity-50 ${m.sender.id === user?.id ? 'text-right' : ''}`}>
                        {new Date(m.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="p-2 border-t flex gap-2">
                <button onClick={() => fileRef.current?.click()}
                  className="px-2 py-1 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">📎</button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden"
                  onChange={e => e.target.files?.[0] && sendImage(e.target.files[0])} />
                <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  className="flex-1 px-3 py-1.5 border rounded-lg text-sm" placeholder="메시지 입력..." />
                <button onClick={sendMessage} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">전송</button>
              </div>
            </div>
          ) : (
            <div className="bg-white border rounded-xl h-[500px] flex items-center justify-center text-gray-400">
              <div className="text-center">
                <p className="text-3xl mb-2">💬</p>
                <p>주문을 선택하여 채팅을 시작하세요</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setReviewModal(null)}>
          <div className="bg-white rounded-xl p-6 max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold mb-4">⭐ {reviewModal.targetName} 님 리뷰</h3>
            <div className="flex gap-1 mb-3">
              {[1,2,3,4,5].map(n => (
                <button key={n} onClick={() => setRating(n)}
                  className={`text-2xl ${n <= rating ? '' : 'opacity-20'}`}>
                  {n <= rating ? '⭐' : '☆'}
                </button>
              ))}
            </div>
            <textarea value={reviewComment} onChange={e => setReviewComment(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm mb-3" rows={3} placeholder="리뷰 내용 (선택)" />
            <div className="flex gap-2">
              <button onClick={() => setReviewModal(null)} className="flex-1 py-2 border rounded-lg text-sm">취소</button>
              <button onClick={submitReview} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm">등록</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
