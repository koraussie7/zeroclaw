import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { ipfsAddJSON, ipfsAddFile, ipfsPin } from '@/lib/ipfs'

// GET /api/chat?orderId=xxx
export async function GET(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const orderId = parseInt(searchParams.get('orderId') || '0')

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.buyerId !== auth.id && order.advertiserId !== auth.id && auth.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const messages = await prisma.chatMessage.findMany({
    where: { orderId },
    include: { sender: { select: { id: true, username: true, name: true } } },
    orderBy: { createdAt: 'asc' }
  })

  return NextResponse.json(messages)
}

// POST /api/chat (formData: orderId, message, imageFile?)
export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const orderId = parseInt(formData.get('orderId') as string)
  const message = formData.get('message') as string
  const imageFile = formData.get('image') as File | null

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.buyerId !== auth.id && order.advertiserId !== auth.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (!message && !imageFile) return NextResponse.json({ error: 'Message or image required' }, { status: 400 })

  let imageUrl: string | null = null
  if (imageFile && imageFile.size > 0) {
    const { writeFile, mkdir } = await import('fs/promises')
    const { existsSync } = await import('fs')
    const path = await import('path')
    const dir = path.join('/opt/zerop2p/uploads/chat', String(orderId))
    if (!existsSync(dir)) await mkdir(dir, { recursive: true })
    const ext = imageFile.name.split('.').pop() || 'jpg'
    const filename = `${Date.now()}.${ext}`
    const buffer = Buffer.from(await imageFile.arrayBuffer())
    await writeFile(path.join(dir, filename), buffer)
    imageUrl = `/uploads/chat/${orderId}/${filename}`
  }

  // 🗂️ IPFS: Store chat message
  let ipfsCid: string | null = null
  try {
    const msgData = {
      type: 'CHAT_MESSAGE',
      orderId,
      senderId: auth.id,
      senderName: auth.email,
      message: message || (imageFile ? '📎 이미지' : ''),
      msgType: imageUrl ? 'IMAGE' : 'TEXT',
      imageUrl,
      timestamp: new Date().toISOString()
    }
    ipfsCid = await ipfsAddJSON(msgData)
    await ipfsPin(ipfsCid)
    console.log(`[IPFS] Chat msg ${orderId} stored: ${ipfsCid}`)
  } catch (err: any) {
    console.error(`[IPFS] Chat store failed:`, err.message)
  }

  const msg = await prisma.chatMessage.create({
    data: {
      orderId,
      senderId: auth.id,
      message: message || '📎 이미지',
      msgType: imageUrl ? 'IMAGE' : 'TEXT',
      imageUrl,
      ipfsCid
    },
    include: { sender: { select: { id: true, username: true, name: true } } }
  })

  return NextResponse.json(msg)
}
