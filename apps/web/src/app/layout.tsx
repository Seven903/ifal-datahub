import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Toaster } from 'sonner'
import { SWRProvider } from '@/components/providers/SWRProvider'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: { default: 'IFAL DataHub', template: '%s · IFAL DataHub' },
  description: 'Plataforma de coleta e visualização de dados públicos em tempo real para Maceió e Alagoas.',
  keywords: ['dados públicos', 'Maceió', 'Alagoas', 'IFAL', 'clima', 'trânsito', 'qualidade do ar'],
  authors: [{ name: 'IFAL DataHub Team' }],
  robots: 'noindex, nofollow',
  icons: { icon: '/favicon.svg' },
}

export const viewport: Viewport = {
  themeColor: '#0A0A0F',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable} dark`} suppressHydrationWarning>
      <body className="font-sans antialiased bg-surface-base text-primary">
        <SWRProvider>
          {children}
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'var(--surface-card)',
                border: '1px solid var(--surface-border)',
                color: 'var(--text-primary)',
                fontSize: '13px',
              },
            }}
          />
        </SWRProvider>
      </body>
    </html>
  )
}
