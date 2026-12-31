'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReadFile } from '@/lib/base'
import { topicWords } from '@/lib/sections'
import type { Tally } from '@/lib/tally'
import { show } from '@/lib/text'
import type { Part, Reason, Topic } from '@/lib/types'
import { Picture, Typed, type Opened } from './paper'

const because: Record<Reason, string> = {
  before: 'before the period', after: 'after the period', 'no-date': 'no date', 'not-ready': 'not ready yet', repeat: 'same bike, already counted', copy: 'a second copy of a receipt',
  'left-out': 'you left it out', 'no-receipt': 'no receipt', estimate: 'a guess, not a count', plan: 'a plan, not a result', goal: 'a goal, not a result', part: 'only part of the total',
}
const singular = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Runs from 0 to 1 once, so the lines light up one by one while the number climbs. */
function useClimb(ms: number, wait: number) {
  const [p, setP] = useState(0)
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const start = performance.now() + wait
    const step = (now: number) => {
      const next = still ? 1 : Math.min(1, Math.max(0, (now - start) / ms))
      setP(next)
      if (next < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ms, wait])
  return p
}

export function Evidence({ topic, tally, files, open, reopen, close, busy }: {
  topic: Topic; tally: Tally; files: ReadFile[]; open: (o: Opened) => void; reopen: (() => void) | null; close: () => void; busy: boolean
}) {
  const v = tally.values[topic]
  const file = (slug: string) => files.find((f) => f.slug === slug)!
  const count = v.parts.reduce((n, p) => n + p.lines.length, 0)
  const p = useClimb(Math.min(1500, 250 + count * 30), 420)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  const whole = v.value !== null && v.value % 1 === 0
  const now = v.value === null ? null : p === 1 ? v.value : whole ? Math.floor(v.value * p) : Math.round(v.value * p)
  const pictures = v.parts.filter((x) => file(x.file).image), typed = v.parts.filter((x) => !file(x.file).image)
  const crossedIn = (slug: string) => v.leftOut.filter((l) => l.file === slug).map((l) => l.line)
  const show1 = (part: Part) => open({ file: file(part.file), lit: part.lines, crossed: crossedIn(part.file) })
  // Lines light up in reading order, paper by paper.
  const before = (part: Part) => v.parts.slice(0, v.parts.indexOf(part)).reduce((n, x) => n + x.lines.length, 0)
  const lit = (part: Part) => part.lines.slice(0, Math.max(0, Math.floor(count * p) - before(part)))
  const wide = pictures.length <= 1 ? 'grid-cols-[minmax(0,17rem)]' : pictures.length === 2 ? 'grid-cols-2' : pictures.length === 3 ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h2 ref={heading} tabIndex={-1} className="flex flex-wrap items-end gap-x-3 outline-none">
          <span className="big text-7xl text-proof tabular-nums sm:text-8xl">{now === null ? '?' : show(topic, now, 'en')}</span>
          <span className="pb-1.5 text-2xl font-bold">{topicWords[topic].en}</span>
        </h2>
        <button type="button" className="btn btn-quiet shrink-0" onClick={close}>Close</button>
      </div>

      {pictures.length > 0 && (
        <ul className={`mt-5 grid gap-x-3 gap-y-5 sm:gap-x-5 ${wide}`}>
          {pictures.map((part, i) => (
            <li key={part.file} className="slide relative" style={{ '--wait': `${i * 110}ms`, zIndex: 10 - i } as React.CSSProperties}>
              <button type="button" onClick={() => show1(part)} className="block w-full text-left transition-transform duration-200 hover:-translate-y-1">
                <Picture file={file(part.file)} lit={lit(part)} crossed={p === 1 ? crossedIn(part.file) : []} sizes="(min-width: 1024px) 260px, 33vw" />
                <span className="mt-2 block">
                  <span className="big block text-3xl whitespace-nowrap tabular-nums sm:text-4xl">{i > 0 && <span className="mr-1.5">+</span>}{show(topic, part.sum, 'en')}</span>
                  <span className="mt-1 block text-[0.95rem] leading-tight font-semibold underline underline-offset-4">{file(part.file).title}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {typed.map((part) => (
        <div key={part.file} className="slide mt-5">
          <p className="mb-1.5 font-semibold">{file(part.file).title}</p>
          <Typed file={file(part.file)} lit={part.lines} around />
        </div>
      ))}

      {v.writtenTotal && (
        <p className="mt-5 rounded-md bg-board p-3">
          <strong>The paper disagrees with itself.</strong> Someone wrote {show(topic, v.writtenTotal.amount, 'en')} at the bottom. The rows above it add up to {show(topic, v.parts.find((x) => x.file === v.writtenTotal!.file)!.sum, 'en')}. The report uses the rows.
        </p>
      )}
      {v.chosen && (
        <div className="mt-5 rounded-md bg-board p-3">
          <p><strong>You chose this number.</strong> The files also say {v.candidates.filter((c) => c.value !== v.value).map((c) => `${show(topic, c.value, 'en')} (${c.parts.map((x) => file(x.file).title).join(', ')})`).join(' and ')}.</p>
        </div>
      )}
      {reopen && <button type="button" className="link mt-2" disabled={busy} onClick={reopen}>Change my answer</button>}

      {v.leftOut.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold">{singular(v.leftOut.length, 'line')} not counted</h3>
          <ul className="mt-1">
            {v.leftOut.map((l, i) => (
              <li key={i}>
                <button type="button" className="flex min-h-10 w-full flex-wrap items-baseline gap-x-2 rounded px-1 py-1.5 text-left hover:bg-ink/8" onClick={() => open({ file: file(l.file), lit: [], crossed: [l.line] })}>
                  <span className="font-semibold underline underline-offset-4">{file(l.file).title}, line {l.line}</span>
                  <span>{l.amount !== undefined ? `${show(topic, l.amount, 'en')}, ` : ''}{because[l.reason]}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(topic === 'teens' || topic === 'repaired') && <p className="mt-5 text-soft">Names stay on the originals. They never go into the report.</p>}
    </div>
  )
}
