/**
 * Battle sprites, baked once to offscreen canvases. Every wooden object is built in three layers:
 * a soft contact shadow cast down-right, a grained and bevelled wooden body, a top-left highlight.
 */
import { C } from '../art/palette.ts'
import { TAU, ball, darken, ellipsePath, gear, gloss, glow, lighten, paint, poly, rng, shadow, type Ctx } from '../art/prims.ts'
import { beetleKing, chestnut, flame } from '../art/characters.ts'
import type { BossKind } from '../game/types.ts'
import type { CannonSkin, ChampSkin, UnitSkin } from '../game/skins.ts'
import { CANNON_PAINT as PAINT, cannonDeco, champCoat } from '../art/skins.ts'
import { BIOMES } from './biomes.ts'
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
export type Coat = 'wood' | 'fire' | 'ice' | 'brass' | 'pine'
function soldier(x: Ctx, coat: Coat, hat: UnitSkin = 'leaf_default') {
  const fire = coat === 'fire'
  for (const d of [-1, 1]) oval(x, d * 3.6, -1.4, 3.2, 2.2, '#7a4420', 3)
  const body = fire ? '#e8502a' : coat === 'ice' ? '#57b9d9' : coat === 'brass' ? '#b86b32' : coat === 'pine' ? '#5f8f4e' : C.amber
  slab(x, -7.5, -13.5, 15, 13, 6, body, 4)
  x.fillStyle = '#f6c453'
  x.fillRect(-7, -7.4, 14, 1.8)
  oval(x, 0, -16.5, 6.4, 6, coat === 'ice' ? '#d4f0f8' : '#f7b566', 5)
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
  // Fire and ice keep their own hats: they have to read at a glance in a fight.
  const skin = fire || coat === 'ice' ? 'leaf_default' : hat
  if (skin === 'armor_jade') { // a carved jade helmet and breastplate
    const dome = () => { x.beginPath(); x.moveTo(-8.5, -18.5); x.bezierCurveTo(-8.5, -29, 8.5, -29, 8.5, -18.5); x.closePath() }
    wood(x, dome, '#2fb383', 0, -22, 9, 6)
    slab(x, -9.5, -20, 19, 3, 1.5, '#e9c35a', 7)
    ball(x, 0, -28, 2.2, 2.2, '#ffd98a', 0.8)
    slab(x, -7, -12, 14, 8.5, 3, '#3fc493', 9)
    for (const d of [-1, 1]) { ball(x, d * 8, -11, 3, 2.6, '#2fb383', 0.8); ball(x, d * 3.5, -8, 0.9, 0.9, '#fff0c8', 0) }
    gloss(x, -3, -24, 2.4, 1.2, -0.5, 0.85)
    return
  }
  if (skin === 'hat_bronze') { // an old bronze cone hat, riveted, with a verdigris band
    const cone = () => poly(x, [-10, -19, 0, -30, 10, -19])
    wood(x, cone, '#a86a2c', 0, -23, 9, 6)
    slab(x, -10.5, -20.5, 21, 3.2, 1.6, '#4f8f7a', 7)
    for (const d of [-1, 0, 1]) ball(x, d * 6, -19, 0.9, 0.9, '#fff0c8', 0)
    ball(x, 0, -30, 1.8, 1.8, '#ffd98a', 0.6)
  } else {
    if (skin === 'un_pilot') { // a leather flying cap with little goggles
      for (const d of [-1, 1]) oval(x, d * 6.6, -16, 2.4, 4.6, '#6b3f22', 6, d * -0.25)
      const dome = () => { x.beginPath(); x.moveTo(-7.8, -18.5); x.bezierCurveTo(-8, -28.5, 8, -28.5, 7.8, -18.5); x.quadraticCurveTo(0, -21, -7.8, -18.5) }
      wood(x, dome, '#7a4626', 0, -23, 8, 6)
      slab(x, -8, -20.6, 16, 2.4, 1.2, '#fbeed0', 7)
      for (const d of [-1, 1]) { ball(x, d * 3.2, -23, 2.9, 2.8, '#f4c04a', 0.9); ball(x, d * 3.2, -23, 1.7, 1.6, '#a8e0ea', 0.5) }
    } else if (skin === 'un_pirate') { // a red bandana with a gold edge, knotted at one side
      poly(x, [6, -20, 13, -22, 11.5, -18.5, 13.5, -15, 6, -18])
      paint(x, '#c9291f', 9, -18, 6, 0.9)
      const cloth = () => { x.beginPath(); x.moveTo(-7.6, -18.6); x.bezierCurveTo(-8, -28, 8, -28, 7.6, -18.6); x.quadraticCurveTo(0, -21.5, -7.6, -18.6) }
      wood(x, cloth, '#d8342a', 0, -23, 8, 6)
      x.strokeStyle = '#ffd35a'; x.lineWidth = 1.5
      x.beginPath(); x.moveTo(-7.4, -19.4); x.quadraticCurveTo(0, -22.4, 7.4, -19.4); x.stroke()
      ball(x, 6.6, -20, 1.8, 1.8, '#c9291f', 0.7)
      for (const [px, py] of [[-3, -24], [2, -25.5], [1, -22.6]]) ball(x, px, py, 0.8, 0.8, '#fff0c8', 0)
    } else {
    const own = fire ? '#ffd23f' : coat === 'ice' ? '#bdefff' : coat === 'brass' ? '#e8a860' : coat === 'pine' ? '#3f7a45' : '#5fae35'
    wood(x, leaf, skin === 'hat_autumn' ? '#e0521c' : own, 0, -23, 8, 6)
    x.strokeStyle = 'rgba(255,240,190,.85)'
    x.lineWidth = 0.9
    x.beginPath()
    x.moveTo(-6, -20.5)
    x.quadraticCurveTo(0, -23, 7.5, -26.5)
    x.stroke()
    }
  }
  gloss(x, -2.8, -23, 2.4, 1.1, -0.4, 0.7)
  gloss(x, -4, -10.5, 1.3, 3, 0.3, 0.55)
  if (skin === 'scarf_red') { // a red scarf streaming to one side
    poly(x, [4, -11, 13, -8, 11, -4.5, 13.5, -2, 3, -8])
    paint(x, '#d6362c', 9, -7, 7, 0.9)
    slab(x, -7.2, -12.6, 14.4, 4.2, 2, '#e2463a', 8)
    x.fillStyle = '#ffd98a'
    x.fillRect(-6, -10.4, 12, 0.9)
  }
  if (coat === 'brass') { // riveted brass breastplate
    slab(x, -6, -11.5, 12, 8, 3, '#d99a4e', 9)
    for (const d of [-1, 1]) ball(x, d * 3.6, -9, 1, 1, '#fff0c8', 0)
  }
  if (coat === 'ice') for (const d of [-1, 1]) { poly(x, [d * 7, -12, d * 12, -18, d * 9, -9]); paint(x, '#d8f7ff', d * 9, -13, 5, 0.8) }
  if (fire) flame(x, 2, -26, 4, 10)
  if (coat === 'pine') { // the pine nut he is about to throw
    ball(x, 9, -10, 3.6, 4.4, '#8a5430', 1)
    gloss(x, 8, -12, 1, 1.6, -0.4, 0.6)
  }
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

function legs(x: Ctx, color: string, reach: number, width: number) {
  x.lineCap = 'round'
  x.lineJoin = 'round'
  x.strokeStyle = color
  x.lineWidth = width
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      x.beginPath()
      x.moveTo(d * 24, -12 + i * 14)
      x.lineTo(d * reach, -24 + i * 19)
      x.lineTo(d * (reach + 6), -8 + i * 19)
      x.stroke()
    }
  }
}

