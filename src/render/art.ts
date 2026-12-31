/**
 * Battle sprites, baked once to offscreen canvases. Every wooden object is built in three layers:
 * a soft contact shadow cast down-right, a grained and bevelled wooden body, a top-left highlight.
 */
import { C } from '../art/palette.ts'
import { TAU, ball, darken, ellipsePath, gear, gloss, glow, lighten, paint, planks, poly, rng, shadow, type Ctx } from '../art/prims.ts'
import { chestnut, flame } from '../art/characters.ts'
import { FORT_Y, W } from '../game/types.ts'

export interface Sprite { c: HTMLCanvasElement; ax: number; ay: number; w: number; h: number }

export function bake(S: number, w: number, h: number, ax: number, ay: number, draw: (x: Ctx) => void): Sprite {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w * S))
  c.height = Math.max(1, Math.ceil(h * S))
  const x = c.getContext('2d')!
  x.setTransform(S, 0, 0, S, ax * S, ay * S)
  draw(x)
  return { c, ax, ay, w, h }
}

export function put(x: Ctx, s: Sprite, px: number, py: number, sx = 1, sy = 1) {
  x.drawImage(s.c, px - s.ax * sx, py - s.ay * sy, s.w * sx, s.h * sy)
}

/** Body layer: lit paint, wood grain clipped to the shape, then a bevel lit from the top-left. */
function wood(x: Ctx, path: () => void, color: string, cx: number, cy: number, r: number, seed = 1) {
  path()
  paint(x, color, cx, cy, r, 0)
  x.save()
  path()
  x.clip()
  const rand = rng(seed)
  x.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const gy = cy - r + ((i + rand() * 0.7) / 7) * r * 2
    const bend = (rand() - 0.5) * r * 0.7
    x.strokeStyle = i % 3 ? 'rgba(70,32,6,.24)' : 'rgba(255,228,180,.28)'
    x.lineWidth = Math.max(0.5, r * (0.035 + rand() * 0.04))
    x.beginPath()
    x.moveTo(cx - r * 1.3, gy)
    x.bezierCurveTo(cx - r * 0.4, gy + bend, cx + r * 0.4, gy - bend, cx + r * 1.3, gy + bend * 0.4)
    x.stroke()
  }
  const bevel = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  bevel.addColorStop(0, 'rgba(255,240,205,.85)')
  bevel.addColorStop(0.45, 'rgba(255,240,205,0)')
  bevel.addColorStop(0.55, 'rgba(45,18,2,0)')
  bevel.addColorStop(1, 'rgba(45,18,2,.6)')
  x.strokeStyle = bevel
  x.lineWidth = Math.max(1.4, r * 0.3)
  path()
  x.stroke()
  x.restore()
  path()
  x.lineWidth = Math.max(0.9, Math.min(3, r * 0.11))
  x.lineJoin = 'round'
  x.strokeStyle = darken(color, 0.55)
  x.stroke()
}

const oval = (x: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, seed = 1, rot = 0) =>
  wood(x, () => ellipsePath(x, cx, cy, rx, ry, rot), color, cx, cy, Math.max(rx, ry), seed)

const slab = (x: Ctx, px: number, py: number, w: number, h: number, r: number, color: string, seed = 1) =>
  wood(x, () => { x.beginPath(); x.roundRect(px, py, w, h, r) }, color, px + w / 2, py + h / 2, Math.max(w, h) / 2, seed)

/* ---------- troops ---------- */

