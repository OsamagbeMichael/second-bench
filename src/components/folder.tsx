'use client'

import Image from 'next/image'
import { useState } from 'react'
import { addNote, addSheet, takeOut } from '@/app/actions'
import type { ReadFile } from '@/lib/base'
import type { Opened } from './paper'
import type { Act } from './workspace'

export type Sample = { label: string; text: string }
const empty = () => ({ date: '2026-11-28', who: '', tag: '', ready: true })

export function Folder({ files, samples, open, act, busy, said }: { files: ReadFile[]; samples: Sample[]; open: (o: Opened) => void; act: Act; busy: boolean; said: string }) {
  const [note, setNote] = useState('')
  const [sheet, setSheet] = useState(false)
  const [rows, setRows] = useState([empty(), empty()])
  const set = (i: number, part: Partial<ReturnType<typeof empty>>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...part } : r)))
  const mine = files.filter((f) => f.slug.startsWith('added-')), theirs = files.filter((f) => !f.slug.startsWith('added-'))

  return (
    <div>
      <h2 className="big text-5xl">Put something in the folder</h2>
      <p className="mt-2 text-lg">Then watch the numbers and the report change.</p>
      <div className="mt-4 flex gap-1 rounded-md bg-ink/9 p-1" role="group" aria-label="What to add">
        {[false, true].map((s) => <button key={String(s)} type="button" aria-pressed={sheet === s} onClick={() => setSheet(s)} className={`min-h-11 flex-1 rounded font-semibold ${sheet === s ? 'bg-white shadow-sm' : 'hover:bg-ink/8'}`}>{s ? 'A sign-in sheet' : 'A note'}</button>)}
      </div>
      {!sheet
        ? (
          <form className="mt-4" onSubmit={(e) => { e.preventDefault(); act(() => addNote(note), () => setNote('')) }}>
            <label htmlFor="note" className="font-semibold">Your note</label>
            <textarea id="note" className="field mt-1" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bike 250 went to a family on Nov 30" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span>Or try one:</span>
              {samples.map((s) => <button key={s.label} type="button" className="btn btn-quiet" onClick={() => setNote(s.text)}>{s.label}</button>)}
            </div>
            <button type="submit" className="btn btn-main mt-4" disabled={busy || !note.trim()}>{busy ? 'Reading the note' : 'Add the note'}</button>
          </form>
        )
        : (
          <form className="mt-4" onSubmit={(e) => { e.preventDefault(); act(() => addSheet(rows.filter((r) => r.tag || r.who)), () => setRows([empty(), empty()])) }}>
            <p>Tags 201 to 246 are already counted. Try a new one, or repeat an old one.</p>
            {rows.map((r, i) => (
              <fieldset key={i} className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-[9.5rem_1fr_6rem_auto] sm:items-end">
                <legend className="sr-only">Line {i + 1}</legend>
                <label><span className="font-semibold">Date</span><input type="date" className="field" value={r.date} onChange={(e) => set(i, { date: e.target.value })} /></label>
                <label><span className="font-semibold">Name</span><input className="field" maxLength={40} value={r.who} onChange={(e) => set(i, { who: e.target.value })} /></label>
                <label><span className="font-semibold">Bike tag</span><input className="field" maxLength={10} value={r.tag} onChange={(e) => set(i, { tag: e.target.value })} /></label>
                <label className="flex min-h-11 items-center gap-2 self-end font-semibold"><input type="checkbox" className="size-5" checked={r.ready} onChange={(e) => set(i, { ready: e.target.checked })} /> Ready</label>
              </fieldset>
            ))}
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="submit" className="btn btn-main" disabled={busy || !rows.some((r) => r.tag)}>Add the sheet</button>
              {rows.length < 8 && <button type="button" className="btn btn-quiet" onClick={() => setRows([...rows, empty()])}>One more line</button>}
            </div>
          </form>
        )}
      <p role="status" className={said ? 'rise mt-4 rounded-md bg-board p-3 font-semibold' : ''}>{said}</p>
      {said && <button type="button" className="link lg:hidden" onClick={() => window.scrollTo({ top: 0 })}>See the board</button>}

      {mine.length > 0 && (
        <ul className="mt-6 grid gap-2">
          {mine.map((f) => (
            <li key={f.slug} className="flex items-start justify-between gap-3 rounded-md bg-white p-3">
              <button type="button" className="min-w-0 text-left" onClick={() => open({ file: f, lit: [...new Set(f.facts.map((x) => x.line))], crossed: [] })}><span className="font-semibold underline underline-offset-4">{f.title}</span><span className="line-clamp-2 block break-words">{f.lines.join(' ')}</span></button>
              <button type="button" className="link shrink-0" disabled={busy} onClick={() => act(() => takeOut(f.slug))}>Take out</button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-8 text-xl font-bold">What Amara dropped in</h3>
      <ul className="mt-3 grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-4">
        {theirs.map((f) => (
          <li key={f.slug}>
            <button type="button" className="block w-full text-left transition-transform duration-200 hover:-translate-y-1" onClick={() => open({ file: f, lit: [...new Set(f.facts.map((x) => x.line))], crossed: [] })}>
              <span className="block h-28 overflow-hidden rounded-[3px] bg-white shadow-[0_4px_12px_rgb(22_35_58/0.2)]">
                {f.image
                  ? <Image src={`/files/${f.slug}.webp`} alt="" width={f.image.w} height={f.image.h} sizes="170px" className="size-full object-cover object-top" />
                  : <span className="block p-2 text-[0.8rem] leading-snug" aria-hidden="true">{f.lines.slice(0, 5).join(' ')}</span>}
              </span>
              <span className="mt-1.5 block text-[0.95rem] leading-tight font-semibold">{f.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
