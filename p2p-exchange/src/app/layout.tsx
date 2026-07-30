import type { Metadata } from 'next'
import ClientLayout from './client-layout'

export const metadataBase = new URL('https://fx.kbizhub.com')

export const metadata: Metadata = {
  title: {
    default: 'ZeroP2P - P2P KRW Exchange',
    template: '%s | ZeroP2P',
  },
  description: 'ZeroP2P에서 미얀마 짯(MMK), 베트남 동(VND), 태국 밧(THB)을 한국 원화(KRW)로 안전하게 거래하세요. KYC 인증, 에스크로 보호, IPFS 블록체인 기록.',
  keywords: ['P2P 거래', 'KRW', 'MMK', 'VND', 'THB', '미얀마 짯', '베트남 동', '태국 밧', '환전', 'P2P exchange'],
  authors: [{ name: 'ZeroP2P' }],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: 'https://fx.kbizhub.com',
    siteName: 'ZeroP2P',
    title: 'ZeroP2P - P2P KRW Exchange',
    description: '미얀마 짯(MMK), 베트남 동(VND), 태국 밧(THB)을 한국 원화(KRW)로 안전하게 거래하세요.',
    images: [{ url: 'https://fx.kbizhub.com/og-image.png', width: 1200, height: 630, alt: 'ZeroP2P' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ZeroP2P - P2P KRW Exchange',
    description: '미얀마 짯, 베트남 동, 태국 밧을 한국 원화로 안전하게 거래하세요.',
    images: ['https://fx.kbizhub.com/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://fx.kbizhub.com',
  },
  verification: {},
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="256x256" />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
        <noscript>
          <div style={{padding:'20px',textAlign:'center',background:'#0b0e11',color:'#e8edf5',fontFamily:'system-ui'}}>
            ZeroP2P를 사용하려면 JavaScript를 활성화해주세요.
          </div>
        </noscript>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  )
}
