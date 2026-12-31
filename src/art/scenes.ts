import { C } from './palette.ts'
import { TAU, ball, block, darken, gear, glow, lighten, paint, planks, poly, rng, rrect, shadow, type Ctx } from './prims.ts'
import { beetleKing, cannon, chestnut, musicBox, springPiece, squirrel, woodBeetle, flame } from './characters.ts'

export interface Look { px: number; py: number }
const still: Look = { px: 0, py: 0 }

export function dust(x: Ctx, w: number, h: number, t: number, count = 46, seed = 7) {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const speed = 5 + r() * 14
    const bx = r() * w + Math.sin(t * (0.3 + r()) + i) * 14
    const by = (((r() * h - t * speed) % h) + h) % h
    const rad = 0.8 + r() * 2.4
    const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.9 + i))
    glow(x, bx, by, rad * 4, '255,216,110', a * 0.5)
    x.fillStyle = `rgba(255,236,170,${a})`
    x.beginPath()
    x.arc(bx, by, rad, 0, TAU)
    x.fill()
  }
}

function leaf(x: Ctx, cx: number, cy: number, s: number, rot: number, color: string) {
  x.save()
  x.translate(cx, cy)
  x.rotate(rot)
  x.beginPath()
  x.moveTo(-s, 0)
  x.quadraticCurveTo(0, -s * 0.8, s, 0)
  x.quadraticCurveTo(0, s * 0.8, -s, 0)
  x.fillStyle = color
  x.fill()
  x.strokeStyle = 'rgba(90,40,10,.5)'
  x.lineWidth = 1
  x.beginPath()
  x.moveTo(-s, 0)
  x.lineTo(s * 0.7, 0)
  x.stroke()
  x.restore()
}

/** Arched window onto an autumn garden. */
function autumnWindow(x: Ctx, cx: number, top: number, w: number, h: number, t: number) {
  const arch = (pad: number) => {
    x.beginPath()
    x.roundRect(cx - w / 2 - pad, top - pad, w + pad * 2, h + pad * 2, [w / 2 + pad, w / 2 + pad, 10, 10])
  }
  arch(w * 0.07)
  paint(x, '#a9703f', cx, top + h / 2, h * 0.7, 3)
  x.save()
  arch(0)
  x.clip()
  const sky = x.createLinearGradient(0, top, 0, top + h)
  sky.addColorStop(0, '#bfe4e0')
  sky.addColorStop(0.6, '#ffe9b4')
  sky.addColorStop(1, '#ffd184')
  x.fillStyle = sky
  x.fillRect(cx - w / 2, top, w, h)
  glow(x, cx + w * 0.18, top + h * 0.28, w * 0.55, '255,246,200', 0.95)
  const r = rng(11)
  for (const side of [-1, 1]) {
    const tx = cx + side * w * 0.34
    x.strokeStyle = '#8a5530'
    x.lineCap = 'round'
    x.lineWidth = w * 0.045
    x.beginPath()
    x.moveTo(tx, top + h)
    x.quadraticCurveTo(tx - side * w * 0.04, top + h * 0.72, tx, top + h * 0.5)
    x.moveTo(tx - side * w * 0.01, top + h * 0.74)
    x.lineTo(tx - side * w * 0.14, top + h * 0.56)
    x.stroke()
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU
      const d = Math.sqrt(r())
      const shade = side < 0 ? ['#d9582f', '#e98a2e', '#c9452b', '#f0a13c'] : ['#f0b23c', '#e98a2e', '#f7c95a', '#d9772c']
      leaf(x, tx + Math.cos(a) * d * w * 0.24, top + h * 0.56 + Math.sin(a) * d * h * 0.22, w * (0.028 + r() * 0.018),
        r() * TAU, shade[i % 4])
    }
  }
  x.fillStyle = '#c9a15a'
  x.fillRect(cx - w / 2, top + h * 0.88, w, h * 0.12)
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.07 + i / 6) % 1
    leaf(x, cx - w * 0.4 + ((i * 0.37) % 1) * w * 0.8 + Math.sin(t + i) * 10, top + k * h, w * 0.035,
      t * 1.4 + i, i % 2 ? '#e0762b' : '#c9452b')
  }
  x.restore()
  x.fillStyle = '#a9703f'
  x.fillRect(cx - w * 0.018, top, w * 0.036, h)
  x.fillRect(cx - w / 2, top + h * 0.56, w, w * 0.036)
}

