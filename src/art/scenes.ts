import { C } from './palette.ts'
import { TAU, ball, block, darken, glow, lighten, paint, planks, poly, rng, rrect, shadow, type Ctx } from './prims.ts'
import type { Look as Look_ } from '../game/skins.ts'
import { beetleKing, cannon, chestnut, musicBox, springPiece, squirrel, flame } from './characters.ts'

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

/** Five small brass padlocks on a plinth under the Music Box; each lights up with its Spring Piece. */
function springLocks(x: Ctx, cx: number, top: number, u: number, t: number, count: number, fresh: number, since: number) {
  const step = 15.5 * u
  block(x, cx - step * 2.75, top, step * 5.5, 22 * u, 6 * u, '#7a4a24', 2.5)
  for (let i = 0; i < 5; i++) {
    const px = cx + (i - 2) * step, py = top + 12 * u
    const on = i < count
    const isNew = on && i >= count - fresh
    if (on) glow(x, px, py, 13 * u, '255,220,110', 0.55 + 0.15 * Math.sin(t * 2 + i))
    x.strokeStyle = on ? '#ffe27a' : '#d3b98a'
    x.lineWidth = 2.2 * u
    x.beginPath()
    x.arc(px, py - 1.5 * u, 3.6 * u, Math.PI, TAU)
    x.stroke()
    block(x, px - 5.5 * u, py - 1.5 * u, 11 * u, 9 * u, 2.5 * u, on ? '#f5bd35' : '#a07c4e', 1.5)
    ball(x, px, py + 3 * u, 1.5 * u, 1.9 * u, on ? '#7a4a0c' : '#2f2116', 0)
    if (!isNew || since > 2.4) continue
    const k = since / 2.4
    glow(x, px, py, (12 + k * 26) * u, '255,250,210', 1 - k)
    x.strokeStyle = `rgba(255,240,170,${1 - k})`
    x.lineWidth = 3
    x.beginPath()
    x.arc(px, py, (7 + k * 22) * u, 0, TAU)
    x.stroke()
  }
}

/** The skins the lobby shows on its two heroes. */
type WornLook = Pick<Look_, 'squirrel' | 'cannon'>

/** A hero tapped in the lobby, and when (performance.now). */
export interface Poke { who: 'squirrel' | 'cannon' | null; at: number }

/** A short squash about the hero's feet. */
function squash(x: Ctx, poke: Poke | undefined, who: Poke['who'], px: number, py: number, draw: () => void) {
  const k = poke?.who === who ? (performance.now() - poke!.at) / 280 : 1
  const s = k < 1 ? Math.sin(k * Math.PI) * 0.08 : 0
  x.save()
  x.translate(px, py)
  x.scale(1 + s, 1 - s)
  x.translate(-px, -py)
  draw()
  x.restore()
}

/** Lobby centrepiece: a warm autumn workshop. `fresh` pieces flash as they are fitted. */
export const workshopScene = (springs: number, fresh: number, look: WornLook = {}, poke?: { current: Poke }) => {
  let start = 0
  return (x: Ctx, w: number, h: number, t: number) => {
    start ||= t
    // With reduced motion the scene is painted once: show the fitted pieces mid-flash.
    drawWorkshop(x, w, h, t, springs, fresh, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : t - start, look, poke?.current)
  }
}

