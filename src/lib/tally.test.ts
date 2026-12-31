import { describe, expect, it } from 'vitest'
import { lookAlike, personKey, tally, whenIs, type Source } from './tally'
import type { Decisions, Fact } from './types'

const PERIOD = { from: '2026-09-01', to: '2026-11-30' }
let n = 0
const fact = (f: Partial<Fact>): Fact => ({ id: `f${++n}`, file: 'sheet-1', line: n, quote: '', kind: 'repair', date: '2026-10-06', who: null, ref: null, amount: null, category: null, ready: true, topic: null, nature: null, ...f })
const sources: Source[] = [
  { slug: 'sheet-1', kind: 'sheet', lines: [] }, { slug: 'sheet-2', kind: 'sheet', lines: [] }, { slug: 'log', kind: 'log', lines: [] }, { slug: 'board', kind: 'photo', lines: [] }, { slug: 'letter', kind: 'letter', lines: [] },
  { slug: 'r1', kind: 'receipt', lines: [] }, { slug: 'r2', kind: 'receipt', lines: [] }, { slug: 'chat', kind: 'messages', lines: ['hello', 'Sami and his cousin Sam both came'] }, { slug: 'hours', kind: 'hours', lines: [] },
]
const run = (facts: Fact[], decisions: Decisions = {}) => tally(sources, facts, decisions, PERIOD)
const say = (topic: Fact['topic'], amount: number, nature: Fact['nature'], file = 'chat') => fact({ kind: 'statement', topic, amount, nature, file, ready: null })

describe('bikes', () => {
  it('counts one tag once, across sheets', () => {
    const { values } = run([fact({ ref: '1' }), fact({ ref: '2' }), fact({ ref: '1', file: 'sheet-2' }), fact({ ref: '3', file: 'sheet-2' })])
    expect(values.repaired.value).toBe(3)
    expect(values.repaired.parts.map((p) => p.sum)).toEqual([2, 1])
    expect(values.repaired.leftOut.map((l) => l.reason)).toEqual(['repeat'])
  })
  it('counts a bike when it is ready, not when it was started', () => {
    const { values } = run([fact({ ref: '1', ready: false }), fact({ ref: '1', file: 'sheet-2' })])
    expect(values.repaired.parts).toMatchObject([{ file: 'sheet-2', sum: 1 }])
  })
  it('leaves out other dates and missing dates, and says so', () => {
    const { values } = run([fact({ ref: '1' }), fact({ ref: '2', date: '2026-08-25' }), fact({ ref: '3', date: '2026-12-01' }), fact({ ref: '4', date: null })])
    expect(values.repaired.value).toBe(1)
    expect(values.repaired.leftOut.map((l) => l.reason)).toEqual(['before', 'after', 'no-date'])
  })
})

describe('sources that disagree', () => {
  const log = [fact({ kind: 'handover', ref: '1', file: 'log' }), fact({ kind: 'handover', ref: '2', file: 'log' })]
  it('shows both and picks neither', () => {
    const { values, questions } = run([...log, say('given', 5, 'result', 'board')])
    expect(values.given).toMatchObject({ value: null, state: 'disagree' })
    expect(values.given.candidates.map((c) => c.value)).toEqual([2, 5])
    expect(questions.some((q) => q.id === 'pick:given')).toBe(true)
  })
  it('uses the one Amara picks, and keeps its proof', () => {
    const { values } = run([...log, say('given', 5, 'result', 'board')], { 'pick:given': '5' })
    expect(values.given).toMatchObject({ value: 5, state: 'proven', chosen: true, parts: [{ file: 'board' }] })
  })
  it('asks again if the picked number is gone', () => {
    expect(run([...log, say('given', 5, 'result', 'board')], { 'pick:given': '9' }).values.given.state).toBe('disagree')
  })
  it('is quiet when they agree', () => expect(run([...log, say('given', 2, 'result', 'board')]).values.given).toMatchObject({ value: 2, state: 'proven' }))
})