function toyShelf(x: Ctx, px: number, y: number, w: number, u: number, seed: number) {
  shadow(x, px + w / 2, y + u * 0.3, w * 0.6, u * 0.35, 0.3)
  const r = rng(seed)
  for (let i = 0; i < 3; i++) {
    const cx = px + w * (0.18 + i * 0.32)
    const kind = Math.floor(r() * 3)
    const col = [C.lacquer, C.sage, C.amber, '#4f86a0', C.brass][Math.floor(r() * 5)]
    if (kind === 0) {
      block(x, cx - u * 0.3, y - u * 0.6, u * 0.6, u * 0.6, u * 0.1, col, 2)
      block(x, cx - u * 0.2, y - u * 0.98, u * 0.4, u * 0.38, u * 0.08, lighten(col, 0.2), 2)
    } else if (kind === 1) {
      ball(x, cx, y - u * 0.32, u * 0.3, u * 0.32, col, 2)
      ball(x, cx, y - u * 0.8, u * 0.2, u * 0.2, '#e9c08a', 2)
    } else {
      poly(x, [cx - u * 0.36, y, cx, y - u * 0.95, cx + u * 0.36, y])
      paint(x, col, cx, y - u * 0.4, u * 0.6, 2)
    }
  }
  block(x, px, y, w, u * 0.22, u * 0.08, '#b57b45', 2.5)
}

function windmill(x: Ctx, cx: number, base: number, s: number, t: number) {
  shadow(x, cx, base, s * 0.8, s * 0.18)
  poly(x, [cx - s * 0.48, base, cx - s * 0.3, base - s * 1.15, cx + s * 0.3, base - s * 1.15, cx + s * 0.48, base])
  paint(x, '#e3b576', cx, base - s * 0.6, s * 0.8, 3)
  poly(x, [cx - s * 0.42, base - s * 1.1, cx, base - s * 1.55, cx + s * 0.42, base - s * 1.1])
  paint(x, C.lacquer, cx, base - s * 1.25, s * 0.5, 3)
  block(x, cx - s * 0.14, base - s * 0.42, s * 0.28, s * 0.42, [s * 0.14, s * 0.14, 2, 2] as never, '#8b5a34', 2.5)
  x.save()
  x.translate(cx, base - s * 1.02)
  x.rotate(t * 0.8)
  for (let i = 0; i < 4; i++) {
    x.rotate(Math.PI / 2)
    block(x, -s * 0.035, 0, s * 0.07, s * 0.75, s * 0.03, '#8f5a2e', 1.5)
    block(x, s * 0.02, s * 0.2, s * 0.22, s * 0.52, s * 0.05, C.parchment, 2)
  }
  ball(x, 0, 0, s * 0.11, s * 0.11, C.brass, 2.5)
  x.restore()
}

/** The Music Box on the lobby floor, with a socket for each of the five Spring Pieces. */
function fittedBox(x: Ctx, cx: number, base: number, s: number, t: number, count: number, fresh: number, since: number) {
  musicBox(x, cx, base, s, t, 0)
  const r = 17 * s / 0.5
  for (let i = 0; i < 5; i++) {
    // An arc over the open lid.
    const a = Math.PI * (1.13 + i * 0.185)
    const px = cx + Math.cos(a) * 150 * s, py = base - 110 * s + Math.sin(a) * 138 * s
    ball(x, px, py, r, r, '#8a5430', 2)
    ball(x, px, py, r * 0.68, r * 0.68, '#4a2a12', 0)
    if (i >= count) continue
    const isNew = i >= count - fresh
    springPiece(x, px, py, r * 0.82, isNew ? Math.max(0, 1.6 - since) * 8 : t * 0.5 + i)
    if (!isNew || since > 2.4) continue
    const k = since / 2.4
    glow(x, px, py, r * (2 + k * 4), '255,250,210', 1 - k)
    x.strokeStyle = `rgba(255,240,170,${1 - k})`
    x.lineWidth = 3
    x.beginPath()
    x.arc(px, py, r * (1 + k * 3), 0, TAU)
    x.stroke()
  }
}