function drawWorkshop(x: Ctx, w: number, h: number, t: number, springs: number, fresh: number, since: number, worn: WornLook, poke?: Poke) {
  const u = Math.min(w / 390, h / 400)
  const floor = h * 0.66
  planks(x, 0, 0, w, floor, '#e0b47c', 34 * u + 6, 3, true)
  glow(x, w * 0.5, h * 0.22, w * 0.75, '255,232,170', 0.6)
  autumnWindow(x, w * 0.5, h * 0.13, 130 * u, 180 * u, t)
  // The shelves stand clear of the lobby's side buttons, which keep to the two edges.
  toyShelf(x, 76, h * 0.23, 50 * u, 22 * u, 4)
  toyShelf(x, w - 76 - 50 * u, h * 0.23, 50 * u, 22 * u, 9)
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
  musicBox(x, w * 0.81, floor - 24 * u, 0.4 * u, t, 0)
  // workbench rug and heroes
  x.save()
  x.translate(w * 0.5, h * 0.92)
  x.scale(1, 0.2)
  ball(x, 0, 0, 165 * u, 165 * u, C.sage, 4)
  x.restore()
  squash(x, poke, 'squirrel', w * 0.34, h * 0.925, () => squirrel(x, w * 0.34, h * 0.925, 0.54 * u, t, false, worn.squirrel))
  squash(x, poke, 'cannon', w * 0.56, h * 0.94, () => cannon(x, w * 0.56, h * 0.94, 0.65 * u, t, -0.62, worn.cannon))
  springLocks(x, w * 0.81, floor - 22 * u, u, t, springs, fresh, since)
  for (const [px, py, r] of [[0.86, 0.93, 12], [0.92, 0.955, 10], [0.88, 0.97, 11], [0.09, 0.95, 11]]) {
    shadow(x, w * px, h * py + r * u, r * u * 1.5, r * u * 0.5)
    chestnut(x, w * px, h * py, r * u)
  }
  dust(x, w, h, t, 30)
}

/** An oak bough reaching in from a corner of the poster. */
function bough(x: Ctx, ox: number, oy: number, dir: 1 | -1, u: number, t: number, seed: number) {
  const r = rng(seed)
  x.save()
  x.translate(ox, oy)
  x.scale(dir * u, u)
  x.rotate(Math.sin(t * 0.7 + seed) * 0.025)
  x.strokeStyle = '#6d4120'
  x.lineCap = 'round'
  x.lineWidth = 7
  x.beginPath()
  x.moveTo(-10, -6)
  x.quadraticCurveTo(50, 8, 100, 52)
  x.stroke()
  const shades = ['#d9582f', '#e98a2e', '#f0b23c', '#7f9a55']
  for (let i = 0; i < 26; i++) {
    const k = r()
    leaf(x, k * 104 + (r() - 0.5) * 34, k * k * 52 + (r() - 0.3) * 36, 11 + r() * 8, r() * TAU, shades[i % 4])
  }
  x.restore()
}

