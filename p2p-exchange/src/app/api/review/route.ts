import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/review - Submit a review for completed order
export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { orderId, rating, comment } = await req.json()

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'COMPLETED' && order.status !== 'ADMIN_REFUND' && order.status !== 'ADMIN_RELEASE') {
    return NextResponse.json({ error: '완료된 거래만 리뷰할 수 있습니다' }, { status: 400 })
  }
  if (order.buyerId !== auth.id && order.advertiserId !== auth.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Check existing review
  const existing = await prisma.review.findUnique({ where: { orderId } })
  if (existing) return NextResponse.json({ error: '이미 리뷰를 작성했습니다' }, { status: 400 })

  // Target is the other party
  const targetId = order.buyerId === auth.id ? order.advertiserId : order.buyerId

  const review = await prisma.review.create({
    data: { orderId, reviewerId: auth.id, targetId, rating, comment }
  })

  // Update target user's avg rating
  const allReviews = await prisma.review.findMany({ where: { targetId } })
  const avgRating = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length

  await prisma.user.update({
    where: { id: targetId },
    data: { avgRating, reviewCount: allReviews.length }
  })

  return NextResponse.json(review)
}
