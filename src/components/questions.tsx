'use client'

import { useState } from 'react'
import { answerMissing, decide } from '@/app/actions'
import type { ReadFile } from '@/lib/base'
import { topicWords } from '@/lib/sections'
import { show } from '@/lib/text'
import type { Question, Topic } from '@/lib/types'
import { Picture, Typed, type Opened } from './paper'
import type { Act } from './workspace'

const missingWords: Partial<Record<Topic, string>> = {
  finished: 'How many young people finished the course?', given: 'How many bikes were given away?', repaired: 'How many bikes were repaired?', teens: 'How many young people took part?',
  sessions: 'How many repair nights were held?', volunteers: 'How many volunteers helped?', hours: 'How many hours did volunteers give?', spent: 'How much was spent?',
}

export function Questions({ questions, first, files, open, act, busy }: { questions: Question[]; first: Topic | null; files: ReadFile[]; open: (o: Opened) => void; act: Act; busy: boolean }) {
  if (!questions.length) {
    return (
      <div>
        <h2 className="big text-5xl">No questions left</h2>
        <p className="mt-3 text-lg">Read the answers, approve them, then download the report.</p>
        <p className="mt-2 text-soft">To see it change, open the folder and add a note.</p>
      </div>
    )
  }
  const sorted = first ? [...questions].sort((a, b) => Number(b.topic === first) - Number(a.topic === first)) : questions
  return (
    <div>
      <h2 className="big text-5xl">{questions.length} question{questions.length === 1 ? '' : 's'} for Amara</h2>
      <p className="mt-2 text-lg">The files could not settle these, so the report leaves a gap. You are Amara: answer them.</p>
      <ul className="mt-5 grid gap-4">
        {sorted.map((q) => <li key={q.id} className={`rounded-lg p-4 sm:p-5 ${q.topic === first ? 'bg-board' : 'bg-white'}`}><One q={q} files={files} open={open} act={act} busy={busy} /></li>)}
      </ul>
    </div>
  )
}

function One({ q, files, open, act, busy }: { q: Question; files: ReadFile[]; open: (o: Opened) => void; act: Act; busy: boolean }) {
  const file = (slug: string) => files.find((f) => f.slug === slug)!
  const pick = (choice: string, label: string) => <button key={choice} type="button" className="btn btn-quiet" disabled={busy} onClick={() => act(() => decide(q.id, choice))}>{label}</button>
  const hints = (list: { file: string; line: number }[]) => list.map((h) => (
    <div key={`${h.file}${h.line}`} className="mt-3"><p className="mb-1 font-semibold">This may help: {file(h.file).title}</p><Typed file={file(h.file)} lit={[h.line]} around /></div>
  ))

  if (q.kind === 'missing') return <Missing topic={q.topic} act={act} busy={busy} unknown={pick('unknown', "We don't have this")} />
  if (q.kind === 'disagree') {
    return (
      <>
        <h3 className="text-xl font-bold">Your files disagree on {topicWords[q.topic].en}</h3>
        <ul className="mt-3 grid grid-cols-2 gap-4">
          {q.candidates.map((c) => (
            <li key={c.value} className="flex flex-col justify-between gap-3">
              <div>
                <p className="big text-6xl">{show(q.topic, c.value, 'en')}</p>
                <div className="mt-2 grid gap-2">
                  {c.parts.map((p) => {
                    const f = file(p.file), o = { file: f, lit: p.lines, crossed: [] }
                    return (
                      <button key={p.file} type="button" className="block w-full text-left" onClick={() => open(o)}>
                        {f.image && c.parts.length === 1 && <span className="mb-1.5 block max-h-52 overflow-hidden rounded-[3px]"><Picture file={f} lit={p.lines} sizes="300px" alt="" /></span>}
                        <span className="font-semibold underline underline-offset-4">{f.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              {pick(String(c.value), `Use ${show(q.topic, c.value, 'en')}`)}
            </li>
          ))}
        </ul>
        {hints(q.hints)}
      </>
    )
  }
  if (q.kind === 'same-person') {
    return (
      <>
        <h3 className="text-xl font-bold">Are {q.names[0]} and {q.names[1]} the same person?</h3>
        <p className="mt-1">Both are on the sign-in sheets. If it is one person, the count goes down by one.</p>
        {hints(q.hints)}
        <div className="mt-4 flex flex-wrap gap-3">{pick('two', 'Two people')}{pick('same', 'Same person')}</div>
      </>
    )
  }
  const receipt = file(q.file)
  return (
    <>
      <h3 className="text-xl font-bold">{q.date ? `This receipt is dated ${q.date}` : 'This receipt has no date'}</h3>
      <div className="mt-2 flex items-start gap-4">
        <button type="button" className="w-28 shrink-0" onClick={() => open({ file: receipt, lit: [q.line], crossed: [] })} aria-label={`Open ${receipt.title}`}><Picture file={receipt} lit={[]} sizes="120px" /></button>
        <p>It is for {show('spent', q.amount, 'en')}. The grant runs from September 1 to November 30, 2026. Is the date a slip, or is this another year&apos;s spending?</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">{pick('leave', 'Leave it out')}{pick('count', 'Count it')}</div>
    </>
  )
}

function Missing({ topic, act, busy, unknown }: { topic: Topic; act: Act; busy: boolean; unknown: React.ReactNode }) {
  const [amount, setAmount] = useState(''), [how, setHow] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(() => answerMissing(topic, Number(amount || NaN), how)) }}>
      <h3 className="text-xl font-bold">{missingWords[topic]}</h3>
      <p className="mt-1">{topic === 'finished' ? 'The chat says "on track to finish" and the letter has a goal of 12. Neither is a result.' : 'No file gives this number as a result.'}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[7rem_1fr]">
        <label><span className="font-semibold">Number</span><input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></label>
        <label><span className="font-semibold">How do you know?</span><input className="field" maxLength={200} value={how} onChange={(e) => setHow(e.target.value)} placeholder="Signed certificate list, Nov 28" /></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-3"><button type="submit" className="btn btn-quiet" disabled={busy}>Use this number</button>{unknown}</div>
    </form>
  )
}
