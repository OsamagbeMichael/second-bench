import type { Candidate, Decisions, Fact, LeftOut, Part, Question, Reason, Topic, Value } from './types.ts'

/** The adding up. No AI in this file, on purpose: a total never depends on a guess. */
export type Source = { slug: string; kind: string; lines: string[] }
type Period = { from: string; to: string }

export const TOOLS: Topic[] = ['repaired', 'given', 'teens', 'sessions', 'finished', 'volunteers', 'hours', 'spent']

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** "Théo B.", "THEO B" and "theo b." are one person. */
export const personKey = (name: string) => plain(name).replace(/[^a-z\s-]/g, '').replace(/\s+/g, ' ').trim()

/** Two spellings one letter apart, with the same last initial, might be one person. Code doesn't guess: it asks. */
export function lookAlike(a: string, b: string) {
  const [firstA, lastA = ''] = a.split(' '), [firstB, lastB = ''] = b.split(' ')
  if (a === b || lastA[0] !== lastB[0]) return false
  const [short, long] = firstA.length <= firstB.length ? [firstA, firstB] : [firstB, firstA]
  if (long.length - short.length > 1 || short.length < 3) return false
  let i = 0
  while (i < short.length && short[i] === long[i]) i++
  return short.length === long.length ? short.slice(i + 1) === long.slice(i + 1) : short.slice(i) === long.slice(i + 1)
}

export function whenIs(date: string | null, period: Period): 'in' | 'before' | 'after' | 'no-date' {
  if (!date) return 'no-date'
  if (date < period.from.slice(0, date.length)) return 'before'
  return date > period.to.slice(0, date.length) ? 'after' : 'in'
}

/** Money and half hours are added in hundredths, so 0.1 + 0.2 is 0.3. */
export const add = (numbers: number[]) => numbers.reduce((sum, n) => sum + Math.round(n * 100), 0) / 100

/** Groups counted facts by file: which lines, and what they come to. */
function partsOf(counted: { fact: Fact; amount: number }[]): Part[] {
  const files = [...new Set(counted.map((c) => c.fact.file))]
  return files.map((file) => {
    const mine = counted.filter((c) => c.fact.file === file)
    return { file, lines: [...new Set(mine.map((c) => c.fact.line))], sum: add(mine.map((c) => c.amount)) }
  })
}

const totalOf = (parts: Part[]) => add(parts.map((p) => p.sum))
const out = (fact: Fact, reason: Reason, amount?: number): LeftOut => ({ file: fact.file, line: fact.line, reason, ...(amount === undefined ? {} : { amount }) })

