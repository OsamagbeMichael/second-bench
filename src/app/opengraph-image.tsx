import { ImageResponse } from 'next/og'

export const alt = 'Second Bench: click any number and see its proof'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture shown when somebody shares the link. */
export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, background: '#ffc629', color: '#16233a', borderBottom: '28px solid #16233a' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}><span style={{ fontSize: 260, lineHeight: 1, color: '#0f4fd6' }}>46</span><span style={{ fontSize: 72 }}>bikes repaired</span></div>
      <div style={{ fontSize: 60, marginTop: 24 }}>Click the number. See the proof.</div>
      <div style={{ fontSize: 34, marginTop: 28 }}>A demo report for an invented charity</div>
    </div>, size)
}