/** Lobby centrepiece: a warm autumn workshop. `fresh` pieces flash as they are fitted. */
export const workshopScene = (springs: number, fresh: number) => {
  let start = 0
  return (x: Ctx, w: number, h: number, t: number) => {
    start ||= t
    // With reduced motion the scene is painted once: show the fitted pieces mid-flash.
    drawWorkshop(x, w, h, t, springs, fresh, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : t - start)
  }
}

function drawWorkshop(x: Ctx, w: number, h: number, t: number, springs: number, fresh: number, since: number) {
  const u = Math.min(w / 390, h / 400)
  const floor = h * 0.66
  planks(x, 0, 0, w, floor, '#e0b47c', 34 * u + 6, 3, true)
  glow(x, w * 0.5, h * 0.22, w * 0.75, '255,232,170', 0.6)
  autumnWindow(x, w * 0.5, h * 0.07, 150 * u, 190 * u, t)
  toyShelf(x, 10 * u, h * 0.2, 98 * u, 34 * u, 4)
  toyShelf(x, w - 108 * u, h * 0.25, 98 * u, 34 * u, 9)
  planks(x, 0, floor, w, h - floor, '#a86d3d', 24 * u + 6, 21)
  x.fillStyle = 'rgba(70,35,10,.28)'
  x.fillRect(0, floor, w, 6 * u)
  // light shafts
  x.save()
  x.globalCompositeOperation = 'lighter'
  for (const [a, b] of [[-0.18, 0.1], [0.06, 0.34]]) {
    poly(x, [w * 0.47, h * 0.1, w * 0.57, h * 0.1, w * (0.57 + b), h, w * (0.47 + a), h])
    x.fillStyle = 'rgba(255,214,130,.09)'
    x.fill()
  }
  x.restore()
  windmill(x, w * 0.12, floor + 14 * u, 70 * u, t)
  fittedBox(x, w * 0.79, floor + 12 * u, 0.42 * u, t, springs, fresh, since)
  // workbench rug and heroes
  x.save()
  x.translate(w * 0.5, h * 0.92)
  x.scale(1, 0.2)
  ball(x, 0, 0, 165 * u, 165 * u, C.sage, 4)
  x.restore()
  squirrel(x, w * 0.34, h * 0.925, 0.54 * u, t, false)
  cannon(x, w * 0.62, h * 0.935, 0.7 * u, t)
  for (const [px, py, r] of [[0.86, 0.93, 12], [0.92, 0.955, 10], [0.88, 0.97, 11], [0.09, 0.95, 11]]) {
    shadow(x, w * px, h * py + r * u, r * u * 1.5, r * u * 0.5)
    chestnut(x, w * px, h * py, r * u)
  }
  dust(x, w, h, t, 30)
}

