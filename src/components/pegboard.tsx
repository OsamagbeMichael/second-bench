'use client'

import { topicWords } from '@/lib/sections'
import { TOOLS, type Tally } from '@/lib/tally'
import { show } from '@/lib/text'
import type { Topic, Value } from '@/lib/types'
import { Tool } from './tools'
import { useSway } from './use-sway'

/** What to print under a tool. Short, because it is read from across the room. */
export function shortState(v: Value, tally: Tally) {
  if (v.value !== null) return show(v.key, v.value, 'en')
  if (v.state === 'disagree') return v.candidates.map((c) => show(v.key, c.value, 'en')).join(' or ')
  if (v.state === 'unknown') return 'No record'
  if (v.state === 'missing') return 'No proof'
  const open = tally.questions.filter((q) => q.topic === v.key).length
  return `${open} question${open === 1 ? '' : 's'}`
}

export function Pegboard({ tally, selected, onPick }: { tally: Tally | null; selected?: Topic | null; onPick?: (t: Topic) => void }) {
  const board = useSway<HTMLUListElement>()
  return (
    <ul ref={board} className={`grid grid-cols-4 gap-x-1 gap-y-4 ${tally ? 'lg:grid-cols-8' : ''}`}>
      {TOOLS.map((topic, i) => {
        const v = tally?.values[topic], there = !tally || v?.state === 'proven'
        const inside = (
          <>
            <Tool key={String(there)} topic={topic} there={there} wait={i * 90} className="h-24 overflow-visible sm:h-32 xl:h-36" />
            <span className={`mt-2 flex w-full flex-col items-center rounded-md px-1 pt-1.5 pb-1 text-center ${selected === topic ? 'bg-ink text-white' : 'bg-board'}`}>
              {v && <span className={`big flex h-7 items-center sm:h-9 ${v.value !== null ? (v.key === 'spent' ? 'text-2xl sm:text-4xl' : 'text-3xl sm:text-4xl') : 'text-xl sm:text-2xl'}`}>{shortState(v, tally)}</span>}
              <span className="text-[0.9rem] leading-tight font-semibold sm:text-base">{topicWords[topic].en}</span>
            </span>
          </>
        )
        return (
          <li key={topic}>
            {onPick
              ? <button type="button" onClick={() => onPick(topic)} aria-pressed={selected === topic} className="flex w-full flex-col items-center transition-transform duration-150 active:scale-[0.98]">{inside}</button>
              : <div className="flex flex-col items-center">{inside}</div>}
          </li>
        )
      })}
    </ul>
  )
}
