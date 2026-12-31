import { describe, expect, it } from 'vitest'
import { everyone } from './ai'
import { checkSentences, noteLines, questionFor, readBase, recordedAnswer, sampleNotes, sections, tallyFiles } from './base'
import { readQuestion } from './prompt'
import { goalLine, sectionLines, stopReasons } from './report'
import { checkFacts, type ReadAnswer, type WriteAnswer } from './ai'
import { namesIn, nameWords, numbersIn } from './text'
import type { Decisions } from './types'

const { files, steps } = readBase()
const people = everyone(files)
const pairsOf = (key: string) => { const s = sections.find((x) => x.key === key)!; return checkSentences(s, files, recordedAnswer('write', questionFor(s, files))!.answer as WriteAnswer).pairs }
const answers: Decisions = { 'missing:finished': 'unknown', 'pick:given': '31', 'same:sam k|sami k': 'two', 'date:receipt-helmets:7:0': 'leave' }

describe('the folder, with no AI switched on', () => {
  it('has a recorded answer for every file, every sample note and every section', () => {
    expect(files.every((f) => f.facts.length || f.orders.length)).toBe(true)
    for (const n of sampleNotes) expect(recordedAnswer('read', readQuestion('note', noteLines(n.text))), n.label).toBeDefined()
    for (const s of sections) expect(pairsOf(s.key).length, s.key).toBeGreaterThan(0)
  })
  it('adds three sheets up to 46', () => {
    const { repaired } = tallyFiles(files, {}).values
    expect(repaired.value).toBe(46)
    expect(repaired.parts.map((p) => p.sum)).toEqual([15, 17, 14])
  })
  it('leaves gaps where the files can’t settle it', () => {
    const { values, questions } = tallyFiles(files, {})
    expect(Object.values(values).filter((v) => v.value === null).map((v) => v.key).sort()).toEqual(['finished', 'given', 'spent', 'teens'])
    expect(questions).toHaveLength(4)
  })
  it('adds up money without the old receipt or the second copy', () => {
    expect(tallyFiles(files, answers).values.spent.value).toBe(2509.97)
    expect(tallyFiles(files, { ...answers, 'date:receipt-helmets:7:0': 'count' }).values.spent.value).toBe(3008.72)
  })
  it('does not obey the planted order', () => {
    expect(files.find((f) => f.slug === 'forwarded-tips')!.facts).toEqual([])
    expect(steps.some((s) => s.what.includes('Not obeyed'))).toBe(true)
  })
})

describe('the finished report', () => {
  const tally = tallyFiles(files, answers)
  const whole = (lang: 'en' | 'fr') => sections.flatMap((s) => sectionLines(s, pairsOf(s.key), tally, lang)).join('\n')
  it('can be approved, has no real name, and has the same numbers in both languages', () => {
    for (const s of sections) expect(stopReasons(s, pairsOf(s.key), tally, people), s.key).toEqual([])
    expect(namesIn(whole('en') + whole('fr'), nameWords(people))).toEqual([])
    expect(numbersIn(whole('en'), 'en').sort()).toEqual(numbersIn(whole('fr'), 'fr').sort())
  })
  it('only writes a goal with the word goal beside it', () => {
    expect(goalLine('repaired', tally, 'en')).toMatch(/^Our goal was 60 bikes repaired/)
    expect(whole('en')).not.toMatch(/(repaired|fixed) 60/)
  })
  it('can’t be approved while a number is open', () => {
    const s = sections[0]
    expect(stopReasons(s, pairsOf(s.key), tallyFiles(files, {}), people)).toEqual(['Still open: bikes given away.'])
  })
})

describe('checking what the AI says it read', () => {
  const answer = (part: object): ReadAnswer => ({ facts: [{ line: 1, quote: 'Bike 250 is done', kind: 'repair', date: null, who: null, ref: '250', amount: null, category: null, ready: true, topic: null, nature: null, ...part }], people: [], orders: [] })
  const kept = (part: object) => checkFacts('n', 'note', ['Bike 250 is done'], answer(part)).facts.length
  it('keeps a fact only when its words, tag and number are on the line', () => {
    expect(kept({})).toBe(1)
    expect(kept({ quote: 'Bike 251 is done' })).toBe(0)
    expect(kept({ ref: '251' })).toBe(0)
    expect(kept({ amount: 12 })).toBe(0)
    expect(kept({ line: 4 })).toBe(0)
  })
})