function spikes(x: Ctx, rx: number, ry: number, n: number, color: string) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a)
    poly(x, [c * rx - s * 4, s * ry - 4 + c * 4, c * (rx + 13), s * (ry + 13) - 4, c * rx + s * 4, s * ry - 4 - c * 4])
    paint(x, color, c * rx, s * ry, 8, 1.2)
  }
}

function eyes(x: Ctx, y: number, gap: number) {
  for (const d of [-1, 1]) {
    glow(x, d * gap, y, 13, '255,70,40', 0.9)
    ball(x, d * gap, y, 5, 4.4, '#ff6a3d', 1)
  }
}

function cactusBody(x: Ctx) {
  legs(x, '#2f4a2c', 46, 6)
  spikes(x, 34, 32, 16, '#f2e6c0')
  oval(x, 0, -4, 36, 34, '#4f8a4a', 90)
  x.strokeStyle = 'rgba(30,70,30,.65)'
  x.lineWidth = 2.5
  for (const k of [-22, -8, 8, 22]) {
    x.beginPath()
    x.moveTo(k * 0.4, -36)
    x.quadraticCurveTo(k * 1.5, -4, k * 0.4, 28)
    x.stroke()
  }
  oval(x, 0, 22, 21, 15, '#3c6b3a', 91)
  eyes(x, 24, 9)
  for (let i = 0; i < 5; i++) { ellipsePath(x, Math.cos(i * 1.257) * 7, -34 + Math.sin(i * 1.257) * 7, 6, 4, i * 1.257); paint(x, '#ef6f8e', 0, -34, 10, 1) }
  ball(x, 0, -34, 4, 4, '#ffd23f', 1)
  gloss(x, -18, -18, 5, 12, 0.55, 0.45)
}

