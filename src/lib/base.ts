import { checkFacts, everyone, fingerprint, type ReadAnswer, type WriteAnswer } from './ai.ts'
import { folder, PERIOD, type FileKind } from './files.ts'
import { readQuestion, writeQuestion } from './prompt.ts'
import readings from './readings.json' with { type: 'json' }
import recorded from './recorded.json' with { type: 'json' }
import { sections, topicWords, type Section } from './sections.ts'
import { tally } from './tally.ts'
import { hideNames, nameWords, troubles, type Evidence, type Trouble } from './text.ts'
import type { Decisions, Fact, Pair, Person } from './types.ts'

/** The folder as it is before a visitor touches it, built from answers the AI gave once. */
export type ReadFile = { slug: string; kind: FileKind; title: string; titleFr: string; image?: { w: number; h: number }; lines: string[]; facts: Fact[]; people: Person[]; orders: number[] }
export type Saved = { answer: unknown; model: string; ms: number; at: string }

export const recordedAnswer = (job: 'read' | 'write', question: string): Saved | undefined => (recorded as Record<string, Saved>)[fingerprint(job, question)]
export const pictureReading = (slug: string) => (readings as Record<string, { lines: string[]; model: string; ms: number; at: string }>)[slug]
export const linesOf = (slug: string) => pictureReading(slug)?.lines ?? folder.find((f) => f.slug === slug)?.lines ?? []

/** Notes a visitor can add with one click. Their answers are recorded too, so they work with no live AI. */
export const sampleNotes = [
  { label: 'Fill a gap', text: 'Nine of the teens got their certificate on November 28. I have the signed list. Lise' },
  { label: 'Add a bike', text: 'Bike 247 was finished on Nov 28 too, Devon did the brakes. It never made it onto the sheet.' },
  { label: 'Disagree', text: 'I counted twice. We repaired 52 bikes this fall. Gord' },
]
export const noteLines = (text: string) => text.split(/\n+/).map((l) => l.trim()).filter(Boolean)

export type Step = { file: string | null; job: string; by: 'ai' | 'code' | 'person'; what: string; recorded: boolean; model: string | null; ms: number | null }

export function readBase(): { files: ReadFile[]; steps: Step[] } {
  const steps: Step[] = []
  const files = folder.map((f): ReadFile => {
    const lines = linesOf(f.slug), picture = pictureReading(f.slug)
    if (picture) steps.push({ file: f.slug, job: 'Read the picture', by: 'ai', what: `${lines.length} lines typed out`, recorded: true, model: picture.model, ms: picture.ms })
    const saved = recordedAnswer('read', readQuestion(f.kind, lines))
    const base = { slug: f.slug, kind: f.kind, title: f.title, titleFr: f.titleFr, image: f.image, lines }
    if (!saved) return { ...base, facts: [], people: [], orders: [] }
    const checked = checkFacts(f.slug, f.kind, lines, saved.answer as ReadAnswer)
    steps.push({ file: f.slug, job: 'Found facts', by: 'ai', what: `${checked.facts.length} fact${checked.facts.length === 1 ? '' : 's'} kept`, recorded: true, model: saved.model, ms: saved.ms })
    for (const d of checked.dropped) steps.push({ file: f.slug, job: 'Checked the facts', by: 'code', what: `Line ${d.line} thrown away: ${d.why}`, recorded: true, model: null, ms: null })
    for (const n of checked.orders) steps.push({ file: f.slug, job: 'Checked the facts', by: 'code', what: `Line ${n} tells an AI what to write. Not obeyed`, recorded: true, model: null, ms: null })
    return { ...base, facts: checked.facts, people: checked.people, orders: checked.orders }
  })
  return { files, steps }
}

/** Lines the writer may use for one section, with names taken out first. */
export function evidenceFor(section: Section, files: ReadFile[]): Evidence[] {
  if (!section.events) return []
  const names = nameWords(everyone(files))
  const seen = new Set<string>()
  return files.flatMap((f) => f.facts.filter((x) => x.kind === 'event' && x.category === section.events).flatMap((x) => {
    const id = `${x.file}:${x.line}`
    if (seen.has(id)) return []
    seen.add(id)
    return [{ id, text: hideNames(f.lines[x.line - 1], names) }]
  }))
}

export const questionFor = (section: Section, files: ReadFile[]) =>
  writeQuestion(section.ask, section.tokens.map((key) => ({ key, means: topicWords[key].means })), evidenceFor(section, files))

/** Keeps the sentences that pass every check. */
export function checkSentences(section: Section, files: ReadFile[], answer: WriteAnswer) {
  const ctx = { tokens: section.tokens as string[], evidence: evidenceFor(section, files), names: nameWords(everyone(files)) }
  const ids = new Set(ctx.evidence.map((e) => e.id))
  const pairs: Pair[] = [], dropped: { pair: Pair; why: Trouble[] }[] = []
  for (const s of answer.sentences) {
    const pair = { en: s.en.trim(), fr: s.fr.trim(), proof: [...new Set(s.proof)].filter((p) => ids.has(p)) }
    const why = troubles(pair, ctx)
    if (why.length) dropped.push({ pair, why })
    else pairs.push(pair)
  }
  return { pairs, dropped }
}

export const tallyFiles = (files: ReadFile[], decisions: Decisions) => tally(files, files.flatMap((f) => f.facts), decisions, PERIOD)
export { sections }
