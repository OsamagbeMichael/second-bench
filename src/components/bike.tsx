'use client'

import { topicWords } from '@/lib/sections'
import { TOOLS, type Tally } from '@/lib/tally'
import { show } from '@/lib/text'
import type { Topic, Value } from '@/lib/types'
import { useSway } from './use-sway'

const INK = '#12203f', BLUE = '#1f4be0', ORANGE = '#ff5b3a', CREAM = '#fff8e3'
const dash = { stroke: INK, strokeWidth: 5, strokeDasharray: '20 15', fill: 'none', strokeLinecap: 'round' } as const
const round = (n: number) => Number(n.toFixed(1))

/** A tube with an ink edge, or only its dashed place when the proof is missing. */
function Tube({ d, w, there, colour = BLUE }: { d: string; w: number; there: boolean; colour?: string }) {
  if (!there) return <path d={d} {...dash} strokeLinejoin="round" />
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={w + 14} /><path d={d} stroke={colour} strokeWidth={w} /></g>
}
function Wheel({ x, there, spin }: { x: number; there: boolean; spin?: boolean }) {
  if (!there) return <>{[272, 226, 28].map((r) => <circle key={r} cx={x} cy={590} r={r} {...dash} />)}</>
  return (
    <>
      <circle cx={x} cy={590} r={268} fill="none" stroke={INK} strokeWidth={34} /><circle cx={x} cy={590} r={240} fill="none" stroke={BLUE} strokeWidth={12} />
      <g className={spin ? 'spin' : ''} style={{ transformOrigin: `${x}px 590px` }} stroke={INK} strokeWidth={3}>
        {Array.from({ length: 28 }, (_, i) => { const a = (i * Math.PI) / 14, b = a + (i % 2 ? 0.5 : -0.5); return <path key={i} d={`M${round(x + 26 * Math.cos(b))} ${round(590 + 26 * Math.sin(b))}L${round(x + 236 * Math.cos(a))} ${round(590 + 236 * Math.sin(a))}`} /> })}
      </g>
      <circle cx={x} cy={590} r={30} fill={ORANGE} stroke={INK} strokeWidth={8} />
    </>
  )
}

/** One part of the bike for each number in the report, drawn from the back to the front. */
const parts: [Topic, (there: boolean) => React.ReactNode][] = [
  ['repaired', (t) => <Wheel x={430} there={t} spin />],
  ['given', (t) => <Wheel x={1086} there={t} />],
  ['finished', (t) => t ? <><Tube d="M588 300L560 212" w={16} there colour={CREAM} /><path d="M470 196Q560 160 676 192Q640 214 566 212Q500 224 470 196Z" fill={ORANGE} stroke={INK} strokeWidth={10} strokeLinejoin="round" /></> : <path d="M578 270L560 204M470 196Q560 160 676 192Q640 214 566 212Q500 224 470 196Z" {...dash} />],
  ['sessions', (t) => <><Tube d="M430 590L588 300" w={22} there={t} /><Tube d="M430 590L716 620" w={22} there={t} /></>],
  ['hours', (t) => <Tube d="M940 292Q990 470 1086 590" w={22} there={t} colour={ORANGE} />],
  ['teens', (t) => <Tube d="M912 186L896 128L1010 112Q1078 128 1050 190" w={18} there={t} colour={CREAM} />],
  ['volunteers', (t) => <><Tube d="M716 620L588 300L934 262L716 620" w={36} there={t} /><Tube d="M934 262L916 196" w={36} there={t} />{t && <path d="M610 296L900 264" stroke="#7d9bff" strokeWidth={7} strokeLinecap="round" />}</>],
  ['spent', (t) => t ? <><circle cx={716} cy={620} r={62} fill={ORANGE} stroke={INK} strokeWidth={10} /><circle cx={716} cy={620} r={34} fill={CREAM} stroke={INK} strokeWidth={8} /><Tube d="M716 620L790 742M762 748H826" w={12} there colour={CREAM} /></> : <><circle cx={716} cy={620} r={62} {...dash} /><path d="M716 620L790 742M762 748H826" {...dash} /></>],
]

/** Where each tag hangs, in the drawing's own numbers. */
const BOX = { x: 120, y: 88, w: 1260, h: 800 }
const hangs: Partial<Record<Topic, [number, number]>> = { repaired: [282, 470], sessions: [528, 626], volunteers: [742, 372], hours: [992, 420], given: [1236, 560], teens: [1190, 190], finished: [392, 216], spent: [742, 716] }

/** What to print on a tag. Short, because it is read from across the room. */
export function shortState(v: Value, tally: Tally) {
  if (v.value !== null) return show(v.key, v.value, 'en')
  if (v.state === 'disagree') return v.candidates.map((c) => show(v.key, c.value, 'en')).join(' or ')
  if (v.state === 'unknown') return 'No record'
  if (v.state === 'missing') return 'No proof'
  const open = tally.questions.filter((q) => q.topic === v.key).length
  return `${open} question${open === 1 ? '' : 's'}`
}

/** The report as a bike. A part is solid when its number has proof, and dashed when it doesn't. */
export function Bike({ tally, selected, onPick }: { tally: Tally; selected?: Topic | null; onPick?: (t: Topic) => void }) {
  const board = useSway<HTMLUListElement>()
  const has = (t: Topic) => tally.values[t].state === 'proven'
  return (
    <div className="bike">
      <svg viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} aria-hidden className="block w-full overflow-visible">
        {parts.map(([topic, draw]) => <g key={`${topic}${has(topic)}`} className={has(topic) ? 'fit' : ''}>{draw(has(topic))}</g>)}
      </svg>
      <ul ref={board} className="tags">
        {TOOLS.map((topic) => {
          const v = tally.values[topic], [x, y] = hangs[topic]!, said = shortState(v, tally)
          const look = `tag sway ${selected === topic ? 'bg-ink text-white' : has(topic) ? 'bg-cream' : 'bg-orange'}`
          const inside = <><span className={`big block ${said.length > 6 ? 'text-[length:var(--small)]' : 'text-[length:var(--large)]'}`}>{said}</span><span className="mt-0.5 block text-[length:var(--word)] leading-[1.05] font-bold">{topicWords[topic].en}</span></>
          return (
            <li key={topic} style={{ '--x': `${((x - BOX.x) / BOX.w) * 100}%`, '--y': `${((y - BOX.y) / BOX.h) * 100}%` } as React.CSSProperties}>
              {onPick ? <button type="button" onClick={() => onPick(topic)} aria-pressed={selected === topic} className={look}>{inside}</button> : <div className={look}>{inside}</div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** A test result as a wheel: one spoke for each thing tried, dashed when it went wrong. */
export function ScoreWheel({ right, total }: { right: number; total: number }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className="w-full">
      <circle cx={100} cy={100} r={90} fill="none" stroke={CREAM} strokeWidth={13} />
      {Array.from({ length: total }, (_, i) => {
        const a = (i / total) * Math.PI * 2 - Math.PI / 2, ok = i < right, from = 24
        return <path key={i} d={`M${round(100 + from * Math.cos(a))} ${round(100 + from * Math.sin(a))}L${round(100 + 82 * Math.cos(a))} ${round(100 + 82 * Math.sin(a))}`} stroke={ok ? '#ffc629' : ORANGE} strokeWidth={total > 50 ? 1.8 : 5} strokeDasharray={ok ? undefined : '8 6'} />
      })}
      <circle cx={100} cy={100} r={20} fill={ORANGE} />
    </svg>
  )
}