function crabBody(x: Ctx) {
  legs(x, '#3b5560', 58, 7)
  oval(x, 0, -2, 50, 31, '#6fa3a8', 92)
  for (const px of [-28, 0, 28]) slab(x, px - 10, -28, 20, 46, 6, '#8fc0c2', 93)
  for (const px of [-28, 0, 28]) for (const py of [-22, 12]) ball(x, px, py, 2.6, 2.6, '#f2fbfb', 1)
  for (const d of [-1, 1]) {
    slab(x, d * 14 - 3, 22, 6, 16, 3, '#4f777c', 94)
    ball(x, d * 14, 39, 7, 7, '#f4f7ff', 1.4)
    ball(x, d * 14, 40, 3, 3.4, '#1a2234', 0)
  }
  gear(x, 0, -8, 12, 0.3, '#d9a441')
  gloss(x, -30, -14, 8, 6, 0.4, 0.55)
}

function furnaceBody(x: Ctx) {
  legs(x, '#3a1f16', 50, 8)
  for (const d of [-1, 1]) {
    slab(x, d * 22 - 7, -52, 14, 28, 4, '#6b3a2a', 95)
    slab(x, d * 22 - 9, -55, 18, 7, 3, C.brass, 96)
  }
  oval(x, 0, -2, 41, 38, '#b0623a', 97)
  for (const py of [-22, 16]) slab(x, -38, py, 76, 7, 3, C.brass, 98)
  glow(x, 0, 2, 34, '255,150,40', 0.95)
  slab(x, -19, -12, 38, 26, 9, '#3a1408', 99)
  flame(x, -8, 12, 8, 18)
  flame(x, 8, 12, 8, 20)
  flame(x, 0, 12, 9, 24)
  for (const px of [-10, 0, 10]) slab(x, px - 1.5, -12, 3, 26, 1.5, '#57362a', 100)
  oval(x, 0, 30, 20, 13, '#6b3a2a', 101)
  eyes(x, 31, 9)
  gloss(x, -22, -20, 6, 10, 0.55, 0.45)
}

