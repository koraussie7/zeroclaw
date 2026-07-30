'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function KycPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [docs, setDocs] = useState<any[]>([])
  const [form, setForm] = useState({ docType: 'PASSPORT', docNumber: '' })
  const [frontFile, setFrontFile] = useState<File | null>(null)
  const [backFile, setBackFile] = useState<File | null>(null)
  const [selfieFile, setSelfieFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [ocrResult, setOcrResult] = useState<any>(null)
  const frontRef = useRef<HTMLInputElement>(null)
  const backRef = useRef<HTMLInputElement>(null)
  const selfieRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(setUser) : router.push('/login'))
    fetch('/api/kyc').then(r => r.json()).then(d => setDocs(Array.isArray(d) ? d : []))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!frontFile) { setMsg('신분증 앞면 이미지를 업로드해주세요'); return }
    setLoading(true); setMsg(''); setOcrResult(null)

    const fd = new FormData()
    fd.append('docType', form.docType)
    fd.append('docNumber', form.docNumber)
    fd.append('frontImage', frontFile)
    if (backFile) fd.append('backImage', backFile)
    if (selfieFile) fd.append('selfieImage', selfieFile)

    const res = await fetch('/api/kyc', { method: 'POST', body: fd })
    setLoading(false)

    if (res.ok) {
      const data = await res.json()
      setMsg(data.message || 'KYC 제출 완료!')
      if (data.ocr) setOcrResult(data.ocr)
      fetch('/api/kyc').then(r => r.json()).then(d => setDocs(Array.isArray(d) ? d : []))
    } else {
      const d = await res.json()
      setMsg(d.error || '제출 실패')
    }
  }

  function getFileUrl(file: File | null): string {
    return file ? URL.createObjectURL(file) : ''
  }

  return (
    <div className="max-w-[520px] mx-auto mt-8 animate-fade-in">
      <h1 className="text-2xl font-bold text-[var(--fg)] mb-1">KYC 인증</h1>
      <p className="text-sm text-[var(--fg-muted)] mb-8">거래를 위해 신원 인증이 필요합니다</p>

      {user?.kycStatus === 'VERIFIED' ? (
        <div className="card p-8 text-center">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-lg font-semibold text-[var(--buy)]">KYC 인증 완료!</p>
          <p className="text-sm text-[var(--fg-muted)] mt-2">이제 광고 등록 및 거래가 가능합니다</p>
          <a href="/" className="btn btn-primary btn-sm mt-4">거래소로 이동</a>
        </div>
      ) : user?.kycStatus === 'PENDING' ? (
        <div className="card p-8 text-center">
          <p className="text-4xl mb-3">⏳</p>
          <p className="text-lg font-semibold text-[var(--accent)]">KYC 검토 중</p>
          <p className="text-sm text-[var(--fg-muted)] mt-2">관리자가 문서를 확인 중입니다 (보통 24시간 이내)</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card p-6 space-y-6">
          {/* Document Type */}
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">서류 종류</label>
            <select value={form.docType} onChange={e => setForm({ ...form, docType: e.target.value })}
              className="input">
              <option value="PASSPORT">여권 (Passport)</option>
              <option value="ID_CARD">주민등록증 / 신분증</option>
            </select>
          </div>

          {/* Document Number */}
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">문서 번호</label>
            <input type="text" value={form.docNumber} onChange={e => setForm({ ...form, docNumber: e.target.value })}
              placeholder="여권/신분증 번호" className="input" />
          </div>

          {/* Front Image */}
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">신분증 앞면 *</label>
            <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-4 text-center hover:border-[var(--accent)] cursor-pointer transition-colors bg-[var(--surface-3)]"
              onClick={() => frontRef.current?.click()}>
              {frontFile ? (
                <div>
                  <img src={getFileUrl(frontFile)} alt="Front" className="max-h-48 mx-auto rounded-lg" />
                  <p className="text-xs text-[var(--fg-muted)] mt-2">{frontFile.name}</p>
                </div>
              ) : (
                <div className="py-8">
                  <p className="text-4xl mb-2">📄</p>
                  <p className="text-sm text-[var(--fg-dim)]">클릭하여 이미지 업로드</p>
                  <p className="text-xs text-[var(--fg-muted)] mt-1">JPEG/PNG, 최대 10MB</p>
                </div>
              )}
            </div>
            <input ref={frontRef} type="file" accept="image/*" className="hidden"
              onChange={e => setFrontFile(e.target.files?.[0] || null)} />
          </div>

          {/* Back Image */}
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">신분증 뒷면 (선택)</label>
            <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-4 text-center hover:border-[var(--accent)] cursor-pointer transition-colors bg-[var(--surface-3)]"
              onClick={() => backRef.current?.click()}>
              {backFile ? (
                <div>
                  <img src={getFileUrl(backFile)} alt="Back" className="max-h-48 mx-auto rounded-lg" />
                  <p className="text-xs text-[var(--fg-muted)] mt-2">{backFile.name}</p>
                </div>
              ) : (
                <div className="py-6">
                  <p className="text-3xl mb-1">📋</p>
                  <p className="text-sm text-[var(--fg-dim)]">뒷면 (있다면)</p>
                </div>
              )}
            </div>
            <input ref={backRef} type="file" accept="image/*" className="hidden"
              onChange={e => setBackFile(e.target.files?.[0] || null)} />
          </div>

          {/* Selfie */}
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">셀카 (선택)</label>
            <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-4 text-center hover:border-[var(--accent)] cursor-pointer transition-colors bg-[var(--surface-3)]"
              onClick={() => selfieRef.current?.click()}>
              {selfieFile ? (
                <div>
                  <img src={getFileUrl(selfieFile)} alt="Selfie" className="max-h-48 mx-auto rounded-lg" />
                  <p className="text-xs text-[var(--fg-muted)] mt-2">{selfieFile.name}</p>
                </div>
              ) : (
                <div className="py-6">
                  <p className="text-3xl mb-1">🤳</p>
                  <p className="text-sm text-[var(--fg-dim)]">본인 셀카</p>
                </div>
              )}
            </div>
            <input ref={selfieRef} type="file" accept="image/*" className="hidden"
              onChange={e => setSelfieFile(e.target.files?.[0] || null)} />
          </div>

          {/* OCR Result */}
          {ocrResult && (
            <div className="p-4 rounded-lg bg-[var(--buy-bg)] border border-[var(--buy)]">
              <p className="font-semibold text-[var(--buy)] mb-2">🤖 UAE AI OCR 자동 인식 결과</p>
              <div className="text-sm space-y-1" style={{ color: 'var(--buy)' }}>
                <p>이름: {ocrResult.fullName || '—'}</p>
                <p>문서번호: {ocrResult.documentNumber || '—'}</p>
                <p>생년월일: {ocrResult.dateOfBirth || '—'}</p>
                <p>국적: {ocrResult.nationality || '—'}</p>
                <p>만료일: {ocrResult.expirationDate || '—'}</p>
              </div>
              <p className="text-xs mt-2 opacity-60" style={{ color: 'var(--buy)' }}>※ OCR 결과는 참고용입니다. 관리자가 최종 검토합니다.</p>
            </div>
          )}

          {/* Messages */}
          {msg && (
            <div className={`p-3 rounded-lg text-sm ${ocrResult ? 'bg-[var(--buy-bg)] text-[var(--buy)]' : 'bg-[var(--sell-bg)] text-[var(--sell)]'}`}>
              {msg}
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading || !frontFile}
            className="btn btn-primary w-full justify-center py-3 h-auto text-base">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-[#0B0E11]/30 border-t-[#0B0E11] rounded-full animate-spin" />
                🤖 OCR 분석 + 제출 중...
              </span>
            ) : 'KYC 제출하기'}
          </button>

          <p className="text-xs text-[var(--fg-muted)] text-center">
            제출하시면 UAE AI OCR이 자동으로 문서 정보를 추출합니다
          </p>
        </form>
      )}

      {/* Submission History */}
      {docs.length > 0 && (
        <div className="mt-8">
          <h3 className="text-base font-semibold text-[var(--fg)] mb-4">제출 이력</h3>
          <div className="space-y-3">
            {docs.map(d => (
              <div key={d.id} className="card p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-[var(--fg)]">
                      {d.docType === 'PASSPORT' ? '여권' : '신분증'} · {d.docNumber || '번호 미입력'}
                    </p>
                    {d.ocrData && (
                      <p className="text-xs mt-1" style={{ color: 'var(--buy)' }}>🤖 OCR 자동 인식됨</p>
                    )}
                    {d.frontPath && (
                      <p className="text-xs text-[var(--fg-muted)] mt-0.5">이미지 업로드 완료</p>
                    )}
                  </div>
                  <span className={`tag ${
                    d.status === 'VERIFIED' ? 'tag-success' :
                    d.status === 'REJECTED' ? 'tag-danger' :
                    'tag-warning'
                  }`}>
                    {d.status === 'VERIFIED' ? '승인' : d.status === 'REJECTED' ? '거절' : '검토중'}
                  </span>
                </div>
                <p className="text-xs text-[var(--fg-muted)] mt-2">{new Date(d.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
