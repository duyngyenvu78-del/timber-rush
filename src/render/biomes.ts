/** The five toy biomes: what lies under the battle, the fortress colours and a little live motion. */
import { C } from '../art/palette.ts'
import { TAU, ball, block, ellipsePath, gear, gloss, glow, paint, planks, poly, rng, shadow, type Ctx } from '../art/prims.ts'
import { chestnut } from '../art/characters.ts'
import { H, W } from '../game/types.ts'
import { bake, type Sprite } from './art.ts'

export interface Biome { wall: [string, string, string]; roof: string; frame: string }

/** Indexed by area − 1. `wall` colours the fortress tiers from top to bottom. */
export const BIOMES: Biome[] = [
  { wall: ['#a4693a', '#b4763f', '#c08247'], roof: '#2e3c56', frame: '#d9ab72' },
  { wall: ['#b0583a', '#c0673f', '#cd7648'], roof: '#4d6b45', frame: '#c8704a' },
  { wall: ['#5f7a6a', '#6d8a76', '#7a9a83'], roof: '#2f5a63', frame: '#5d8d86' },
  { wall: ['#8a4a2c', '#9d5530', '#b06236'], roof: '#3b2c2a', frame: '#a85a30' },
  { wall: ['#5a3a34', '#68443a', '#765041'], roof: '#8e2f33', frame: '#4a2f2c' },
]

const SIDE = [-1, 1] as const
const LAMPS = [[16, 330], [404, 330], [16, 560], [404, 560]] as const

function sideRails(x: Ctx, oy: number, h: number, color: string) {
  for (const d of SIDE) block(x, d < 0 ? -12 : W + 2, -oy, 10, h, 4, color, 2)
}

function speckle(x: Ctx, seed: number, n: number, light: string, dark: string) {
  const r = rng(seed)
  for (let i = 0; i < n; i++) {
    ellipsePath(x, r() * W, 200 + r() * 580, 1 + r() * 2.4, 0.8 + r() * 1.3, r() * TAU)
    x.fillStyle = `rgba(${r() > 0.5 ? light : dark},${0.2 + r() * 0.3})`
    x.fill()
  }
}

function leafBlob(x: Ctx, cx: number, cy: number, s: number, rot: number, color: string) {
  ball(x, cx, cy, s, s * 0.45, color, 1.2, rot)
  x.strokeStyle = 'rgba(255,240,190,.5)'
  x.lineWidth = 0.8
  x.beginPath()
  x.moveTo(cx - Math.cos(rot) * s * 0.8, cy - Math.sin(rot) * s * 0.8)
  x.lineTo(cx + Math.cos(rot) * s * 0.8, cy + Math.sin(rot) * s * 0.8)
  x.stroke()
}

/** 1 · sage felt on a light oak bench. */
function bench(x: Ctx, w: number, h: number, ox: number, oy: number) {
  planks(x, -ox, -oy, w, h, '#e0b881', 46, 71, true)
  x.fillStyle = '#8fae86'
  x.fillRect(12, -oy, W - 24, h)
  const r = rng(73)
  for (let i = 0; i < 2600; i++) {
    x.strokeStyle = r() > 0.5 ? 'rgba(214,232,196,.35)' : 'rgba(66,92,62,.3)'
    x.lineWidth = 0.8
    const px = 13 + r() * (W - 28), py = -oy + r() * h
    x.beginPath()
    x.moveTo(px, py)
    x.lineTo(px + r() * 4 - 2, py + r() * 3)
    x.stroke()
  }
  x.setLineDash([9, 8])
  x.strokeStyle = 'rgba(255,240,205,.55)'
  x.lineWidth = 2
  x.strokeRect(24, 214, W - 48, H - 232)
  x.setLineDash([])
  sideRails(x, oy, h, '#d9a066')
  glow(x, W * 0.3, 240, 360, '255,236,180', 0.45)
  for (const [px, py, s] of [[24, 366, 11], [398, 552, 9], [22, 566, 7], [398, 286, 8]]) {
    shadow(x, px + 3, py + s * 0.8, s * 1.4, s * 0.6, 0.35)
    chestnut(x, px, py, s)
  }
  gear(x, 396, 372, 13, 0.2)
  gear(x, 24, 252, 10, 0.5)
}

