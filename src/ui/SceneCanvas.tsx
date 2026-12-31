import { useEffect, useRef } from 'react'
import type { Ctx } from '../art/prims.ts'
import type { Look } from '../art/scenes.ts'

type Draw = (x: Ctx, w: number, h: number, t: number, look: Look) => void

/** Fills its parent, redraws ~30fps, offers a gentle pointer/idle parallax. */
export function SceneCanvas({ draw, className = '', label }: { draw: Draw; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!
    const x = el.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const target: Look = { px: 0, py: 0 }
    const look: Look = { px: 0, py: 0 }
    let w = 0, h = 0, raf = 0, last = 0
    const paint = (now: number) => {
      const t = calm ? 1 : now / 1000
      look.px += (target.px + (calm ? 0 : Math.sin(t * 0.45) * 0.35) - look.px) * 0.08
      look.py += (target.py - look.py) * 0.08
      x.clearRect(0, 0, w, h)
      x.save()
      draw(x, w, h, t, look)
      x.restore()
    }
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      w = el.clientWidth
      h = el.clientHeight
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (w && h) paint(performance.now())
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 32 || !w || !h) return
      last = now
      paint(now)
    }
    const move = (e: PointerEvent) => {
      target.px = (e.clientX / innerWidth - 0.5) * 2
      target.py = (e.clientY / innerHeight - 0.5) * 2
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()
    if (!calm) {
      raf = requestAnimationFrame(loop)
      addEventListener('pointermove', move)
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('pointermove', move)
    }
  }, [draw])
  return <canvas ref={ref} className={`scene ${className}`} role={label ? 'img' : undefined} aria-label={label} />
}
