import 'server-only'
import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { everyone } from './ai'
import { checkSentences, evidenceFor, questionFor, readBase, recordedAnswer, tallyFiles, type ReadFile, type Step } from './base'
import { db } from './db'
import { sectionLines, stopReasons } from './report'
import { sections, type SectionKey } from './sections'
import type { Tally } from './tally'
import type { WriteAnswer } from './ai'
import type { Decisions, Fact, Pair, Person } from './types'

export const COOKIE = 'bench'

let base: ReturnType<typeof readBase> | undefined
/** The starting folder never changes while the server runs, so it is built once. */
export const theBase = () => (base ??= readBase())

/** The numbers before anybody has answered a question. */
export const startingBench = () => ({ tally: tallyFiles(theBase().files, {}) })

export async function currentBench(): Promise<{ id: string; decisions: Decisions } | null> {
  const id = (await cookies()).get(COOKIE)?.value
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null
  const [bench] = await db()<{ id: string; decisions: Decisions }[]>`select id, decisions from benches where id = ${id}`
  return bench ?? null
}

type Added = { id: number; kind: 'note' | 'sheet' | 'answer'; lines: string[]; facts: Fact[]; people: Person[]; orders: number[] }
const titles = { note: ['Note you added', 'Note ajoutée'], sheet: ['Sheet you added', 'Feuille ajoutée'], answer: ['Answer from the director', 'Réponse de la direction'] } as const

export async function loadBench(bench: { id: string; decisions: Decisions }) {
  const sql = db()
  const [added, saved, steps] = await Promise.all([
    sql<Added[]>`select id, kind, lines, facts, people, orders from added where bench_id = ${bench.id} order by id`,
    sql<{ key: SectionKey; pairs: Pair[] | null; approved: string | null }[]>`select key, pairs, approved from sections where bench_id = ${bench.id}`,
    sql<Step[]>`select file, job, by, what, recorded, model, ms from steps where bench_id = ${bench.id} order by id desc limit 60`,
  ])
  const files: ReadFile[] = [
    ...theBase().files,
    ...added.map((a, i): ReadFile => {
      const nth = added.slice(0, i + 1).filter((x) => x.kind === a.kind).length, many = added.filter((x) => x.kind === a.kind).length > 1
      const [en, fr] = titles[a.kind]
      return { ...a, slug: `added-${a.id}`, title: many ? `${en} ${nth}` : en, titleFr: many ? `${fr} ${nth}` : fr }
    }),
  ]
  const tally = tallyFiles(files, bench.decisions)
  const people = everyone(files)
  return {
    files, tally, people, steps,
    sections: sections.map((s) => {
      const row = saved.find((x) => x.key === s.key)
      const pairs = row?.pairs ?? recordedPairs(s.key)
      const cited = new Set(pairs.flatMap((p) => p.proof))
      return {
        ...s, pairs, evidence: evidenceFor(s, files),
        stop: stopReasons(s, pairs, tally, people),
        approved: !!row?.approved && row.approved === stamp(s.key, pairs, tally),
        /** Lines in the visitor's own files that this answer could use but doesn't. */
        unused: evidenceFor(s, files).filter((e) => e.id.startsWith('added-') && !cited.has(e.id)).length,
      }
    }),
  }
}
export type Bench = Awaited<ReturnType<typeof loadBench>>

const firstPairs = new Map<SectionKey, Pair[]>()
export function recordedPairs(key: SectionKey): Pair[] {
  const known = firstPairs.get(key)
  if (known) return known
  const section = sections.find((s) => s.key === key)!, { files } = theBase()
  const saved = recordedAnswer('write', questionFor(section, files))
  const pairs = saved ? checkSentences(section, files, saved.answer as WriteAnswer).pairs : []
  firstPairs.set(key, pairs)
  return pairs
}

/** Approval belongs to the exact words and numbers. If either changes, it has to be given again. */
export function stamp(key: SectionKey, pairs: Pair[], tally: Tally) {
  const section = sections.find((s) => s.key === key)!
  return createHash('sha256').update(JSON.stringify([sectionLines(section, pairs, tally, 'en'), sectionLines(section, pairs, tally, 'fr')])).digest('hex')
}
