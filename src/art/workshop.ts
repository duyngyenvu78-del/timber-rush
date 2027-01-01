/**
 * Art for the retention screens: the workshop room whose four parts change with their level,
 * the three chests, card portraits and journal pictures.
 */
import { C } from './palette.ts'
import { ball, block, darken, ellipsePath, gear, gloss, glow, lighten, paint, planks, poly, shadow, type Ctx } from './prims.ts'
import { chestnut, musicBox, springPiece, squirrel } from './characters.ts'
import { cannonFx, champFx, drawTrail } from './skins.ts'
import { dust } from './scenes.ts'
import { bakeBoss, bakeTroops, put, type Sprite, type Troops } from '../render/art.ts'
import type { CardId, ChestTier } from '../game/meta.ts'
import { kindOf, lookWith, type CannonSkin, type ChampSkin, type Look, type SkinId, type SquirrelSkin, type TrailSkin } from '../game/skins.ts'
import type { BossKind } from '../game/types.ts'

/** 0 broken · 1 repaired oak · 2 painted · 3 gilded. */
const tone = (level: number, painted: string) => ['#8d8378', '#c08a52', painted, '#e8b53a'][level]

function sparkle(x: Ctx, cx: number, cy: number, r: number, t: number, k = 0) {
  const s = r * (0.55 + 0.45 * Math.abs(Math.sin(t * 2.4 + k * 2)))
  x.fillStyle = '#fffbe0'
  poly(x, [cx, cy - s, cx + s * 0.24, cy - s * 0.24, cx + s, cy, cx + s * 0.24, cy + s * 0.24, cx, cy + s, cx - s * 0.24, cy + s * 0.24, cx - s, cy, cx - s * 0.24, cy - s * 0.24])
  x.fill()
}

function cobweb(x: Ctx, cx: number, cy: number, r: number) {
  x.strokeStyle = 'rgba(255,255,255,.75)'
  x.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2)
    x.beginPath()
    x.moveTo(cx, cy)
    x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    x.stroke()
  }
  for (const k of [0.4, 0.7, 0.95]) {
    x.beginPath()
    x.arc(cx, cy, r * k, 0, Math.PI / 2)
    x.stroke()
  }
}

/** Anchor for every part = middle of its base. Parts are about 100 units wide. */
function sawTable(x: Ctx, level: number, t: number) {
  const top = tone(level, C.lacquer)
  for (const d of [-1, 1]) {
    x.save()
    x.translate(d * 36, 0)
    x.rotate(level ? 0 : d * 0.16) // wobbly legs until repaired
    block(x, -6, -40, 12, 40, 4, darken(top, 0.25), 2.5)
    x.restore()
  }
  if (level) {
    x.save()
    x.translate(0, -52)
    x.rotate(t * (1 + level * 2))
    gear(x, 0, 0, 24, 0, level === 3 ? '#ffe08a' : '#c3cbd4', 14)
    x.restore()
  } else {
    poly(x, [-18, -52, -12, -68, -4, -58, 2, -72, 8, -56])
    paint(x, '#8a6a55', 0, -60, 16, 2) // rusted, snapped blade
  }
  block(x, -54, -52, 108, 18, 6, top, 3)
  block(x, -48, -34, 96, 8, 3, darken(top, 0.2), 2)
  if (level >= 2) {
    block(x, 20, -66, 30, 14, 4, '#d9a066', 2)
    block(x, -50, -63, 26, 11, 4, '#e9c08a', 2)
  }
}

