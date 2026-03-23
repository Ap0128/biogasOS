import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'BiogasOS — Distribution Management',
    template: '%s | BiogasOS',
  },
  description: 'Unified biogas production, distribution, and consumer management platform for Maharashtra.',
  keywords: ['biogas', 'distribution', 'management', 'Maharashtra', 'MNRE'],
  authors: [{ name: 'BiogasOS' }],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1B5E3B',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  )
}