/** Act 2: a mantis of green window glass in a brass frame, blades folded forward. */
function mantisBody(x: Ctx) {
  legs(x, '#1f4a48', 48, 5)
  for (const d of [-1, 1]) {
    ellipsePath(x, d * 30, -16, 26, 11, d * -0.55)
    x.fillStyle = 'rgba(190,246,236,.75)'
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = '#2f6f6a'
    x.stroke()
  }
  oval(x, 0, -6, 21, 36, '#3f9d8c', 120)
  x.strokeStyle = 'rgba(230,255,248,.7)'
  x.lineWidth = 2
  for (const py of [-26, -10, 6]) { x.beginPath(); x.moveTo(-16, py); x.lineTo(16, py + 8); x.stroke() }
  poly(x, [-19, 20, 19, 20, 0, 46])
  paint(x, '#4fb8a4', 0, 28, 24, 2, '#1f4a48')
  eyes(x, 25, 11)
  for (const d of [-1, 1]) {
    x.beginPath()
    x.moveTo(d * 16, 10)
    x.quadraticCurveTo(d * 58, 0, d * 44, 44)
    x.quadraticCurveTo(d * 42, 20, d * 20, 22)
    x.closePath()
    paint(x, '#c9f3e8', d * 40, 16, 26, 2, '#1f4a48')
    ball(x, d * 17, 14, 5, 5, C.brass, 1.4)
  }
  gloss(x, -9, -20, 4, 14, 0.2, 0.7)
}

/** An iron termite with a red hardback strapped on. */
function termiteBody(x: Ctx) {
  legs(x, '#2c3040', 48, 7)
  oval(x, 0, -10, 34, 30, '#6d7488', 121)
  slab(x, -30, -46, 60, 34, 5, '#8e2f33', 122)
  slab(x, -26, -42, 52, 6, 2, '#f1e2bd', 123)
  for (const px of [-22, 16]) slab(x, px, -46, 6, 34, 2, C.brass, 124)
  oval(x, 0, 18, 27, 21, '#8a93a8', 125)
  for (const d of [-1, 1]) {
    poly(x, [d * 8, 32, d * 28, 34, d * 14, 54, d * 6, 40])
    paint(x, '#cfd6e4', d * 14, 40, 14, 2, '#2c3040')
    x.strokeStyle = '#2c3040'
    x.lineWidth = 2.5
    x.beginPath()
    x.arc(d * 11, 18, 9, 0, TAU)
    x.stroke()
  }
  eyes(x, 18, 11)
  gloss(x, -17, 4, 6, 9, 0.6, 0.5)
}

/** An armoured koi: red and cream scales under iron plates. */
function koiBody(x: Ctx) {
  for (const d of [-1, 1]) {
    poly(x, [d * 26, -8, d * 62, -22, d * 54, 16, d * 24, 10])
    paint(x, '#f0a04a', d * 42, 0, 22, 2, '#7a2a12')
  }
  poly(x, [-8, -30, -30, -58, 0, -48, 30, -58, 8, -30])
  paint(x, '#f0a04a', 0, -45, 24, 2, '#7a2a12')
  oval(x, 0, 0, 33, 40, '#d9482e', 126)
  oval(x, -10, -14, 13, 15, '#fbe6c4', 127)
  for (const py of [-24, -4]) slab(x, -28, py, 56, 9, 4, '#7d879c', 128)
  for (const d of [-1, 1]) for (const py of [-19.5, 0.5]) ball(x, d * 22, py, 2.6, 2.6, '#eef2fb', 1)
  oval(x, 0, 26, 22, 17, '#e86a3c', 129)
  eyes(x, 24, 13)
  ball(x, 0, 39, 8, 5, '#3b1408', 1.4)
  for (const d of [-1, 1]) {
    x.strokeStyle = '#f6c453'
    x.lineWidth = 2.5
    x.beginPath()
    x.moveTo(d * 7, 39)
    x.quadraticCurveTo(d * 28, 46, d * 34, 32)
    x.stroke()
  }
  gloss(x, -16, -8, 5, 14, 0.4, 0.55)
}

/** The mushroom lord: a spotted violet cap over a pale stalk. */
function sporeBody(x: Ctx) {
  legs(x, '#4a3560', 44, 6)
  slab(x, -20, -4, 40, 48, 16, '#efe0c0', 130)
  eyes(x, 24, 9)
  x.beginPath()
  x.moveTo(-52, 6)
  x.bezierCurveTo(-52, -66, 52, -66, 52, 6)
  x.quadraticCurveTo(0, 20, -52, 6)
  x.closePath()
  paint(x, '#8a4ab0', 0, -24, 50, 3, '#3a1a52')
  for (const [px, py, r] of [[-28, -18, 8], [4, -36, 10], [30, -12, 7], [-4, -6, 5]]) {
    glow(x, px, py, r * 2, '170,255,220', 0.7)
    ball(x, px, py, r, r * 0.8, '#c9ffe6', 1)
  }
  poly(x, [-14, 38, -8, 30, -2, 39, 4, 30, 10, 39, 14, 36])
  x.lineWidth = 2.5
  x.strokeStyle = '#4a2a14'
  x.stroke()
  gloss(x, -30, -32, 6, 12, 0.8, 0.5)
}