function mill(x: Ctx, level: number, t: number) {
  poly(x, [-32, 0, -20, -78, 20, -78, 32, 0])
  paint(x, tone(level, '#e3b576'), 0, -40, 55, 3)
  poly(x, [-28, -74, 0, -104, 28, -74])
  paint(x, level === 0 ? '#6f665e' : level === 3 ? '#d99a2b' : level === 2 ? C.lacquer : '#8a5430', 0, -84, 32, 3)
  block(x, -9, -28, 18, 28, 7, '#6b4226', 2)
  if (level >= 2) ball(x, 0, -50, 8, 8, '#bfe4e0', 2.5)
  x.save()
  x.translate(0, -72)
  x.rotate(level ? t * (0.35 + level * 0.35) : 0.5)
  for (let i = 0; i < 4; i++) {
    x.rotate(Math.PI / 2)
    block(x, -2.5, 0, 5, 50, 2, '#8f5a2e', 1.5)
    if (!level && i > 1) continue // two sails lost
    block(x, 2, 14, 15, 35, 3, ['#b9ae9e', '#f3ddb0', C.parchment, '#ffe08a'][level], 2)
    if (level >= 2) { x.fillStyle = level === 3 ? C.lacquer : C.sage; x.fillRect(3, 27, 13, 6) }
  }
  ball(x, 0, 0, 7, 7, level ? C.brass : '#776d62', 2)
  x.restore()
}

function lantern(x: Ctx, level: number, t: number) {
  const metal = tone(level, C.sage)
  block(x, -26, -12, 52, 12, 5, darken(metal, 0.2), 2.5)
  block(x, -4, -64, 8, 54, 3, metal, 2)
  if (level) glow(x, 0, -84, 34 + level * 20 + Math.sin(t * 5) * 3, '255,200,90', 0.35 + level * 0.18)
  block(x, -18, -102, 36, 40, 10, level ? '#ffe9a8' : '#b4bcc0', 2.5)
  if (level) {
    ellipsePath(x, 0, -80, 5 + level, 9 + level * 2 + Math.sin(t * 9) * 1.2)
    paint(x, '#ff9a2e', 0, -82, 12, 0)
  } else {
    x.strokeStyle = '#6f665e'
    x.lineWidth = 2
    poly(x, [-12, -98, -2, -84, -8, -76, 4, -66])
    x.stroke()
  }
  for (const d of [-1, 1]) block(x, d * 16 - 2.5, -104, 5, 44, 2, metal, 1.5)
  block(x, -24, -112, 48, 12, 5, metal, 2.5)
  ball(x, 0, -116, 8, 6, level === 3 ? '#ffe08a' : metal, 2)
}

function centrepiece(x: Ctx, level: number, t: number, springs: number) {
  if (level === 3) glow(x, 0, -55, 120, '255,225,120', 0.75)
  if (level === 0) {
    block(x, -48, -48, 96, 48, 8, '#8d8378', 3)
    x.save()
    x.translate(-6, -52)
    x.rotate(-0.22)
    block(x, -46, -10, 92, 14, 5, '#776d62', 3) // lid off its hinge
    x.restore()
    x.strokeStyle = '#4f463d'
    x.lineWidth = 2.5
    poly(x, [-20, -44, -8, -28, -18, -18, -4, -4])
    x.stroke()
    return
  }
  musicBox(x, 0, 0, 0.44 + level * 0.03, t, springs)
  if (level < 2) return
  for (let i = 0; i < level + 1; i++) {
    const k = (t * 0.25 + i / (level + 1)) % 1
    const px = -44 + i * 30 + Math.sin(t + i) * 5, py = -100 - k * 44
    x.globalAlpha = 1 - k
    x.fillStyle = level === 3 ? '#b7801c' : C.ink
    ellipsePath(x, px, py, 4.5, 3.5, -0.4)
    x.fill()
    x.fillRect(px + 3, py - 14, 2, 14)
    x.fillRect(px + 3, py - 14, 8, 3)
    x.globalAlpha = 1
  }
}

const WALLS = ['#e0b47c', '#d99a72', '#a9c9bd', '#c98a5e', '#b59ac0']
/** item index, centre x (share of width), base y (share of height), size; back row first */
const PLACES = [
  { item: 1, x: 0.2, y: 0.66, k: 1 },
  { item: 2, x: 0.82, y: 0.67, k: 0.95 },
  { item: 0, x: 0.21, y: 0.93, k: 0.92 },
  { item: 3, x: 0.66, y: 0.9, k: 1.08 },
]
/** In WORK_ITEMS order. */
const DRAW_BY_ITEM = [sawTable, mill, lantern, centrepiece]

