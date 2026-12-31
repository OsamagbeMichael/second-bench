import 'server-only'
import { AiError, askAi, fingerprint, jobs, modelName, type AnswerOf, type Job } from './ai'
import { recordedAnswer } from './base'
import { db } from './db'

const dailyLimit = () => Number(process.env.AI_DAILY_LIMIT) || 15
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())
export type Asked<J extends Job> = { answer: AnswerOf<J>; recorded: boolean; model: string; ms: number }

/** Uses a recorded or saved answer when there is one. Only a new question goes to the AI, up to the daily limit. */
export async function askOnce<J extends Job>(job: J, question: string): Promise<Asked<J>> {
  const old = recordedAnswer(job, question)
  if (old) return { answer: old.answer as AnswerOf<J>, recorded: true, model: old.model, ms: old.ms }

  const key = [process.env.AI_RUNNER, modelName(), fingerprint(job, question)].join(':')
  const [saved] = await db()<{ answer: unknown }[]>`select answer from ai_answers where key = ${key}`
  const known = jobs[job].schema.safeParse(saved?.answer)
  if (known.success) return { answer: known.data as AnswerOf<J>, recorded: true, model: modelName(), ms: 0 }
  if (!process.env.AI_RUNNER) throw new AiError('No live AI is switched on')

  // One statement, so two visitors at the same moment can't both take the last call.
  const [allowed] = await db()`
    insert into ai_days (day, calls) values (${today()}, 1)
    on conflict (day) do update set calls = ai_days.calls + 1 where ai_days.calls < ${dailyLimit()}
    returning calls`
  if (!allowed) throw new AiError('The AI has reached its limit for today')

  const start = Date.now()
  const answer = await askAi(job, question)
  await db()`insert into ai_answers (key, answer) values (${key}, ${db().json(answer as never)}) on conflict do nothing`
  return { answer, recorded: false, model: modelName(), ms: Date.now() - start }
}
