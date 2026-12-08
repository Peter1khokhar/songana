import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

// Self-hosted variable fonts — no runtime requests to Google.
const cormorant = localFont({
  variable: '--font-cormorant',
  src: [
    { path: './fonts/cormorant.woff2', weight: '300 700', style: 'normal' },
    { path: './fonts/cormorant-italic.woff2', weight: '300 700', style: 'italic' },
  ],
  display: 'swap',
})

const manrope = localFont({
  variable: '--font-manrope',
  src: [{ path: './fonts/manrope.woff2', weight: '200 800', style: 'normal' }],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Songana — The art of listening',
  description: 'Stream independent artists, build your queue and keep the tracks that move you.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#E0ECDE',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
