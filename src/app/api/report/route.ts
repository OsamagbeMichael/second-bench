import { AlignmentType, BorderStyle, Document, Footer, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx'
import { currentBench, loadBench } from '@/lib/bench'
import { goalLine, moneyRows } from '@/lib/report'
import { topicWords } from '@/lib/sections'
import { fill, show } from '@/lib/text'
import type { Lang, Part } from '@/lib/types'

const words = {
  en: { title: 'Report to the Tin Lantern Fund', by: 'Second Bench, Ottawa', period: 'September 1 to November 30, 2026', sources: 'Where the numbers come from', line: 'line', lines: 'lines', total: 'Total', demo: 'Demo report. Second Bench, the fund and everyone behind these numbers are invented.', chosen: 'Our files gave more than one number. The director chose this one.', file: 'Second-Bench-report-English.docx' },
  fr: { title: 'Rapport au Tin Lantern Fund', by: 'Second Bench, Ottawa', period: 'Du 1er septembre au 30 novembre 2026', sources: 'D’où viennent les chiffres', line: 'ligne', lines: 'lignes', total: 'Total', demo: 'Rapport de démonstration. Second Bench, le fonds et toutes les personnes derrière ces chiffres sont inventés.', chosen: 'Nos dossiers donnaient plus d’un nombre. La direction a choisi celui-ci.', file: 'Second-Bench-rapport-francais.docx' },
}
/** 1, 2, 3, 5 becomes 1-3, 5 */
const ranges = (lines: number[]) => lines.reduce<[number, number][]>((all, n) => { const last = all.at(-1); if (last && n === last[1] + 1) last[1] = n; else all.push([n, n]); return all }, []).map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ')

export async function GET(request: Request) {
  const lang: Lang = new URL(request.url).searchParams.get('lang') === 'fr' ? 'fr' : 'en'
  const bench = await currentBench()
  if (!bench) return new Response('Open the folder first.', { status: 404 })
  const { sections, tally, files } = await loadBench(bench)
  // Asked again here, because a link can be opened at any time.
  if (sections.some((s) => !s.approved || s.stop.length)) return new Response('Approve all six answers first.', { status: 409 })

  const t = words[lang]
  const text = (s: string, after = 160) => new Paragraph({ spacing: { after, line: 300 }, children: [new TextRun(s)] })
  const heading = (s: string) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 320, after: 120 }, children: [new TextRun(s)] })
  const where = (parts: Part[]) => parts.map((p) => { const f = files.find((x) => x.slug === p.file)!; return `${lang === 'en' ? f.title : f.titleFr}, ${p.lines.length > 1 ? t.lines : t.line} ${ranges(p.lines)}` }).join('; ')
  const none = { style: BorderStyle.NONE, size: 0, color: 'auto' }, rule = { style: BorderStyle.SINGLE, size: 4, color: '9AA3AD' }
  const cell = (s: string, right = false, bold = false) => new TableCell({ borders: { top: none, left: none, right: none, bottom: rule }, margins: { top: 70, bottom: 70 }, children: [new Paragraph({ alignment: right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text: s, bold })] })] })

  const doc = new Document({
    title: t.title, creator: 'Second Bench (demo)', description: t.demo,
    styles: { default: { document: { run: { font: 'Georgia', size: 22, language: { value: lang === 'en' ? 'en-CA' : 'fr-CA' } } }, heading1: { run: { font: 'Arial', size: 40, bold: true, color: '16233A' } }, heading2: { run: { font: 'Arial', size: 27, bold: true, color: '16233A' } } } },
    sections: [{
      footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: t.demo, size: 17 })] })] }) },
      children: [
        new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 100 }, children: [new TextRun(t.title)] }),
        text(`${t.by}. ${t.period}.`, 200),
        ...sections.flatMap((s) => [
          heading(s[lang]),
          text([...s.pairs.map((p) => fill(p[lang], tally.values, lang)!), ...s.tokens.map((k) => goalLine(k, tally, lang)).filter((l) => l !== null)].join(' ')),
          ...(s.key === 'money' ? [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
            ...moneyRows(tally, lang).map((r) => new TableRow({ children: [cell(r.label), cell(show('spent', r.value, lang, true), true)] })),
            new TableRow({ children: [cell(t.total, false, true), cell(show('spent', tally.values.spent.value!, lang, true), true, true)] }),
          ] })] : []),
        ]),
        heading(t.sources),
        ...sections.flatMap((s) => s.tokens).filter((k) => tally.values[k].value !== null).map((k) =>
          text(`${show(k, tally.values[k].value!, lang)} (${topicWords[k][lang]}): ${where(tally.values[k].parts)}.${tally.values[k].chosen ? ` ${t.chosen}` : ''}`, 80)),
      ],
    }],
  })
  return new Response(new Uint8Array(await Packer.toBuffer(doc)), {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Content-Disposition': `attachment; filename="${t.file}"`, 'Cache-Control': 'no-store' },
  })
}
