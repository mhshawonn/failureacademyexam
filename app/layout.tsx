import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Noto_Sans_Bengali } from 'next/font/google'
import 'katex/dist/katex.min.css'
import './globals.css'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' })
// Not preloaded: unicode-range fetches it only on pages that actually contain Bengali text.
const bengali = Noto_Sans_Bengali({ subsets: ['bengali'], variable: '--font-bengali', display: 'swap', preload: false })

export const metadata: Metadata = {
  title: 'Exam Arena | Failure Academy',
  description: 'Timed MCQ practice exams for BUP and Varsity admission, SSC and HSC, with instant scoring, negative marking and full answer review.',
  applicationName: 'Exam Arena',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: { url: '/apple-icon.png', sizes: '180x180' },
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0d1324',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark bg-background ${manrope.variable} ${bengali.variable}`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