export const workshopRoom = (area: number, levels: readonly number[], springs: number) =>
  (x: Ctx, w: number, h: number, t: number) => {
    const u = Math.min(w / 390, h / 300)
    const floor = h * 0.56
    planks(x, 0, 0, w, floor, WALLS[area - 1], 30 * u + 6, area * 3, true)
    glow(x, w * 0.5, h * 0.2, w * 0.65, '255,232,170', 0.35 + levels[2] * 0.12)
    block(x, w * 0.38, h * 0.3, w * 0.24, 7 * u, 3, '#b57b45', 2)
    for (let i = 0; i < 3; i++) ball(x, w * (0.42 + i * 0.08), h * 0.3 - 9 * u, 8 * u, 9 * u, [C.lacquer, C.sage, C.amber][(i + area) % 3], 2)
    planks(x, 0, floor, w, h - floor, '#a86d3d', 22 * u + 6, 21 + area)
    x.fillStyle = 'rgba(70,35,10,.28)'
    x.fillRect(0, floor, w, 5 * u)
    for (const p of PLACES) {
      const level = levels[p.item], k = u * p.k
      x.save()
      x.translate(w * p.x, h * p.y)
      shadow(x, 0, 0, 62 * k, 12 * k)
      x.scale(k, k)
      DRAW_BY_ITEM[p.item](x, level, t, springs)
      if (level === 0) cobweb(x, -46, -66, 24)
      if (level === 3) for (let i = 0; i < 4; i++) sparkle(x, [-48, 44, -30, 34][i], [-70, -96, -108, -30][i], 8, t, i)
      x.restore()
    }
    dust(x, w, h, t, 14 + levels.reduce((a, b) => a + b, 0) * 2, area)
  }

/* ---------- chests ---------- */

const CHEST_LOOK: Record<ChestTier, [body: string, band: string]> = {
  wood: ['#b9793f', '#7a5230'],
  bronze: ['#c4642f', '#f0b06a'],
  royal: ['#7a4aa8', '#f6c453'],
}

export const chestArt = (tier: ChestTier | null, ready: boolean) => (x: Ctx, w: number, h: number, t: number) => {
  const u = Math.min(w / 96, h / 76)
  x.translate(w / 2, h / 2 + 30 * u)
  x.scale(u, u)
  shadow(x, 0, 2, 40, 8)
  if (!tier) return
  const [body, band] = CHEST_LOOK[tier]
  if (ready) {
    glow(x, 0, -28, 48, '255,225,110', 0.9)
    x.rotate(Math.sin(t * 6) * 0.04)
  }
  block(x, -34, -30, 68, 30, 5, body, 3)
  x.beginPath()
  x.roundRect(-36, ready ? -58 : -50, 72, 22, [18, 18, 4, 4])
  paint(x, lighten(body, 0.12), 0, -40, 40, 3)
  if (ready) { x.fillStyle = '#fff2a8'; x.fillRect(-30, -36, 60, 6) }
  for (const d of [-1, 1]) block(x, d * 22 - 4, -30, 8, 30, 2, band, 2)
  block(x, -8, -34, 16, 17, 4, '#f6c453', 2)
  ball(x, 0, -26, 2.6, 2.6, C.ink, 0)
  if (tier === 'royal') { poly(x, [-12, ready ? -57 : -49, -9, ready ? -70 : -62, 0, ready ? -61 : -53, 9, ready ? -70 : -62, 12, ready ? -57 : -49]); paint(x, '#f6c453', 0, -58, 14, 2) }
  gloss(x, -20, ready ? -52 : -44, 9, 3, -0.2, 0.6)
}

/* ---------- card and journal pictures ---------- */

let baked: Troops | null = null
const troops = () => (baked ??= bakeTroops(3))

