import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { ocrDocument } from '@/lib/uae'
import { readFile } from 'fs/promises'
import { sendAdminMessage, kycNotification } from '@/lib/telegram'
import path from 'path'

export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const docType = formData.get('docType') as string
  const docNumber = formData.get('docNumber') as string

  // Check existing pending doc
  const existing = await prisma.kycDocument.findFirst({
    where: { userId: auth.id, status: 'PENDING' }
  })
  if (existing) return NextResponse.json({ error: 'KYC already pending' }, { status: 400 })

  const frontFile = formData.get('frontImage') as File
  const backFile = formData.get('backImage') as File
  const selfieFile = formData.get('selfieImage') as File

  let frontPath: string | null = null
  let backPath: string | null = null
  let selfiePath: string | null = null
  let ocrData: any = null

  // Upload files via internal upload API
  if (frontFile && frontFile.size > 0) {
    const upRes = await uploadFile(frontFile, 'kyc', auth.id)
    frontPath = upRes.url
    // Run OCR on front image
    const imgBuffer = Buffer.from(await frontFile.arrayBuffer())
    const base64 = imgBuffer.toString('base64')
    const ocrResult = await ocrDocument(base64, docType)
    if (ocrResult.success && ocrResult.data) {
      ocrData = ocrResult.data
    }
  }

  if (backFile && backFile.size > 0) {
    const upRes = await uploadFile(backFile, 'kyc', auth.id)
    backPath = upRes.url
  }

  if (selfieFile && selfieFile.size > 0) {
    const upRes = await uploadFile(selfieFile, 'kyc', auth.id)
    selfiePath = upRes.url
  }

  const doc = await prisma.kycDocument.create({
    data: {
      userId: auth.id,
      docType,
      docNumber: ocrData?.documentNumber || docNumber,
      frontPath,
      backPath,
      selfiePath,
      ocrData: ocrData ? JSON.stringify(ocrData) : null,
      status: 'PENDING'
    }
  })

  // Update user KYC status
  await prisma.user.update({
    where: { id: auth.id },
    data: { kycStatus: 'PENDING', kycData: ocrData ? JSON.stringify(ocrData) : undefined }
  })

  // 🔔 Telegram: 새 KYC 신청 알림
  sendAdminMessage(kycNotification({
    userId: auth.id,
    userName: auth.email,
    userEmail: auth.email,
    docType
  }))

  return NextResponse.json({
    doc,
    ocr: ocrData || null,
    message: ocrData ? 'OCR 자동 인식 완료! 문서 정보가 추출되었습니다.' : '서류가 제출되었습니다. 관리자 검토 후 승인됩니다.'
  })
}

export async function GET() {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const docs = await prisma.kycDocument.findMany({
    where: { userId: auth.id },
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json(docs)
}

// Internal: upload file to /opt/zerop2p/uploads
async function uploadFile(file: File, category: string, userId: number) {
  const { writeFile, mkdir } = await import('fs/promises')
  const { existsSync } = await import('fs')
  const path = await import('path')

  const dir = path.join('/opt/zerop2p/uploads', category, String(userId))
  if (!existsSync(dir)) await mkdir(dir, { recursive: true })

  const ext = file.name.split('.').pop() || 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filepath = path.join(dir, filename)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filepath, buffer)

  return { url: `/uploads/${category}/${userId}/${filename}`, path: filepath }
}
