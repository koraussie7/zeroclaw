import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const order = await prisma.order.findUnique({ where: { id: parseInt(id) } })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  // Only involved parties can update
  if (order.buyerId !== auth.id && order.advertiserId !== auth.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { status } = body

  if (status === 'CONFIRMED' && order.status === 'PENDING') {
    // Buyer confirms they've paid
    if (order.buyerId !== auth.id) return NextResponse.json({ error: 'Only buyer can confirm payment' }, { status: 403 })
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'CONFIRMED', paidProof: body.paidProof }
    })
    return NextResponse.json(updated)
  }

  if (status === 'COMPLETED' && order.status === 'CONFIRMED') {
    // Seller confirms receipt
    if (order.advertiserId !== auth.id) return NextResponse.json({ error: 'Only seller can complete' }, { status: 403 })
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED' }
    })
    // Update user trade stats
    await prisma.user.update({ where: { id: order.advertiserId }, data: { totalTrades: { increment: 1 } } })
    await prisma.user.update({ where: { id: order.buyerId }, data: { totalTrades: { increment: 1 } } })
    return NextResponse.json(updated)
  }

  if (status === 'CANCELLED') {
    if (order.buyerId !== auth.id && order.advertiserId !== auth.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED', cancelReason: body.reason }
    })
    return NextResponse.json(updated)
  }

  return NextResponse.json({ error: 'Invalid status transition' }, { status: 400 })
}
