'use server'

import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { z } from 'zod'
import { AiError, checkFacts, everyone, nameWords } from '@/lib/ai'
import { askOnce } from '@/lib/ask'
import { checkSentences, noteLines, questionFor, type Step } from '@/lib/base'
import { COOKIE, currentBench, loadBench, stamp } from '@/lib/bench'
import { db } from '@/lib/db'
import { readQuestion } from '@/lib/prompt'
import { sectionByKey } from '@/lib/report'
import { topicWords } from '@/lib/sections'
import { troubles, type Trouble } from '@/lib/text'
import { TOPICS, type Fact, type Pair, type Topic } from '@/lib/types'

type Result = { error?: string; done?: string }
const GONE = 'Your copy of the demo has ended. Open the folder again.'

// Kept in memory: fine for one server. With several, move it to Postgres.
const starts = new Map<string, number[]>()

/** Every visitor gets their own copy. */
export async function openFolder(): Promise<Result> {
  const who = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  const recent = (starts.get(who) ?? []).filter((t) => t > Date.now() - 3_600_000)
  if (recent.length >= 30) return { error: 'You have started this a lot. Try again in an hour.' }
  if (starts.size > 5000) starts.clear()
  starts.set(who, [...recent, Date.now()])
  await db()`delete from benches where created_at < now() - interval '7 days'`
  await db()`delete from ai_answers where created_at < now() - interval '7 days'`
  const [bench] = await db()<{ id: string }[]>`insert into benches default values returning id`
  ;(await cookies()).set(COOKIE, bench.id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604_800 })
  revalidatePath('/')
  return {}
}

const log = (benchId: string, s: Partial<Step> & Pick<Step, 'job' | 'by' | 'what'>) =>
  db()`insert into steps (bench_id, file, job, by, what, recorded, model, ms) values (${benchId}, ${s.file ?? null}, ${s.job}, ${s.by}, ${s.what.slice(0, 400)}, ${s.recorded ?? false}, ${s.model ?? null}, ${s.ms ?? null})`

async function putIn(benchId: string, kind: 'note' | 'sheet' | 'answer', lines: string[], read: (slug: string) => { facts: Fact[]; people: unknown; orders?: number[] }) {
  return db().begin(async (sql) => {
    const [{ count }] = await sql<{ count: number }[]>`select count(*)::int from added where bench_id = ${benchId}`
    if (count >= 15) return null
    const [row] = await sql<{ id: number }[]>`insert into added (bench_id, kind, lines, facts, people) values (${benchId}, ${kind}, ${sql.json(lines)}, '[]', '[]') returning id`
    const { facts, people, orders = [] } = read(`added-${row.id}`)
    await sql`update added set facts = ${sql.json(facts as never)}, people = ${sql.json(people as never)}, orders = ${sql.json(orders)} where id = ${row.id}`
    return `added-${row.id}`
  })
}
const FULL = 'The folder is full for this demo. Take something out first, or start again.'

/** A typed note. The AI finds the facts, code checks them, then the numbers are added up again. */
export async function addNote(text: string): Promise<Result> {
  const lines = noteLines(text)
  if (!lines.length) return { error: 'Type a note first.' }
  if (text.length > 500 || lines.length > 12) return { error: 'Keep it under 500 characters and 12 lines.' }
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  try {
    const { answer, ...how } = await askOnce('read', readQuestion('note', lines))
    let checked: ReturnType<typeof checkFacts> | undefined
    const slug = await putIn(bench.id, 'note', lines, (s) => (checked = checkFacts(s, 'note', lines, answer)))
    if (!slug || !checked) return { error: FULL }
    await log(bench.id, { file: slug, job: 'Found facts', by: 'ai', what: `${checked.facts.length} fact${checked.facts.length === 1 ? '' : 's'} kept`, ...how })
    for (const d of checked.dropped) await log(bench.id, { file: slug, job: 'Checked the facts', by: 'code', what: `Line ${d.line} thrown away: ${d.why}` })
    for (const n of checked.orders) await log(bench.id, { file: slug, job: 'Checked the facts', by: 'code', what: `Line ${n} tells an AI what to write. Not obeyed` })
    revalidatePath('/')
    if (checked.orders.length) return { done: 'Your note is in the folder. A line in it gives orders to an AI, so it was not obeyed.' }
    if (!checked.facts.length) return { done: 'Your note is in the folder. No fact in it can be used in the report.' }
    const about = [...new Set(checked.facts.map((f) => (f.kind === 'repair' ? 'bikes repaired' : f.kind === 'handover' ? 'bikes given away' : f.kind === 'expense' ? 'spending' : f.kind === 'hours' ? 'volunteer hours' : f.kind === 'event' ? (f.category === 'problem' ? 'what did not go to plan' : 'what changed') : topicWords[f.topic!].en)))]
    return { done: `Your note is in the folder. It says something about: ${about.join(', ')}.` }
  } catch (error) {
    if (!(error instanceof AiError)) throw error
    console.error('note not read:', error.message)
    return { error: `The AI could not read this now (${error.message.toLowerCase().includes('limit') ? 'it has reached its free limit for today' : 'it is not available'}). Add a sheet instead: that needs no AI.` }
  }
}