export function tally(sources: Source[], facts: Fact[], decisions: Decisions, period: Period) {
  const kindOf = new Map(sources.map((s) => [s.slug, s.kind]))
  const questions: Question[] = []
  const of = (kind: Fact['kind']) => facts.filter((f) => f.kind === kind)

  /** Each bike tag once: the first time it is ready, inside the period. */
  const bikes = (kind: 'repair' | 'handover') => {
    const counted: { fact: Fact; amount: number }[] = [], leftOut: LeftOut[] = [], seen = new Set<string>()
    for (const fact of of(kind)) {
      if (!fact.ref) continue
      const when = whenIs(fact.date, period)
      if (when !== 'in') leftOut.push(out(fact, when))
      else if (kind === 'repair' && fact.ready !== true) leftOut.push(out(fact, 'not-ready'))
      else if (seen.has(fact.ref)) leftOut.push(out(fact, 'repeat'))
      else { seen.add(fact.ref); counted.push({ fact, amount: 1 }) }
    }
    return { parts: partsOf(counted), leftOut }
  }

  /** Counts each different thing once, on the first line where it appears. */
  const different = (list: Fact[], what: (f: Fact) => string) => {
    const seen = new Set<string>()
    return partsOf(list.filter((f) => !seen.has(what(f)) && seen.add(what(f))).map((fact) => ({ fact, amount: 1 })))
  }

  const present = of('repair').filter((f) => whenIs(f.date, period) === 'in')
  const fullNames = new Set(present.filter((f) => f.who).map((f) => personKey(f.who!)).filter((k) => k.includes(' ')))
  /** "Devon" with no initial is somebody already on a sheet, if a Devon is there. It never adds a person twice. */
  const keyOf = (who: string) => { const k = personKey(who); return k.includes(' ') ? k : ([...fullNames].find((n) => n.split(' ')[0] === k) ?? k) }
  const names = [...new Set(present.filter((f) => f.who).map((f) => keyOf(f.who!)))]
  const sameAs = new Map<string, string>()
  let unsure = false
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
    if (!lookAlike(a, b)) return
    const id = `same:${[a, b].sort().join('|')}`
    if (decisions[id] === 'same') { sameAs.set(b, sameAs.get(a) ?? a); return }
    if (decisions[id] === 'two') return
    unsure = true
    const shown = (key: string) => present.find((f) => f.who && keyOf(f.who) === key)!.who!
    const first = (key: string) => key.split(' ')[0]
    const mentions = (line: string, key: string) => plain(line).split(/[^a-z]+/).includes(first(key))
    questions.push({
      id, kind: 'same-person', topic: 'teens', names: [shown(a), shown(b)],
      // a typed line that names both may settle it for Amara
      hints: sources.filter((s) => s.kind !== 'sheet').flatMap((s) => s.lines.flatMap((l, n) => (mentions(l, a) && mentions(l, b) ? [{ file: s.slug, line: n + 1 }] : []))),
    })
  }))

  const hourFacts = of('hours').filter((f) => f.amount && whenIs(f.date, period) === 'in')

  const spending: { fact: Fact; amount: number }[] = [], notSpent: LeftOut[] = [], receiptsSeen = new Set<string>()
  let oddDate = false
  for (const fact of of('expense')) {
    if (fact.amount === null) continue
    const id = [fact.ref, fact.date, fact.amount].join('|')
    if (kindOf.get(fact.file) !== 'receipt') { notSpent.push(out(fact, 'no-receipt', fact.amount)); continue }
    if (receiptsSeen.has(id)) { notSpent.push(out(fact, 'copy', fact.amount)); continue }
    receiptsSeen.add(id)
    if (whenIs(fact.date, period) === 'in') { spending.push({ fact, amount: fact.amount }); continue }
    const ask = `date:${fact.id}`
    if (decisions[ask] === 'count') spending.push({ fact, amount: fact.amount })
    else {
      notSpent.push(out(fact, decisions[ask] === 'leave' ? 'left-out' : fact.date ? (fact.date < period.from ? 'before' : 'after') : 'no-date', fact.amount))
      if (decisions[ask] !== 'leave') { oddDate = true; questions.push({ id: ask, kind: 'odd-date', topic: 'spent', file: fact.file, line: fact.line, date: fact.date ?? '', amount: fact.amount }) }
    }
  }

  const repaired = bikes('repair'), given = bikes('handover')
  const rows: Partial<Record<Topic, { parts: Part[]; leftOut: LeftOut[] }>> = {
    repaired, given,
    teens: { parts: different(present.filter((f) => f.who), (f) => { const k = keyOf(f.who!); return sameAs.get(k) ?? k }), leftOut: [] },
    sessions: { parts: different(present, (f) => f.date!), leftOut: [] },
    volunteers: { parts: different(hourFacts.filter((f) => f.who), (f) => personKey(f.who!)), leftOut: [] },
    hours: { parts: partsOf(hourFacts.map((fact) => ({ fact, amount: fact.amount! }))), leftOut: [] },
    spent: { parts: partsOf(spending), leftOut: notSpent },
  }

  const settle = (key: Topic): Value => {
    const { parts, leftOut } = rows[key] ?? { parts: [], leftOut: [] }
    const value: Value = { key, value: null, state: 'missing', parts, leftOut: [...leftOut], candidates: [], writtenTotal: null, chosen: false }
    const candidates: Candidate[] = parts.length ? [{ value: totalOf(parts), parts }] : []

    for (const s of of('statement').filter((f) => f.topic === key && f.amount !== null)) {
      if (s.nature !== 'result') { value.leftOut.push(out(s, s.nature ?? 'estimate', s.amount!)); continue }
      const part = { file: s.file, lines: [s.line], sum: s.amount! }
      if (parts.some((p) => p.file === s.file)) { // a total under its own rows: code can check that sum
        if (s.amount !== totalOf(parts.filter((p) => p.file === s.file))) value.writtenTotal = { file: s.file, line: s.line, amount: s.amount! }
        continue
      }
      const same = candidates.find((c) => c.value === s.amount)
      if (!same) candidates.push({ value: s.amount!, parts: [part] })
      else if (!parts.length || same.value !== totalOf(parts)) same.parts.push(part)
    }
    value.candidates = candidates

    if (decisions[`missing:${key}`] === 'unknown' && !candidates.length) return { ...value, state: 'unknown' }
    if (!candidates.length) {
      if (key !== 'grant') questions.push({ id: `missing:${key}`, kind: 'missing', topic: key })
      return value
    }
    let pick = candidates[0]
    if (candidates.length > 1) {
      const chosen = candidates.find((c) => String(c.value) === decisions[`pick:${key}`])
      if (!chosen) {
        questions.push({ id: `pick:${key}`, kind: 'disagree', topic: key, candidates, hints: value.leftOut.filter((l) => l.reason === 'part') })
        return { ...value, state: 'disagree' }
      }
      pick = chosen
      value.chosen = true
    }
    if ((key === 'teens' && unsure) || (key === 'spent' && oddDate)) return { ...value, state: 'asked' }
    return { ...value, value: pick.value, state: 'proven', parts: pick.parts }
  }

  const values = Object.fromEntries([...TOOLS, 'grant' as const].map((key) => [key, settle(key)])) as Record<Topic, Value>

  // Goals come from the funder's letter only, and are kept apart from results.
  const goals: Partial<Record<Topic, { value: number; file: string; line: number }>> = {}
  for (const f of of('statement')) {
    if (f.nature === 'goal' && f.topic && f.amount !== null && kindOf.get(f.file) === 'letter') goals[f.topic] ??= { value: f.amount, file: f.file, line: f.line }
  }

  const byCategory = [...new Set(spending.map((s) => s.fact.category ?? 'other'))].map((category) => {
    const mine = spending.filter((s) => (s.fact.category ?? 'other') === category)
    return { category, value: add(mine.map((s) => s.amount)), parts: partsOf(mine) }
  })
  const order: Question['kind'][] = ['missing', 'disagree', 'same-person', 'odd-date']
  questions.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  return { values, questions, goals, byCategory }
}

export type Tally = ReturnType<typeof tally>

/**
 * YOUR PIECE. How far is a result from its goal?
 * 46 bikes with a goal of 60: return 14. Goal reached or passed: return 0. No result yet (null): return null.
 * When it works, the report adds "so we are 14 short" after each goal. Check it with: npm run test:mine
 */
export function goalGap(result: number | null, goal: number): number | null {
  void result
  void goal
  return null
}