const dressed = new Map<string, Troops>()
/** Sprites in a given set of skins, baked once each. */
function wearing(look: Look) {
  const key = `${look.cannon}|${look.unit}|${look.champ}`
  let t = dressed.get(key)
  if (!t) {
    // The stage can try many sets: keep only the latest few.
    if (dressed.size >= 40) dressed.delete(dressed.keys().next().value!)
    dressed.set(key, (t = bakeTroops(3, look)))
  }
  return t
}

/** A wardrobe tile: the one thing the skin changes. */
export const skinArt = (id: SkinId) => (x: Ctx, w: number, h: number, time: number) => {
  const kind = kindOf(id)
  if (kind === 'squirrel') {
    framed(x, w, h, 300, 128)
    return squirrel(x, 0, 0, 1, time, false, id as SquirrelSkin)
  }
  if (kind === 'trail') {
    framed(x, w, h, 66, -10)
    drawTrail(x, id as TrailSkin, 0, 2, 1, time, 30)
    return chestnut(x, 0, -8, 11)
  }
  const t = wearing(lookWith({}, id))
  if (kind === 'unit') {
    framed(x, w, h, 36, 15)
    return put(x, t.soldier, 0, 0)
  }
  if (kind === 'champ') {
    framed(x, w, h, 82, 10)
    put(x, t.scarab, 0, 0)
    return champFx(x, id as ChampSkin, 0, 0, time)
  }
  framed(x, w, h, 82, 8)
  put(x, t.carriage, 0, 0)
  put(x, t.barrel.chestnut, 0, 6)
  cannonFx(x, id as CannonSkin, 0, 6, time)
}

/**
 * The preview stage: the commander beside the cannon, volleys with their trail flying into wooden soldiers,
 * and the giant. The same sprites as the battle, in whatever set is being looked at.
 */
export const stageScene = (look: Look) => (x: Ctx, w: number, h: number, time: number) => {
  const t = wearing(look)
  const u = Math.min(w / 340, h / 150)
  const floor = h * 0.62
  planks(x, 0, 0, w, floor, '#5d3a22', 26 * u + 6, 5, true)
  // A moss-green felt mat, as in the chest tray.
  const felt = x.createLinearGradient(0, floor, 0, h)
  felt.addColorStop(0, '#315340')
  felt.addColorStop(1, '#233c2e')
  x.fillStyle = felt
  x.fillRect(0, floor, w, h - floor)
  x.fillStyle = 'rgba(255,255,255,.07)'
  for (let i = 0; i < 90; i++) x.fillRect((i * 71) % w, floor + ((i * 37) % Math.max(1, h - floor)), 2, 2)
  x.fillStyle = '#d9a441'
  x.fillRect(0, floor - 3 * u, w, 4 * u)
  glow(x, w * 0.5, h * 0.3, w * 0.5, '255,225,150', 0.4)
  x.save()
  x.translate(w / 2, h)
  x.scale(u, u)
  squirrel(x, -104, -12, 0.39, time, false, look.squirrel)
  const cx = -52, cy = -30
  // Three wooden soldiers, who flinch when a volley arrives.
  const beat = (time * 1.5) % 1
  const hit = Math.max(0, 1 - Math.abs(beat - 0.92) * 9)
  for (const [i, [px, py]] of [[24, -62], [46, -44], [22, -22]].entries()) {
    shadow(x, px + 3, py + 2, 11, 4)
    put(x, t.soldier, px + hit * 4, py - hit * (3 - i), 1.35 - hit * 0.1, 1.35 + hit * 0.1)
  }
  shadow(x, cx + 5, cy + 22, 40, 10)
  put(x, t.carriage, cx, cy)
  x.save()
  x.translate(cx, cy + 6)
  x.rotate(1.15)
  put(x, t.barrel.chestnut, 0, 0)
  cannonFx(x, look.cannon ?? 'oak_default', 0, 0, time)
  x.restore()
  for (const lag of [0, 0.5]) {
    const k = (beat + lag) % 1
    const px = cx + 40 + k * 50, py = cy - 8 - Math.sin(k * Math.PI) * 30 - k * 6
    x.save()
    x.translate(px, py)
    x.rotate(1.35 + k * 0.7)
    drawTrail(x, look.trail ?? 'trail_nut', 0, 2, Math.round(lag * 4) + 1, time, 34)
    chestnut(x, 0, 0, 7)
    x.restore()
    if (k > 0.9) glow(x, px + 4, py, 22, '255,240,170', (k - 0.9) * 8)
  }
  shadow(x, 118, -12, 34, 11)
  put(x, t.scarab, 112, -38 + Math.sin(time * 2.4) * 1.5, 1.05, 1.05)
  champFx(x, look.champ ?? 'champ_wood', 112, -38 + Math.sin(time * 2.4) * 1.5, time, 1.05)
  if (look.champ === 'champ_gold') for (let i = 0; i < 4; i++) glow(x, 112 + Math.sin(i * 2.4) * 28, -40 + Math.cos(i * 1.9) * 30, 10 * Math.max(0, Math.sin(time * 4 + i * 1.7)), '255,255,220', 1)
  x.restore()
}

