/** Draws the invented papers as pictures, and saves where each line sits. Run: npm run files */
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { handover, hours, hoursWrittenTotal, receipts, sheets } from './truth.ts'
import { folder } from '../src/lib/files.ts'

const run = promisify(execFile)
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell')).map((d) => join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')).find(existsSync)
if (!shell) throw new Error('No headless Chrome found in the Playwright cache')
const work = join(tmpdir(), 'second-bench-files')
mkdirSync(work, { recursive: true })
mkdirSync('public/files', { recursive: true })

// The same "random" wobble every time, so the pictures don't change between runs.
let seed = 7
const rnd = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a) }

const FONTS = 'Caveat:wght@500;700|Kalam|Reenie+Beanie|Nanum+Pen+Script|Gochi+Hand|Shadows+Into+Light|Patrick+Hand|Covered+By+Your+Grace|Homemade+Apple|Permanent+Marker|Archivo+Narrow:wght@500;700|Courier+Prime:wght@400;700'
const hands: [string, number, string][] = [['Caveat', 33, '#1c2f6b'], ['Kalam', 25, '#1b1b1d'], ['Patrick Hand', 28, '#1c2f6b'], ['Nanum Pen Script', 36, '#23262b'], ['Gochi Hand', 27, '#3a3f45'], ['Shadows Into Light', 25, '#1c2f6b'], ['Covered By Your Grace', 28, '#23262b'], ['Reenie Beanie', 39, '#1c2f6b']]
const plainName = (n: string) => n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '')
/** Each person keeps one handwriting. Accents need a font that has them. */
const hand = (who: string) => {
  const n = [...plainName(who)].reduce((s, c) => s + c.charCodeAt(0), 0)
  return /[^\x00-\x7f]/.test(who) ? hands[n % 3] : hands[n % hands.length]
}
const ink = (text: string, [font, size, colour]: [string, number, string], extra = '') =>
  `<span style="font-family:'${font}';font-size:${size + rnd(-2, 2)}px;color:${colour};display:inline-block;transform:translate(${rnd(-3, 5)}px,${rnd(-3, 3)}px) rotate(${rnd(-2.4, 1.6)}deg);white-space:nowrap;${extra}">${text}</span>`

type Box = [number, number, number, number]
const boxes: Record<string, Box[]> = {}
const pages: { slug: string; w: number; h: number; html: string }[] = []
const add = (slug: string, html: string, lines: Box[]) => {
  const { w, h } = folder.find((f) => f.slug === slug)!.image!
  boxes[slug] = lines.map(([x, y, bw, bh]) => [x / w, y / h, bw / w, bh / h].map((n) => Number(n.toFixed(4))) as Box)
  pages.push({ slug, w, h, html: `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONTS.replaceAll('|', '&family=')}"><style>*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;font-family:'Archivo Narrow'}</style>${html}` })
}
const at = (x: number, y: number, w: number, h: number, inner: string, css = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;align-items:center;${css}">${inner}</div>`
const smudge = (x: number, y: number, s: number, a = 0.16) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s * 1.25}px;border-radius:50%;background:radial-gradient(closest-side,rgba(40,40,45,${a}),rgba(40,40,45,${a * 0.6}) 55%,transparent);transform:rotate(${rnd(-40, 40)}deg)"></div>`

