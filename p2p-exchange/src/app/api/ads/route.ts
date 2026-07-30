import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// Public: List active ads
export async function GET() {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { id: true, email: true, username: true, name: true, phone: true, role: true, kycStatus: true, totalTrades: true, completionRate: true }
  })

  const ads = await prisma.ad.findMany({
    where: { status: 'ACTIVE', userId: { not: auth.id } },
    include: {
      user: { select: { id: true, username: true, totalTrades: true, completionRate: true, kycStatus: true } }
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json({ user, ads })
}

// Admin: Delete ad
export async function DELETE(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await req.json()
  if (!id) return NextResponse.json({ error: 'Ad ID required' }, { status: 400 })

  // Delete related records first
  await prisma.chatMessage.deleteMany({ where: { order: { adId: parseInt(id) } } })
  await prisma.review.deleteMany({ where: { order: { adId: parseInt(id) } } })
  await prisma.order.deleteMany({ where: { adId: parseInt(id) } })
  await prisma.ad.delete({ where: { id: parseInt(id) } })

  return NextResponse.json({ message: '✅ 광고 삭제 완료' })
}

// Admin: Toggle ad status
export async function PATCH(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id, action } = await req.json()

  if (action === 'TOGGLE_STATUS') {
    const ad = await prisma.ad.findUnique({ where: { id: parseInt(id) } })
    if (!ad) return NextResponse.json({ error: 'Ad not found' }, { status: 404 })
    const updated = await prisma.ad.update({
      where: { id: parseInt(id) },
      data: { status: ad.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }
    })
    return NextResponse.json(updated)
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}

// Admin: Create ad
export async function POST(req: Request) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!auth.role || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { type, fromCurrency, toCurrency, price, minAmount, maxAmount, paymentMethod, paymentTerms } = body

  const ad = await prisma.ad.create({
    data: {
      userId: auth.id,
      type, fromCurrency, toCurrency,
      price: parseFloat(price),
      minAmount: parseFloat(minAmount),
      maxAmount: parseFloat(maxAmount),
      paymentMethod,
      paymentTerms
    }
  })

  return NextResponse.json(ad)
}
