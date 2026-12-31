'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
import boxes from '@/lib/boxes.json'
import type { ReadFile } from '@/lib/base'

const boxOf = (slug: string, line: number) => (boxes as unknown as Record<string, [number, number, number, number][]>)[slug]?.[line - 1]

/** A picture of a paper, with the counted lines lit and the uncounted ones crossed through. */
export function Picture({ file, lit, crossed = [], sizes, alt = file.title }: { file: ReadFile; lit: number[]; crossed?: number[]; sizes: string; alt?: string }) {
  const place = (line: number) => {
    const b = boxOf(file.slug, line)
    return b && { left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${b[2] * 100}%`, height: `${b[3] * 100}%` }
  }
  return (
    <span className="relative block overflow-hidden rounded-[3px] bg-white shadow-[0_6px_18px_rgb(18_32_63/0.28)]">
      <Image src={`/files/${file.slug}.webp`} alt={alt} width={file.image!.w} height={file.image!.h} sizes={sizes} className="block h-auto w-full" />
      {lit.map((l) => place(l) && <span key={l} className="lit absolute" style={place(l)} />)}
      {crossed.map((l) => place(l) && <span key={`x${l}`} className="absolute after:absolute after:inset-x-0 after:top-1/2 after:h-[2px] after:bg-ink" style={place(l)} />)}
    </span>
  )
}

/** A typed file, with its lines numbered. */
export function Typed({ file, lit, around = false }: { file: ReadFile; lit: number[]; around?: boolean }) {
  const shown = file.lines.map((text, i) => ({ text, n: i + 1 })).filter((l) => !around || lit.includes(l.n))
  return (
    <ol className="rounded-[3px] bg-white p-3 shadow-[0_6px_18px_rgb(18_32_63/0.2)]">
      {shown.map((l) => (
        <li key={l.n} className="grid grid-cols-[1.9rem_1fr] py-0.5">
          <span className="text-soft tabular-nums">{l.n}</span>
          <span className="min-w-0 break-words"><span className={lit.includes(l.n) ? 'bg-proof/18' : ''}>{l.text}</span></span>
        </li>
      ))}
    </ol>
  )
}

export type Opened = { file: ReadFile; lit: number[]; crossed: number[] }
/** One paper at reading size. */
export function PaperDialog({ opened, close }: { opened: Opened | null; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (opened) ref.current?.showModal()
    else ref.current?.close()
  }, [opened])
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => e.target === ref.current && close()} aria-label={opened?.file.title}
      className="m-auto max-h-[94dvh] w-[min(94vw,820px)] overflow-y-auto rounded-lg bg-bench p-4 text-ink sm:p-6">
      {opened && (
        <>
          <div className="sticky top-0 z-10 -mx-4 -mt-4 flex items-center justify-between gap-4 bg-bench px-4 py-2 sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-3">
            <h2 className="text-xl font-bold">{opened.file.title}</h2>
            <button type="button" className="btn btn-quiet" onClick={close}>Close</button>
          </div>
          {opened.file.image
            ? <><Picture file={opened.file} lit={opened.lit} crossed={opened.crossed} sizes="820px" />
              <details className="mt-4"><summary className="min-h-11 cursor-pointer py-2 font-semibold">What the AI typed out from this picture</summary><Typed file={opened.file} lit={opened.lit} /></details></>
            : <Typed file={opened.file} lit={opened.lit} />}
          {opened.file.orders.length > 0 && <p className="mt-4 rounded-md bg-board p-3 font-semibold">Line {opened.file.orders.join(', ')} tells an AI what to write. It was not obeyed.</p>}
        </>
      )}
    </dialog>
  )
}
