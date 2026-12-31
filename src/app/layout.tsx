import type { Metadata } from 'next'
import { Literata, Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google'
import './globals.css'

const sofia = Sofia_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-sofia' })
const tag = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext'], variable: '--font-tag-face' })
const literata = Literata({ subsets: ['latin', 'latin-ext'], variable: '--font-literata' })

export const metadata: Metadata = {
  title: 'Second Bench: a funder report where every number opens its proof',
  description: 'A demo with an invented bike-repair charity. AI reads a messy folder, code adds it up, and the report comes out in English and French.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${sofia.variable} ${tag.variable} ${literata.variable}`}>
      <body>{children}</body>
    </html>
  )
}
