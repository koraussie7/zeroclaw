// UAE (Unlimited AI) API utility for OCR and AI features
const UAE_BASE = process.env.UAE_API_URL || 'http://100.116.169.93:8643/v1'
const OCR_MODEL = process.env.UAE_OCR_MODEL || 'qwen3.6-plus'

interface OCRResult {
  success: boolean
  data?: Record<string, any>
  raw?: string
  error?: string
}

// ===== KYC Document OCR =====
export async function ocrDocument(imageBase64: string, docType: string = 'PASSPORT'): Promise<OCRResult> {
  const prompt = `You are a KYC document OCR system. Extract all visible information from this ${docType === 'PASSPORT' ? 'passport' : 'identity card'} image.

Return ONLY a JSON object with these fields (use null for missing):
{
  "fullName": "Full name as shown on document",
  "dateOfBirth": "YYYY-MM-DD",
  "documentNumber": "Document/ID number",
  "nationality": "Nationality",
  "expirationDate": "YYYY-MM-DD or text",
  "gender": "M/F or as shown",
  "address": "Address if visible"
}`

  return callUAE(prompt, imageBase64)
}

// ===== Payment Proof OCR + Verification =====
export interface PaymentProofResult {
  extracted: {
    amount?: number
    currency?: string
    senderName?: string
    recipientName?: string
    bankName?: string
    transactionDate?: string
    transactionId?: string
    memo?: string
  }
  verification: {
    amountMatch: boolean
    senderMatch: boolean
    overallMatch: boolean
    confidence: 'HIGH' | 'MEDIUM' | 'LOW'
    details: string
  }
}

export async function verifyPaymentProof(
  imageBase64: string,
  orderAmount: number,
  buyerName: string,
  currency: string = 'KRW'
): Promise<{ success: boolean; data?: PaymentProofResult; error?: string }> {
  const prompt = `You are a bank transfer receipt OCR and verification system. Analyze this payment screenshot.

ORDER INFO:
- Expected amount: ${orderAmount.toLocaleString()} ${currency}
- Expected sender: ${buyerName}

TASK:
1. Extract all visible information from this bank transfer/payment screenshot
2. Verify if the payment matches the order

Return ONLY a JSON object with this exact structure:
{
  "extracted": {
    "amount": number or null,
    "currency": "KRW" or "USD" or null,
    "senderName": "Sender name" or null,
    "recipientName": "Recipient name" or null,
    "bankName": "Bank name" or null,
    "transactionDate": "Date" or null,
    "transactionId": "Transaction ref" or null,
    "memo": "Any memo/notes" or null
  },
  "verification": {
    "amountMatch": true/false,
    "senderMatch": true/false,
    "overallMatch": true/false,
    "confidence": "HIGH" / "MEDIUM" / "LOW",
    "details": "Brief explanation of verification result"
  }
}`

  try {
    const result = await callUAE(prompt, imageBase64)
    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'OCR failed' }
    }

    const data = result.data as any
    const extracted = data.extracted || {}
    const verification = data.verification || {}

    return {
      success: true,
      data: {
        extracted: {
          amount: extracted.amount ? parseFloat(extracted.amount) : undefined,
          currency: extracted.currency || null,
          senderName: extracted.senderName || null,
          recipientName: extracted.recipientName || null,
          bankName: extracted.bankName || null,
          transactionDate: extracted.transactionDate || null,
          transactionId: extracted.transactionId || null,
          memo: extracted.memo || null
        },
        verification: {
          amountMatch: verification.amountMatch === true,
          senderMatch: verification.senderMatch === true,
          overallMatch: verification.overallMatch === true,
          confidence: verification.confidence || 'LOW',
          details: verification.details || ''
        }
      }
    }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ===== Generic UAE API caller =====
async function callUAE(prompt: string, imageBase64: string): Promise<OCRResult> {
  try {
    const res = await fetch(`${UAE_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.UAE_API_KEY || 'uae-key'}`
      },
      body: JSON.stringify({
        model: OCR_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
            ]
          }
        ],
        max_tokens: 1024,
        temperature: 0.1
      })
    })

    if (!res.ok) {
      const errText = await res.text()
      return { success: false, error: `UAE API error: ${res.status} ${errText}` }
    }

    const data = await res.json()
    const content = data.choices?.[0]?.message?.content || ''

    // Try to parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return { success: true, data: parsed, raw: content }
    }

    return { success: true, raw: content, error: 'Could not parse structured data' }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ===== Utility =====
export function bufferToBase64(buffer: Buffer): string {
  return buffer.toString('base64')
}
