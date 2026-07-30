import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { writeFile, mkdir, readFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { verifyPaymentProof, bufferToBase64 } from '@/lib/uae'
import { ipfsAddJSON, ipfsAddFile, ipfsPin, ipfsChainAppend } from '@/lib/ipfs'
import { sendAdminMessage, orderNotification } from '@/lib/telegram'

// Escrow lifecycle:
// Order PENDING → buyer uploads proof + marks paid → PROOF_UPLOADED
//   → seller confirms → COMPLETED (auto-release escrow)
//   → 24h timeout → auto DISPUTE
//   → buyer/seller raise dispute → DISPUTE
// DISPUTE → admin reviews → ADMIN_REFUND or ADMIN_RELEASE

const ESCROW_TIMEOUT_HOURS = 24

// Helper: generate unique escrow code
function generateEscrowCode(orderId: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return `ZP-${code}-${orderId}`
}

// Helper: upload file
async function saveFile(file: File | null, category: string, userId: number): Promise<string | null> {
  if (!file || file.size === 0) return null
  const dir = path.join('/opt/zerop2p/uploads', category, String(userId))
  if (!existsSync(dir)) await mkdir(dir, { recursive: true })
  const ext = file.name.split('.').pop() || 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(path.join(dir, filename), buffer)
  return `/uploads/${category}/${userId}/${filename}`
}

// GET: List orders for current user
export async function GET() {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orders = await prisma.order.findMany({
    where: { OR: [{ buyerId: auth.id }, { advertiserId: auth.id }] },
    include: {
      ad: { select: { type: true, fromCurrency: true, toCurrency: true } },
      buyer: { select: { id: true, username: true, name: true, kycLevel: true, avgRating: true, totalTrades: true } },
      advertiser: { select: { id: true, username: true, name: true, kycLevel: true, avgRating: true, totalTrades: true } },
      messages: { orderBy: { createdAt: 'asc' }, take: 1 },
      review: true
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(orders)
}

// POST: Create new order from an ad
export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({ where: { id: auth.id } })
  if (!user || user.kycStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'KYC 인증이 필요합니다' }, { status: 403 })
  }

  const { adId, amount } = await req.json()
  const ad = await prisma.ad.findUnique({
    where: { id: parseInt(adId) },
    include: { user: true }
  })

  if (!ad || ad.status !== 'ACTIVE') return NextResponse.json({ error: '해당 광고를 찾을 수 없습니다' }, { status: 400 })
  if (ad.userId === auth.id) return NextResponse.json({ error: '자신의 광고로 거래할 수 없습니다' }, { status: 400 })
  if (amount < ad.minAmount || amount > ad.maxAmount) {
    return NextResponse.json({ error: `금액은 ${ad.minAmount.toLocaleString()}~${ad.maxAmount.toLocaleString()} KRW 사이여야 합니다` }, { status: 400 })
  }

  // Check seller's trade limit
  if (amount > ad.user.maxTradeAmount) {
    return NextResponse.json({ error: `판매자의 1회 최대 거래액은 ${ad.user.maxTradeAmount.toLocaleString()} KRW입니다` }, { status: 400 })
  }

  // Check buyer's daily limit
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayOrders = await prisma.order.findMany({
    where: { buyerId: auth.id, createdAt: { gte: todayStart }, status: { not: 'CANCELLED' } }
  })
  const todayTotal = todayOrders.reduce((sum, o) => sum + o.amount, 0)
  if (todayTotal + amount > user.dailyTradeLimit) {
    return NextResponse.json({ error: `일일 거래 한도(${user.dailyTradeLimit.toLocaleString()} KRW)를 초과했습니다` }, { status: 400 })
  }

  const total = amount * ad.price

  // Create order with escrow code + auto-expiry
  const order = await prisma.order.create({
    data: {
      adId: ad.id,
      advertiserId: ad.userId,
      buyerId: auth.id,
      amount,
      rate: ad.price,
      total,
      escrowId: generateEscrowCode(0), // temporary, will update with real ID
      expiredAt: new Date(Date.now() + ESCROW_TIMEOUT_HOURS * 60 * 60 * 1000)
    }
  })

  // Update escrow code with real order ID
  const escrowId = generateEscrowCode(order.id)
  await prisma.order.update({
    where: { id: order.id },
    data: { escrowId }
  })

  // 🔔 Telegram: Notify admin of new order
  sendAdminMessage(orderNotification('NEW_ORDER', {
    id: order.id,
    escrowId,
    amount,
    currency: ad.toCurrency,
    buyerName: user.name || user.username,
    sellerName: ad.user.name || ad.user.username
  })).then(sent => console.log(`[Telegram] New order notif: ${sent}`))

  // 🗂️ IPFS: Store order data for tamper-proof record
  let ipfsCid: string | null = null
  try {
    const orderData = {
      type: 'ORDER_CREATED',
      orderId: order.id,
      escrowCode: escrowId,
      adId: ad.id,
      adType: ad.type,
      fromCurrency: ad.fromCurrency,
      toCurrency: ad.toCurrency,
      amount,
      rate: ad.price,
      total,
      buyerId: auth.id,
      sellerId: ad.userId,
      buyerName: user.name || user.username,
      sellerName: ad.user.name || ad.user.username,
      createdAt: new Date().toISOString(),
      platformVersion: 'ZeroP2P-IPFS-1'
    }
    ipfsCid = await ipfsAddJSON(orderData)
    console.log(`[IPFS] Order ${order.id} stored: ${ipfsCid}`)
  } catch (err: any) {
    console.error(`[IPFS] Failed to store order ${order.id}:`, err.message)
  }

  // Update order with IPFS CID
  if (ipfsCid) {
    await prisma.order.update({
      where: { id: order.id },
      data: { ipfsCid, ipfsChain: JSON.stringify([ipfsCid]) }
    })
  }

  // Create system message
  await prisma.chatMessage.create({
    data: {
      orderId: order.id,
      senderId: auth.id,
      message: `📦 주문이 생성되었습니다. 에스크로 코드: ${escrowId}${ipfsCid ? ` 🔗 IPFS: ${ipfsCid.slice(0, 12)}...` : ''}`,
      msgType: 'SYSTEM'
    }
  })

  const finalOrder = await prisma.order.findUnique({
    where: { id: order.id },
    include: {
      ad: { select: { type: true, toCurrency: true } },
      buyer: { select: { id: true, username: true, name: true, kycLevel: true } },
      advertiser: { select: { id: true, username: true, name: true, kycLevel: true } }
    }
  })

  return NextResponse.json(finalOrder)
}

// PATCH: Update order status (proof upload, confirm, dispute, cancel)
export async function PATCH(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const orderId = parseInt(formData.get('orderId') as string)
  const action = formData.get('action') as string

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { ad: true, buyer: true, advertiser: true }
  })
  if (!order) return NextResponse.json({ error: '주문을 찾을 수 없습니다' }, { status: 404 })

  // Validate parties
  const isBuyer = order.buyerId === auth.id
  const isSeller = order.advertiserId === auth.id
  const isAdmin = auth.role === 'ADMIN'
  if (!isBuyer && !isSeller && !isAdmin) {
    return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 })
  }

  // Helper to append IPFS chain record
  const safeOrder = order! // non-null after the guard above
  const safeAuth = auth! // non-null after the guard above
  async function ipfsAppend(actionName: string, extra: Record<string, any> = {}) {
    try {
      const prevChain = safeOrder.ipfsChain ? JSON.parse(safeOrder.ipfsChain) : []
      const prevCid = prevChain.length > 0 ? prevChain[prevChain.length - 1] : null
      const { cid } = await ipfsChainAppend(actionName, {
        orderId,
        escrowCode: safeOrder.escrowId,
        status: safeOrder.status,
        newStatus: actionName,
        actor: safeAuth.email,
        ...extra
      }, prevCid)
      const newChain = [...prevChain, cid]
      await prisma.order.update({ where: { id: orderId }, data: { ipfsChain: JSON.stringify(newChain) } })
      return cid
    } catch (err: any) {
      console.error(`[IPFS] chain append failed:`, err.message)
      return null
    }
  }

  switch (action) {
    case 'UPLOAD_PROOF': {
      if (!isBuyer) return NextResponse.json({ error: '구매자만 증빙을 업로드할 수 있습니다' }, { status: 403 })
      if (order.status !== 'PENDING') return NextResponse.json({ error: '현재 상태에서 증빙을 업로드할 수 없습니다' }, { status: 400 })

      const proofFile = formData.get('proofImage') as File
      const proofPath = await saveFile(proofFile, 'proofs', auth.id)

      // 🤖 UAE AI OCR 자동 검증
      let ocrResult = null
      let systemMsg = '💳 구매자가 입금 증빙을 업로드했습니다.'
      let ocrCid = null
      try {
        const imgBuffer = Buffer.from(await proofFile.arrayBuffer())
        const base64 = bufferToBase64(imgBuffer)
        ocrResult = await verifyPaymentProof(base64, order.amount, order.buyer.name || order.buyer.username)

        // 🗂️ IPFS: Store proof image
        try { ocrCid = await ipfsAddFile(imgBuffer); await ipfsPin(ocrCid); console.log(`[IPFS] Proof img: ${ocrCid}`) } catch {}

        if (ocrResult.success && ocrResult.data) {
          const v = ocrResult.data.verification
          const ext = ocrResult.data.extracted
          if (v.overallMatch && v.confidence === 'HIGH') {
            systemMsg = `🤖 UAE AI OCR: ✅ 증빙 확인 완료! 금액 ${ext.amount?.toLocaleString()}원, 송금인 ${ext.senderName} — 높은 신뢰도로 일치`
          } else if (v.overallMatch) {
            systemMsg = `🤖 UAE AI OCR: ⚠️ 부분 일치 (${v.confidence}). 금액 ${ext.amount?.toLocaleString() || '?'}원, ${v.details}`
          } else {
            systemMsg = `🤖 UAE AI OCR: ❌ 불일치 감지! ${v.details || '금액 또는 송금인 정보가 다릅니다'}`
          }
        } else {
          systemMsg = '💳 구매자가 입금 증빙을 업로드했습니다. (OCR 분석 실패)'
        }
      } catch (err: any) {
        systemMsg = '💳 구매자가 입금 증빙을 업로드했습니다.'
      }

      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'PROOF_UPLOADED',
          paidProof: proofPath,
          paidProofData: ocrResult ? JSON.stringify(ocrResult.data) : null
        }
      })

      await prisma.chatMessage.create({
        data: {
          orderId, senderId: auth.id,
          message: systemMsg,
          msgType: 'SYSTEM'
        }
      })

      // 🔔 Telegram: 증빙 업로드 알림
      sendAdminMessage(orderNotification('PROOF_UPLOADED', {
        id: orderId,
        escrowId: safeOrder.escrowId || '',
        amount: safeOrder.amount,
        currency: safeOrder.ad.toCurrency,
        buyerName: safeOrder.buyer.name || safeOrder.buyer.username,
        sellerName: safeOrder.advertiser.name || safeOrder.advertiser.username
      }))

      // 🗂️ IPFS
      await ipfsAppend('PROOF_UPLOADED', { ocrCid, ocrVerified: ocrResult?.success })
      break
    }

    case 'CONFIRM_PAID': {
      if (!isBuyer) return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 })
      if (order.status !== 'PENDING') return NextResponse.json({ error: '잘못된 상태입니다' }, { status: 400 })

      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'PROOF_UPLOADED' }
      })

      await prisma.chatMessage.create({
        data: {
          orderId, senderId: auth.id,
          message: '💰 구매자가 입금 완료했다고 표시했습니다. 판매자님, 입금 확인 후 거래를 완료해주세요.',
          msgType: 'SYSTEM'
        }
      })

      await ipfsAppend('CONFIRM_PAID')
      break
    }

    case 'COMPLETE': {
      if (!isSeller) return NextResponse.json({ error: '판매자만 거래를 완료할 수 있습니다' }, { status: 403 })
      if (order.status !== 'PROOF_UPLOADED') return NextResponse.json({ error: '입금 증빙이 아직 업로드되지 않았습니다' }, { status: 400 })

      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'COMPLETED', releasedAt: new Date() }
      })

      // Update buyer stats
      const buyer = await prisma.user.update({
        where: { id: order.buyerId },
        data: { totalTrades: { increment: 1 }, completedTrades: { increment: 1 } }
      })
      // Update seller stats + completion rate
      const seller = await prisma.user.update({
        where: { id: order.advertiserId },
        data: { totalTrades: { increment: 1 }, completedTrades: { increment: 1 } }
      })
      // Recalculate completion rates
      await prisma.user.update({
        where: { id: order.buyerId },
        data: { completionRate: buyer.totalTrades > 0 ? Math.round((buyer.completedTrades / buyer.totalTrades) * 100) : 100 }
      })
      await prisma.user.update({
        where: { id: order.advertiserId },
        data: { completionRate: seller.totalTrades > 0 ? Math.round((seller.completedTrades / seller.totalTrades) * 100) : 100 }
      })

      await prisma.chatMessage.create({
        data: { orderId, senderId: auth.id, message: '✅ 거래가 완료되었습니다! 감사합니다.', msgType: 'SYSTEM' }
      })

      // 🔔 Telegram: 거래 완료 알림
      sendAdminMessage(orderNotification('COMPLETED', {
        id: orderId,
        escrowId: safeOrder.escrowId || '',
        amount: safeOrder.amount,
        currency: safeOrder.ad.toCurrency,
        buyerName: safeOrder.buyer.name || safeOrder.buyer.username,
        sellerName: safeOrder.advertiser.name || safeOrder.advertiser.username
      }))

      await ipfsAppend('COMPLETED', { releasedAt: new Date().toISOString() })
      break
    }

    case 'CANCEL': {
      if (order.status !== 'PENDING') return NextResponse.json({ error: '진행 중인 거래는 취소할 수 없습니다. 분쟁을 제기해주세요.' }, { status: 400 })
      const reason = formData.get('reason') as string
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED', cancelReason: reason }
      })
      await ipfsAppend('CANCELLED', { reason })
      break
    }

    case 'DISPUTE': {
      if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
        return NextResponse.json({ error: '이미 종료된 거래입니다' }, { status: 400 })
      }
      const reason = formData.get('reason') as string
      if (!reason) return NextResponse.json({ error: '분쟁 사유를 입력해주세요' }, { status: 400 })

      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'DISPUTE',
          disputeReason: reason,
          disputeData: JSON.stringify({ raisedBy: auth.id, raisedByEmail: auth.email, reason })
        }
      })

      await prisma.chatMessage.create({
        data: {
          orderId, senderId: auth.id,
          message: `⚠️ 분쟁이 제기되었습니다: ${reason}. 관리자가 검토 중입니다.`,
          msgType: 'SYSTEM'
        }
      })

      // 🔔 Telegram: 분쟁 제기 알림
      sendAdminMessage(orderNotification('DISPUTE', {
        id: orderId,
        escrowId: safeOrder.escrowId || '',
        amount: safeOrder.amount,
        currency: safeOrder.ad.toCurrency,
        buyerName: safeOrder.buyer.name || safeOrder.buyer.username,
        sellerName: safeOrder.advertiser.name || safeOrder.advertiser.username,
        reason
      }))

      await ipfsAppend('DISPUTE', { reason })
      break
    }

    case 'DELETE_ORDER': {
      if (!isAdmin) return NextResponse.json({ error: '관리자만 삭제할 수 있습니다' }, { status: 403 })
      
      // Delete related records first
      await prisma.chatMessage.deleteMany({ where: { orderId } })
      await prisma.review.deleteMany({ where: { orderId } })
      await prisma.order.delete({ where: { id: orderId } })
      
      await ipfsAppend('DELETE_ORDER', { deletedBy: auth.email })
      
      return NextResponse.json({ message: `✅ 주문 #${orderId} 삭제 완료` })
    }

    case 'ADMIN_RESOLVE': {
      if (!isAdmin) return NextResponse.json({ error: '관리자만 분쟁을 해결할 수 있습니다' }, { status: 403 })
      if (order.status !== 'DISPUTE') return NextResponse.json({ error: '분쟁 상태가 아닙니다' }, { status: 400 })

      const winner = formData.get('winner') as string
      const note = formData.get('note') as string

      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: winner === 'BUYER' ? 'ADMIN_REFUND' : 'ADMIN_RELEASE',
          disputeWinner: winner,
          releasedAt: new Date(),
          disputeData: JSON.stringify({
            ...JSON.parse(order.disputeData || '{}'),
            resolvedBy: auth.id,
            resolvedByName: auth.email,
            resolution: note
          })
        }
      })

      await prisma.user.update({
        where: { id: winner === 'BUYER' ? order.buyerId : order.advertiserId },
        data: { completedTrades: { increment: 1 } }
      })

      await prisma.chatMessage.create({
        data: {
          orderId, senderId: auth.id,
          message: `⚖️ 관리자 판결: ${winner === 'BUYER' ? '구매자' : '판매자'} 승리. ${note || ''}`,
          msgType: 'SYSTEM'
        }
      })

      await ipfsAppend('ADMIN_RESOLVE', { winner, resolution: note })
      break
    }

    default:
      return NextResponse.json({ error: '알 수 없는 액션입니다' }, { status: 400 })
  }

  const updated = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      ad: { select: { type: true, toCurrency: true } },
      buyer: { select: { id: true, username: true, name: true, kycLevel: true } },
      advertiser: { select: { id: true, username: true, name: true, kycLevel: true } }
    }
  })

  return NextResponse.json(updated)
}