// Sign-in sheets: 20 printed rows, numbered, 48 px each.
const cols: [string, number, number][] = [['Date', 70, 120], ['Name', 190, 190], ['Bike tag', 380, 110], ['What you did', 490, 270], ['Ready?', 760, 90]]
for (const sheet of sheets) {
  const top = 218, row = 48
  let html = `<div style="position:absolute;inset:0;background:#fbfbf7"></div>`
  html += at(40, 48, 820, 50, `<b style="font-size:42px;color:#22252a">Second Bench repair night</b>`)
  html += at(40, 100, 820, 40, `<span style="font-size:24px;color:#22252a">Sign-in sheet. One line for each bike. Write the tag number.</span>`)
  html += at(660, 52, 220, 50, ink(sheet.month, ['Permanent Marker', 32, '#1a1a1c']))
  for (const [label, x, w] of cols) html += at(x, 172, w, 40, `<b style="font-size:22px;color:#22252a;padding-left:8px">${label}</b>`)
  for (let i = 0; i <= 20; i++) html += `<div style="position:absolute;left:30px;top:${top + i * row}px;width:830px;height:2px;background:#9aa3ad"></div>`
  for (const x of [30, 70, 190, 380, 490, 760, 858]) html += `<div style="position:absolute;left:${x}px;top:${top - 48}px;width:2px;height:${20 * row + 48}px;background:#9aa3ad"></div>`
  const lines: Box[] = []
  for (let i = 0; i < 20; i++) {
    const y = top + i * row
    html += at(34, y, 34, row, `<span style="font-size:18px;color:#6a727b">${i + 1}</span>`, 'justify-content:center')
    const line = sheet.rows[i]
    if (!line) continue
    lines.push([30, y, 830, row])
    const h = hand(line.who)
    const cells = [line.day === '"' ? '&quot;' : line.day, line.who, line.tag, line.work, line.ready === '✓' ? '' : line.ready]
    cells.forEach((text, c) => { if (text) html += at(cols[c][1], y, cols[c][2], row, ink(text, h, c === 2 ? 'letter-spacing:1px' : ''), `padding-left:${c === 0 && line.day === '"' ? 44 : 10}px`) })
    if (line.ready === '✓') html += `<svg style="position:absolute;left:${785 + rnd(-6, 8)}px;top:${y + 8}px" width="38" height="32"><path d="M4 ${16 + rnd(-2, 3)} L13 27 L${32 + rnd(-2, 4)} 4" fill="none" stroke="${h[2]}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  }
  html += smudge(rnd(80, 300), rnd(900, 1120), 74) + smudge(rnd(560, 760), rnd(80, 140), 60, 0.1) + smudge(rnd(700, 800), rnd(1000, 1140), 66)
  if (sheet.month === 'October') html += `<div style="position:absolute;left:600px;top:985px;width:190px;height:190px;border-radius:50%;border:9px solid rgba(125,82,38,.2);box-shadow:inset 0 0 0 3px rgba(125,82,38,.1)"></div>`
  add(sheet.slug, html, lines)
}

{ // The log of bikes that left, two columns of 16 slots.
  let html = `<div style="position:absolute;inset:0;background:#f6faf6"></div>` + at(40, 44, 820, 50, `<b style="font-size:42px;color:#22252a">Bikes out</b>`) + at(40, 96, 820, 40, `<span style="font-size:24px;color:#22252a">Write it down when a bike leaves the shop.</span>`)
  const lines: Box[] = []
  const dana: [string, number, string] = ['Kalam', 25, '#1c2f6b'], pat: [string, number, string] = ['Gochi Hand', 27, '#1b1b1d']
  for (const x0 of [40, 460]) {
    ;[['Date', 44], ['Tag', 150], ['Went to', 230]].forEach(([t, x]) => { html += at(x0 + Number(x), 152, 130, 40, `<b style="font-size:22px;color:#22252a;padding-left:8px">${t}</b>`) })
    for (let i = 0; i <= 16; i++) html += `<div style="position:absolute;left:${x0}px;top:${196 + i * 60}px;width:400px;height:2px;background:#93a79a"></div>`
  }
  for (let i = 0; i < 32; i++) {
    const x0 = i < 16 ? 40 : 460, y = 196 + (i % 16) * 60
    html += at(x0, y, 40, 60, `<span style="font-size:18px;color:#6a727b">${i + 1}</span>`, 'justify-content:center')
    const line = handover[i]
    if (!line) continue
    lines.push([x0, y, 400, 60])
    const h = i < 14 ? dana : pat
    html += at(x0 + 44, y, 106, 60, ink(line.day === '"' ? '&quot;' : line.day, h), `padding-left:${line.day === '"' ? 34 : 6}px`) + at(x0 + 150, y, 80, 60, ink(line.tag, h), 'padding-left:8px') + at(x0 + 230, y, 170, 60, ink(line.to, h), 'padding-left:10px')
  }
  add('handover-log', html + smudge(300, 1080, 80) + smudge(700, 60, 60), lines)
}

{ // The whiteboard: marker, glare, a photo taken at an angle.
  const m = (t: string, x: number, y: number, s: number, c: string, rot: number) => `<div style="position:absolute;left:${x}px;top:${y}px;font:${s}px 'Permanent Marker';color:${c};transform:rotate(${rot}deg);white-space:nowrap">${t}</div>`
  const html = `<div style="position:absolute;inset:0;background:linear-gradient(115deg,#7e8a93,#59646d)"></div>
  <div style="position:absolute;left:70px;top:60px;width:1050px;height:730px;background:linear-gradient(120deg,#f4f7f8,#dfe6ea 60%,#c9d2d8);border:16px solid #aeb7bd;border-radius:6px;transform:perspective(1700px) rotateY(-9deg) rotateX(3deg) rotate(-1.2deg);box-shadow:0 26px 50px rgba(0,0,0,.45)">
  ${m('REPAIR NIGHT', 60, 40, 58, '#1b2a57', -1)}
  ${m('bikes given away', 60, 190, 56, '#1a1a1c', -1.5)}${m('34 !!', 640, 160, 116, '#b3261e', -4)}
  ${m('spring goal: 80', 60, 370, 50, '#1f6a3a', 1)}
  ${m('bring back the 15 mm wrench', 60, 520, 40, '#1a1a1c', -1)}
  <div style="position:absolute;right:60px;top:30px;width:240px;height:640px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.6),transparent);transform:skewX(-14deg)"></div></div>`
  add('whiteboard', html, [[130, 95, 560, 90], [120, 225, 920, 150], [130, 430, 560, 90], [130, 570, 800, 80]])
}

{ // Volunteer hours, with a total at the bottom that is wrong on purpose.
  const top = 200, row = 58, xs = [40, 80, 420, 540, 660, 780]
  let html = `<div style="position:absolute;inset:0;background:#fdfcfa"></div>` + at(40, 44, 820, 50, `<b style="font-size:42px;color:#22252a">Volunteer hours, fall 2026</b>`) + at(40, 96, 820, 40, `<span style="font-size:24px;color:#22252a">Fill in your own row at the end of each month.</span>`)
  ;['Name', 'Sept', 'Oct', 'Nov'].forEach((t, i) => { html += at(xs[i + 1], 152, 120, 44, `<b style="font-size:22px;color:#22252a;padding-left:8px">${t}</b>`) })
  for (let i = 0; i <= 12; i++) html += `<div style="position:absolute;left:40px;top:${top + i * row}px;width:740px;height:2px;background:#9aa3ad"></div>`
  const lines: Box[] = hours.map((v, i) => {
    const y = top + i * row, h = hand(v.who)
    html += at(40, y, 40, row, `<span style="font-size:18px;color:#6a727b">${i + 1}</span>`, 'justify-content:center') + at(80, y, 340, row, ink(v.who, h), 'padding-left:8px')
    v.months.forEach((n, c) => { html += at(xs[c + 2], y, 120, row, ink(n === 0 ? '-' : String(n), h), 'padding-left:14px') })
    return [40, y, 740, row]
  })
  html += at(420, top + 12 * row + 24, 400, 70, ink(`TOTAL ${hoursWrittenTotal}`, ['Permanent Marker', 38, '#1a1a1c']))
  lines.push([410, top + 12 * row + 20, 380, 78])
  add('volunteer-hours', html + smudge(640, 960, 80), lines)
}

for (const rc of receipts) {
  const w = 440, lines: Box[] = []
  const x0 = rc.copy ? 170 : 80, y0 = rc.copy ? 110 : 40
  let y = 36
  const text = (l: string, right = '', size = 25, bold = false, gap = 40) => {
    const div = `<div style="position:absolute;left:28px;top:${y}px;width:${w - 56}px;display:flex;justify-content:space-between;font:${bold ? 700 : 400} ${size}px 'Courier Prime';color:#26262a;white-space:nowrap"><span>${l}</span><span>${right}</span></div>`
    lines.push([x0 + 14, y0 + y - 6, w - 28, size + 14])
    y += gap
    return div
  }
  let body = text(rc.shop, '', 27, true, 46) + text(`Receipt no. ${rc.no}`) + text(`Date ${rc.day}`, '', 25, false, 62)
  for (const [n, p] of rc.items) body += text(n, p, 22)
  y += 22
  if (rc.subtotal) body += text('Subtotal', rc.subtotal) + text('HST 13%', rc.tax)
  body += text('TOTAL CAD', rc.total, 30, true, 60)
  const paper = `<div style="position:absolute;left:${x0}px;top:${y0}px;width:${w}px;height:${rc.copy ? 760 : 810}px;background:${rc.copy ? 'linear-gradient(97deg,#eeece6 0 22%,#d9d6ce 23%,#f1efe9 27% 55%,#dedbd3 57%,#efede7 61%),#eee' : '#fefefc'};box-shadow:0 10px 26px rgba(20,26,34,.28);${rc.copy ? 'transform:rotate(-3.2deg);transform-origin:0 0;clip-path:polygon(1% 0,99% 1%,100% 42%,98% 70%,100% 99%,52% 100%,2% 98%,0 60%,2% 30%)' : ''}">${body}</div>`
  const crease = rc.copy ? `<div style="position:absolute;left:170px;top:420px;width:460px;height:5px;background:rgba(60,55,48,.22);transform:rotate(-8deg);filter:blur(1px)"></div>${smudge(470, 640, 90, 0.3)}` : ''
  // The photo is turned 3.2 degrees, so its boxes shift up to the right.
  const turned = rc.copy ? lines.map(([x, ly, lw, lh]) => [x, ly - 26, lw, lh + 28] as Box) : lines
  add(rc.slug, `<div style="position:absolute;inset:0;background:${rc.copy ? 'linear-gradient(130deg,#5d6a58,#3f4a40)' : '#dfe5ea'}"></div>${paper}${crease}`, turned)
}

await Promise.all(pages.map(async ({ slug, w, h, html }) => {
  const page = join(work, `${slug}.html`), png = join(work, `${slug}.png`)
  writeFileSync(page, html)
  await run(shell, ['--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=6000', `--user-data-dir=${join(work, 'p-' + slug)}`, `--window-size=${w},${h}`, `--screenshot=${png}`, `file://${page}`], { timeout: 50_000 })
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-quality', '82', `public/files/${slug}.webp`])
}))
writeFileSync('src/lib/boxes.json', JSON.stringify(boxes) + '\n')
console.log(`${pages.length} pictures made`)
