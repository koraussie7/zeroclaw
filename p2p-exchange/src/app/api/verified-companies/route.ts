import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Return KYC-verified users with trade stats
export async function GET() {
  const users = await prisma.user.findMany({
    where: { kycStatus: 'VERIFIED' },
    select: {
      id: true,
      name: true,
      username: true,
      totalTrades: true,
      completionRate: true,
      avgRating: true,
      createdAt: true,
      _count: { select: { ads: true } }
    },
    orderBy: [{ totalTrades: 'desc' }, { avgRating: 'desc' }]
  })

  return NextResponse.json(users)
}
