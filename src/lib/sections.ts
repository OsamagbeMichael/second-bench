import type { Topic } from './types.ts'

export type SectionKey = 'bikes' | 'people' | 'volunteers' | 'money' | 'problems' | 'change'
export type Section = { key: SectionKey; en: string; fr: string; ask: string; tokens: Topic[]; events: 'problem' | 'progress' | null }

/** The funder's six questions, in order. */
export const sections: Section[] = [
  { key: 'bikes', en: 'The bikes', fr: 'Les vélos', ask: 'How many bikes did you repair, and how many did you give away?', tokens: ['repaired', 'given'], events: null },
  { key: 'people', en: 'The young people', fr: 'Les jeunes', ask: 'Who took part, and how many finished?', tokens: ['teens', 'sessions', 'finished'], events: null },
  { key: 'volunteers', en: 'The volunteers', fr: 'Les bénévoles', ask: 'What did volunteers contribute?', tokens: ['volunteers', 'hours'], events: null },
  { key: 'money', en: 'The money', fr: "L'argent", ask: 'How was the money spent?', tokens: ['spent', 'grant'], events: null },
  { key: 'problems', en: 'What did not go to plan', fr: 'Ce qui ne s’est pas passé comme prévu', ask: 'What did not go to plan?', tokens: [], events: 'problem' },
  { key: 'change', en: 'What changed', fr: 'Ce qui a changé', ask: 'What changed for the young people?', tokens: [], events: 'progress' },
]

/** What each number means, for the AI, the screen and the edit box. */
export const topicWords: Record<Topic, { en: string; fr: string; means: string }> = {
  repaired: { en: 'bikes repaired', fr: 'vélos réparés', means: 'bikes repaired and ready in the period' },
  given: { en: 'bikes given away', fr: 'vélos remis', means: 'repaired bikes given away in the period' },
  teens: { en: 'young people', fr: 'jeunes', means: 'different young people who came at least once' },
  sessions: { en: 'repair nights', fr: 'soirées de réparation', means: 'repair nights held in the period' },
  finished: { en: 'finished the course', fr: 'ont terminé le cours', means: 'young people who finished the course' },
  volunteers: { en: 'volunteers', fr: 'bénévoles', means: 'different volunteers who gave time' },
  hours: { en: 'volunteer hours', fr: 'heures de bénévolat', means: 'hours given by volunteers, all together' },
  spent: { en: 'spent', fr: 'dépensés', means: 'dollars spent, with receipts. The $ sign is already in it' },
  grant: { en: 'grant', fr: 'subvention', means: 'dollars in the whole grant. The $ sign is already in it' },
}

export const categoryWords: Record<string, { en: string; fr: string }> = {
  parts: { en: 'Parts', fr: 'Pièces' }, tools: { en: 'Tools', fr: 'Outils' }, travel: { en: 'Travel', fr: 'Déplacements' },
  food: { en: 'Food', fr: 'Nourriture' }, safety: { en: 'Safety gear', fr: 'Équipement de sécurité' }, other: { en: 'Other', fr: 'Autre' },
}
