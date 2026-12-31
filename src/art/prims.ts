import { C } from './palette.ts'

export type Ctx = CanvasRenderingContext2D
export const TAU = Math.PI * 2

/** Deterministic noise so textures and dust look the same on every redraw. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(a), p(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
export const lighten = (c: string, t: number) => mix(c, '#fff8e8', t)
export const darken = (c: string, t: number) => mix(c, '#2b1608', t)

export function rrect(x: Ctx, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath()
  x.roundRect(px, py, w, h, r)
}

export function ellipsePath(x: Ctx, cx: number, cy: number, rx: number, ry: number, rot = 0) {
  x.beginPath()
  x.ellipse(cx, cy, rx, ry, rot, 0, TAU)
}

export function poly(x: Ctx, pts: number[]) {
  x.beginPath()
  x.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1])
  x.closePath()
}

/** Fill the current path as glossy painted wood: lit from top-left, warm rim line. */
export function paint(x: Ctx, color: string, bx: number, by: number, r: number, line = 3, lineColor?: string) {
  const g = x.createRadialGradient(bx - r * 0.4, by - r * 0.5, r * 0.08, bx, by, r * 1.35)
  g.addColorStop(0, lighten(color, 0.38))
  g.addColorStop(0.45, color)
  g.addColorStop(1, darken(color, 0.34))
  x.fillStyle = g
  x.fill()
  if (line > 0) {
    x.lineWidth = line
    x.lineJoin = 'round'
    x.strokeStyle = lineColor ?? darken(color, 0.55)
    x.stroke()
  }
}

export function ball(x: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, line = 3, rot = 0) {
  ellipsePath(x, cx, cy, rx, ry, rot)
  paint(x, color, cx, cy, Math.max(rx, ry), line)
}

export function block(x: Ctx, px: number, py: number, w: number, h: number, r: number, color: string, line = 3) {
  rrect(x, px, py, w, h, r)
  paint(x, color, px + w / 2, py + h / 2, Math.max(w, h) * 0.6, line)
}

export function gloss(x: Ctx, cx: number, cy: number, rx: number, ry: number, rot = -0.5, a = 0.55) {
  ellipsePath(x, cx, cy, rx, ry, rot)
  x.fillStyle = `rgba(255,255,255,${a})`
  x.fill()
}

export function shadow(x: Ctx, cx: number, cy: number, rx: number, ry: number, a = 0.35) {
  x.save()
  x.translate(cx, cy)
  x.scale(1, ry / rx)
  const g = x.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, `rgba(60,28,8,${a})`)
  g.addColorStop(0.65, `rgba(60,28,8,${a * 0.6})`)
  g.addColorStop(1, 'rgba(60,28,8,0)')
  x.fillStyle = g
  x.fillRect(-rx, -rx, rx * 2, rx * 2)
  x.restore()
}

export function glow(x: Ctx, cx: number, cy: number, r: number, rgb: string, a: number) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
  g.addColorStop(0, `rgba(${rgb},${a})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  x.fillStyle = g
  x.fillRect(cx - r, cy - r, r * 2, r * 2)
}

/** Wooden plank surface with grain and seams. */
export function planks(
  x: Ctx, px: number, py: number, w: number, h: number,
  base: string, plank: number, seed: number, vertical = false,
) {
  x.save()
  x.beginPath()
  x.rect(px, py, w, h)
  x.clip()
  if (vertical) {
    x.translate(px + w, py)
    x.rotate(Math.PI / 2)
    ;[w, h] = [h, w]
    px = 0
    py = 0
  }
  const r = rng(seed)
  for (let y = py; y < py + h; y += plank) {
    const tone = mix(base, r() > 0.5 ? '#f3cf9a' : '#6b3f1f', r() * 0.2)
    x.fillStyle = tone
    x.fillRect(px, y, w, plank + 1)
    x.lineCap = 'round'
    for (let i = 0; i < 9; i++) {
      const gy = y + r() * plank
      const gx = px + r() * w - w * 0.2
      const len = w * (0.25 + r() * 0.6)
      x.strokeStyle = `rgba(${r() > 0.4 ? '96,52,20' : '255,226,180'},${0.1 + r() * 0.16})`
      x.lineWidth = 0.8 + r() * plank * 0.025
      x.beginPath()
      x.moveTo(gx, gy)
      x.bezierCurveTo(gx + len * 0.3, gy - plank * 0.09, gx + len * 0.65, gy + plank * 0.09, gx + len, gy)
      x.stroke()
    }
    x.fillStyle = 'rgba(70,34,10,.45)'
    x.fillRect(px, y, w, Math.max(1, plank * 0.03))
    x.fillStyle = 'rgba(255,232,195,.3)'
    x.fillRect(px, y + Math.max(1, plank * 0.03), w, Math.max(1, plank * 0.02))
    const seam = px + r() * w
    x.fillStyle = 'rgba(70,34,10,.4)'
    x.fillRect(seam, y, Math.max(1, plank * 0.025), plank)
  }
  x.restore()
}

export function gear(x: Ctx, cx: number, cy: number, r: number, rot: number, color: string = C.brass, teeth = 10) {
  x.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = rot + (i / teeth) * TAU
    const s = TAU / teeth
    for (const [f, k] of [[0, 0.8], [0.18, 1], [0.5, 1], [0.68, 0.8]]) {
      x.lineTo(cx + Math.cos(a + s * f) * r * k, cy + Math.sin(a + s * f) * r * k)
    }
  }
  x.closePath()
  paint(x, color, cx, cy, r, Math.max(1.5, r * 0.07))
  ball(x, cx, cy, r * 0.28, r * 0.28, darken(color, 0.3), Math.max(1, r * 0.05))
}