/** Fits `height` sprite units into the canvas with the anchor `drop` units below the middle. */
function framed(x: Ctx, w: number, h: number, height: number, drop: number) {
  const k = Math.min(w, h) / height
  x.translate(w / 2, h / 2 + drop * k)
  x.scale(k, k)
}

export const cardArt = (id: CardId) => (x: Ctx, w: number, h: number) => {
  const t = troops()
  const soldier: Partial<Record<CardId, Sprite>> = { wood: t.soldier, pine: t.pineSoldier, bronze: t.brassSoldier }
  const one = soldier[id]
  if (one) {
    framed(x, w, h, 34, 14)
    put(x, one, 0, 0)
  } else if (id === 'chestnut' || id === 'twin' || id === 'ember') {
    framed(x, w, h, id === 'twin' ? 84 : 78, 10)
    put(x, t.carriage, 0, 0)
    put(x, t.barrel[id], 0, 6)
  } else if (id === 'scarab') {
    framed(x, w, h, 80, 10)
    put(x, t.scarab, 0, 0)
  } else if (id === 'turtle') {
    framed(x, w, h, 112, 8)
    put(x, t.turtle, 0, 0)
  } else {
    framed(x, w, h, 84, -6)
    put(x, t.wings, 0, -8)
    put(x, t.dragonfly, 0, 0)
  }
}

export type Foe = 'enemy' | 'armored' | 'bomber' | BossKind
const bosses = new Map<BossKind, Sprite>()

export const foeArt = (foe: Foe) => (x: Ctx, w: number, h: number) => {
  if (foe === 'enemy' || foe === 'armored' || foe === 'bomber') {
    framed(x, w, h, foe === 'enemy' ? 34 : foe === 'armored' ? 56 : 46, 0)
    put(x, troops()[foe], 0, 0)
    return
  }
  let sprite = bosses.get(foe)
  if (!sprite) bosses.set(foe, (sprite = bakeBoss(2, foe)))
  framed(x, w, h, 138, -2)
  put(x, sprite, 0, 0)
}

/** The Music Box with its five sockets, filled as the areas are won. */
export const musicBoxShelf = (count: number) => (x: Ctx, w: number, h: number, t: number) => {
  const u = Math.min(w / 340, h / 190)
  musicBox(x, w / 2, h - 36 * u, 0.42 * u, t, count)
  for (let i = 0; i < 5; i++) {
    const px = w / 2 + (i - 2) * 52 * u, py = h - 17 * u
    ball(x, px, py, 15 * u, 15 * u, '#8a5430', 2)
    ball(x, px, py, 10.5 * u, 10.5 * u, '#4a2a12', 0)
    if (i < count) springPiece(x, px, py, 12 * u, t * 0.5 + i)
  }
  if (count === 5) for (let i = 0; i < 6; i++) sparkle(x, w * (0.18 + 0.13 * i), h * (i % 2 ? 0.2 : 0.42), 7 * u, t, i)
}
