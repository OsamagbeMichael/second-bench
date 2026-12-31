import { categoryWords, sections, topicWords, type Section, type SectionKey } from './sections.ts'
import { goalGap, type Tally } from './tally.ts'
import { fill, namesIn, nameWords, numbersIn, show } from './text.ts'
import type { Lang, Pair, Person, Topic } from './types.ts'

/** The goal is only ever written here, by code, and always with the word "goal" beside it. */
export function goalLine(topic: Topic, tally: Tally, lang: Lang): string | null {
  const goal = tally.goals[topic]?.value
  if (!goal) return null
  const value = tally.values[topic].value
  const gap = goalGap(value, goal), what = topicWords[topic][lang], n = show(topic, goal, lang)
  if (lang === 'en') return `Our goal was ${n} ${topic === 'finished' ? 'finishing the course' : what}${gap ? `, so we are ${gap} short` : gap === 0 ? ', and we reached it' : ''}.`
  return `Notre objectif était de ${n} ${topic === 'finished' ? 'jeunes au bout du cours' : what}${gap ? ` : il en manque ${gap}` : gap === 0 ? ', et nous l’avons atteint' : ''}.`
}

export type Row = { label: string; value: number; category: string }
export const moneyRows = (tally: Tally, lang: Lang): Row[] =>
  tally.byCategory.map((c) => ({ label: (categoryWords[c.category] ?? categoryWords.other)[lang], value: c.value, category: c.category }))

/** One section as finished sentences. A sentence is null while a number in it is still open. */
export function sectionLines(section: Section, pairs: Pair[], tally: Tally, lang: Lang): (string | null)[] {
  return [
    ...pairs.map((p) => fill(p[lang], tally.values, lang)),
    ...section.tokens.map((t) => goalLine(t, tally, lang)).filter((l) => l !== null),
    ...(section.key === 'money' && tally.values.spent.value !== null ? moneyRows(tally, lang).map((r) => `${r.label} ${show('spent', r.value, lang, true)}`) : []),
  ]
}

/** The last look before anything is approved or downloaded. Works on the finished words, whoever wrote them. */
export function stopReasons(section: Section, pairs: Pair[], tally: Tally, people: Person[]): string[] {
  const reasons: string[] = []
  const en = sectionLines(section, pairs, tally, 'en'), fr = sectionLines(section, pairs, tally, 'fr')
  if (!pairs.length) reasons.push('This answer is empty.')
  if (en.includes(null) || fr.includes(null)) {
    const open = section.tokens.filter((t) => tally.values[t].value === null && tally.values[t].state !== 'unknown')
    reasons.push(`Still open: ${open.map((t) => topicWords[t].en).join(', ')}.`)
  }
  const young = nameWords(people)
  const names = namesIn([...en, ...fr].join('\n'), young)
  if (names.length) reasons.push(`Take out the name ${names.join(', ')}.`)
  const list = (lines: (string | null)[], lang: Lang) => lines.flatMap((l) => (l ? numbersIn(l, lang) : [])).sort((a, b) => a - b).join(' ')
  if (list(en, 'en') !== list(fr, 'fr')) reasons.push('The English and the French have different numbers.')
  return reasons
}

export const sectionByKey = (key: string) => sections.find((s) => s.key === key)
export type { SectionKey }
