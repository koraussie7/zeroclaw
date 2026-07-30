'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CreateAdPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [form, setForm] = useState({
    type: 'BUY', fromCurrency: 'KRW', toCurrency: 'MMK',
    price: '', minAmount: '', maxAmount: '', paymentMethod: 'BANK_TRANSFER', paymentTerms: ''
  })
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [rateLoading, setRateLoading] = useState(false)

  async function autoFillRate() {
    setRateLoading(true)
    try {
      const res = await fetch(`/api/rates/lookup?from=${form.fromCurrency}&to=${form.toCurrency}`)
      if (res.ok) {
        const data = await res.json()
        if (data.rate) {
          setForm({ ...form, price: String(data.rate) })
          setMsg(`✅ 네이버 기준환율 적용: 1 KRW = ${data.rate} ${form.toCurrency}`)
        }
      }
    } catch {}
    setRateLoading(false)
  }

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(u => {
      setUser(u)
      if (u.kycStatus !== 'VERIFIED') setMsg('KYC 인증이 필요합니다')
    }) : router.push('/login'))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg('')
    const res = await fetch('/api/user/ads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    setLoading(false)
    if (res.ok) { setMsg('광고가 등록되었습니다!'); setTimeout(() => router.push('/'), 1000) }
    else { const d = await res.json(); setMsg(d.error || '등록 실패') }
  }

  return (
    <div className="max-w-[640px] mx-auto mt-8 animate-fade-in">
      <h1 className="text-2xl font-bold text-[var(--fg)] mb-1">광고 등록</h1>
      <p className="text-sm text-[var(--fg-muted)] mb-8">P2P 거래 광고를 등록하고 거래를 시작하세요</p>

      {msg && (
        <div className={`mb-6 p-4 rounded-lg text-sm ${
          msg.includes('등록') ? 'bg-[var(--buy-bg)] text-[var(--buy)]' : 'bg-[var(--sell-bg)] text-[var(--sell)]'
        }`}>{msg}</div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {/* Buy/Sell */}
        <div>
          <label className="block text-sm text-[var(--fg-muted)] mb-2">거래 유형</label>
          <div className="flex gap-6">
            {['BUY', 'SELL'].map(t => (
              <button key={t} type="button" onClick={() => setForm({ ...form, type: t })}
                className={`flex-1 py-16 rounded-3xl text-5xl font-bold transition-all ${
                  form.type === t
                    ? t === 'BUY' ? 'bg-[var(--buy)] text-white shadow-xl scale-105' : 'bg-[var(--sell)] text-white shadow-xl scale-105'
                    : 'bg-[var(--surface-3)] text-[var(--fg-muted)] opacity-60'
                }`}>
                {t === 'BUY' ? '🟢 구매' : '🔴 판매'}
              </button>
            ))}
          </div>
        </div>

        {/* Currency */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">보내는 통화</label>
            <select value={form.fromCurrency} onChange={e => setForm({ ...form, fromCurrency: e.target.value })}
              className="input">
              <option value="KRW">🇰🇷 KRW (한국)</option>
              <option value="USDT">₮ USDT (테더)</option>
              <option value="AED">🇦🇪 AED (UAE)</option>
              <option value="ARS">🇦🇷 ARS (아르헨티나)</option>
              <option value="AUD">🇦🇺 AUD (호주)</option>
              <option value="BDT">🇧🇩 BDT (방글라데시)</option>
              <option value="BHD">🇧🇭 BHD (바레인)</option>
              <option value="BRL">🇧🇷 BRL (브라질)</option>
              <option value="CAD">🇨🇦 CAD (캐나다)</option>
              <option value="CHF">🇨🇭 CHF (스위스)</option>
              <option value="CLP">🇨🇱 CLP (칠레)</option>
              <option value="CNY">🇨🇳 CNY (중국)</option>
              <option value="COP">🇨🇴 COP (콜롬비아)</option>
              <option value="CZK">🇨🇿 CZK (체코)</option>
              <option value="DKK">🇩🇰 DKK (덴마크)</option>
              <option value="EGP">🇪🇬 EGP (이집트)</option>
              <option value="EUR">🇪🇺 EUR (유럽)</option>
              <option value="GBP">🇬🇧 GBP (영국)</option>
              <option value="GHS">🇬🇭 GHS (가나)</option>
              <option value="HKD">🇭🇰 HKD (홍콩)</option>
              <option value="HUF">🇭🇺 HUF (헝가리)</option>
              <option value="IDR">🇮🇩 IDR (인도네시아)</option>
              <option value="ILS">🇮🇱 ILS (이스라엘)</option>
              <option value="INR">🇮🇳 INR (인도)</option>
              <option value="JPY">🇯🇵 JPY (일본)</option>
              <option value="KES">🇰🇪 KES (케냐)</option>
              <option value="KHR">🇰🇭 KHR (캄보디아)</option>
              <option value="KWD">🇰🇼 KWD (쿠웨이트)</option>
              <option value="KZT">🇰🇿 KZT (카자흐스탄)</option>
              <option value="LAK">🇱🇦 LAK (라오스)</option>
              <option value="LKR">🇱🇰 LKR (스리랑카)</option>
              <option value="MAD">🇲🇦 MAD (모로코)</option>
              <option value="MMK">🇲🇲 MMK (미얀마)</option>
              <option value="MNT">🇲🇳 MNT (몽골)</option>
              <option value="MXN">🇲🇽 MXN (멕시코)</option>
              <option value="MYR">🇲🇾 MYR (말레이시아)</option>
              <option value="NGN">🇳🇬 NGN (나이지리아)</option>
              <option value="NOK">🇳🇴 NOK (노르웨이)</option>
              <option value="NPR">🇳🇵 NPR (네팔)</option>
              <option value="NZD">🇳🇿 NZD (뉴질랜드)</option>
              <option value="OMR">🇴🇲 OMR (오만)</option>
              <option value="PEN">🇵🇪 PEN (페루)</option>
              <option value="PHP">🇵🇭 PHP (필리핀)</option>
              <option value="PKR">🇵🇰 PKR (파키스탄)</option>
              <option value="PLN">🇵🇱 PLN (폴란드)</option>
              <option value="QAR">🇶🇦 QAR (카타르)</option>
              <option value="RON">🇷🇴 RON (루마니아)</option>
              <option value="RUB">🇷🇺 RUB (러시아)</option>
              <option value="SAR">🇸🇦 SAR (사우디)</option>
              <option value="SEK">🇸🇪 SEK (스웨덴)</option>
              <option value="SGD">🇸🇬 SGD (싱가포르)</option>
              <option value="THB">🇹🇭 THB (태국)</option>
              <option value="TRY">🇹🇷 TRY (터키)</option>
              <option value="TWD">🇹🇼 TWD (대만)</option>
              <option value="UAH">🇺🇦 UAH (우크라이나)</option>
              <option value="USD">🇺🇸 USD (미국)</option>
              <option value="UZS">🇺🇿 UZS (우즈베키스탄)</option>
              <option value="VND">🇻🇳 VND (베트남)</option>
              <option value="ZAR">🇿🇦 ZAR (남아공)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">받는 통화</label>
            <select value={form.toCurrency} onChange={e => setForm({ ...form, toCurrency: e.target.value })}
              className="input">
              <option value="KRW">🇰🇷 KRW (한국)</option>
              <option value="USDT">₮ USDT (테더)</option>
              <option value="AED">🇦🇪 AED (UAE)</option>
              <option value="ARS">🇦🇷 ARS (아르헨티나)</option>
              <option value="AUD">🇦🇺 AUD (호주)</option>
              <option value="BDT">🇧🇩 BDT (방글라데시)</option>
              <option value="BHD">🇧🇭 BHD (바레인)</option>
              <option value="BRL">🇧🇷 BRL (브라질)</option>
              <option value="CAD">🇨🇦 CAD (캐나다)</option>
              <option value="CHF">🇨🇭 CHF (스위스)</option>
              <option value="CLP">🇨🇱 CLP (칠레)</option>
              <option value="CNY">🇨🇳 CNY (중국)</option>
              <option value="COP">🇨🇴 COP (콜롬비아)</option>
              <option value="CZK">🇨🇿 CZK (체코)</option>
              <option value="DKK">🇩🇰 DKK (덴마크)</option>
              <option value="EGP">🇪🇬 EGP (이집트)</option>
              <option value="EUR">🇪🇺 EUR (유럽)</option>
              <option value="GBP">🇬🇧 GBP (영국)</option>
              <option value="GHS">🇬🇭 GHS (가나)</option>
              <option value="HKD">🇭🇰 HKD (홍콩)</option>
              <option value="HUF">🇭🇺 HUF (헝가리)</option>
              <option value="IDR">🇮🇩 IDR (인도네시아)</option>
              <option value="ILS">🇮🇱 ILS (이스라엘)</option>
              <option value="INR">🇮🇳 INR (인도)</option>
              <option value="JPY">🇯🇵 JPY (일본)</option>
              <option value="KES">🇰🇪 KES (케냐)</option>
              <option value="KHR">🇰🇭 KHR (캄보디아)</option>
              <option value="KWD">🇰🇼 KWD (쿠웨이트)</option>
              <option value="KZT">🇰🇿 KZT (카자흐스탄)</option>
              <option value="LAK">🇱🇦 LAK (라오스)</option>
              <option value="LKR">🇱🇰 LKR (스리랑카)</option>
              <option value="MAD">🇲🇦 MAD (모로코)</option>
              <option value="MMK">🇲🇲 MMK (미얀마)</option>
              <option value="MNT">🇲🇳 MNT (몽골)</option>
              <option value="MXN">🇲🇽 MXN (멕시코)</option>
              <option value="MYR">🇲🇾 MYR (말레이시아)</option>
              <option value="NGN">🇳🇬 NGN (나이지리아)</option>
              <option value="NOK">🇳🇴 NOK (노르웨이)</option>
              <option value="NPR">🇳🇵 NPR (네팔)</option>
              <option value="NZD">🇳🇿 NZD (뉴질랜드)</option>
              <option value="OMR">🇴🇲 OMR (오만)</option>
              <option value="PEN">🇵🇪 PEN (페루)</option>
              <option value="PHP">🇵🇭 PHP (필리핀)</option>
              <option value="PKR">🇵🇰 PKR (파키스탄)</option>
              <option value="PLN">🇵🇱 PLN (폴란드)</option>
              <option value="QAR">🇶🇦 QAR (카타르)</option>
              <option value="RON">🇷🇴 RON (루마니아)</option>
              <option value="RUB">🇷🇺 RUB (러시아)</option>
              <option value="SAR">🇸🇦 SAR (사우디)</option>
              <option value="SEK">🇸🇪 SEK (스웨덴)</option>
              <option value="SGD">🇸🇬 SGD (싱가포르)</option>
              <option value="THB">🇹🇭 THB (태국)</option>
              <option value="TRY">🇹🇷 TRY (터키)</option>
              <option value="TWD">🇹🇼 TWD (대만)</option>
              <option value="UAH">🇺🇦 UAH (우크라이나)</option>
              <option value="USD">🇺🇸 USD (미국)</option>
              <option value="UZS">🇺🇿 UZS (우즈베키스탄)</option>
              <option value="VND">🇻🇳 VND (베트남)</option>
              <option value="ZAR">🇿🇦 ZAR (남아공)</option>
            </select>
          </div>
        </div>

        {/* Price & Amounts */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm text-[var(--fg-muted)]">환율 (1 KRW 당)</label>
            <button type="button" onClick={autoFillRate} disabled={rateLoading}
              className="px-6 py-3 rounded-xl text-base font-bold transition-all"
              style={{ background: 'var(--accent)', color: '#0B0E11' }}>
              {rateLoading ? '⏳ 불러오는중...' : '📡 네이버 기준환율'}
            </button>
          </div>
          <input type="number" step="0.0001" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })}
            placeholder="예: 1.85" required className="input" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">최소 금액 (KRW)</label>
            <input type="number" value={form.minAmount} onChange={e => setForm({ ...form, minAmount: e.target.value })}
              placeholder="10,000" required className="input" />
          </div>
          <div>
            <label className="block text-sm text-[var(--fg-muted)] mb-1.5">최대 금액 (KRW)</label>
            <input type="number" value={form.maxAmount} onChange={e => setForm({ ...form, maxAmount: e.target.value })}
              placeholder="50,000,000" required className="input" />
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-sm text-[var(--fg-muted)] mb-1.5">결제 수단</label>
          <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })}
            className="input">
            <option value="BANK_TRANSFER">🏦 계좌이체</option>
            <option value="USDT">₮ USDT (테더)</option>
            <option value="WISE">🌐 Wise</option>
            <option value="KAKAO_PAY">💛 카카오페이</option>
            <option value="TOSS">💳 토스</option>
            <option value="NAVER_PAY">💚 네이버페이</option>
            <option value="SAMSUNG_PAY">💙 삼성페이</option>
            <option value="OTHER">🔧 기타 결제</option>
          </select>
        </div>

        {/* Terms */}
        <div>
          <label className="block text-sm text-[var(--fg-muted)] mb-1.5">거래 조건 (선택)</label>
          <input type="text" value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })}
            placeholder="예: 30분 이내 입금" className="input" />
        </div>

        {user?.kycStatus !== 'VERIFIED' && (
          <div className="p-4 rounded-lg bg-[var(--sell-bg)] text-[var(--sell)] text-sm">
            ⚠️ KYC 인증이 완료된 사용자만 광고를 등록할 수 있습니다.
            <a href="/kyc" className="ml-2 underline">KYC 인증하기 →</a>
          </div>
        )}

        <button type="submit" disabled={loading || user?.kycStatus !== 'VERIFIED'}
          className="btn btn-primary w-full justify-center py-3 h-auto text-base">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-[#0B0E11]/30 border-t-[#0B0E11] rounded-full animate-spin" />
              등록중...
            </span>
          ) : '📢 광고 등록하기'}
        </button>
      </form>
    </div>
  )
}
