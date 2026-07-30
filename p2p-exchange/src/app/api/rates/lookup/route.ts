import { NextRequest, NextResponse } from 'next/server'

// Fetch current exchange rates from local API
async function getRates() {
  const res = await fetch('http://127.0.0.1:18999/rates', { cache: 'no-store' })
  if (!res.ok) throw new Error('Rate API unavailable')
  return res.json()
}

// Map currency to the rate key in the API response
const RATE_KEYS: Record<string, string> = {
  KRW: 'KRW',
  USD: 'USD',
  MMK: 'MMK',
  VND: 'VND',
  THB: 'THB',
  JPY: 'JPY',
  CNY: 'CNY',
  EUR: 'EUR',
  GBP: 'GBP',
  SGD: 'SGD',
  AUD: 'AUD',
  TWD: 'TWD',
  USDT: 'USDT'
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from') || 'KRW'
    const to = searchParams.get('to') || 'MMK'

    const data = await getRates()
    const rates = data.rates

    // Get KRW per unit of each currency
    const fromRate = from === 'KRW' ? 1 : rates[from]?.rate
    const toRate = to === 'KRW' ? 1 : rates[to]?.rate

    if (!fromRate || !toRate) {
      return NextResponse.json({ error: 'Currency not found' }, { status: 404 })
    }

    // Calculate: 1 fromCurrency = X toCurrency
    // If from is KRW: 1 KRW = toRate_in_KRW/fromRate_in_KRW of toCurrency
    // But wait - rates are in KRW per unit. So 1 USD = 1464.35 KRW
    // 1 KRW = 1/1464.35 = 0.000683 USD
    // 1 KRW = toRate/fromRate of toCurrency? No...
    
    // Rates are: value in KRW for 1 unit
    // 1 USD = 1464.35 KRW, so 1 KRW = 1/1464.35 USD
    // 1 MMK(100) = 33.28 KRW, so 100 MMK = 33.28 KRW, 1 MMK = 0.3328 KRW
    
    // For the form field "1 KRW 당":
    // If from=KRW, to=MMK: how much MMK for 1 KRW?
    // 1 KRW = rate[MMK] ??? No, rate[MMK] says how much KRW for 100 MMK
    // So 100 MMK = rate[MMK] KRW, meaning 1 MMK = rate[MMK]/100 KRW
    // Therefore 1 KRW = 100/rate[MMK] MMK? No...
    
    // Let me think again. The API returns:
    // USD: rate = 1464.35 → 1 USD = 1464.35 KRW
    // MMK: rate = 33.28, label = "MMK(100)" → 100 MMK = 33.28 KRW
    // VND: rate = 0.0556 → 1 VND = 0.0556 KRW
    // THB: rate = 43.3 → 1 THB = 43.3 KRW
    
    // So to convert KRW → toCurrency:
    // If to=MMK: 1 KRW = 100/33.28 = 3.005 MMK
    // If to=VND: 1 KRW = 1/0.0556 = 17.99 VND
    // If to=THB: 1 KRW = 1/43.3 = 0.0231 THB
    // If to=USD: 1 KRW = 1/1464.35 = 0.000683 USD

    // Handle special units (MMK is per 100)
    const fromUnit = rates[from]?.label?.includes('(100)') ? 100 : 1
    const toUnit = rates[to]?.label?.includes('(100)') ? 100 : 1
    
    // fromCurrency amount that equals 1 KRW
    // rate[from] = how many KRW for fromUnit of fromCurrency
    // So 1 fromCurrency = rate[from]/fromUnit KRW
    // 1 KRW = fromUnit/rate[from] of fromCurrency
    // But wait, the ad form says "1 KRW 당" - meaning how much of toCurrency for 1 KRW
    
    // For KRW → MMK:
    // 100 MMK = 33.28 KRW → 1 KRW = 100/33.28 = 3.005 MMK
    const krwPerToUnit = toRate / toUnit  // KRW per 1 unit of toCurrency
    const rate = krwPerToUnit > 0 ? 1 / krwPerToUnit : 0  // toCurrency per 1 KRW

    return NextResponse.json({
      from,
      to,
      rate: Math.round(rate * 100000) / 100000,
      krw_per_unit: Math.round(krwPerToUnit * 4) / 4,
      timestamp: data.updated,
      note: `${data.mmk_source}`
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
