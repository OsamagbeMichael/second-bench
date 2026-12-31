import type { Topic } from '@/lib/types'

type Shape = { d: string; c: 'steel' | 'grip' | 'dark'; line?: number }
const box = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0z`

/** One bench tool for each number in the report. Drawn on an 80 x 200 board. */
const shapes: Partial<Record<Topic, Shape[]>> = {
  repaired: [ // wrench
    { d: 'M24 6V28L33 37H47L56 28V6C70 14 75 33 66 47C62 54 56 58 50 60V84H30V60C24 58 18 54 14 47C5 33 10 14 24 6Z', c: 'steel' },
    { d: `${ring(40, 176, 20)}${ring(40, 176, 10)}M33 140H47V160H33Z`, c: 'steel' }, { d: box(28, 76, 24, 76, 10), c: 'grip' },
  ],
  given: [ // floor pump
    { d: 'M54 160C78 152 76 104 62 88', c: 'dark', line: 5 }, { d: box(36, 14, 8, 60, 2), c: 'steel' }, { d: box(12, 6, 56, 14, 7), c: 'grip' }, { d: box(28, 66, 24, 108, 4), c: 'steel' }, { d: box(25, 62, 30, 13, 4), c: 'dark' }, { d: box(12, 172, 56, 14, 5), c: 'grip' },
  ],
  teens: [ // hex key
    { d: 'M18 16H48Q60 16 60 30V188', c: 'steel', line: 11 }, { d: box(50, 74, 20, 78, 9), c: 'grip' },
  ],
  sessions: [ // parts brush
    { d: 'M34 12Q34 6 40 6T46 12L52 92Q53 108 56 112H24Q27 108 28 92Z', c: 'grip' }, { d: box(22, 108, 36, 24, 3), c: 'steel' }, { d: 'M22 132H58L63 186L55 192L48 187L40 193L32 187L25 192L17 186Z', c: 'dark' },
  ],
  finished: [ // screwdriver
    { d: box(35, 84, 10, 92, 1), c: 'steel' }, { d: 'M35 172H45L48 194H32Z', c: 'steel' }, { d: box(23, 6, 34, 82, 14), c: 'grip' }, { d: `${box(31, 20, 4, 50, 2)}${box(45, 20, 4, 50, 2)}`, c: 'dark' },
  ],
  volunteers: [ // mallet
    { d: box(32, 46, 16, 146, 7), c: 'grip' }, { d: box(6, 8, 68, 48, 9), c: 'dark' }, { d: box(28, 5, 24, 54, 3), c: 'steel' },
  ],
  hours: [ // pliers
    { d: 'M37 84C16 108 18 152 25 188', c: 'grip', line: 14 }, { d: 'M43 84C64 108 62 152 55 188', c: 'grip', line: 14 }, { d: 'M35 6C22 24 20 54 28 78L40 90L52 78C60 54 58 24 45 6L42 9V50H38V9Z', c: 'steel' }, { d: ring(40, 74, 8), c: 'dark' },
  ],
  spent: [ // hacksaw
    { d: 'M58 140V22Q58 11 47 11H22', c: 'steel', line: 9 }, { d: 'M25 6V140', c: 'dark', line: 5 }, { d: 'M14 132H68V150C68 176 56 192 40 192S14 180 14 160ZM30 150C30 168 34 176 41 176S53 168 53 150Z', c: 'grip' },
  ],
}
const colour = { steel: '#dfe6ec', grip: '#0f4fd6', dark: '#16233a' }

/** `there` hangs the tool. Without it you see only the painted outline, which is the point of a shadow board. */
export function Tool({ topic, there, wait = 0, className = '' }: { topic: Topic; there: boolean; wait?: number; className?: string }) {
  const parts = shapes[topic] ?? []
  const paint = (fill: string, grow: number) => parts.map((s, i) => (
    <path key={i} d={s.d} fill={s.line ? 'none' : fill} fillRule="nonzero" stroke={fill} strokeWidth={(s.line ?? 0) + grow} strokeLinejoin="round" strokeLinecap="round" />
  ))
  return (
    <svg viewBox="-6 -10 92 214" className={className} aria-hidden="true">
      {paint('#16233a', 9)}
      {paint('#e9a900', 4)}
      <path d="M40 -8V4" stroke="#7b8794" strokeWidth="6" strokeLinecap="round" />
      {there && (
        <g className="sway"><g className="hang" style={{ '--wait': `${wait}ms` } as React.CSSProperties}>
          {parts.map((s, i) => <path key={i} d={s.d} fill={s.line ? 'none' : colour[s.c]} fillRule="evenodd" stroke={s.line ? colour[s.c] : '#16233a'} strokeWidth={s.line ?? 1.6} strokeLinejoin="round" strokeLinecap="round" />)}
        </g></g>
      )}
    </svg>
  )
}
