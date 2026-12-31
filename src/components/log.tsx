import type { ReadFile, Step } from '@/lib/base'

const low = (s: string) => s[0].toLowerCase() + s.slice(1)
const who = { ai: 'AI', code: 'Fixed rule', person: 'Amara' }
/** Every step, newest first: who did it, to which file, and what came of it. */
export function Log({ mine, base, files }: { mine: Step[]; base: Step[]; files: ReadFile[] }) {
  const line = (s: Step, i: number) => (
    <li key={i} className="grid grid-cols-[5.2rem_1fr] gap-3 border-b border-ink/20 py-2.5">
      <span className={`font-bold ${s.by === 'ai' ? 'text-proof' : ''}`}>{who[s.by]}</span>
      <span className="min-w-0 break-words">
        <span className="font-semibold">{s.job}{s.file ? `, ${low(files.find((f) => f.slug === s.file)?.title ?? 'a file since taken out')}` : ''}.</span> {s.what}.
        {s.by === 'ai' && <span className="block text-soft">{s.model === 'sonnet' ? 'Claude Sonnet' : s.model}{s.ms ? `, ${(s.ms / 1000).toFixed(1)} s` : ''}{s.recorded ? ', recorded answer' : ', live'}</span>}
      </span>
    </li>
  )
  return (
    <div>
      <h2 className="big text-5xl">What happened, step by step</h2>
      <p className="mt-2 text-lg">Each time the AI read or wrote something, and each time a rule stopped it.</p>
      {mine.length > 0 && <><h3 className="mt-6 text-xl font-bold">Since you opened the folder</h3><ol className="mt-1">{mine.map(line)}</ol></>}
      <h3 className="mt-6 text-xl font-bold">Reading the first {files.filter((f) => !f.slug.startsWith('added-')).length} files</h3>
      <p className="text-soft">Recorded once. The free online AI can&apos;t read pictures, so Claude read them on December 30, 2026.</p>
      <ol className="mt-1">{base.map(line)}</ol>
    </div>
  )
}