/** Title poster: the workshop heroes up close, with calm space for the logo above and the buttons below. */
export function posterScene(x: Ctx, w: number, h: number, t: number, look: Look = still) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  // The logo ends about 11rem down; tagline, pills and button take the last 10rem.
  const top = 11 * rem
  const base = h - 11.2 * rem
  const u = Math.min(w / 390, (base - top) / 330)
  const shift = (depth: number) => ({ x: look.px * depth * u, y: look.py * depth * u * 0.5 })
  const table = base - 58 * u

  planks(x, 0, 0, w, table + 4, '#e2b57d', 40 * u + 6, 5, true)
  glow(x, w * 0.5, base - 210 * u, w * 0.85, '255,236,175', 0.85)

  const b = shift(4)
  const wh = Math.min(table - top - 6 * u, 390 * u)
  const wy = table - wh - 16 * u
  autumnWindow(x, w * 0.5 + b.x, wy + b.y, 232 * u, wh, t)
  // The Beetle King, far off beyond the glass.
  x.save()
  x.globalAlpha = 0.34
  beetleKing(x, w * 0.5 + 46 * u + b.x * 1.5, wy + wh * 0.34 + Math.sin(t) * 3, 0.24 * u, t)
  x.restore()
  toyShelf(x, -14 * u + b.x, table - 132 * u, 80 * u, 28 * u, 2)
  toyShelf(x, w - 66 * u + b.x, table - 158 * u, 80 * u, 28 * u, 6)

  planks(x, 0, table, w, h - table, '#a96c3b', 30 * u + 6, 13)
  x.fillStyle = 'rgba(255,224,170,.55)'
  x.fillRect(0, table, w, 4 * u)

  // slanting sunlight
  x.save()
  x.globalCompositeOperation = 'lighter'
  for (const [a, c, s] of [[-0.45, -0.2, 0], [-0.14, 0.16, 2]]) {
    poly(x, [w * 0.62, wy, w * 0.78, wy, w * (0.78 + c), base + 20 * u, w * (0.62 + a), base + 20 * u])
    x.fillStyle = `rgba(255,214,130,${0.09 + 0.03 * Math.sin(t * 0.8 + s)})`
    x.fill()
  }
  x.restore()

  const m = shift(8)
  // The Music Box on its own stand, clear of both heroes.
  block(x, w * 0.5 - 40 * u + m.x, table - 34 * u, 80 * u, 52 * u, 7 * u, '#8b5a34', 3)
  block(x, w * 0.5 - 47 * u + m.x, table - 40 * u, 94 * u, 12 * u, 5 * u, '#c58c54', 2.5)
  musicBox(x, w * 0.5 + m.x, table - 40 * u, 0.4 * u, t, 0)
  const f = shift(13)
  cannon(x, w * 0.69 + f.x, base - 2 * u, 0.78 * u, t, -0.55)
  squirrel(x, w * 0.25 + f.x * 1.15, base + 2 * u, 0.78 * u, t)
  for (const [px, py, r] of [[0.1, -2, 13], [0.89, 4, 12], [0.95, -8, 9]]) {
    shadow(x, w * px, base + py * u + r * u, r * u * 1.6, r * u * 0.5)
    chestnut(x, w * px, base + py * u, r * u)
  }

  // deep sage-to-walnut scrim under the text
  const from = base + 4 * u
  const scrim = x.createLinearGradient(0, from, 0, h)
  scrim.addColorStop(0, 'rgba(52,66,44,0)')
  scrim.addColorStop(0.22, 'rgba(58,72,48,.9)')
  scrim.addColorStop(1, '#2e2316')
  x.fillStyle = scrim
  x.fillRect(0, from, w, h - from)

  bough(x, 0, 0, 1, u * 1.1, t, 21)
  bough(x, w, 0, -1, u * 1.1, t, 33)
  dust(x, w, h, t, 34)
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

export type Portrait = 'box' | 'squirrel' | 'cannon' | 'king' | 'beetle' | 'turtle' | 'dragonfly'
export { darken, rrect }

/* ---------- Act 2: the Windy Garden ---------- */

/** A four-sailed pinwheel, turning. */
function sails(x: Ctx, cx: number, cy: number, s: number, t: number) {
  x.save()
  x.translate(cx, cy)
  x.rotate(t * 0.6)
  for (let i = 0; i < 4; i++) {
    x.rotate(Math.PI / 2)
    block(x, -s * 0.04, 0, s * 0.08, s, s * 0.03, '#6b4018', 2)
    block(x, s * 0.04, s * 0.3, s * 0.3, s * 0.68, s * 0.05, '#fff0cf', 2)
  }
  ball(x, 0, 0, s * 0.13, s * 0.13, '#d9a441', 2)
  x.restore()
}