/** Orange wooden soldier under a carved leaf hat. Anchor = feet. */
function soldier(x: Ctx, fire: boolean) {
  for (const d of [-1, 1]) oval(x, d * 3.6, -1.4, 3.2, 2.2, '#7a4420', 3)
  const body = fire ? '#e8502a' : C.amber
  slab(x, -7.5, -13.5, 15, 13, 6, body, 4)
  x.fillStyle = '#f6c453'
  x.fillRect(-7, -7.4, 14, 1.8)
  oval(x, 0, -16.5, 6.4, 6, '#f7b566', 5)
  x.fillStyle = C.ink
  for (const d of [-1, 1]) { ellipsePath(x, d * 2.4, -15.6, 1.05, 1.4); x.fill() }
  // leaf hat: an autumn leaf, so the whole soldier reads orange at a glance
  const leaf = () => {
    x.beginPath()
    x.moveTo(-7.5, -19.5)
    x.quadraticCurveTo(-4, -26.5, 2, -25.5)
    x.quadraticCurveTo(6, -25, 8.5, -28)
    x.quadraticCurveTo(8, -19, 0, -19.5)
    x.quadraticCurveTo(-3, -19.5, -7.5, -19.5)
  }
  wood(x, leaf, fire ? '#ffd23f' : '#e0521c', 0, -23, 8, 6)
  x.strokeStyle = 'rgba(255,240,190,.85)'
  x.lineWidth = 0.9
  x.beginPath()
  x.moveTo(-6, -20.5)
  x.quadraticCurveTo(0, -23, 7.5, -26.5)
  x.stroke()
  gloss(x, -2.8, -23, 2.4, 1.1, -0.4, 0.7)
  gloss(x, -4, -10.5, 1.3, 3, 0.3, 0.55)
  if (fire) flame(x, 2, -26, 4, 10)
}

/** Navy beetle seen head-down: wide shell, legs, red eyes. Anchor = body centre. */
function beetle(x: Ctx, r: number, armored: boolean) {
  const k = r / 10
  x.save()
  x.scale(k, k)
  x.lineCap = 'round'
  x.strokeStyle = '#111a2c'
  x.lineWidth = 2.4
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      x.beginPath()
      x.moveTo(d * 6, -5 + i * 5)
      x.lineTo(d * 11, -7 + i * 7)
      x.lineTo(d * 12.5, -4 + i * 7)
      x.stroke()
    }
  }
  oval(x, 0, -1.5, 8.6, 10, armored ? '#465270' : C.enemy, 8)
  x.strokeStyle = '#10182a'
  x.lineWidth = 1.2
  x.beginPath()
  x.moveTo(0, -11)
  x.lineTo(0, 5)
  x.stroke()
  if (armored) {
    for (const y of [-6, 0.5]) slab(x, -8.4, y, 16.8, 3, 1.4, '#9aa6bd', 9)
    for (const d of [-1, 1]) ball(x, d * 5.6, -4.5, 1.1, 1.1, '#e9eefb', 0)
  }
  oval(x, 0, 7.4, 6, 4.8, '#3c4b72', 10)
  for (const d of [-1, 1]) {
    poly(x, [d * 2, 10.5, d * 7, 13, d * 4, 15.5, d * 4.4, 12.6])
    paint(x, '#1c2840', d * 4, 13, 4, 0.8)
    ball(x, d * 2.7, 8.2, 1.7, 1.7, '#ff5b3d', 0)
  }
  gloss(x, -4, -6.5, 1.8, 3.8, 0.55, 0.5)
  x.restore()
}

/** Giant scarab of our side, seen from behind, golden horn forward. */
function scarab(x: Ctx) {
  x.lineCap = 'round'
  x.strokeStyle = '#5a3015'
  x.lineWidth = 5
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      x.beginPath()
      x.moveTo(d * 16, -8 + i * 13)
      x.lineTo(d * 29, -15 + i * 18)
      x.lineTo(d * 32, -6 + i * 18)
      x.stroke()
    }
  }
  oval(x, 0, 6, 23, 24, '#a8622a', 11)
  x.strokeStyle = '#4a2408'
  x.lineWidth = 2
  x.beginPath()
  x.moveTo(0, -12)
  x.lineTo(0, 29)
  x.stroke()
  gear(x, -10, 8, 6, 0.3)
  gear(x, 10, 12, 5, 0)
  oval(x, 0, -17, 14, 10, '#8a4a1e', 12)
  for (const d of [-1, 1]) {
    x.beginPath()
    x.moveTo(d * 4, -23)
    x.bezierCurveTo(d * 20, -28, d * 22, -46, d * 8, -52)
    x.bezierCurveTo(d * 13, -40, d * 9, -32, 0, -30)
    x.closePath()
    paint(x, '#ffcb45', d * 10, -38, 16, 1.6, '#8a5a08')
    ball(x, d * 8, -18, 2.4, 2.4, '#fff1b0', 0)
  }
  gloss(x, -11, -4, 4.5, 10, 0.55, 0.55)
  gloss(x, -7, -41, 1.8, 5, -0.5, 0.8)
}

