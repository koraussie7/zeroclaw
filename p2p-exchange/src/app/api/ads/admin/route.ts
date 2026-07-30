import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// Admin: List all ads
export async function GET() {
  const auth = await getAuthUser()
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const ads = await prisma.ad.findMany({
    include: {
      user: { select: { id: true, username: true, name: true } },
      _count: { select: { orders: true } }
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(ads)
}