/** The windmill general: a little tower with four sails and a brass helmet. */
function millerBody(x: Ctx) {
  legs(x, '#3a2a20', 50, 8)
  slab(x, -30, -20, 60, 62, 14, '#9a7a5c', 131)
  for (let i = 0; i < 4; i++) {
    x.save()
    x.translate(0, -18)
    x.rotate(Math.PI / 4 + (i * Math.PI) / 2)
    slab(x, -2, 0, 4, 52, 2, '#6b4018', 132)
    slab(x, 2, 16, 15, 36, 3, '#f1e2bd', 133 + i)
    x.fillStyle = 'rgba(110,66,24,.6)'
    for (let k = 22; k < 50; k += 8) x.fillRect(2, k, 15, 1.6)
    x.restore()
  }
  ball(x, 0, -18, 8, 8, C.brass, 1.8)
  slab(x, -24, 8, 48, 26, 9, '#7d879c', 137)
  eyes(x, 20, 11)
  poly(x, [-32, 9, 0, -8, 32, 9])
  paint(x, C.brass, 0, 2, 30, 2, '#6b4a10')
  gloss(x, -18, 28, 4, 9, 0.5, 0.45)
}

const BOSS_ART: Record<BossKind, (x: Ctx) => void> = {
  mantis: mantisBody,
  termite: termiteBody,
  koi: koiBody,
  spore: sporeBody,
  miller: millerBody,
  pincer: pincerBody,
  cactus: cactusBody,
  crab: crabBody,
  furnace: furnaceBody,
  king: (x) => beetleKing(x, 0, 12, 0.34),
}
export const bakeBoss = (S: number, kind: BossKind) => bake(S, 150, 128, 75, 70, BOSS_ART[kind])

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

/** A barrel's body: grained wood, or a smooth glaze for the porcelain and glass ones. */
function body(x: Ctx, shape: () => void, skin: CannonSkin, plain: string, r: number, seed: number) {
  const p = PAINT[skin]
  if (p?.smooth) { shape(); paint(x, p.body, 0, -16, r, 2) }
  else wood(x, shape, p?.body ?? plain, 0, -16, r, seed)
}

function emberBarrel(x: Ctx, skin: CannonSkin = 'oak_default') {
  const p = PAINT[skin], iron = p?.band ?? '#57362a'
  const shape = () => {
    x.beginPath()
    x.moveTo(-23, 8)
    x.quadraticCurveTo(0, 20, 23, 8)
    x.lineTo(19, -42)
    x.lineTo(-19, -42)
    x.closePath()
  }
  if (skin === 'cannon_gold') glow(x, 0, -18, 36, '255,226,90', 0.75)
  body(x, shape, skin, '#a9432a', 33, 102)
  slab(x, -23, -8, 46, 8, 3, iron, 103)
  slab(x, -23, -48, 46, 11, 4, iron, 104)
  ellipsePath(x, 0, -47, 14, 4)
  x.fillStyle = '#2a0e04'
  x.fill()
  glow(x, 0, -47, 20, '255,160,40', 0.95)
  flame(x, 0, -10, 9, 22)
  gloss(x, -12, -26, 2.8, 13, 0.08, 0.5)
  cannonDeco(x, skin)
}

function twinBarrel(x: Ctx, skin: CannonSkin = 'oak_default') {
  for (const d of [-1, 1]) {
    x.save()
    x.translate(d * 22, 0)
    x.rotate(d * 0.1)
    x.scale(0.72, 0.94)
    barrel(x, skin)
    x.restore()
  }
  slab(x, -20, -2, 40, 9, 4, PAINT[skin]?.band ?? C.brass, 105)
}