/* ---------- Iron Pincer ---------- */
function pincerBody(x: Ctx) {
  x.lineCap = 'round'
  x.strokeStyle = '#1a2234'
  x.lineWidth = 7
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      x.beginPath()
      x.moveTo(d * 26, -12 + i * 14)
      x.lineTo(d * 48, -24 + i * 19)
      x.lineTo(d * 54, -8 + i * 19)
      x.stroke()
    }
  }
  oval(x, 0, -4, 37, 34, '#4b566f', 13)
  for (const y of [-22, -4]) slab(x, -33, y, 66, 9, 4, '#8b97ae', 14)
  for (const d of [-1, 1]) for (const y of [-17.5, 0.5]) ball(x, d * 25, y, 2.8, 2.8, '#eef2fb', 1)
  oval(x, 0, 22, 23, 17, '#354262', 15)
  for (const d of [-1, 1]) {
    glow(x, d * 9, 25, 13, '255,70,40', 0.9)
    ball(x, d * 9, 25, 5, 4.4, '#ff6a3d', 1)
  }
  gear(x, 0, -30, 9, 0.3, '#c6cede')
  gloss(x, -19, -18, 6, 13, 0.55, 0.45)
}

function pincerClaw(x: Ctx) {
  slab(x, -5, -4, 10, 22, 4, '#586480', 16)
  for (const d of [-1, 1]) {
    x.beginPath()
    x.moveTo(d * 2, 14)
    x.bezierCurveTo(d * 22, 16, d * 20, 40, d * 3, 46)
    x.bezierCurveTo(d * 10, 36, d * 9, 26, d * 1, 24)
    x.closePath()
    paint(x, '#aab5cb', d * 8, 28, 20, 1.6, '#2b3550')
  }
  ball(x, 0, 16, 6, 6, C.brass, 1.5)
  gloss(x, -9, 22, 2, 6, -0.3, 0.6)
}

/* ---------- cannons ---------- */
function carriage(x: Ctx) {
  for (const d of [-1, 1]) {
    slab(x, d * 24 - 7, -10, 14, 38, 6, '#8a5430', 17)
    for (let i = 0; i < 4; i++) {
      x.fillStyle = 'rgba(50,22,4,.45)'
      x.fillRect(d * 24 - 6, -4 + i * 8, 12, 2)
    }
    ball(x, d * 30, 9, 4, 4, C.brass, 1.2)
  }
  slab(x, -21, 0, 42, 24, 9, '#b9793f', 18)
  gear(x, 0, 13, 8, 0.2)
  gloss(x, -12, 5, 7, 2, -0.2, 0.55)
}

function barrel(x: Ctx) {
  const shape = () => {
    x.beginPath()
    x.moveTo(-19, 8)
    x.quadraticCurveTo(0, 18, 19, 8)
    x.lineTo(14, -42)
    x.lineTo(-14, -42)
    x.closePath()
  }
  wood(x, shape, C.amber, 0, -16, 30, 19)
  slab(x, -19, -8, 38, 7, 3, C.brass, 20)
  slab(x, -17, -46, 34, 9, 4, C.brass, 21)
  ellipsePath(x, 0, -45.5, 10, 3.2)
  x.fillStyle = '#4a2410'
  x.fill()
  chestnut(x, 0, -22, 7)
  gloss(x, -10, -24, 2.6, 14, 0.09, 0.6)
}

