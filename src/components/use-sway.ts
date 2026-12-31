import { useEffect, useRef } from 'react'

const PULL = 90, DRAG = 2.6, MOST = 26 // how fast it swings back, how soon it settles, the widest angle in degrees

/** Hanging tools swing when the pointer or a finger brushes past, then settle. Each `.sway` is a small pendulum. */
export function useSway<T extends HTMLElement>() {
  const board = useRef<T>(null)
  useEffect(() => {
    // The whole yellow board listens, so a swipe may start beside a tool.
    const el = board.current?.closest<HTMLElement>('.pegs')
    if (!el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const swings = new Map<Element, { angle: number; speed: number }>()
    let last: { x: number; y: number } | null = null, frame = 0, then = 0

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - then) / 1000)
      then = now
      for (const [tool, s] of swings) {
        s.speed += (-PULL * s.angle - DRAG * s.speed) * dt
        s.angle += s.speed * dt
        if (Math.abs(s.angle) > MOST) { s.angle = Math.sign(s.angle) * MOST; s.speed *= -0.3 }
        const resting = Math.abs(s.angle) < 0.05 && Math.abs(s.speed) < 0.5
        tool.setAttribute('transform', `rotate(${resting ? 0 : s.angle.toFixed(2)} 40 -4)`)
        if (resting || !tool.isConnected) swings.delete(tool)
      }
      frame = swings.size ? requestAnimationFrame(step) : 0
    }
    const move = (e: PointerEvent) => {
      const from = last
      last = { x: e.clientX, y: e.clientY }
      if (!from || still.matches) return
      const dx = e.clientX - from.x
      if (!dx) return
      for (const tool of el.querySelectorAll('.sway')) {
        const box = tool.closest('svg')!.getBoundingClientRect()
        // A fast swipe can jump over a tool between two events, so look at the whole path.
        const passed = Math.max(from.x, e.clientX) > box.left && Math.min(from.x, e.clientX) < box.right
        const depth = (e.clientY - box.top) / box.height
        if (!passed || depth < 0 || depth > 1.1) continue
        const s = swings.get(tool) ?? { angle: 0, speed: 0 }
        // Pushing low on the tool moves it more. Going right swings the bottom right, which is a minus angle.
        s.speed = Math.max(-260, Math.min(260, s.speed - dx * 7 * (0.35 + depth)))
        swings.set(tool, s)
      }
      if (swings.size && !frame) { then = performance.now(); frame = requestAnimationFrame(step) }
    }
    const leave = () => { last = null }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointerup', leave)
    el.addEventListener('pointercancel', leave)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerup', leave)
      el.removeEventListener('pointercancel', leave)
    }
  }, [])
  return board
}
