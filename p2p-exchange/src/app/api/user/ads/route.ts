import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET() {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const ads = await prisma.ad.findMany({
    where: { userId: auth.id },
    include: { _count: { select: { orders: true } } },
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json(ads)
}

export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({ where: { id: auth.id } })
  if (!user || user.kycStatus !== 'VERIFIED') return NextResponse.json({ error: 'KYC verification required to create ads' }, { status: 403 })

  const body = await req.json()
  const { type, fromCurrency, toCurrency, price, minAmount, maxAmount, paymentMethod, paymentTerms } = body

  const ad = await prisma.ad.create({
    data: {
      userId: auth.id,
      type, fromCurrency, toCurrency,
      price: parseFloat(price),
      minAmount: parseFloat(minAmount),
      maxAmount: parseFloat(maxAmount),
      paymentMethod: paymentMethod || 'BANK_TRANSFER',
      paymentTerms
    }
  })

  return NextResponse.json(ad)
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, status } = await req.json()
  const ad = await prisma.ad.findUnique({ where: { id: parseInt(id) } })
  if (!ad || ad.userId !== auth.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const updated = await prisma.ad.update({
    where: { id: ad.id },
    data: { status }
  })
  return NextResponse.json(updated)
}
