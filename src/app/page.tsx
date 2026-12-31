import Image from 'next/image'
import { OpenButton } from '@/components/open-button'
import { Pegboard } from '@/components/pegboard'
import { Workspace } from '@/components/workspace'
import { sampleNotes } from '@/lib/base'
import { currentBench, loadBench, theBase } from '@/lib/bench'
import savedScores from '@/lib/scores.json'

export default async function Page() {
  const bench = await currentBench()
  return (
    <>
      {bench ? <Workspace bench={await loadBench(bench)} baseSteps={theBase().steps} samples={sampleNotes} /> : <Start />}
      <footer className="wrap pt-12 pb-10 text-soft">{bench && 'This is a demo charity I created. The system is real. '}Every person, paper and fund here is invented. A Bytes and Blueprints demo.</footer>
    </>
  )
}

const scores = savedScores as { at: string; model: string; rows: { label: string; note: string; right: number; total: number }[] }
const pile: [string, number, number, string][] = [
  ['sheet-september', 900, 1240, 'left-[2%] top-6 w-[27%] -rotate-6'], ['whiteboard', 1200, 860, 'left-[20%] top-0 w-[36%] rotate-3'], ['handover-log', 900, 1240, 'left-[50%] top-4 w-[25%] -rotate-2'],
  ['receipt-photo', 800, 1000, 'left-[72%] top-0 w-[24%] rotate-6'], ['sheet-october', 900, 1240, 'left-[14%] top-28 w-[27%] rotate-2'], ['receipt-tools', 600, 900, 'left-[42%] top-36 w-[17%] -rotate-9'], ['volunteer-hours', 900, 1100, 'left-[60%] top-28 w-[27%] rotate-3'],
]
const parts = [
  ['The AI', 'reads each file and lists the facts, with the line each one came from. Later it writes the sentences, without being told the numbers. The free online AI can’t read pictures, so those were read once and the readings saved.'],
  ['Fixed rules', 'do the adding up. One bike counts once. A goal is never a result. No young person’s name gets through.'],
  ['The director', 'answers what the files can’t, changes any sentence, and approves all six answers.'],
]

function Start() {
  return (
    <main>
      <div className="pegs border-b-[10px] border-ink">
        <div className="wrap grid gap-x-12 gap-y-8 pt-8 pb-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:pt-12 lg:pb-12">
          <div className="rounded-md bg-board lg:pr-6">
            <h1 className="big text-[clamp(3.4rem,8.2vw,6rem)] text-balance">The report is due Friday. The proof is a mess.</h1>
            <p className="mt-5 max-w-[46ch] text-xl text-pretty">Amara runs a small charity where teenagers fix donated bikes. The funder wants numbers. They are on sign-in sheets, receipts, a whiteboard and in a group chat.</p>
            <div className="mt-6"><OpenButton /></div>
            <p className="mt-3 max-w-[46ch] font-semibold">This is a demo charity I created. The system is real. Try it.</p>
          </div>
          <Pegboard tally={null} />
        </div>
      </div>
      <div className="wrap">
        <div className="relative h-[clamp(15rem,40vw,31rem)] overflow-hidden" aria-hidden="true">
          {pile.map(([slug, w, h, where]) => <Image key={slug} src={`/files/${slug}.webp`} alt="" width={w} height={h} sizes="420px" className={`absolute h-auto rounded-[3px] shadow-[0_8px_24px_rgb(22_35_58/0.3)] ${where}`} />)}
        </div>
        <section className="mt-14 max-w-[62rem]">
          <h2 className="big text-5xl sm:text-6xl">Who does what</h2>
          <dl className="mt-5 grid gap-4 text-xl">
            {parts.map(([who, what]) => <div key={who} className="grid gap-x-8 sm:grid-cols-[11rem_1fr]"><dt className="font-bold">{who}</dt><dd className="text-pretty">{what}</dd></div>)}
          </dl>
        </section>
        {scores.rows.length > 0 && (
          <section className="mt-14 max-w-[62rem]">
            <h2 className="big text-5xl sm:text-6xl">How well it did in tests</h2>
            <table className="mt-5 w-full text-lg">
              <thead className="sr-only"><tr><th>Test</th><th>Result</th></tr></thead>
              <tbody>{scores.rows.map((r) => <tr key={r.label} className="border-b border-ink/25 align-top"><th scope="row" className="py-3 pr-6 text-left font-normal"><span className="font-semibold">{r.label}</span><span className="block text-soft">{r.note}</span></th><td className="big py-3 text-right text-4xl whitespace-nowrap tabular-nums">{r.right} of {r.total}</td></tr>)}</tbody>
            </table>
            <p className="mt-4 max-w-[68ch] text-soft">Measured {scores.at} with {scores.model}. The AI that helped build this demo also wrote the test files and the right answers, and the handwriting is computer-made. Real papers will be harder.</p>
          </section>
        )}
      </div>
    </main>
  )
}
