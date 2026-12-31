'use client'

import { useRef, useState, useTransition } from 'react'
import { openFolder, undecide } from '@/app/actions'
import type { Step } from '@/lib/base'
import type { Bench } from '@/lib/bench'
import { TOOLS } from '@/lib/tally'
import type { Topic } from '@/lib/types'
import { Bike } from './bike'
import { Evidence } from './evidence'
import { Folder, type Sample } from './folder'
import { Log } from './log'
import { PaperDialog, Typed, type Opened } from './paper'
import { Questions } from './questions'
import { Report } from './report'

export type Act = (job: () => Promise<{ error?: string; done?: string }>, then?: () => void) => void
type Tab = 'questions' | 'folder' | 'log'

export function Workspace({ bench, baseSteps, samples }: { bench: Bench; baseSteps: Step[]; samples: Sample[] }) {
  const { tally, files, sections } = bench
  const [tab, setTab] = useState<Tab>('questions')
  const [topic, setTopic] = useState<Topic | null>(null)
  const [source, setSource] = useState<string | null>(null)
  const [paper, setPaper] = useState<Opened | null>(null)
  const [message, setMessage] = useState<{ error?: string; done?: string }>({})
  const [busy, start] = useTransition()
  const side = useRef<HTMLDivElement>(null)

  const act: Act = (job, then) => start(async () => {
    const result = await job()
    setMessage(result)
    if (!result.error) then?.()
  })
  // On a phone the side panel is below the report, so bring it into view.
  const look = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) return
    requestAnimationFrame(() => side.current?.scrollIntoView({ block: 'start' }))
  }
  const back = useRef(0)
  const pickTopic = (t: Topic) => { back.current = window.scrollY; setSource(null); setTopic(t); setMessage({}); if (tally.values[t].value === null && tally.values[t].state !== 'unknown') setTab('questions'); look() }
  const pickSource = (id: string) => { back.current = window.scrollY; setTopic(null); setSource(id); look() }
  const close = () => { setTopic(null); setSource(null); if (!window.matchMedia('(min-width: 1024px)').matches) window.scrollTo({ top: back.current }) }

  const proven = TOOLS.filter((t) => tally.values[t].state === 'proven').length
  const value = topic && tally.values[topic]
  const showEvidence = value && (value.state === 'proven' || value.state === 'unknown')
  const decided = topic && (value?.chosen || value?.state === 'unknown' || topic === 'teens' || (topic === 'spent' && files.some((f) => f.slug === 'receipt-helmets')))
  const [sourceSlug, sourceLine] = source?.split(':') ?? []
  const sourceFile = files.find((f) => f.slug === sourceSlug)
  const tabs: [Tab, string][] = [['questions', tally.questions.length ? `Questions (${tally.questions.length})` : 'Questions'], ['folder', 'Folder'], ['log', 'Log']]

  return (
    <main>
      <div className="pegs border-b-[14px] border-ink">
        <div className="wrap grid gap-x-10 gap-y-4 pt-5 pb-5 md:pb-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:flex-col lg:items-start lg:justify-start lg:pt-6">
            <h1 className="big text-6xl sm:text-7xl lg:text-[clamp(5rem,8.6vw,8rem)]" aria-live="polite">{proven === TOOLS.length ? 'Every number has its proof' : `${proven} of ${TOOLS.length} numbers have proof`}</h1>
            <button type="button" className="link" disabled={busy} onClick={() => act(openFolder, () => { close(); setTab('questions') })}>Start again</button>
          </div>
          <Bike tally={tally} selected={topic} onPick={pickTopic} />
        </div>
      </div>
      <div className="wrap grid gap-8 pt-7 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <Report sections={sections} tally={tally} topic={topic} pickTopic={pickTopic} pickSource={pickSource} act={act} busy={busy} />
        <div ref={side} className="scroll-mt-4 lg:sticky lg:top-4 lg:-mx-2 lg:max-h-[calc(100dvh-2rem)] lg:overflow-x-clip lg:overflow-y-auto lg:px-2 lg:pb-6">
          {!(showEvidence || sourceFile) && (
            <div className="mb-5 flex gap-1 rounded-md bg-ink/9 p-1" role="group" aria-label="Side panel">
              {tabs.map(([t, label]) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setTopic(null); setMessage({}) }} className={`min-h-11 flex-1 rounded font-semibold ${tab === t ? 'bg-white shadow-sm' : 'hover:bg-ink/8'}`}>{label}</button>)}
            </div>
          )}
          {message.error && <p role="alert" className="rise mb-4 rounded-md bg-ink p-3 font-semibold text-white">{message.error}</p>}
          {showEvidence && topic
            ? <Evidence key={topic} topic={topic} tally={tally} files={files} open={setPaper} close={close} busy={busy} reopen={decided ? () => act(() => undecide(topic)) : null} />
            : sourceFile
              ? (
                <div>
                  <div className="flex items-start justify-between gap-4"><h2 className="big text-5xl">Where this comes from</h2><button type="button" className="btn btn-quiet shrink-0" onClick={close}>Close</button></div>
                  <div className="slide mt-5"><p className="mb-1.5 font-semibold">{sourceFile.title}</p><Typed file={sourceFile} lit={[Number(sourceLine)]} /></div>
                  <p className="mt-4 text-soft">Names were taken out before the AI wrote the sentence.</p>
                </div>
              )
              : tab === 'questions' ? <Questions questions={tally.questions} first={topic} files={files} open={setPaper} busy={busy} act={(job, then) => act(job, () => { setTopic(null); then?.() })} />
              : tab === 'folder' ? <Folder files={files} samples={samples} open={setPaper} act={act} busy={busy} said={message.done ?? ''} />
              : <Log mine={bench.steps} base={baseSteps} files={files} />}
        </div>
      </div>
      <PaperDialog opened={paper} close={() => setPaper(null)} />
    </main>
  )
}