/** EntryGate poster: layered diorama with light parallax. The middle band stays clear of UI. */
export function keyArtScene(x: Ctx, w: number, h: number, t: number, look: Look = still) {
  const u = Math.min(w / 390, h / 760)
  const shift = (depth: number) => ({ x: look.px * depth * u, y: look.py * depth * u * 0.5 })
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const base = Math.min(h * 0.685, h - 17.4 * rem)
  const horizon = base - h * 0.085

  // back wall and sunburst
  planks(x, 0, 0, w, horizon + 30, '#e8be84', 46 * u + 4, 5, true)
  const b = shift(5)
  glow(x, w * 0.5 + b.x, h * 0.27 + b.y, h * 0.36, '255,240,185', 1)
  x.save()
  x.translate(w * 0.5 + b.x, h * 0.285 + b.y)
  for (let i = 0; i < 16; i++) {
    x.rotate(TAU / 16)
    poly(x, [0, 0, -26 * u, -h * 0.5, 26 * u, -h * 0.5])
    x.fillStyle = `rgba(255,238,180,${0.1 + 0.05 * Math.sin(t + i)})`
    x.fill()
  }
  x.restore()
  toyShelf(x, -8 * u + b.x, h * 0.3 + b.y, 100 * u, 32 * u, 2)
  toyShelf(x, w - 92 * u + b.x, h * 0.22 + b.y, 100 * u, 32 * u, 6)
  const m = shift(9)
  musicBox(x, w * 0.5 + m.x, h * 0.385 + m.y, 0.48 * u, t)

  // cold side: the Beetle King looming far right
  const k = shift(13)
  const cold = x.createRadialGradient(w * 0.93, h * 0.42, 0, w * 0.93, h * 0.42, w * 0.62)
  cold.addColorStop(0, 'rgba(46,60,86,.85)')
  cold.addColorStop(1, 'rgba(46,60,86,0)')
  x.fillStyle = cold
  x.fillRect(0, 0, w, horizon + 30)
  beetleKing(x, w * 0.82 + k.x, horizon - h * 0.14 + k.y + Math.sin(t * 1.1) * 3, 0.48 * u, t)
  woodBeetle(x, w * 0.93 + k.x, horizon - h * 0.025 + k.y, 0.3 * u)
  woodBeetle(x, w * 0.69 + k.x, horizon - h * 0.015 + k.y, 0.22 * u)

  // table
  const f = shift(18)
  planks(x, 0, horizon + f.y * 0.3, w, h - horizon + 10, '#a96c3b', 34 * u + 4, 13)
  x.fillStyle = 'rgba(255,224,170,.55)'
  x.fillRect(0, horizon + f.y * 0.3, w, 4 * u)
  glow(x, w * 0.4, horizon + 40 * u, w * 0.6, '255,206,120', 0.5)

  // hero group
  cannon(x, w * 0.57 + f.x, base - h * 0.02 + f.y, 0.9 * u, t, -0.55)
  squirrel(x, w * 0.25 + f.x * 1.15, base + f.y, 0.74 * u, t)
  const n = shift(26)
  for (const [px, py, r] of [[0.07, 0.005, 16], [0.13, 0.02, 12], [0.9, -0.005, 14]]) {
    shadow(x, w * px + n.x, base + h * py + r * u, r * u * 1.6, r * u * 0.5)
    chestnut(x, w * px + n.x, base + h * py + n.y, r * u)
  }
  // shade behind the text block so it reads on any screen
  const veil = x.createLinearGradient(0, h * 0.7, 0, h)
  veil.addColorStop(0, 'rgba(92,52,26,0)')
  veil.addColorStop(1, 'rgba(92,52,26,.72)')
  x.fillStyle = veil
  x.fillRect(0, h * 0.7, w, h * 0.3)
  dust(x, w, h, t, 54)
}

export function introPeace(x: Ctx, w: number, h: number, t: number) {
  const u = Math.min(w / 390, h / 640)
  planks(x, 0, 0, w, h * 0.62, '#e5bb83', 40 * u + 4, 8, true)
  autumnWindow(x, w * 0.5, h * 0.1, 200 * u, 260 * u, t)
  toyShelf(x, 8 * u, h * 0.3, 96 * u, 34 * u, 12)
  toyShelf(x, w - 104 * u, h * 0.3, 96 * u, 34 * u, 15)
  planks(x, 0, h * 0.58, w, h * 0.42, '#a96c3b', 32 * u + 4, 31)
  windmill(x, w * 0.14, h * 0.6, 66 * u, t)
  musicBox(x, w * 0.5, h * 0.67, 0.82 * u, t)
  dust(x, w, h, t, 44, 3)
}

export function introAttack(x: Ctx, w: number, h: number, t: number) {
  const u = Math.min(w / 390, h / 640)
  planks(x, 0, 0, w, h * 0.62, '#8f86a0', 40 * u + 4, 8, true)
  planks(x, 0, h * 0.58, w, h * 0.42, '#7d5a52', 32 * u + 4, 31)
  glow(x, w * 0.5, h * 0.2, w * 0.8, '46,60,86', 0.8)
  beetleKing(x, w * 0.5, h * 0.27 + Math.sin(t * 2) * 5, 0.82 * u, t)
  // lightning strike
  x.strokeStyle = `rgba(255,245,200,${0.55 + 0.45 * Math.abs(Math.sin(t * 6))})`
  x.lineWidth = 6 * u
  x.lineJoin = 'round'
  poly(x, [w * 0.55, h * 0.34, w * 0.44, h * 0.43, w * 0.54, h * 0.45, w * 0.48, h * 0.55])
  x.stroke()
  glow(x, w * 0.5, h * 0.6, 170 * u, '255,190,90', 0.95)
  // shattered box
  const r = rng(5)
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU
    const d = (50 + r() * 120) * u + Math.sin(t * 1.5 + i) * 4
    x.save()
    x.translate(w * 0.5 + Math.cos(a) * d, h * 0.62 + Math.sin(a) * d * 0.55)
    x.rotate(r() * TAU + t * 0.2)
    block(x, -14 * u, -5 * u, (16 + r() * 20) * u, 10 * u, 2, i % 3 ? '#b4602f' : '#c9783f', 2)
    x.restore()
  }
  ;[[0.14, 0.5], [0.86, 0.47], [0.2, 0.74], [0.8, 0.73], [0.5, 0.82]].forEach(([px, py], i) =>
    springPiece(x, w * px, h * py + Math.sin(t * 2 + i) * 6, 25 * u, t + i))
  dust(x, w, h, t, 30, 9)
}

