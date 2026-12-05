import type { Metadata } from 'next'
import { Caveat } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { ColorProvider } from '@/context/color-context'

const hand = Caveat({ subsets: ['latin'], variable: '--font-hand', display: 'swap' })

export const metadata: Metadata = {
  title: 'Anish Kumar',
  description: 'My personal portfolio'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`antialiased ${hand.variable}`}>
        <noscript>
          <style>{"[data-intro]{display:none}"}</style>
        </noscript>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
        >
          <ColorProvider>
             {children}
          </ColorProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
