import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// Admin: Get all KYC docs
export async function GET() {
  const auth = await getAuthUser()
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const docs = await prisma.kycDocument.findMany({
    where: { status: 'PENDING' },
    include: { user: { select: { id: true, username: true, email: true, name: true } } },
    orderBy: { createdAt: 'asc' }
  })
  return NextResponse.json(docs)
}

export async function PATCH(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { docId, status, rejectReason } = await req.json()
  const doc = await prisma.kycDocument.update({
    where: { id: docId },
    data: { status }
  })

  await prisma.user.update({
    where: { id: doc.userId },
    data: { kycStatus: status === 'VERIFIED' ? 'VERIFIED' : 'REJECTED', kycRejectReason: rejectReason }
  })

  return NextResponse.json(doc)
}
