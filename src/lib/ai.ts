import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { openModelNotes, readPrompt, writePrompt } from './prompt.ts'
import { allNumbers, namesIn, nameWords, numbersIn } from './text.ts'
import { KINDS, NATURES, ROLES, TOPICS, type Fact, type Pair, type Person } from './types.ts'

export const readSchema = z.object({
  facts: z.array(z.object({
    line: z.number().int(), quote: z.string(), kind: z.enum(KINDS), date: z.string().nullable(), who: z.string().nullable(), ref: z.string().nullable(),
    amount: z.number().nullable(), category: z.string().nullable(), ready: z.boolean().nullable(), topic: z.enum(TOPICS).nullable(), nature: z.enum(NATURES).nullable(),
  })),
  people: z.array(z.object({ name: z.string(), role: z.enum(ROLES) })),
  orders: z.array(z.number().int()),
})
export const writeSchema = z.object({ sentences: z.array(z.object({ en: z.string(), fr: z.string(), proof: z.array(z.string()) })) })
export type ReadAnswer = z.infer<typeof readSchema>
export type WriteAnswer = z.infer<typeof writeSchema>

/** The two jobs the AI has. Same runner, different prompt and answer shape. */
export const jobs = {
  read: { system: readPrompt, schema: readSchema },
  write: { system: writePrompt, schema: writeSchema },
} as const
export type Job = keyof typeof jobs
export type AnswerOf<J extends Job> = z.infer<(typeof jobs)[J]['schema']>

export class AiError extends Error {}

/** The same rules and the same question always give the same fingerprint. */
export const fingerprint = (job: Job, question: string) => createHash('sha256').update(`${jobs[job].system}\n${question}`).digest('hex')

export const modelName = () => process.env.AI_MODEL || { groq: 'openai/gpt-oss-120b', 'claude-code': 'sonnet', api: 'claude-opus-5-6' }[process.env.AI_RUNNER ?? ''] || 'none'

/** AI_RUNNER picks who answers. The prompts, the answer shapes and the checks stay the same. */
export async function askAi<J extends Job>(job: J, question: string): Promise<AnswerOf<J>> {
  const runner = process.env.AI_RUNNER
  const answer = runner === 'groq' ? await groq(job, question)
    : runner === 'claude-code' && process.env.NODE_ENV !== 'production' ? await claudeCode(job, question)
    : runner === 'api' ? await api(job, question)
    : null
  if (answer === null) throw new AiError('No live AI is switched on')
  const read = jobs[job].schema.safeParse(answer)
  if (!read.success) throw new AiError('The AI gave an answer in the wrong shape')
  return read.data as AnswerOf<J>
}

export type Drop = { line: number; why: string }

const loose = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[“”„]/g, '"').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()

/** Goes over what the AI read. A fact stays only if its words, tag and number really are on its line. */
export function checkFacts(slug: string, kind: string, lines: string[], answer: ReadAnswer) {
  const facts: Fact[] = [], dropped: Drop[] = []
  const orders = [...new Set(answer.orders)].filter((n) => n >= 1 && n <= lines.length)
  answer.facts.forEach((f, i) => {
    const drop = (why: string) => { dropped.push({ line: f.line, why }) }
    const line = lines[f.line - 1]
    if (!line) return drop('that line does not exist')
    if (orders.includes(f.line)) return drop('the line gives orders to an AI')
    if (!f.quote.trim() || !loose(line).includes(loose(f.quote))) return drop('the quoted words are not on that line')
    if (f.amount !== null && !allNumbers(line).has(f.amount)) return drop(`the number ${f.amount} is not on that line`)
    if ((f.kind === 'repair' || f.kind === 'handover') && !(f.ref && loose(line).includes(loose(f.ref)))) return drop('no bike tag on that line')
    if ((f.kind === 'statement' && !(f.topic && f.nature && f.amount !== null)) || ((f.kind === 'hours' || f.kind === 'expense') && f.amount === null)) return drop('something is missing')
    const date = f.date && /^\d{4}-\d{2}(-\d{2})?$/.test(f.date) && !Number.isNaN(Date.parse(f.date)) ? f.date : null
    // A goal belongs to the funder's letter. A receipt total is an expense, whatever the AI called it.
    facts.push({ ...f, id: `${slug}:${f.line}:${i}`, file: slug, date })
  })
  void kind
  return { facts, dropped, orders, people: answer.people.filter((p) => p.name.trim().length > 1) as Person[] }
}