/** 2 · terracotta balcony tiles with potted plants. */
function balcony(x: Ctx, w: number, h: number, ox: number, oy: number) {
  x.fillStyle = '#8d4a30'
  x.fillRect(-ox, -oy, w, h)
  const r = rng(81), T = 60
  for (let py = -Math.ceil(oy / T) * T, row = 0; py < h - oy; py += T, row++) {
    for (let px = -Math.ceil(ox / T) * T - (row % 2) * 30; px < w - ox; px += T) {
      const tone = ['#cf7a4e', '#c56f45', '#d68656', '#bd6a43'][(r() * 4) | 0]
      block(x, px + 1.5, py + 1.5, T - 3, T - 3, 5, tone, 0)
      x.fillStyle = 'rgba(255,222,180,.35)'
      x.fillRect(px + 5, py + 4, T - 12, 2)
    }
  }
  speckle(x, 83, 120, '255,214,170', '110,48,24')
  // long afternoon light
  poly(x, [-ox, 180, W * 0.55, -oy, W + 60, -oy, -ox, 560])
  x.fillStyle = 'rgba(255,190,90,.17)'
  x.fill()
  glow(x, W, 120, 340, '255,184,80', 0.6)
  for (const [px, py, s] of [[10, 270, 1], [412, 420, 0.9], [8, 520, 0.85], [414, 610, 1]]) {
    shadow(x, px + 8, py + 24 * s, 30 * s, 12 * s, 0.45)
    poly(x, [px - 20 * s, py, px + 20 * s, py, px + 14 * s, py + 28 * s, px - 14 * s, py + 28 * s])
    paint(x, '#b5583a', px, py + 12 * s, 26 * s, 2)
    block(x, px - 23 * s, py - 6 * s, 46 * s, 9 * s, 3, '#c96a47', 2)
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + (i / 6) * Math.PI
      leafBlob(x, px + Math.cos(a) * 17 * s, py - 14 * s + Math.sin(a) * 15 * s, 12 * s, a, i % 2 ? '#7fa055' : '#64874a')
    }
  }
}

/** 3 · damp blue-green decking between two water gutters. */
function gutter(x: Ctx, w: number, h: number, ox: number, oy: number) {
  planks(x, -ox, -oy, w, h, '#7fae9f', 42, 91)
  speckle(x, 93, 150, '220,250,244', '30,82,80')
  for (const d of SIDE) {
    const px = d < 0 ? -ox : W - 12
    const width = 12 + ox
    const g = x.createLinearGradient(px, 0, px + width, 0)
    g.addColorStop(0, '#3f93a8')
    g.addColorStop(0.5, '#7fd0d6')
    g.addColorStop(1, '#3f93a8')
    x.fillStyle = g
    x.fillRect(px, -oy, width, h)
    block(x, d < 0 ? 10 : W - 16, -oy, 7, h, 3, '#4f7d70', 1.5)
  }
  const r = rng(95)
  for (let i = 0; i < 26; i++) {
    const px = 20 + r() * (W - 40), py = 210 + r() * 550, s = 2 + r() * 4
    ellipsePath(x, px, py, s, s * 0.7)
    x.fillStyle = 'rgba(190,240,246,.4)'
    x.fill()
    gloss(x, px - s * 0.3, py - s * 0.3, s * 0.35, s * 0.2, -0.5, 0.8)
  }
  for (const [px, py, a] of [[30, 300, 0.6], [392, 480, -0.9], [36, 600, 2.3]]) leafBlob(x, px, py, 14, a, '#6f9a4c')
  glow(x, W * 0.7, 220, 330, '205,248,236', 0.4)
}

/** 4 · riveted copper plates lit by oil lamps. */
function forge(x: Ctx, w: number, h: number, ox: number, oy: number) {
  x.fillStyle = '#4a2416'
  x.fillRect(-ox, -oy, w, h)
  const r = rng(101), TW = 105, TH = 76
  for (let py = -Math.ceil(oy / TH) * TH, row = 0; py < h - oy; py += TH, row++) {
    for (let px = -Math.ceil(ox / TW) * TW - (row % 2) * 52; px < w - ox; px += TW) {
      block(x, px + 2, py + 2, TW - 4, TH - 4, 7, ['#a0532e', '#96492a', '#ad5d33', '#8c4427'][(r() * 4) | 0], 1.5)
      for (const [ax, ay] of [[10, 10], [TW - 10, 10], [10, TH - 10], [TW - 10, TH - 10]]) ball(x, px + ax, py + ay, 3, 3, '#d99a5b', 1)
    }
  }
  speckle(x, 103, 110, '255,196,130', '50,18,6')
  sideRails(x, oy, h, '#5a3326')
  for (const [px, py] of LAMPS) {
    block(x, px - 11, py + 10, 22, 9, 3, C.brass, 1.5)
    ball(x, px, py + 2, 10, 11, '#f6c453', 1.5)
    block(x, px - 6, py - 13, 12, 7, 3, C.brass, 1.5)
  }
}

