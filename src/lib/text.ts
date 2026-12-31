import { plain } from './tally.ts'
import type { Lang, Pair, Person, Role, Topic, Value } from './types.ts'

/** Everything that happens to words after the AI wrote them. No AI in this file. */
const TOKEN = /\{([a-z]+)\}/g
export const tokensIn = (text: string) => [...text.matchAll(TOKEN)].map((m) => m[1])

const money = new Set<string>(['spent', 'grant'])
const nf = (lang: Lang, cents: boolean) => new Intl.NumberFormat(lang === 'en' ? 'en-CA' : 'fr-CA', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })
/** `cents` is for tables, where $315 sits under $1,284.36. */
export function show(key: string, n: number, lang: Lang, cents = false) {
  const text = nf(lang, money.has(key) && (cents || n % 1 !== 0)).format(n).replace(/\u202f/g, '\u00a0')
  if (!money.has(key)) return text
  return lang === 'en' ? `$${text}` : `${text}\u00a0$`
}

/** A sentence cut into plain words and number slots, ready to show or print. */
export type Bit = { text: string } | { token: Topic }
export function bits(sentence: string): Bit[] {
  return sentence.split(/(\{[a-z]+\})/).filter(Boolean).map((s) => (/^\{[a-z]+\}$/.test(s) ? { token: s.slice(1, -1) as Topic } : { text: s }))
}

export const notRecorded = { en: '(number not recorded)', fr: '(nombre non consigné)' }
/** The finished sentence. Returns null while a number is still open. */
export function fill(sentence: string, values: Record<Topic, Value>, lang: Lang): string | null {
  let open = false
  const text = sentence.replace(TOKEN, (_, key: Topic) => {
    const v = values[key]
    if (v?.state === 'unknown') return notRecorded[lang]
    if (!v || v.value === null) { open = true; return '' }
    return show(key, v.value, lang)
  })
  return open ? null : text
}

/** Every number in a text, in one form: 2,509.97 and the French 2 509,97 both become 2509.97. */
export function numbersIn(text: string, lang: Lang): number[] {
  const found = lang === 'en'
    ? text.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g)
    : text.match(/\d{1,3}(?:[\u0020\u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g)
  return (found ?? []).map((n) => Number(lang === 'en' ? n.replace(/,/g, '') : n.replace(/[\u0020\u00a0\u202f]/g, '').replace(',', '.')))
}

const words: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100,
  deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100,
}
/** Numbers written as words, too: "nine teens" is 9. "Sept 8" is a date, so "sept" before a digit doesn't count. */
export const numberWords = (text: string) => [...plain(text).matchAll(/[a-z]+/g)]
  .filter((m) => !(m[0] === 'sept' && /^[.\s]*\d/.test(plain(text).slice(m.index + 4))))
  .map((m) => words[m[0]]).filter(Boolean)
export const allNumbers = (text: string) => new Set([...numbersIn(text, 'en'), ...numbersIn(text, 'fr'), ...numberWords(text)])

// These names are also everyday words, so only the capital-letter form counts as a name.
const alsoWords = new Set(['will', 'mark', 'rose', 'grace', 'may', 'hope', 'faith', 'joy', 'art', 'bill', 'summer', 'dawn', 'pat', 'sunny', 'jade', 'ruby', 'marc', 'blanche', 'claire', 'olive', 'jean'])
type Name = { word: string; role: Role }
/** First names, and last names longer than an initial. */
export function nameWords(people: Person[]): Name[] {
  const all = people.flatMap((p) => p.name.split(/[\s-]+/).map((w) => ({ word: plain(w).replace(/[^a-z]/g, ''), role: p.role }))).filter((n) => n.word.length > 1)
  // a young person's role wins when two people share a name
  all.sort((a, b) => Number(b.role === 'young person') - Number(a.role === 'young person'))
  return all.filter((n, i) => all.findIndex((x) => x.word === n.word) === i)
}

const isName = (word: string, names: Name[]) => {
  const found = names.find((n) => n.word === plain(word))
  return found && (!alsoWords.has(found.word) || word[0] !== word[0].toLowerCase()) ? found : undefined
}
export function namesIn(text: string, names: Name[]) {
  return [...new Set((text.match(/\p{L}[\p{L}\p{M}]*/gu) ?? []).filter((w) => isName(w, names)))]
}
/** Swaps every known name for what the person is, before the writing AI sees the line. */
export function hideNames(text: string, names: Name[]) {
  return text.replace(/\p{L}[\p{L}\p{M}]*(?:[\s-]+(?:\p{L}[\p{L}\p{M}]+|\p{Lu}\.))?/gu, (match) => {
    const [first] = match.split(/[\s-]+/)
    const name = isName(first, names)
    if (!name) {
      // the second word of the match may be a name on its own
      const rest = match.slice(first.length)
      return rest ? first + rest.replace(/\p{L}[\p{L}\p{M}]+/u, (w) => (isName(w, names) ? `[${isName(w, names)!.role}]` : w)) : match
    }
    const rest = match.slice(first.length)
    const isLast = /^[\s-]+\p{Lu}\.$/u.test(rest) || (rest && isName(rest.replace(/^[\s-]+/, ''), names))
    return `[${name.role}]${isLast ? '' : rest}`
  })
}

export type Evidence = { id: string; text: string }
export type Trouble =
  | { kind: 'no-proof' } | { kind: 'bad-token'; what: string } | { kind: 'different-tokens' } | { kind: 'different-numbers' }
  | { kind: 'number'; what: string } | { kind: 'name'; what: string } | { kind: 'quote'; what: string }

/** Goes over one sentence in both languages. An empty list means it may go in the report. */
export function troubles(pair: Pair, ctx: { tokens: string[]; evidence: Evidence[]; names: Name[] }): Trouble[] {
  const list: Trouble[] = []
  const en = tokensIn(pair.en), fr = tokensIn(pair.fr)
  const cited = ctx.evidence.filter((e) => pair.proof.includes(e.id)).map((e) => e.text).join('\n')
  for (const t of new Set([...en, ...fr])) if (!ctx.tokens.includes(t)) list.push({ kind: 'bad-token', what: t })
  if ([...en].sort().join() !== [...fr].sort().join()) list.push({ kind: 'different-tokens' })
  if (!en.length && !cited && !pair.proof.includes('amara')) list.push({ kind: 'no-proof' })
  const allowed = allNumbers(cited)
  const bare = (text: string) => text.replace(TOKEN, ' ')
  const typed = [...numbersIn(bare(pair.en), 'en'), ...numbersIn(bare(pair.fr), 'fr'), ...numberWords(bare(pair.en)), ...numberWords(bare(pair.fr))]
  for (const n of new Set(typed)) if (!allowed.has(n)) list.push({ kind: 'number', what: String(n) })
  // Same numbers in both languages, whether written 2 or two.
  const all = (text: string, lang: Lang) => [...new Set([...numbersIn(bare(text), lang), ...numberWords(bare(text))])].sort((a, b) => a - b).join()
  if (all(pair.en, 'en') !== all(pair.fr, 'fr')) list.push({ kind: 'different-numbers' })
  for (const n of namesIn(`${pair.en}\n${pair.fr}`, ctx.names)) list.push({ kind: 'name', what: n })
  // Words in quotation marks must be somebody's real words. The French may translate them.
  for (const [, quote] of pair.en.matchAll(/[“"]([^”"]+)[”"]/g)) {
    const loose = (s: string) => plain(s).replace(/[^a-z0-9]+/g, ' ').trim()
    if (!loose(cited).includes(loose(quote))) list.push({ kind: 'quote', what: quote })
  }
  return list
}