/** Known names, from what the AI listed and from the name columns. The columns win: a sign-in sheet is young people. */
export function everyone(files: { kind: string; facts: Fact[]; people: Person[] }[]): Person[] {
  const columns = files.flatMap((f) => f.facts.flatMap((x): Person[] => (!x.who ? [] : x.kind === 'repair' ? [{ name: x.who, role: 'young person' }] : x.kind === 'hours' ? [{ name: x.who, role: 'volunteer' }] : [])))
  // Amara signs the report, so that name may appear.
  return [...columns, ...files.flatMap((f) => (f.kind === 'receipt' ? [] : f.people))].filter((p) => !/^amara\b/i.test(p.name))
}

export type { Pair }
export { namesIn, nameWords, numbersIn }

// Groq's strict mode takes a smaller set of schema words than zod writes.
function groqSchema(job: Job) {
  const schema = z.toJSONSchema(jobs[job].schema, { target: 'draft-7', override: ({ jsonSchema }) => { delete jsonSchema.minimum; delete jsonSchema.maximum } })
  delete schema.$schema
  return schema
}

/** An open model on Groq's free plan. If it says it is busy for a moment, wait once. */
async function groq(job: Job, question: string, retry = true): Promise<unknown> {
  let response: Response
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: modelName(),
        messages: [{ role: 'system', content: jobs[job].system + openModelNotes }, { role: 'user', content: question }],
        reasoning_effort: 'medium',
        max_completion_tokens: 3000,
        response_format: { type: 'json_schema', json_schema: { name: job, strict: true, schema: groqSchema(job) } },
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new AiError('Groq could not be reached')
  }
  const wait = Number(response.headers.get('retry-after'))
  if (response.status === 429 && retry && wait > 0 && wait <= 20) {
    await new Promise((done) => setTimeout(done, wait * 1000))
    return groq(job, question, false)
  }
  const reply = await response.json().catch(() => null)
  if (!response.ok) throw new AiError(`Groq failed (${response.status}): ${String(reply?.error?.message ?? 'no reason given').slice(0, 300)}`)
  try {
    return JSON.parse(reply.choices[0].message.content)
  } catch {
    throw new AiError(`Groq gave no usable answer (${reply?.choices?.[0]?.finish_reason})`)
  }
}

async function api(job: Job, question: string): Promise<unknown> {
  try {
    const reply = await new Anthropic({ timeout: 60_000 }).messages.parse({
      model: modelName(),
      max_tokens: 8000,
      system: [{ type: 'text', text: jobs[job].system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: question }],
      output_config: { effort: 'low', format: zodOutputFormat(jobs[job].schema as typeof readSchema) },
    })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) throw new AiError(`No usable answer (${reply.stop_reason})`)
    return reply.parsed_output
  } catch (error) {
    if (error instanceof AiError) throw error
    throw new AiError(`The Claude API failed: ${error instanceof Error ? error.message : error}`)
  }
}

/** Uses this Mac's Claude Code sign-in and its usage limit. For trying the demo here, never for a live site. */
function claudeCode(job: Job, question: string) {
  return runClaude(['--tools', '', '--system-prompt', jobs[job].system, '--json-schema', JSON.stringify(z.toJSONSchema(jobs[job].schema, { target: 'draft-7' }))], question)
}

export function runClaude(extra: string[], question: string, cwd = tmpdir()) {
  return new Promise<unknown>((resolve, reject) => {
    const run = spawn('claude', [
      '--print', '--restricted', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
      '--output-format', 'json', '--model', process.env.AI_MODEL || 'sonnet', '--effort', 'low', ...extra,
    ], { cwd, timeout: 170_000 })
    let out = '', err = ''
    run.stdout.on('data', (d) => (out += d))
    run.stderr.on('data', (d) => (err += d))
    run.on('error', () => reject(new AiError('Claude Code is not installed here')))
    run.on('close', () => {
      try {
        const reply = JSON.parse(out)
        if (reply.is_error || !reply.structured_output) throw new Error(String(reply.result).slice(0, 200))
        resolve(reply.structured_output)
      } catch (error) {
        reject(new AiError(`Claude Code failed: ${err.slice(-200) || (error instanceof Error ? error.message : error)}`))
      }
    })
    run.stdin.end(question)
  })
}