/** 5 · the royal attic: dark boards, a round moonlit window and a red runner. */
function attic(x: Ctx, w: number, h: number, ox: number, oy: number) {
  planks(x, -ox, -oy, w, h, '#4d3230', 44, 111, true)
  x.fillStyle = '#8e2f33'
  x.fillRect(48, 196, W - 96, h)
  for (const px of [58, W - 66]) {
    x.fillStyle = '#d9a441'
    x.fillRect(px, 196, 8, h)
    x.fillStyle = 'rgba(70,20,10,.5)'
    for (let py = 204; py < h - oy; py += 16) x.fillRect(px + 2, py, 4, 6)
  }
  speckle(x, 113, 100, '255,190,170', '40,6,8')
  sideRails(x, oy, h, '#3b2624')
  // moonlight from the round window
  poly(x, [300, 96, 372, 112, 250, H, -40, H])
  const beam = x.createLinearGradient(340, 100, 80, H)
  beam.addColorStop(0, 'rgba(196,216,255,.34)')
  beam.addColorStop(1, 'rgba(196,216,255,.04)')
  x.fillStyle = beam
  x.fill()
}

const PAINTERS = [bench, balcony, gutter, forge, attic]

/** The ground for the whole canvas; (ox, oy) is where the logic area starts. */
export function bakeBoard(S: number, w: number, h: number, ox: number, oy: number, area: number): Sprite {
  return bake(S, w, h, 0, 0, (x) => {
    x.translate(ox, oy)
    PAINTERS[area - 1](x, w, h, ox, oy)
    const shade = x.createLinearGradient(0, -oy, 0, 90)
    shade.addColorStop(0, 'rgba(40,18,6,.55)')
    shade.addColorStop(1, 'rgba(40,18,6,0)')
    x.fillStyle = shade
    x.fillRect(-ox, -oy, w, oy + 90)
  })
}

/** Drawn over the fortress: the attic's window hangs on its wall. */
export function sky(x: Ctx, area: number) {
  if (area !== 5) return
  const cx = 366, cy = 66
  glow(x, cx, cy, 70, '190,214,255', 0.7)
  ball(x, cx, cy, 31, 31, '#6b4a3a', 2.5)
  ball(x, cx, cy, 24, 24, '#2c3f6b', 0)
  ball(x, cx + 6, cy - 5, 11, 11, '#f4f7ff', 0)
  x.strokeStyle = '#6b4a3a'
  x.lineWidth = 3.5
  x.beginPath()
  x.moveTo(cx - 24, cy)
  x.lineTo(cx + 24, cy)
  x.moveTo(cx, cy - 24)
  x.lineTo(cx, cy + 24)
  x.stroke()
}

/** Cheap motion on top of the baked ground: ripples, lamp flicker, moon motes. */
export function ambient(x: Ctx, area: number, t: number) {
  if (area === 3) {
    x.strokeStyle = 'rgba(232,255,255,.65)'
    x.lineWidth = 1.6
    for (let i = 0; i < 14; i++) {
      const px = i % 2 ? W - 6 : 4, py = ((i * 97 + t * 46) % 760)
      x.beginPath()
      x.moveTo(px - 4, py)
      x.quadraticCurveTo(px, py + 4, px + 4, py)
      x.stroke()
    }
  } else if (area === 4) {
    LAMPS.forEach(([px, py], i) => glow(x, px, py, 46 + Math.sin(t * 7 + i) * 5, '255,190,80', 0.5 + Math.sin(t * 11 + i * 2) * 0.12))
  } else if (area === 5 || area === 2) {
    for (let i = 0; i < 16; i++) {
      const px = (i * 131 + Math.sin(t * 0.6 + i) * 20 + 420) % 420
      const py = 780 - ((i * 83 + t * (8 + (i % 5) * 3)) % 640)
      x.fillStyle = area === 5 ? 'rgba(214,230,255,.55)' : 'rgba(255,224,150,.55)'
      ellipsePath(x, px, py, 1.4, 1.4)
      x.fill()
    }
  }
}