function foeCannon(x: Ctx) {
  for (const d of [-1, 1]) oval(x, d * 17, 0, 6, 11, '#57402e', 22)
  oval(x, 0, -4, 16, 12, '#3c4b72', 23)
  slab(x, -9, -2, 18, 26, 6, C.enemy, 24)
  slab(x, -12, 18, 24, 8, 3, '#8b97ae', 25)
  ellipsePath(x, 0, 25.5, 7, 2.4)
  x.fillStyle = '#0c1220'
  x.fill()
  ball(x, 0, -6, 4.5, 4.5, '#ff5b3d', 1)
  gloss(x, -8, -9, 4, 2.4, -0.4, 0.45)
}

function coin(x: Ctx) {
  ball(x, 0, 0, 8, 8, '#f6c453', 1.4)
  ellipsePath(x, 0, 0, 5.4, 5.4)
  x.lineWidth = 1
  x.strokeStyle = 'rgba(140,85,8,.75)'
  x.stroke()
  gear(x, 0, 0, 3.6, 0.2, '#ffe08a', 7)
  gloss(x, -3, -3.4, 2.4, 1.4, -0.7, 0.85)
}

export function bakeTroops(S: number) {
  const shade = (rx: number, ry: number) => bake(S, rx * 2 + 4, ry * 2 + 4, rx + 2, ry + 2, (x) => shadow(x, 0, 0, rx, ry, 0.45))
  return {
    soldier: bake(S, 30, 36, 15, 32, (x) => soldier(x, false)),
    fireSoldier: bake(S, 30, 44, 15, 40, (x) => soldier(x, true)),
    enemy: bake(S, 30, 34, 15, 15, (x) => beetle(x, 10, false)),
    armored: bake(S, 52, 60, 26, 26, (x) => beetle(x, 18, true)),
    scarab: bake(S, 72, 90, 36, 56, scarab),
    chestnut: bake(S, 20, 22, 10, 11, (x) => chestnut(x, 0, 0, 7.5)),
    boss: bake(S, 124, 92, 62, 46, pincerBody),
    claw: bake(S, 48, 56, 24, 6, pincerClaw),
    carriage: bake(S, 76, 44, 38, 14, carriage),
    barrel: bake(S, 44, 68, 22, 50, barrel),
    foeCannon: bake(S, 50, 46, 25, 17, foeCannon),
    coin: bake(S, 20, 20, 10, 10, coin),
    shadowS: shade(9, 4.5),
    shadowM: shade(18, 9),
    shadowL: shade(34, 16),
  }
}
export type Troops = ReturnType<typeof bakeTroops>

/* ---------- gates & obstacles ---------- */
const GATE_STYLE = {
  mul: { glass: '64,196,120', label: '#f2fff4', edge: '#14633a' },
  add: { glass: '58,160,220', label: '#eefaff', edge: '#12527c' },
  sub: { glass: '224,70,56', label: '#fff1ee', edge: '#7a1610' },
  fire: { glass: '255,128,24', label: '#fff6d8', edge: '#8a2c04' },
} as const

export const gateLabel = (op: keyof typeof GATE_STYLE, n: number, fire: string) =>
  op === 'mul' ? `×${n}` : op === 'add' ? `+${n}` : op === 'sub' ? `−${n}` : fire

