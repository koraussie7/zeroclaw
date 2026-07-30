import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { getAuthUser } from '@/lib/auth'

const UPLOAD_DIR = '/opt/zerop2p/uploads'

export async function POST(req: NextRequest) {
  const auth = await getAuthUser()
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File
  const category = (formData.get('category') as string) || 'kyc'

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: 'Only JPEG/PNG/WEBP images allowed' }, { status: 400 })
  }

  // Max 10MB
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 })
  }

  const dir = path.join(UPLOAD_DIR, category, String(auth.id))
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true })
  }

  const ext = file.name.split('.').pop() || 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filepath = path.join(dir, filename)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filepath, buffer)

  // Public URL
  const publicUrl = `/uploads/${category}/${auth.id}/${filename}`

  return NextResponse.json({
    url: publicUrl,
    path: filepath,
    name: file.name,
    size: file.size,
    type: file.type
  })
}