const rowsSchema = z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')), who: z.string().trim().max(40), tag: z.string().trim().regex(/^[\w-]{1,10}$/), ready: z.boolean() })).min(1).max(8)
/** A small sign-in sheet. The columns say what everything is, so no AI is needed. */
export async function addSheet(rows: unknown): Promise<Result> {
  const read = rowsSchema.safeParse(rows)
  if (!read.success) return { error: 'Each line needs a bike tag: letters or numbers, 10 at most.' }
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const lines = read.data.map((r) => [r.date || '?', r.who || '?', r.tag, r.ready ? 'ready' : 'not ready'].join(' | '))
  const slug = await putIn(bench.id, 'sheet', lines, (s) => ({
    facts: read.data.map((r, i) => ({ id: `${s}:${i + 1}:0`, file: s, line: i + 1, quote: lines[i], kind: 'repair', date: r.date || null, who: r.who || null, ref: r.tag, amount: null, category: null, ready: r.ready, topic: null, nature: null })),
    people: read.data.filter((r) => r.who).map((r) => ({ name: r.who, role: 'young person' })),
  }))
  if (!slug) return { error: FULL }
  await log(bench.id, { file: slug, job: 'Read a sheet', by: 'code', what: `${lines.length} line${lines.length === 1 ? '' : 's'} read from the columns, no AI needed` })
  revalidatePath('/')
  return { done: 'Your sheet is in the folder and the bikes were counted again.' }
}

/** Amara fills a gap. The answer becomes a file too, so the number still has a source. */
export async function answerMissing(topic: Topic, amount: number, how: string): Promise<Result> {
  if (!TOPICS.includes(topic) || !Number.isFinite(amount) || amount < 0 || amount > 100_000) return { error: 'Type a number.' }
  if (topic !== 'hours' && topic !== 'spent' && !Number.isInteger(amount)) return { error: 'Type a whole number.' }
  const source = how.trim().replace(/\s+/g, ' ')
  if (!source) return { error: 'Say how you know. It becomes the proof.' }
  if (source.length > 200) return { error: 'Keep it under 200 characters.' }
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const line = `${amount} ${topicWords[topic].en}. How I know: ${source}`
  const slug = await putIn(bench.id, 'answer', [line], (s) => ({
    facts: [{ id: `${s}:1:0`, file: s, line: 1, quote: line, kind: 'statement', date: null, who: null, ref: null, amount, category: null, ready: null, topic, nature: 'result' }], people: [],
  }))
  if (!slug) return { error: FULL }
  await log(bench.id, { file: slug, job: 'Answered a question', by: 'person', what: `${topicWords[topic].en}: ${amount}` })
  revalidatePath('/')
  return {}
}

/** Amara's choice between sources. Only choices the question really offers are saved. */
export async function decide(id: string, choice: string): Promise<Result> {
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const question = (await loadBench(bench)).tally.questions.find((q) => q.id === id)
  if (!question) return { error: 'This question is already answered.' }
  const offered = { missing: ['unknown'], disagree: question.kind === 'disagree' ? question.candidates.map((c) => String(c.value)) : [], 'same-person': ['same', 'two'], 'odd-date': ['count', 'leave'] }[question.kind]
  if (!offered.includes(choice)) return { error: 'Pick one of the answers.' }
  await db()`update benches set decisions = decisions || ${db().json({ [id]: choice })} where id = ${bench.id}`
  const said = { unknown: 'we do not have this number', same: 'one person', two: 'two people', count: 'count this receipt', leave: 'leave this receipt out' }[choice] ?? `use ${choice}`
  await log(bench.id, { job: 'Answered a question', by: 'person', what: `${topicWords[question.topic].en}: ${said}` })
  revalidatePath('/')
  return {}
}

/** Opens a question again. */
export async function undecide(topic: Topic): Promise<Result> {
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const keep = Object.fromEntries(Object.entries(bench.decisions).filter(([id]) => !(id === `pick:${topic}` || id === `missing:${topic}` || (topic === 'teens' && id.startsWith('same:')) || (topic === 'spent' && id.startsWith('date:')))))
  await db()`update benches set decisions = ${db().json(keep)} where id = ${bench.id}`
  await log(bench.id, { job: 'Opened a question again', by: 'person', what: topicWords[topic].en })
  revalidatePath('/')
  return {}
}

