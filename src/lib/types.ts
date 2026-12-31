export const KINDS = ['repair', 'handover', 'hours', 'expense', 'statement', 'event'] as const
export const TOPICS = ['repaired', 'given', 'teens', 'sessions', 'finished', 'volunteers', 'hours', 'spent', 'grant'] as const
export const NATURES = ['result', 'part', 'estimate', 'plan', 'goal'] as const
export const EVENTS = ['problem', 'progress'] as const
export const ROLES = ['young person', 'volunteer', 'parent', 'staff'] as const

export type Topic = (typeof TOPICS)[number]
export type Role = (typeof ROLES)[number]
export type Person = { name: string; role: Role }

/** One thing one line of one file says. */
export type Fact = {
  id: string
  file: string
  line: number
  quote: string
  kind: (typeof KINDS)[number]
  /** YYYY-MM-DD, or YYYY-MM on the hours sheet. */
  date: string | null
  who: string | null
  /** Bike tag or receipt number. */
  ref: string | null
  amount: number | null
  category: string | null
  ready: boolean | null
  topic: Topic | null
  nature: (typeof NATURES)[number] | null
}

export type Reason = 'before' | 'after' | 'no-date' | 'not-ready' | 'repeat' | 'copy' | 'left-out' | 'no-receipt' | 'estimate' | 'plan' | 'goal' | 'part'
/** Lines of one file that count, and what they add up to. */
export type Part = { file: string; lines: number[]; sum: number }
export type LeftOut = { file: string; line: number; reason: Reason; amount?: number }
export type Candidate = { value: number; parts: Part[] }
export type State = 'proven' | 'missing' | 'disagree' | 'asked' | 'unknown'

export type Value = {
  key: Topic
  value: number | null
  state: State
  parts: Part[]
  leftOut: LeftOut[]
  /** When files disagree: every number, with its proof. */
  candidates: Candidate[]
  /** A total written on a page that is not what its own rows add up to. */
  writtenTotal: { file: string; line: number; amount: number } | null
  /** Amara chose between sources. */
  chosen: boolean
}

export type Question =
  | { id: string; kind: 'missing'; topic: Topic }
  | { id: string; kind: 'disagree'; topic: Topic; candidates: Candidate[]; hints: { file: string; line: number }[] }
  | { id: string; kind: 'same-person'; topic: 'teens'; names: [string, string]; hints: { file: string; line: number }[] }
  | { id: string; kind: 'odd-date'; topic: 'spent'; file: string; line: number; date: string; amount: number }

/** Amara's answers, by question id. */
export type Decisions = Record<string, string>
export type Pair = { en: string; fr: string; proof: string[] }
export type Lang = 'en' | 'fr'