/** The workshop's back door swings open on the garden. */
export function actGarden(x: Ctx, w: number, h: number, t: number) {
  const u = Math.min(w / 390, h / 640)
  const sky = x.createLinearGradient(0, 0, 0, h * 0.62)
  sky.addColorStop(0, '#8fd0e0')
  sky.addColorStop(1, '#fdeec2')
  x.fillStyle = sky
  x.fillRect(0, 0, w, h)
  glow(x, w * 0.76, h * 0.16, w * 0.5, '255,244,190', 0.9)
  block(x, w * 0.5 - 26 * u, h * 0.28, 52 * u, h * 0.34, 8 * u, '#b9834f', 3)
  sails(x, w * 0.5, h * 0.28, 112 * u, t)
  for (let i = 0; i < 7; i++) ball(x, w * (i / 6), h * 0.64, 62 * u, 46 * u, i % 2 ? '#7fae5a' : '#679a4c', 2)
  planks(x, 0, h * 0.64, w, h * 0.36, '#b98050', 32 * u + 4, 41)
  musicBox(x, w * 0.5, h * 0.72, 0.62 * u, t)
  for (let i = 0; i < 26; i++) {
    const r = rng(i * 7 + 3)
    const px = (r() * w + t * (40 + r() * 50)) % (w + 40) - 20
    leaf(x, px, r() * h * 0.6 + Math.sin(t * 2 + i) * 10, (7 + r() * 6) * u, t * 2 + i, i % 2 ? '#e8892c' : '#7fa83e')
  }
}

/** The Wind-Up Overlord: a tall tin tyrant with a great key in his back, pulling the beetle king's strings. */
export function actOverlord(x: Ctx, w: number, h: number, t: number) {
  const u = Math.min(w / 390, h / 640)
  planks(x, 0, 0, w, h, '#6f6390', 40 * u + 4, 43, true)
  glow(x, w * 0.5, h * 0.3, w * 0.75, '255,200,90', 0.55)
  const cx = w * 0.5, cy = h * 0.3 + Math.sin(t * 1.4) * 4
  // the winding key behind him
  x.save()
  x.translate(cx, cy - 34 * u)
  x.rotate(Math.sin(t) * 0.25)
  block(x, -6 * u, -78 * u, 12 * u, 70 * u, 4 * u, '#d9a441', 3)
  for (const d of [-1, 1]) ball(x, d * 27 * u, -88 * u, 27 * u, 19 * u, '#d9a441', 3)
  for (const d of [-1, 1]) ball(x, d * 29 * u, -88 * u, 11 * u, 7 * u, '#3b2624', 2)
  x.restore()
  // cloak, body, head
  poly(x, [cx - 40 * u, cy - 20 * u, cx + 40 * u, cy - 20 * u, cx + 104 * u, cy + 150 * u, cx - 104 * u, cy + 150 * u])
  paint(x, '#5a2a54', cx, cy + 60 * u, 120 * u, 3)
  block(x, cx - 46 * u, cy - 8 * u, 92 * u, 104 * u, 22 * u, '#56657e', 3)
  ball(x, cx, cy + 38 * u, 22 * u, 22 * u, '#d9a441', 3)
  sails(x, cx, cy + 38 * u, 19 * u, -t * 2)
  ball(x, cx, cy - 40 * u, 38 * u, 34 * u, '#8b97ae', 3)
  poly(x, [cx - 34 * u, cy - 60 * u, cx - 40 * u, cy - 100 * u, cx - 14 * u, cy - 74 * u, cx, cy - 108 * u, cx + 14 * u, cy - 74 * u, cx + 40 * u, cy - 100 * u, cx + 34 * u, cy - 60 * u])
  paint(x, '#ffcb45', cx, cy - 80 * u, 40 * u, 3)
  for (const d of [-1, 1]) {
    glow(x, cx + d * 14 * u, cy - 40 * u, 16 * u, '255,90,40', 0.95)
    ball(x, cx + d * 14 * u, cy - 40 * u, 7 * u, 5 * u, '#ffb03a', 1.5)
  }
  // strings down to the beetle king
  x.strokeStyle = 'rgba(255,240,200,.75)'
  x.lineWidth = 1.5
  for (const d of [-1, -0.4, 0.4, 1]) {
    x.beginPath()
    x.moveTo(cx + d * 90 * u, cy + 40 * u)
    x.lineTo(cx + d * 44 * u, h * 0.62)
    x.stroke()
  }
  beetleKing(x, cx, h * 0.67 + Math.sin(t * 3) * 3, 0.42 * u, t)
  dust(x, w, h, t, 30, 17)
}