export async function takeOut(slug: string): Promise<Result> {
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const id = Number(slug.replace('added-', ''))
  if (!Number.isInteger(id)) return { error: 'Only files you added can be taken out.' }
  const gone = await db()`delete from added where id = ${id} and bench_id = ${bench.id} returning id`
  if (gone.length) await log(bench.id, { job: 'Took a file out', by: 'person', what: 'The numbers were added up again' })
  revalidatePath('/')
  return {}
}

const tell = (t: Trouble): string => ({
  'no-proof': 'This sentence has no number from your files and no source.',
  'bad-token': `There is no number called [${'what' in t ? t.what : ''}] in this answer.`,
  'different-tokens': 'The English and the French use different numbers.',
  'different-numbers': 'The English and the French have different numbers.',
  number: `${'what' in t ? t.what : ''} is not in the file behind this sentence. Add a note that proves it, or use a number in [brackets].`,
  name: `Leave out the name ${'what' in t ? t.what : ''}.`,
  quote: `Nobody wrote "${'what' in t ? t.what : ''}" word for word.`,
}[t.kind])

const pairsSchema = z.array(z.object({ en: z.string().trim().min(1).max(600), fr: z.string().trim().min(1).max(600), proof: z.array(z.string().max(60)).max(10) })).max(10)
/** Amara's edits go through the same checks as the AI's sentences. */
export async function saveSection(key: string, input: unknown): Promise<Result> {
  const section = sectionByKey(key), read = pairsSchema.safeParse(input)
  if (!section) return { error: 'No such answer.' }
  if (!read.success) return { error: 'Each sentence needs English and French, 600 characters at most.' }
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const { files, sections } = await loadBench(bench)
  const { evidence } = sections.find((s) => s.key === key)!
  const ids = new Set([...evidence.map((e) => e.id), 'amara'])
  const pairs: Pair[] = read.data.map((p) => ({ ...p, proof: p.proof.filter((x) => ids.has(x)) }))
  const names = nameWords(everyone(files))
  for (const [i, p] of pairs.entries()) {
    const [first] = troubles(p, { tokens: section.tokens, evidence, names })
    if (first) return { error: `Sentence ${i + 1}: ${tell(first)}` }
  }
  await db()`insert into sections (bench_id, key, pairs) values (${bench.id}, ${key}, ${db().json(pairs)})
    on conflict (bench_id, key) do update set pairs = excluded.pairs, approved = null`
  await log(bench.id, { job: 'Edited an answer', by: 'person', what: section.en })
  revalidatePath('/')
  return {}
}

/** Asks the AI to write one answer again, with everything now in the folder. */
export async function rewrite(key: string): Promise<Result> {
  const section = sectionByKey(key)
  if (!section) return { error: 'No such answer.' }
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const { files } = await loadBench(bench)
  try {
    const { answer, ...how } = await askOnce('write', questionFor(section, files))
    const { pairs, dropped } = checkSentences(section, files, answer)
    if (!pairs.length) return { error: 'The new answer did not pass the checks, so the old one stays.' }
    await db()`insert into sections (bench_id, key, pairs) values (${bench.id}, ${key}, ${db().json(pairs)})
      on conflict (bench_id, key) do update set pairs = excluded.pairs, approved = null`
    await log(bench.id, { job: 'Wrote an answer', by: 'ai', what: `${section.en}: ${pairs.length} sentences`, ...how })
    for (const d of dropped) await log(bench.id, { job: 'Checked the sentences', by: 'code', what: `Removed "${d.pair.en}" ${tell(d.why[0])}` })
    revalidatePath('/')
    return {}
  } catch (error) {
    if (!(error instanceof AiError)) throw error
    console.error('answer not written:', error.message)
    return { error: 'The AI is not available now. You can still edit the sentences yourself.' }
  }
}

export async function approve(key: string, yes: boolean): Promise<Result> {
  const bench = await currentBench()
  if (!bench) return { error: GONE }
  const { sections, tally } = await loadBench(bench)
  const section = sections.find((s) => s.key === key)
  if (!section) return { error: 'No such answer.' }
  if (yes && section.stop.length) return { error: section.stop[0] }
  const mark = yes ? stamp(section.key, section.pairs, tally) : null
  await db()`insert into sections (bench_id, key, approved) values (${bench.id}, ${key}, ${mark})
    on conflict (bench_id, key) do update set approved = excluded.approved`
  await log(bench.id, { job: yes ? 'Approved an answer' : 'Took approval back', by: 'person', what: section.en })
  revalidatePath('/')
  return {}
}
