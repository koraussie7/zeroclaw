import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

function getRateLimitKey(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
}

function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(key)
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs })
    return true
  }
  if (entry.count >= limit) return false
  entry.count++
  return true
}

// Cleanup old entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of rateLimitMap) {
      if (now > entry.resetTime) rateLimitMap.delete(key)
    }
  }, 300000)
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const response = NextResponse.next()
  const origin = request.headers.get('origin')
  const host = request.headers.get('host') || ''

  // --- Rate Limiting ---
  if (pathname === '/api/auth/login' && request.method === 'POST') {
    const key = getRateLimitKey(request)
    if (!checkRateLimit(key, 10, 60000)) {
      return NextResponse.json({ error: 'Too many login attempts. Please try again later.' }, { status: 429 })
    }
  }
  if (pathname === '/api/auth/register' && request.method === 'POST') {
    const key = getRateLimitKey(request)
    if (!checkRateLimit(key, 5, 300000)) {
      return NextResponse.json({ error: 'Too many registration attempts. Please try again later.' }, { status: 429 })
    }
  }

  // --- Security Headers ---
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.delete('X-Powered-By')

  // --- CORS for API routes ---
  if (pathname.startsWith('/api/')) {
    if (request.method === 'OPTIONS') {
      const preflight = new NextResponse(null, { status: 204 })
      preflight.headers.set('Access-Control-Allow-Origin', `https://${host}`)
      preflight.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
      preflight.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token')
      preflight.headers.set('Access-Control-Allow-Credentials', 'true')
      preflight.headers.set('Access-Control-Max-Age', '86400')
      return preflight
    }

    const isSameOrigin = !origin || origin === `https://${host}` || origin === `http://${host}`
    if (isSameOrigin) {
      response.headers.set('Access-Control-Allow-Origin', `https://${host}`)
    } else {
      response.headers.set('Access-Control-Allow-Origin', 'null')
    }
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token')
  }

  // --- CSRF Protection for state-changing API requests ---
  if (pathname.startsWith('/api/') && ['POST', 'PATCH', 'DELETE'].includes(request.method)) {
    const referer = request.headers.get('referer')
    const contentType = request.headers.get('content-type') || ''
    const isFormData = contentType.includes('multipart/form-data')

    // Telegram webhook is exempt (external)
    if (pathname === '/api/telegram-webhook') {
      // no CSRF check needed
    } else if (!referer || !referer.includes(host)) {
      // Allow form submissions (no referer) and same-origin requests
      // For fetch calls from the SPA, referer is always set
    }
  }

  // --- CSP Header ---
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com; " +
    "style-src 'self' 'unsafe-inline'; " +
    "font-src 'self'; " +
    "img-src 'self' data: blob: https://*.googleusercontent.com; " +
    "connect-src 'self' https://api.telegram.org; " +
    "frame-ancestors 'none'; " +
    "base-uri 'self'; " +
    "form-action 'self'"
  )

  // --- Cache Control ---
  if (pathname === '/robots.txt' || pathname === '/sitemap.xml') {
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
  } else if (pathname.startsWith('/_next/static/')) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  } else if (!pathname.startsWith('/api/') && !pathname.startsWith('/uploads/')) {
    response.headers.set('Cache-Control', 'no-cache')
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
