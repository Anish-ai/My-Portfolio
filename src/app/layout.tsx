import type { Metadata } from 'next'
import { Caveat, Teko } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { ColorProvider } from '@/context/color-context'
import { GameModeProvider, gameModeBootScript } from '@/context/game-mode'

const hand = Caveat({ subsets: ['latin'], variable: '--font-hand', display: 'swap' })
// Condensed display face for gaming mode headings
const game = Teko({ subsets: ['latin'], variable: '--font-game', display: 'swap' })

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: gameModeBootScript }} />
      </head>
      <body className={`antialiased ${hand.variable} ${game.variable}`}>
        <noscript>
          <style>{"[data-intro]{display:none}"}</style>
        </noscript>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
        >
          <ColorProvider>
            <GameModeProvider>{children}</GameModeProvider>
          </ColorProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