function barrel(x: Ctx, skin: CannonSkin = 'oak_default') {
  const p = PAINT[skin]
  const shape = () => {
    x.beginPath()
    x.moveTo(-19, 8)
    x.quadraticCurveTo(0, 18, 19, 8)
    x.lineTo(14, -42)
    x.lineTo(-14, -42)
    x.closePath()
  }
  if (skin === 'cannon_gold') glow(x, 0, -18, 34, '255,226,90', 0.75)
  body(x, shape, skin, C.amber, 30, 19)
  const band = p?.band ?? C.brass
  slab(x, -19, -8, 38, 7, 3, band, 20)
  slab(x, -17, -46, 34, 9, 4, band, 21)
  ellipsePath(x, 0, -45.5, 10, 3.2)
  x.fillStyle = '#4a2410'
  x.fill()
  if (!p) chestnut(x, 0, -22, 7)
  gloss(x, -10, -24, 2.6, 14, 0.09, 0.6)
  cannonDeco(x, skin)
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

/* ---------- new troops ---------- */
function pinecone(x: Ctx) {
  flame(x, 0, 13, 7, 8)
  oval(x, 0, 0, 7.5, 10, '#8a5430', 80)
  for (let row = 0; row < 4; row++) {
    for (const d of row % 2 ? [-0.5, 0.5] : [-1, 0, 1]) {
      ellipsePath(x, d * 4.6, -6 + row * 4, 2.8, 2)
      paint(x, row < 2 ? '#c98a4c' : '#a86c38', d * 4.6, -6 + row * 4, 3, 0.7)
    }
  }
  flame(x, 2, -8, 4, 10)
}

/** Seen from above: an oak shell with a wide brass shield held out in front. */
function turtle(x: Ctx) {
  for (const d of [-1, 1]) for (const py of [-10, 20]) oval(x, d * 25, py, 9, 8, '#7f9a5a', 81)
  oval(x, 0, -28, 10, 11, '#94ad66', 82)
  for (const d of [-1, 1]) ball(x, d * 4, -32, 1.8, 2, C.ink, 0)
  oval(x, 0, 6, 28, 30, '#a5723d', 83)
  x.strokeStyle = 'rgba(70,34,8,.7)'
  x.lineWidth = 2
  for (const k of [0.62, 0.3]) { ellipsePath(x, 0, 6, 28 * k, 30 * k); x.stroke() }
  gear(x, 0, 6, 9, 0.2)
  x.lineCap = 'round'
  for (const [w, col] of [[12, '#6b3c10'], [8, '#d9a441'], [2.5, '#fff0b8']] as const) {
    x.strokeStyle = col
    x.lineWidth = w
    x.beginPath()
    x.moveTo(-54, -24)
    x.quadraticCurveTo(0, -56, 54, -24)
    x.stroke()
  }
  for (const d of [-1, 0, 1]) ball(x, d * 40, d ? -32 : -40, 3, 3, '#fff3c0', 1)
  gloss(x, -12, -6, 5, 11, 0.55, 0.45)
}

/** Seen from above, wings drawn separately so they can flap. */
function dragonflyBody(x: Ctx) {
  for (let i = 3; i >= 0; i--) oval(x, 0, 6 + i * 9, 8.5 - i * 1.3, 7, i % 2 ? C.brass : '#3f8f96', 84 + i)
  oval(x, 0, -8, 13, 13, '#3f8f96', 88)
  for (const d of [-1, 1]) ball(x, d * 7, -18, 6.5, 7, C.lacquer, 1.6)
  ball(x, 0, 2, 6.5, 6.5, '#3b3b46', 1.5)
  flame(x, 2, -3, 2.6, 7)
  gloss(x, -5, -12, 3, 5, 0.5, 0.6)
}
function dragonflyWings(x: Ctx) {
  for (const d of [-1, 1]) {
    for (const [py, rx, a] of [[-8, 25, -0.22], [6, 21, 0.24]] as const) {
      ellipsePath(x, d * (rx + 4), py, rx, 7.5, d * a)
      x.fillStyle = 'rgba(200,242,240,.82)'
      x.fill()
      x.strokeStyle = '#3f7f86'
      x.lineWidth = 1.4
      x.stroke()
    }
  }
}

/** A swollen red-backed beetle with a lit fuse. */
function bomber(x: Ctx) {
  beetle(x, 13, false)
  ball(x, 0, -3, 9.5, 10.5, '#d64538', 1.6)
  ball(x, 0, -3, 3.4, 3.4, '#ffd23f', 1)
  flame(x, 1, -14, 4, 11)
  gloss(x, -4, -7, 2, 3.5, 0.5, 0.6)
}

function bombSeed(x: Ctx) {
  ball(x, 0, 0, 7, 8, '#3b3b46', 1.6)
  flame(x, 2, -7, 3, 8)
  gloss(x, -2.5, -3, 2, 3, 0.5, 0.7)
}

export interface Skins { cannon?: CannonSkin; unit?: UnitSkin; champ?: ChampSkin }

export function bakeTroops(S: number, { cannon = 'oak_default', unit = 'leaf_default', champ = 'champ_wood' }: Skins = {}) {
  /** A giant in the chosen coat. */
  const giant = (w: number, h: number, ax: number, ay: number, draw: (x: Ctx) => void) =>
    bake(S, w, h, ax, ay, (x) => { draw(x); champCoat(x, champ, w, h) })
  const shade = (rx: number, ry: number) => bake(S, rx * 2 + 4, ry * 2 + 4, rx + 2, ry + 2, (x) => shadow(x, 0, 0, rx, ry, 0.45))
  return {
    soldier: bake(S, 30, 36, 15, 32, (x) => soldier(x, 'wood', unit)),
    fireSoldier: bake(S, 30, 44, 15, 40, (x) => soldier(x, 'fire')),
    iceSoldier: bake(S, 30, 36, 15, 32, (x) => soldier(x, 'ice')),
    brassSoldier: bake(S, 30, 36, 15, 32, (x) => soldier(x, 'brass', unit)),
    pineSoldier: bake(S, 30, 36, 15, 32, (x) => soldier(x, 'pine', unit)),
    pinecone: bake(S, 24, 40, 12, 22, pinecone),
    turtle: giant(124, 96, 62, 56, turtle),
    dragonfly: giant(34, 68, 17, 28, dragonflyBody),
    wings: giant(116, 40, 58, 20, dragonflyWings),
    bomber: bake(S, 40, 52, 20, 30, bomber),
    bombSeed: bake(S, 20, 28, 10, 17, bombSeed),
    enemy: bake(S, 30, 34, 15, 15, (x) => beetle(x, 10, false)),
    armored: bake(S, 52, 60, 26, 26, (x) => beetle(x, 18, true)),
    scarab: giant(72, 90, 36, 56, scarab),
    chestnut: bake(S, 20, 22, 10, 11, (x) => chestnut(x, 0, 0, 7.5)),
    claw: bake(S, 48, 56, 24, 6, pincerClaw),
    carriage: bake(S, 76, 44, 38, 14, carriage),
    barrel: {
      // Room for the golden glow.
      chestnut: bake(S, 72, 80, 36, 56, (x) => barrel(x, cannon)),
      twin: bake(S, 80, 72, 40, 54, (x) => twinBarrel(x, cannon)),
      ember: bake(S, 72, 80, 36, 56, (x) => emberBarrel(x, cannon)),
    },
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
  ice: { glass: '126,220,255', label: '#ffffff', edge: '#1a6f96' },
  brass: { glass: '196,118,52', label: '#fff0d0', edge: '#6b3208' },
  chargeLow: { glass: '224,70,56', label: '#fff1ee', edge: '#7a1610' },
  chargeHigh: { glass: '156,214,48', label: '#fff3a0', edge: '#3f6a06' },
} as const
export type GateLook = keyof typeof GATE_STYLE

export function bakeGate(S: number, look: GateLook, w: number, label: string, note = ''): Sprite {
  const st = GATE_STYLE[look]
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
    if (look === 'ice') {
      for (let px = -w / 2 + 14; px < w / 2 - 10; px += 17) {
        poly(x, [px - 5, 24, px, 24 + 8 + (px & 7), px + 5, 24])
        paint(x, '#d8f7ff', px, 28, 8, 0.9, '#3f9ac0')
      }
    }
    if (look === 'brass') for (let px = -w / 2 + 18; px <= w / 2 - 16; px += 20) for (const py of [-21, 21]) ball(x, px, py, 2.4, 2.4, '#ffe2a8', 1)
    if (look === 'chargeLow' || look === 'chargeHigh') { // a chestnut target: shoot me
      for (const d of [-1, 1]) chestnut(x, d * (w / 2 - 20), 0, 7)
      if (look === 'chargeHigh') glow(x, 0, 0, w * 0.45, '255,240,120', 0.6)
    }
    if (look === 'fire') for (const d of [-1, 1]) flame(x, d * (w / 2 - 20), 15, 9, 30)
    x.font = `800 ${/\d/.test(label) ? 34 : 24}px 'Baloo 2', system-ui, sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineJoin = 'round'
    x.lineWidth = 6
    x.strokeStyle = st.edge
    x.strokeText(label, 0, 2)
    x.fillStyle = st.label
    x.fillText(label, 0, 2)
    if (note) {
      x.font = `800 17px 'Baloo 2', system-ui, sans-serif`
      x.lineWidth = 4
      x.strokeText(note, w / 2 - 20, -27)
      x.fillText(note, w / 2 - 20, -27)
    }
  })
}

export type WallLook = 'spike' | 'bar' | 'pot' | 'heatOff' | 'heatOn'

export function bakeWall(S: number, type: WallLook, w: number): Sprite {
  return bake(S, w + 30, 62, w / 2 + 15, 32, (x) => {
    shadow(x, 6, 12, w / 2 + 8, 9, 0.4)
    if (type === 'pot') { // a row of little clay flowerpots
      const n = Math.max(2, Math.round(w / 34)), each = w / n
      for (let i = 0; i < n; i++) {
        const px = -w / 2 + each * (i + 0.5), r = each / 2 - 1
        poly(x, [px - r, -8, px + r, -8, px + r * 0.7, 15, px - r * 0.7, 15])
        paint(x, '#b5583a', px, 3, r * 1.3, 1.6)
        slab(x, px - r - 1, -12, r * 2 + 2, 7, 2, '#cf7450', 106 + i)
        for (const d of [-1, 0, 1]) oval(x, px + d * r * 0.5, -16 - (d ? 0 : 4), 5.5, 3.5, '#6f9a4c', 107, d * 0.6)
      }
      return
    }
    if (type === 'heatOff' || type === 'heatOn') {
      const on = type === 'heatOn'
      if (on) { glow(x, -w / 4, 0, 32, '255,120,30', 0.8); glow(x, w / 4, 0, 32, '255,120,30', 0.8) }
      slab(x, -w / 2, -6, w, 12, 5, on ? '#ff7a26' : '#6b4438', 110)
      for (let px = -w / 2 + 14; px < w / 2 - 8; px += 18) {
        if (on) flame(x, px, 3, 7, 24)
        else { ellipsePath(x, px, 0, 3, 3); x.fillStyle = '#2a140c'; x.fill() }
      }
      for (const d of [-1, 1]) slab(x, d * (w / 2) - 7, -13, 14, 26, 4, C.brass, 111)
      return
    }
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
export function bakeFort(S: number, stage: number, area: number): Sprite {
  const { wall, roof } = BIOMES[area - 1]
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
    tier(150, 76, 120, 40, wall[0], 40)
    tier(96, 112, 228, 40, wall[1], 42)
    tier(30, 148, 360, base - 148, wall[2], 44)
    for (const d of [-1, 1]) {
      const cx = W / 2 + d * 168
      slab(x, cx - 26, 108, 52, base - 108, 8, '#9d6032', 46)
      poly(x, [cx - 33, 112, cx, 76, cx + 33, 112])
      wood(x, () => poly(x, [cx - 33, 112, cx, 76, cx + 33, 112]), roof, cx, 100, 34, 47)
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