export function bakeGate(S: number, op: keyof typeof GATE_STYLE, w: number, label: string): Sprite {
  const st = GATE_STYLE[op]
  return bake(S, w + 40, 92, w / 2 + 20, 46, (x) => {
    shadow(x, 6, 24, w / 2 + 10, 12, 0.35)
    glow(x, -w / 4, 0, w * 0.34, st.glass, 0.45)
    glow(x, w / 4, 0, w * 0.34, st.glass, 0.45)
    const glass = x.createLinearGradient(0, -22, 0, 22)
    glass.addColorStop(0, `rgba(${st.glass},.62)`)
    glass.addColorStop(0.5, `rgba(${st.glass},.34)`)
    glass.addColorStop(1, `rgba(${st.glass},.7)`)
    x.fillStyle = glass
    x.fillRect(-w / 2 + 4, -21, w - 8, 42)
    poly(x, [-w / 2 + 16, -21, -w / 2 + 34, -21, -w / 2 + 14, 21, -w / 2 + 4, 21, -w / 2 + 4, 6])
    x.fillStyle = 'rgba(255,255,255,.28)'
    x.fill()
    slab(x, -w / 2, -25, w, 8, 4, '#c98a4c', 30)
    slab(x, -w / 2, 17, w, 8, 4, '#a86c38', 31)
    for (const d of [-1, 1]) {
      slab(x, d * (w / 2) - 6, -30, 12, 60, 5, '#b9793f', 32)
      ball(x, d * (w / 2), -31, 6.5, 6.5, C.brass, 1.5)
      gloss(x, d * (w / 2) - 2, -33, 2.4, 1.6, -0.6, 0.8)
    }
    if (op === 'fire') for (const d of [-1, 1]) flame(x, d * (w / 2 - 20), 15, 9, 30)
    x.font = `800 ${op === 'fire' ? 26 : 34}px 'Baloo 2', system-ui, sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineJoin = 'round'
    x.lineWidth = 6
    x.strokeStyle = st.edge
    x.strokeText(label, 0, 2)
    x.fillStyle = st.label
    x.fillText(label, 0, 2)
  })
}

export function bakeWall(S: number, type: 'spike' | 'bar', w: number): Sprite {
  return bake(S, w + 30, 54, w / 2 + 15, 27, (x) => {
    shadow(x, 6, 12, w / 2 + 8, 9, 0.4)
    if (type === 'spike') {
      for (let px = -w / 2 + 7; px <= w / 2 - 6; px += 13) {
        for (const d of [-1, 1]) {
          poly(x, [px - 5, d * 4, px, d * 20, px + 5, d * 4])
          paint(x, '#e3bd86', px, d * 10, 10, 1.1, '#6b4018')
        }
      }
      slab(x, -w / 2, -8, w, 16, 7, '#8a5430', 33)
    } else {
      slab(x, -w / 2, -9, w, 18, 6, '#c98a4c', 34)
      x.save()
      x.beginPath()
      x.rect(-w / 2 + 8, -7, w - 16, 14)
      x.clip()
      x.fillStyle = 'rgba(214,69,56,.9)'
      for (let px = -w / 2; px < w / 2; px += 22) { poly(x, [px, 8, px + 9, -8, px + 19, -8, px + 10, 8]); x.fill() }
      x.restore()
      for (const d of [-1, 1]) ball(x, d * (w / 2 - 3), 0, 9, 11, C.brass, 1.8)
    }
    gloss(x, -w / 4, -4.5, w * 0.18, 1.8, 0, 0.5)
  })
}

/* ---------- enemy fortress & the vault behind it ---------- */
function crackLine(x: Ctx, px: number, py: number, len: number, seed: number) {
  const r = rng(seed)
  const pts = [[px, py]]
  for (let i = 1; i <= 5; i++) pts.push([px + (r() - 0.5) * 22, py + (i / 5) * len])
  for (const [dx, col, lw] of [[1.6, 'rgba(255,224,170,.7)', 1.6], [0, '#2a1204', 2.6]] as const) {
    x.strokeStyle = col
    x.lineWidth = lw
    x.beginPath()
    pts.forEach(([a, b], i) => (i ? x.lineTo(a + dx, b) : x.moveTo(a + dx, b)))
    x.moveTo(pts[2][0] + dx, pts[2][1])
    x.lineTo(pts[2][0] + dx + (r() - 0.5) * 34, pts[2][1] + 12)
    x.stroke()
  }
}

/** Three wooden tiers; cracks and missing planks grow with `stage` 0..3. Drawn in world coordinates. */
export function bakeFort(S: number, stage: number): Sprite {
  return bake(S, W, FORT_Y + 16, 0, 0, (x) => {
    const base = FORT_Y
    shadow(x, W / 2 + 8, base, 200, 14, 0.45)
    const tier = (px: number, py: number, w: number, h: number, color: string, seed: number) => {
      slab(x, px, py, w, h, 6, color, seed)
      for (let y = py + 13; y < py + h - 4; y += 13) {
        x.fillStyle = 'rgba(55,24,4,.34)'
        x.fillRect(px + 3, y, w - 6, 1.6)
        x.fillStyle = 'rgba(255,226,180,.3)'
        x.fillRect(px + 3, y + 1.6, w - 6, 1)
      }
      for (let mx = px + 6; mx < px + w - 14; mx += 24) slab(x, mx, py - 9, 13, 12, 3, lighten(color, 0.08), seed + 1)
    }
    tier(150, 76, 120, 40, '#a4693a', 40)
    tier(96, 112, 228, 40, '#b4763f', 42)
    tier(30, 148, 360, base - 148, '#c08247', 44)
    for (const d of [-1, 1]) {
      const cx = W / 2 + d * 168
      slab(x, cx - 26, 108, 52, base - 108, 8, '#9d6032', 46)
      poly(x, [cx - 33, 112, cx, 76, cx + 33, 112])
      wood(x, () => poly(x, [cx - 33, 112, cx, 76, cx + 33, 112]), C.enemy, cx, 100, 34, 47)
      ball(x, cx, 76, 5, 5, C.brass, 1.2)
      ellipsePath(x, cx, 140, 8, 11)
      paint(x, '#3d2010', cx, 140, 10, 2)
      gloss(x, cx - 16, 122, 4, 12, 0.1, 0.35)
    }
    // gate with the Beetle King's banner
    wood(x, () => { x.beginPath(); x.roundRect(180, 150, 60, base - 150, [30, 30, 2, 2]) }, '#6b3c1c', 210, 173, 32, 48)
    for (const px of [195, 210, 225]) { x.fillStyle = 'rgba(30,10,0,.5)'; x.fillRect(px, 158, 2, base - 158) }
    slab(x, 180, 172, 60, 6, 2, '#8b97ae', 49)
    poly(x, [190, 80, 230, 80, 230, 116, 210, 106, 190, 116])
    paint(x, C.enemy, 210, 96, 26, 1.6)
    ball(x, 210, 94, 8, 9, '#111a2c', 1)
    for (const d of [-1, 1]) ball(x, 210 + d * 4, 97, 2, 2, '#ff5b3d', 0)
    slab(x, 207, 52, 6, 26, 2, '#8a5430', 50)
    poly(x, [213, 52, 244, 59, 213, 68])
    paint(x, C.lacquer, 224, 60, 18, 1.4)

    if (stage >= 1) { crackLine(x, 128, 150, 44, 3); crackLine(x, 268, 114, 36, 4) }
    if (stage >= 2) { crackLine(x, 190, 80, 56, 5); crackLine(x, 330, 150, 44, 6); crackLine(x, 70, 156, 38, 7) }
    if (stage >= 3) {
      crackLine(x, 162, 116, 70, 8); crackLine(x, 250, 146, 50, 9); crackLine(x, 46, 112, 54, 10)
      for (const [px, py, w] of [[106, 158, 30], [284, 171, 36], [220, 122, 26]]) {
        poly(x, [px, py, px + w, py + 2, px + w - 6, py + 12, px + 5, py + 10])
        x.fillStyle = '#2a1204'
        x.fill()
      }
    }
  })
}

/** What the broken fortress reveals: chests, gold piles and scattered planks. */
export function bakeVault(S: number): Sprite {
  return bake(S, W, FORT_Y + 30, 0, 0, (x) => {
    glow(x, W / 2, 140, 190, '255,206,80', 0.9)
    const r = rng(61)
    shadow(x, W / 2 + 8, 176, 170, 34, 0.4)
    for (let i = 0; i < 170; i++) {
      const a = r() * TAU, d = Math.sqrt(r())
      const px = W / 2 + Math.cos(a) * d * 150, py = 158 + Math.sin(a) * d * 30
      ball(x, px, py, 9, 6, i % 3 ? '#f6c453' : '#e9a92f', 1)
      if (i % 4 === 0) gloss(x, px - 3, py - 2, 2.6, 1.2, -0.3, 0.85)
    }
    for (const [cx, cy, s] of [[120, 130, 0.9], [210, 112, 1.2], [300, 130, 0.9]]) {
      shadow(x, cx + 6, cy + 24 * s, 40 * s, 10 * s, 0.45)
      slab(x, cx - 30 * s, cy - 4 * s, 60 * s, 30 * s, 5, '#a8622a', 62)
      wood(x, () => { x.beginPath(); x.roundRect(cx - 30 * s, cy - 24 * s, 60 * s, 22 * s, [16 * s, 16 * s, 3, 3]) },
        '#c07a35', cx, cy - 13 * s, 30 * s, 63)
      for (const d of [-1, 1]) slab(x, cx + d * 20 * s - 3, cy - 23 * s, 6, 48 * s, 2, C.brass, 64)
      ball(x, cx, cy + 3 * s, 6 * s, 7 * s, C.brass, 1.4)
      gloss(x, cx - 16 * s, cy - 17 * s, 9 * s, 3 * s, -0.25, 0.6)
    }
    for (const [px, py, a] of [[52, 172, 0.5], [368, 168, -0.6], [88, 96, -0.9], [340, 92, 0.8]]) {
      x.save()
      x.translate(px, py)
      x.rotate(a)
      slab(x, -28, -6, 56, 12, 3, '#b4763f', 65)
      x.restore()
    }
  })
}

/* ---------- the workbench ---------- */
/** The bench under everything, painted for the whole canvas; (ox, oy) is where the logic area starts. */
export function bakeBoard(S: number, w: number, h: number, ox: number, oy: number): Sprite {
  return bake(S, w, h, 0, 0, (x) => {
    planks(x, 0, 0, w, h, '#d9ab72', 46, 71, true)
    x.translate(ox, oy)
    glow(x, W * 0.3, 240, 360, '255,236,180', 0.55)
    for (const d of [-1, 1]) {
      const px = d < 0 ? -12 : W + 2
      slab(x, px, -oy, 10, h, 4, '#9d6434', 72)
    }
    const r = rng(73)
    for (let i = 0; i < 90; i++) {
      ellipsePath(x, r() * W, 210 + r() * 560, 1 + r() * 2.6, 0.8 + r() * 1.4, r() * TAU)
      x.fillStyle = `rgba(${r() > 0.5 ? '255,232,190' : '130,80,34'},${0.25 + r() * 0.35})`
      x.fill()
    }
    for (const [px, py, s] of [[22, 366, 11], [400, 552, 9], [20, 566, 7], [402, 286, 8]]) {
      shadow(x, px + 3, py + s * 0.8, s * 1.4, s * 0.6, 0.35)
      chestnut(x, px, py, s)
    }
    gear(x, 396, 372, 13, 0.2)
    gear(x, 24, 252, 10, 0.5)
    const shadeTop = x.createLinearGradient(0, -oy, 0, 90)
    shadeTop.addColorStop(0, 'rgba(70,34,10,.55)')
    shadeTop.addColorStop(1, 'rgba(70,34,10,0)')
    x.fillStyle = shadeTop
    x.fillRect(-ox, -oy, w, oy + 90)
  })
}
