'use client'

import { Fragment, useState } from 'react'
import { approve, rewrite, saveSection } from '@/app/actions'
import type { Bench } from '@/lib/bench'
import { goalLine, moneyRows } from '@/lib/report'
import { topicWords } from '@/lib/sections'
import type { Tally } from '@/lib/tally'
import { bits, notRecorded, show } from '@/lib/text'
import type { Lang, Pair, Topic } from '@/lib/types'
import type { Act } from './workspace'

type Section = Bench['sections'][number]
const gapWords: Record<Topic, { en: string; fr: string }> = {
  repaired: { en: 'how many bikes?', fr: 'combien de vélos ?' }, given: { en: 'how many given?', fr: 'combien de remis ?' }, teens: { en: 'how many?', fr: 'combien ?' }, sessions: { en: 'how many?', fr: 'combien ?' },
  finished: { en: 'how many finished?', fr: 'combien ont terminé ?' }, volunteers: { en: 'how many?', fr: 'combien ?' }, hours: { en: 'how many hours?', fr: 'combien d’heures ?' }, spent: { en: 'how much?', fr: 'combien ?' }, grant: { en: 'how much?', fr: 'combien ?' },
}

export function Report({ sections, tally, topic, pickTopic, pickSource, act, busy }: {
  sections: Section[]; tally: Tally; topic: Topic | null; pickTopic: (t: Topic) => void; pickSource: (id: string) => void; act: Act; busy: boolean
}) {
  const [lang, setLang] = useState<Lang>('en')
  const [editing, setEditing] = useState<string | null>(null)
  const approved = sections.filter((s) => s.approved).length

  const sentence = (p: Pair, i: number) => (
    <Fragment key={i}>
      {bits(p[lang]).map((b, j, all) => {
        // A full stop stays on the same line as the number before it.
        const stop = (x?: (typeof all)[number]) => (x && 'text' in x ? (/^[.,;]+/.exec(x.text)?.[0] ?? '') : '')
        if ('text' in b) return <Fragment key={j}>{j ? b.text.slice(stop(b).length) : b.text}</Fragment>
        const v = tally.values[b.token]
        return (
          <span key={j} className={v.state === 'unknown' ? '' : 'whitespace-nowrap'}>
            {v.state === 'unknown'
              ? <button type="button" className="proof" onClick={() => pickTopic(b.token)}>{notRecorded[lang]}</button>
              : v.value === null
                ? <button type="button" className="gap" onClick={() => pickTopic(b.token)}>{gapWords[b.token][lang]}</button>
                : <button type="button" className="proof tabular-nums" aria-pressed={topic === b.token} onClick={() => pickTopic(b.token)}>{show(b.token, v.value, lang)}</button>}
            {stop(all[j + 1])}
          </span>
        )
      })}
      {p.proof.filter((x) => x !== 'amara').map((id) => (
        <button key={id} type="button" onClick={() => pickSource(id)} className="proof ml-0.5 inline-flex h-6 min-w-7 translate-y-[5px] items-center justify-center" aria-label="Open the source of this sentence">
          <svg viewBox="0 0 20 14" className="h-3.5 w-5" aria-hidden="true"><path d="M1 7 6 1.5H18.5V12.5H6Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="7" cy="7" r="1.4" fill="currentColor" /></svg>
        </button>
      ))}{' '}
    </Fragment>
  )

  return (
    <article className="relative z-20 rounded-[4px] bg-paper px-5 py-6 shadow-[0_14px_36px_rgb(18_32_63/0.2)] sm:px-10 sm:py-9">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl leading-tight font-bold text-balance sm:text-3xl">{lang === 'en' ? 'Report to the Tin Lantern Fund' : 'Rapport au Tin Lantern Fund'}</h2>
          <p className="mt-1 text-soft">{lang === 'en' ? 'September 1 to November 30, 2026' : 'Du 1er septembre au 30 novembre 2026'}</p>
        </div>
        <div className="flex rounded-md bg-ink/9 p-1" role="group" aria-label="Report language">
          {(['en', 'fr'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`min-h-11 rounded px-3.5 font-semibold ${lang === l ? 'bg-white shadow-sm' : 'hover:bg-ink/8'}`}>{l === 'en' ? 'English' : 'Français'}</button>
          ))}
        </div>
      </header>

      {sections.map((s) => (
        <section key={s.key} className="mt-8" aria-labelledby={`h-${s.key}`}>
          <h3 id={`h-${s.key}`} className="text-xl font-bold" lang={lang}>{s[lang]}</h3>
          {editing === s.key
            ? <Editor section={s} act={act} busy={busy} close={() => setEditing(null)} />
            : (
              <>
                <p className="mt-2 max-w-[68ch] font-report text-lg leading-[1.75]" lang={lang}>
                  {s.pairs.map(sentence)}
                  {s.tokens.map((t) => goalLine(t, tally, lang)).filter(Boolean).join(' ')}
                </p>
                {s.key === 'money' && tally.values.spent.value !== null && (
                  <table className="mt-3 w-full max-w-md font-report" lang={lang}>
                    <tbody>
                      {moneyRows(tally, lang).map((r) => (
                        <tr key={r.category} className="border-b border-ink/20"><th scope="row" className="py-1.5 text-left font-normal">{r.label}</th><td className="py-1.5 text-right tabular-nums">{show('spent', r.value, lang, true)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {s.unused > 0 && <p className="mt-3 rounded-md bg-board p-3">Your files say something new that this answer doesn&apos;t use yet. <button type="button" className="link" disabled={busy} onClick={() => act(() => rewrite(s.key))}>Write this answer again</button></p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  {s.approved
                    ? <button type="button" className="btn btn-quiet gap-2" disabled={busy} aria-pressed="true" onClick={() => act(() => approve(s.key, false))}><Tick /> Approved</button>
                    : <button type="button" className="btn btn-quiet" disabled={busy || s.stop.length > 0} onClick={() => act(() => approve(s.key, true))}>Approve</button>}
                  <button type="button" className="btn hover:bg-ink/9" disabled={busy} onClick={() => setEditing(s.key)}>Edit</button>
                  {s.stop.length > 0 && <span className="text-soft">{s.stop[0]}</span>}
                </div>
              </>
            )}
        </section>
      ))}

      <footer className="mt-10 border-t-2 border-ink pt-5">
        {approved === sections.length
          ? (
            <>
              <p className="text-xl font-bold">All six answers are approved.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <a className="btn btn-main" href="/api/report?lang=en" download>Download in English</a>
                <a className="btn btn-main" href="/api/report?lang=fr" download>Download in French</a>
              </div>
              <p className="mt-3 text-soft">Word files. No young person&apos;s name is in either one.</p>
            </>
          )
          : <p className="font-semibold">{approved} of {sections.length} answers approved. Approve all six to download the report.</p>}
      </footer>
    </article>
  )
}

const Tick = () => <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true"><path d="M3 11 8 16 17 4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>

/** In the edit box a number shows as [bikes repaired], so it can move but never be retyped. */
const toBox = (text: string, lang: Lang) => text.replace(/\{([a-z]+)\}/g, (all, k: Topic) => (topicWords[k] ? `[${topicWords[k][lang]}]` : all))
const fromBox = (text: string, tokens: Topic[], lang: Lang) => tokens.reduce((t, k) => t.replaceAll(`[${topicWords[k][lang]}]`, `{${k}}`), text)

function Editor({ section, act, busy, close }: { section: Section; act: Act; busy: boolean; close: () => void }) {
  const [rows, setRows] = useState(() => section.pairs.map((p, i) => ({ id: i, en: toBox(p.en, 'en'), fr: toBox(p.fr, 'fr'), proof: p.proof })))
  const [next, setNext] = useState(100)
  const change = (id: number, part: Partial<{ en: string; fr: string }>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...part } : r)))
  const save = () => act(
    () => saveSection(section.key, rows.map((r) => ({ en: fromBox(r.en, section.tokens, 'en'), fr: fromBox(r.fr, section.tokens, 'fr'), proof: r.proof }))),
    close,
  )
  return (
    <form className="mt-2" onSubmit={(e) => { e.preventDefault(); save() }}>
      <p className="text-soft">{section.tokens.length ? 'Words in [brackets] are numbers from your files. You can move them.' : 'Each sentence keeps its link to the file behind it.'}</p>
      {rows.map((r, i) => (
        <fieldset key={r.id} className="mt-4 grid gap-2">
          <legend className="flex w-full items-center justify-between font-semibold">Sentence {i + 1}<button type="button" className="link" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>Delete</button></legend>
          <label><span className="text-soft">English</span><textarea className="field font-report" rows={2} maxLength={600} value={r.en} onChange={(e) => change(r.id, { en: e.target.value })} /></label>
          <label><span className="text-soft">French</span><textarea className="field font-report" rows={2} maxLength={600} lang="fr" value={r.fr} onChange={(e) => change(r.id, { fr: e.target.value })} /></label>
        </fieldset>
      ))}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className="btn btn-main" disabled={busy}>Save answer</button>
        <button type="button" className="btn btn-quiet" onClick={() => { setRows([...rows, { id: next, en: '', fr: '', proof: ['amara'] }]); setNext(next + 1) }}>Add a sentence</button>
        <button type="button" className="btn hover:bg-ink/9" onClick={close}>Cancel</button>
      </div>
    </form>
  )
}
