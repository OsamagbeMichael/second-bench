import Image from 'next/image'
import { Bike, ScoreWheel } from '@/components/bike'
import { OpenButton } from '@/components/open-button'
import { Workspace } from '@/components/workspace'
import { sampleNotes } from '@/lib/base'
import { currentBench, loadBench, startingBench, theBase } from '@/lib/bench'
import savedScores from '@/lib/scores.json'

export default async function Page() {
  const bench = await currentBench()
  return (
    <>
      {bench ? <Workspace bench={await loadBench(bench)} baseSteps={theBase().steps} samples={sampleNotes} /> : <Start />}
      <footer className="wrap py-10">{bench && 'This is a demo charity I created. The system is real. '}Every person, paper and fund here is invented. A Bytes and Blueprints demo.</footer>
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

/** Drawn, so the words always reach both edges of the screen. */
function Title() {
  const line = (words: string, y: number, size: number, wide: number, x: number) => <text x={x} y={y} fontSize={size} textLength={wide} lengthAdjust="spacingAndGlyphs">{words}</text>
  return (
    <div aria-hidden className="poster-title font-tag font-black">
      <svg viewBox="0 0 1440 260" className="hidden w-full md:block" fill="currentColor">{line('HALF A BIKE, HALF A REPORT', 204, 250, 1392, 24)}</svg>
      <svg viewBox="0 0 390 212" className="block w-full md:hidden" fill="currentColor">{line('HALF A BIKE,', 100, 116, 358, 16)}{line('HALF A REPORT', 200, 116, 358, 16)}</svg>
    </div>
  )
}

function Start() {
  const { tally } = startingBench()
  return (
    <main>
      <div className="pegs poster">
        <h1 className="sr-only">Half a bike, half a report</h1>
        <Title />
        <div className="poster-bike"><Bike tally={tally} /></div>
        <div className="poster-words">
          <p className="mb-2 text-lg leading-tight font-bold md:text-[max(1rem,1.5vw)]">An AI turns our paperwork into the funder report.</p>
          <OpenButton />
        </div>
        <p className="poster-line">This is a demo charity I created. The system is real. Try it.</p>
      </div>
      <section className="wrap grid gap-x-14 gap-y-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center lg:py-20">
        <div>
          <h2 className="big text-6xl sm:text-8xl">The proof is in this pile</h2>
          <p className="mt-5 max-w-[46ch] text-xl text-pretty">Amara runs a small charity where teenagers fix donated bikes. The funder wants numbers by Friday. They are on sign-in sheets, receipts, a whiteboard and in a group chat.</p>
        </div>
        <div className="relative h-[clamp(17rem,38vw,31rem)] overflow-hidden" aria-hidden="true">
          {pile.map(([slug, w, h, where]) => <Image key={slug} src={`/files/${slug}.webp`} alt="" width={w} height={h} sizes="420px" className={`absolute h-auto rounded-[3px] shadow-[0_8px_24px_rgb(18_32_63/0.3)] ${where}`} />)}
        </div>
      </section>
      <section className="on-dark bg-proof text-cream">
        <div className="wrap py-14 lg:py-20">
          <h2 className="big text-6xl text-board sm:text-8xl">Who does what</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-8 text-lg md:grid-cols-3">
            {parts.map(([who, what]) => <div key={who}><dt className="big text-4xl">{who}</dt><dd className="mt-2 text-pretty">{what}</dd></div>)}
          </dl>
        </div>
      </section>
      {scores.rows.length > 0 && (
        <section className="on-dark bg-ink text-cream">
          <div className="wrap py-14 lg:py-20">
            <h2 className="big text-6xl text-board sm:text-8xl">One spoke for each test</h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 md:gap-x-10">
              {scores.rows.map((r) => (
                <li key={r.label}>
                  <ScoreWheel right={r.right} total={r.total} />
                  <p className="big mt-4 text-5xl text-board">{r.right} of {r.total}</p>
                  <h3 className="mt-1 text-lg leading-tight font-bold">{r.label}</h3>
                  <p className="mt-1">{r.note}</p>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[68ch]">Measured {scores.at} with {scores.model}. The AI that helped build this demo also wrote the test files and the right answers, and the handwriting is computer-made. Real papers will be harder.</p>
          </div>
        </section>
      )}
    </main>
  )
}