export function introIgnite(x: Ctx, w: number, h: number, t: number) {
  const u = Math.min(w / 390, h / 640)
  planks(x, 0, 0, w, h * 0.62, '#eab776', 40 * u + 4, 8, true)
  x.save()
  x.translate(w * 0.62, h * 0.4)
  x.rotate(t * 0.05)
  for (let i = 0; i < 18; i++) {
    x.rotate(TAU / 18)
    poly(x, [0, 0, -30 * u, -h, 30 * u, -h])
    x.fillStyle = 'rgba(255,240,180,.2)'
    x.fill()
  }
  x.restore()
  glow(x, w * 0.62, h * 0.4, w * 0.75, '255,214,120', 0.9)
  autumnWindow(x, w * 0.3, h * 0.11, 130 * u, 170 * u, t)
  toyShelf(x, w - 112 * u, h * 0.19, 100 * u, 34 * u, 18)
  planks(x, 0, h * 0.62, w, h * 0.38, '#a96c3b', 32 * u + 4, 31)
  cannon(x, w * 0.56, h * 0.69, 1.12 * u, t, -0.72)
  squirrel(x, w * 0.23, h * 0.71, 0.88 * u, t)
  const p = (t * 0.55) % 1
  const mx = w * 0.56 + 100 * u
  const my = h * 0.69 - 186 * u
  glow(x, mx, my, 90 * u, '255,190,70', 0.95)
  flame(x, mx, my + 16 * u, 20 * u, 44 * u)
  for (let i = 0; i < 5; i++) {
    const k = (p + i / 5) % 1
    glow(x, mx - 30 * u + i * 7 * u, my - k * 90 * u, (16 + k * 30) * u, '255,250,235', 0.8 * (1 - k))
  }
  for (const [lag, size] of [[0, 21], [0.33, 16], [0.66, 12]]) {
    const q = (p + 1 - lag) % 1
    chestnut(x, mx + q * 70 * u, my - 20 * u - q * 120 * u, size * u)
  }
  dust(x, w, h, t, 40, 4)
}

/** Carpenter table behind the framed game on wide screens. */
export function tableTexture(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')!
  planks(x, 0, 0, w, h, C.table, 108, 44)
  const r = rng(90)
  for (let i = 0; i < 18; i++) {
    const left = i % 2 === 0
    const px = (left ? r() * 0.3 : 0.7 + r() * 0.3) * w
    const py = r() * h
    const size = 13 + r() * 13
    shadow(x, px + 5, py + 8, size * 1.5, size, 0.35)
    x.save()
    x.translate(px, py)
    x.rotate(r() * TAU)
    x.lineCap = 'round'
    for (const [lw, col] of [[8, '#8d5c30'], [5, '#d0a26a'], [1.5, '#e9c893']] as const) {
      x.strokeStyle = col
      x.lineWidth = lw
      x.beginPath()
      for (let a = 0; a < 9; a += 0.25) x.lineTo(Math.cos(a) * size * (1 - a / 14) + a * 2.4, Math.sin(a) * size * 0.6 * (1 - a / 14))
      x.stroke()
    }
    x.restore()
  }
  for (const [px, py, gr] of [[0.14, 0.2, 46], [0.19, 0.29, 28], [0.85, 0.77, 52]]) {
    shadow(x, w * px + 6, h * py + 10, gr * 1.3, gr * 1.2, 0.4)
    gear(x, w * px, h * py, gr, px * 9)
  }
  glow(x, w * 0.5, h * 0.4, w * 0.6, '255,220,160', 0.3)
  return c.toDataURL('image/jpeg', 0.85)
}

export type Portrait = 'box' | 'squirrel' | 'cannon' | 'king' | 'beetle' | 'turtle' | 'dragonfly'
export { darken, rrect }