describe('goals, plans and guesses are never results', () => {
  for (const nature of ['goal', 'plan', 'estimate', 'part'] as const) {
    it(`${nature}: stays a gap`, () => {
      const { values } = run([say('finished', 14, nature)])
      expect(values.finished).toMatchObject({ value: null, state: 'missing', leftOut: [{ reason: nature, amount: 14 }] })
    })
  }
  it('takes goals from the letter only', () => {
    expect(run([say('repaired', 60, 'goal', 'letter'), say('repaired', 80, 'goal', 'board')]).goals.repaired?.value).toBe(60)
  })
})

describe('people', () => {
  it('one person, many spellings', () => {
    expect(new Set(['Théo B.', 'THEO B.', 'Theo B', ' theo  b.'].map(personKey)).size).toBe(1)
    expect(run([fact({ ref: '1', who: 'Théo B.' }), fact({ ref: '2', who: 'THEO B' })]).values.teens.value).toBe(1)
  })
  it('a first name alone does not add someone already there', () => {
    expect(run([fact({ ref: '1', who: 'Devon C.' }), fact({ ref: '2', who: 'Devon' })]).values.teens.value).toBe(1)
    expect(run([fact({ ref: '1', who: 'Devon C.' }), fact({ ref: '2', who: 'Kai' })]).values.teens.value).toBe(2)
  })
  it('asks about names one letter apart', () => {
    expect(lookAlike('sam k', 'sami k')).toBe(true)
    expect(lookAlike('sam k', 'sami b')).toBe(false)
    expect(lookAlike('ines f', 'devon f')).toBe(false)
    const facts = [fact({ ref: '1', who: 'Sam K.' }), fact({ ref: '2', who: 'Sami K.' })]
    const open = run(facts)
    expect(open.values.teens).toMatchObject({ value: null, state: 'asked' })
    expect(open.questions.find((q) => q.kind === 'same-person')).toMatchObject({ hints: [{ file: 'chat', line: 2 }] })
    expect(run(facts, { 'same:sam k|sami k': 'same' }).values.teens.value).toBe(1)
    expect(run(facts, { 'same:sam k|sami k': 'two' }).values.teens.value).toBe(2)
  })
})

describe('money and hours', () => {
  const receipt = (file: string, ref: string, amount: number, date = '2026-10-01') => fact({ kind: 'expense', file, ref, amount, date, category: 'parts', ready: null })
  it('adds cents exactly', () => expect(run([receipt('r1', '1', 0.1), receipt('r2', '2', 0.2)]).values.spent.value).toBe(0.3))
  it('counts a receipt and its photo once', () => {
    const { values } = run([receipt('r1', '7', 20), receipt('r2', '7', 20)])
    expect(values.spent).toMatchObject({ value: 20, leftOut: [{ reason: 'copy' }] })
  })
  it('asks about a receipt from another year', () => {
    const facts = [receipt('r1', '1', 20), receipt('r2', '2', 5, '2025-10-01')]
    const open = run(facts), id = open.questions.find((q) => q.kind === 'odd-date')!.id
    expect(open.values.spent.value).toBeNull()
    expect(run(facts, { [id]: 'count' }).values.spent.value).toBe(25)
    expect(run(facts, { [id]: 'leave' }).values.spent.value).toBe(20)
  })
  it('does not count spending with no receipt', () => expect(run([receipt('chat', '', 45)]).values.spent).toMatchObject({ value: null, leftOut: [{ reason: 'no-receipt' }] }))
  it('trusts the rows over the total written under them, and shows the difference', () => {
    const h = (who: string, amount: number) => fact({ kind: 'hours', file: 'hours', who, amount, date: '2026-09' })
    const { values } = run([h('Gord', 4), h('Lise', 2.5), say('hours', 9, 'result', 'hours')])
    expect(values.hours).toMatchObject({ value: 6.5, writtenTotal: { amount: 9 } })
    expect(values.volunteers.value).toBe(2)
  })
  it('knows the period by month too', () => expect([whenIs('2026-08', PERIOD), whenIs('2026-11', PERIOD), whenIs('2026-12-01', PERIOD)]).toEqual(['before', 'in', 'after']))
})
