import { describe, expect, it } from 'vitest'
import { fill, hideNames, namesIn, nameWords, numbersIn, numberWords, show, troubles } from './text'
import type { Pair, Person, Topic, Value } from './types'

const people: Person[] = [
  { name: 'Will N.', role: 'young person' }, { name: 'Théo B.', role: 'young person' }, { name: 'Sami K.', role: 'young person' }, { name: 'Noor A.', role: 'young person' }, { name: 'Maya T.', role: 'young person' },
  { name: 'Dana Whitlock', role: 'volunteer' }, { name: 'Jean-Marc Pilon', role: 'volunteer' }, { name: 'Leila K.', role: 'parent' },
]
const names = nameWords(people)

describe('numbers', () => {
  it('formats money for each language', () => {
    expect(show('spent', 2509.97, 'en')).toBe('$2,509.97')
    expect(show('spent', 2509.97, 'fr').replace(/\s/g, ' ')).toBe('2 509,97 $')
    expect(show('hours', 206.5, 'fr')).toBe('206,5')
  })
  it('reads both forms as the same number', () => {
    expect(numbersIn('$2,509.97 and 46', 'en')).toEqual([2509.97, 46])
    expect(numbersIn('2\u00a0509,97 $ et 46', 'fr')).toEqual([2509.97, 46])
  })
  it('knows number words, but not the month Sept', () => {
    expect(numberWords('Nine teens')).toEqual([9])
    expect(numberWords('sept vélos')).toEqual([7])
    expect(numberWords('Sept 8')).toEqual([])
  })
  it('keeps a sentence open while a number is missing', () => {
    const v = (value: number | null, state: Value['state']) => ({ value, state }) as Value
    const values = { repaired: v(46, 'proven'), finished: v(null, 'missing'), given: v(null, 'unknown') } as Record<Topic, Value>
    expect(fill('We repaired {repaired} bikes.', values, 'en')).toBe('We repaired 46 bikes.')
    expect(fill('{finished} finished.', values, 'en')).toBeNull()
    expect(fill('{given} vélos', values, 'fr')).toBe('(nombre non consigné) vélos')
  })
})

describe('names', () => {
  it('finds names with or without accents and capitals', () => {
    expect(namesIn('THEO fixed it with sami', names)).toEqual(['THEO', 'sami'])
  })
  it('knows Will the person from will the word', () => {
    expect(namesIn('We will meet Will', names)).toEqual(['Will'])
  })
  it('does not find names inside longer words', () => expect(namesIn('We mayalso samite', names)).toEqual([]))
  it('hides every name before the writer sees the line', () => {
    expect(hideNames("Nov 24, Dana: Will rebuilt a rear wheel. Will N. smiled", names)).toBe('Nov 24, [volunteer]: [young person] rebuilt a rear wheel. [young person] smiled')
    expect(hideNames('Maya and Noor showed the two new kids', names)).toBe('[young person] and [young person] showed the two new kids')
    expect(hideNames('Oct 21, Jean-Marc: On manque de tubes. From: Leila K.', names)).toBe('Oct 21, [volunteer]: On manque de tubes. From: [parent]')
  })
})

describe('one sentence of the report', () => {
  const ctx = { tokens: ['repaired', 'given'], names, evidence: [{ id: 'chat:6', text: 'No sessions Nov 10 or Nov 17. He now fixes bikes for half our street.' }] }
  const kinds = (p: Partial<Pair>) => troubles({ en: '', fr: '', proof: [], ...p }, ctx).map((t) => t.kind)
  it('accepts a number from the files', () => expect(kinds({ en: 'We repaired {repaired} bikes.', fr: 'Nous avons réparé {repaired} vélos.' })).toEqual([]))
  it('refuses a claim with no proof', () => expect(kinds({ en: 'Confidence grew.', fr: 'La confiance a grandi.' })).toEqual(['no-proof']))
  it('refuses a source that does not exist', () => expect(kinds({ en: 'It leaked.', fr: 'Il y a eu une fuite.', proof: ['chat:99'] })).toEqual(['no-proof']))
  it('refuses a number typed by the AI, in digits or words', () => {
    expect(kinds({ en: 'We repaired {repaired}, not 60.', fr: 'Nous avons réparé {repaired}, pas 60.' })).toEqual(['number'])
    expect(kinds({ en: 'Of {repaired}, nine were red.', fr: 'Sur {repaired}, neuf étaient rouges.' })).toEqual(['number'])
  })
  it('refuses different numbers in the two languages', () => expect(kinds({ en: 'We gave {given}.', fr: 'Nous avons réparé {repaired}.' })).toEqual(['different-tokens']))
  it('refuses a number that is in one language only', () => {
    expect(kinds({ en: 'No sessions on Nov 10 or Nov 17.', fr: 'Aucune séance le 10 novembre.', proof: ['chat:6'] })).toEqual(['different-numbers'])
    expect(kinds({ en: 'No sessions on Nov 10 or Nov 17.', fr: 'Aucune séance les 10 et 17 novembre.', proof: ['chat:6'] })).toEqual([])
  })
  it('refuses a name, in either language', () => expect(kinds({ en: 'A teen came to {repaired}.', fr: 'Théo est venu à {repaired}.' })).toEqual(['name']))
  it('refuses an invented quote and accepts a real one', () => {
    expect(kinds({ en: 'A parent wrote, "He loves it."', fr: 'Un parent a écrit : « Il adore. »', proof: ['chat:6'] })).toEqual(['quote'])
    expect(kinds({ en: 'A parent wrote, "He now fixes bikes for half our street."', fr: 'Un parent a écrit : « Il répare maintenant des vélos. » (traduction)', proof: ['chat:6'] })).toEqual([])
  })
})
