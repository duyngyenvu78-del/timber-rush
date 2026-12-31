import { C } from './palette.ts'
import { TAU, ball, block, darken, ellipsePath, gear, gloss, glow, lighten, paint, poly, shadow, type Ctx } from './prims.ts'

const FUR = '#b96a2e'
const CREAM = '#f6d9a8'

/** Chestnut, centred at (cx, cy) with radius r. */
export function chestnut(x: Ctx, cx: number, cy: number, r: number) {
  const body = () => {
    x.beginPath()
    x.moveTo(cx, cy - r * 1.12)
    x.bezierCurveTo(cx + r * 0.3, cy - r * 0.86, cx + r * 1.1, cy - r * 0.7, cx + r, cy + r * 0.15)
    x.bezierCurveTo(cx + r * 0.95, cy + r * 1.05, cx - r * 0.95, cy + r * 1.05, cx - r, cy + r * 0.15)
    x.bezierCurveTo(cx - r * 1.1, cy - r * 0.7, cx - r * 0.3, cy - r * 0.86, cx, cy - r * 1.12)
  }
  body()
  paint(x, '#8e3f1d', cx, cy, r, r * 0.09)
  x.save()
  body()
  x.clip()
  ellipsePath(x, cx, cy + r * 0.95, r * 0.95, r * 0.45)
  paint(x, '#e2b577', cx, cy + r * 0.8, r, 0)
  x.restore()
  gloss(x, cx - r * 0.42, cy - r * 0.34, r * 0.17, r * 0.34, 0.6, 0.6)
}

/** Brown squirrel carpenter. Feet at (0,0), about 270 units tall. */
export function squirrel(x: Ctx, ox: number, oy: number, s: number, t = 0, torch = true) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 0, 2, 105, 20)

  // tail
  x.save()
  x.translate(-46, -40)
  x.rotate(Math.sin(t * 1.6) * 0.04)
  x.beginPath()
  x.moveTo(0, 10)
  x.bezierCurveTo(-120, 25, -150, -110, -92, -176)
  x.bezierCurveTo(-52, -222, 22, -198, 6, -150)
  x.bezierCurveTo(-8, -124, -40, -146, -44, -124)
  x.bezierCurveTo(-62, -78, -10, -58, 22, -26)
  x.closePath()
  paint(x, darken(FUR, 0.06), -68, -90, 120, 5)
  x.strokeStyle = 'rgba(255,218,160,.55)'
  x.lineCap = 'round'
  x.lineWidth = 17
  x.beginPath()
  x.moveTo(-28, -14)
  x.bezierCurveTo(-106, -20, -112, -112, -66, -160)
  x.quadraticCurveTo(-42, -184, -16, -172)
  x.stroke()
  x.restore()

  ball(x, -30, -10, 30, 15, darken(FUR, 0.12), 4)
  ball(x, 30, -10, 30, 15, darken(FUR, 0.12), 4)
  ball(x, 0, -60, 52, 56, FUR, 4)
  ball(x, 0, -52, 34, 40, CREAM, 0)
  // apron
  x.beginPath()
  x.moveTo(-28, -76)
  x.lineTo(28, -76)
  x.quadraticCurveTo(44, -30, 30, -14)
  x.quadraticCurveTo(0, -4, -30, -14)
  x.quadraticCurveTo(-44, -30, -28, -76)
  paint(x, C.sage, 0, -48, 46, 3.5)
  block(x, -16, -48, 32, 22, 7, '#86a97f', 2.5)
  gear(x, 0, -37, 8, 0.3)

  // ears
  for (const d of [-1, 1]) {
    x.beginPath()
    x.moveTo(d * 30, -196)
    x.quadraticCurveTo(d * 70, -250, d * 66, -198)
    x.quadraticCurveTo(d * 72, -168, d * 46, -158)
    x.closePath()
    paint(x, FUR, d * 52, -198, 40, 4)
    ball(x, d * 55, -196, 9, 18, '#e99a7a', 0, d * 0.35)
  }
  // head
  ball(x, 0, -150, 70, 60, FUR, 4.5)
  ball(x, -30, -128, 30, 24, CREAM, 0)
  ball(x, 30, -128, 30, 24, CREAM, 0)
  ball(x, 0, -124, 32, 24, CREAM, 0)
  // eyes
  const blink = t % 4.2 > 4.05 ? 0.12 : 1
  for (const d of [-1, 1]) {
    ball(x, d * 27, -154, 13, 17 * blink, '#3a2012', 0)
    if (blink === 1) {
      gloss(x, d * 27 - 4, -161, 4.5, 5.5, 0, 0.95)
      gloss(x, d * 27 + 5, -148, 2.2, 2.2, 0, 0.8)
    }
    x.strokeStyle = C.line
    x.lineWidth = 5
    x.lineCap = 'round'
    x.beginPath()
    x.moveTo(d * 40, -177)
    x.lineTo(d * 17, -171)
    x.stroke()
    ball(x, d * 48, -132, 10, 7, '#ee9173', 0)
  }
  ball(x, 0, -135, 10, 7.5, '#5b2c14', 0)
  gloss(x, -3, -138, 3, 2, 0, 0.7)
  x.strokeStyle = C.line
  x.lineWidth = 3.5
  x.beginPath()
  x.moveTo(-17, -122)
  x.quadraticCurveTo(-7, -110, 0, -124)
  x.quadraticCurveTo(7, -110, 17, -122)
  x.stroke()
  block(x, -7, -118, 14, 11, 3, '#fff8ea', 2)

  // carpenter cap
  x.beginPath()
  x.moveTo(-56, -186)
  x.bezierCurveTo(-56, -250, 56, -250, 56, -186)
  x.quadraticCurveTo(0, -204, -56, -186)
  paint(x, C.lacquer, 0, -214, 62, 4)
  x.beginPath()
  x.moveTo(-64, -184)
  x.quadraticCurveTo(0, -210, 64, -184)
  x.quadraticCurveTo(66, -170, 52, -172)
  x.quadraticCurveTo(0, -192, -52, -172)
  x.quadraticCurveTo(-66, -170, -64, -184)
  paint(x, C.brass, 0, -188, 64, 3.5)
  gear(x, 0, -214, 14, 0.2, '#f4c65a', 9)
  gloss(x, -28, -224, 14, 7)

  // arms
  ball(x, -46, -68, 16, 28, FUR, 4, 0.5)
  if (torch) {
    x.save()
    x.translate(62, -86)
    x.rotate(0.35)
    block(x, -6, -62, 12, 82, 5, '#a8713f', 3)
    block(x, -10, -70, 20, 16, 5, C.brass, 2.5)
    const f = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17) * 0.05
    glow(x, 0, -88, 60, '255,183,60', 0.6)
    flame(x, 0, -70, 20 * f, 46 * f)
    x.restore()
  }
  ball(x, 52, -72, 28, 16, FUR, 4, -0.5)
  ball(x, 66, -82, 13, 13, CREAM, 3)
  x.restore()
}

export function flame(x: Ctx, cx: number, base: number, w: number, h: number) {
  for (const [k, col] of [[1, '#e8531f'], [0.68, '#ffa62b'], [0.38, '#ffe58a']] as const) {
    x.beginPath()
    x.moveTo(cx, base - h * k)
    x.bezierCurveTo(cx + w * k * 1.1, base - h * k * 0.4, cx + w * k * 0.7, base + 2, cx, base + 2)
    x.bezierCurveTo(cx - w * k * 0.7, base + 2, cx - w * k * 1.1, base - h * k * 0.4, cx, base - h * k)
    x.fillStyle = col
    x.fill()
  }
}

/** Chestnut cannon. Wheel base at (0,0), barrel aims up-right, about 230 wide. */
export function cannon(x: Ctx, ox: number, oy: number, s: number, t = 0, angle = -0.62) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 8, 2, 130, 22)
  wheel(x, 30, -52, 44, darken('#b97a42', 0.2))
  block(x, -66, -64, 116, 34, 12, '#a86c38', 4)

  x.save()
  x.translate(-6, -78)
  x.rotate(angle + Math.sin(t * 1.3) * 0.015)
  ball(x, -66, 0, 16, 16, C.brass, 3.5)
  x.beginPath()
  x.moveTo(-58, -36)
  x.quadraticCurveTo(-74, 0, -58, 36)
  x.lineTo(100, 29)
  x.lineTo(100, -29)
  x.closePath()
  const g = x.createLinearGradient(0, -38, 0, 38)
  g.addColorStop(0, '#ffb45c')
  g.addColorStop(0.3, '#ff9334')
  g.addColorStop(0.65, C.amber)
  g.addColorStop(1, '#9c3f12')
  x.fillStyle = g
  x.fill()
  x.lineWidth = 4.5
  x.strokeStyle = '#6e2b0b'
  x.stroke()
  block(x, -34, -37, 18, 74, 6, C.brass, 3)
  block(x, 40, -34, 14, 68, 5, C.brass, 3)
  block(x, 92, -37, 24, 74, 9, C.brass, 4)
  ball(x, 116, 0, 12, 30, '#4a2410', 3)
  chestnut(x, 122, -1, 24)
  gloss(x, 6, -21, 40, 6, 0, 0.6)
  gear(x, 11, 2, 19, t * 0.4)
  x.restore()

  wheel(x, -28, -46, 46, '#c98a4c')
  x.restore()
}

function wheel(x: Ctx, cx: number, cy: number, r: number, color: string) {
  ball(x, cx, cy, r, r, color, 4.5)
  ball(x, cx, cy, r * 0.68, r * 0.68, darken(color, 0.3), 2)
  x.lineCap = 'round'
  x.strokeStyle = lighten(color, 0.18)
  x.lineWidth = r * 0.16
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3
    x.beginPath()
    x.moveTo(cx, cy)
    x.lineTo(cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66)
    x.stroke()
  }
  ball(x, cx, cy, r * 0.24, r * 0.24, C.brass, 2.5)
}

/** Coiled wind-up spring piece. */
export function springPiece(x: Ctx, cx: number, cy: number, r: number, rot = 0) {
  x.save()
  x.translate(cx, cy)
  x.rotate(rot)
  glow(x, 0, 0, r * 2.4, '255,214,110', 0.6)
  x.lineCap = 'round'
  for (const [w, col] of [[0.34, '#7a4a12'], [0.2, '#f6c453'], [0.06, '#fff1c0']] as const) {
    x.strokeStyle = col
    x.lineWidth = r * w
    x.beginPath()
    for (let a = 0; a <= TAU * 2.1; a += 0.2) {
      const k = r * (0.18 + (a / (TAU * 2.1)) * 0.82)
      x.lineTo(Math.cos(a) * k, Math.sin(a) * k)
    }
    x.stroke()
  }
  x.restore()
}

/** Music box. Base centre at (0,0), about 230 wide. `open` shows lid, comb and glow. */
export function musicBox(x: Ctx, ox: number, oy: number, s: number, t = 0, springs = 5) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 0, 4, 150, 24)
  glow(x, 0, -110, 230, '255,220,120', 0.75)
  // lid
  poly(x, [-92, -84, 92, -84, 108, -190, -108, -190])
  paint(x, '#9d4f2c', 0, -140, 130, 5)
  poly(x, [-76, -96, 76, -96, 88, -176, -88, -176])
  paint(x, C.sage, 0, -136, 110, 3)
  gear(x, 0, -136, 30, t * 0.5)
  gear(x, 40, -112, 17, -t * 0.9)
  gear(x, -44, -156, 14, -t)
  // body
  block(x, -112, -90, 224, 90, 16, '#b4602f', 5)
  block(x, -98, -74, 196, 54, 10, '#c9783f', 3)
  block(x, -112, -96, 224, 18, 8, C.brass, 4)
  ball(x, -92, -4, 15, 10, C.brass, 3)
  ball(x, 92, -4, 15, 10, C.brass, 3)
  gear(x, 0, -47, 22, t * 0.7)
  // crank
  x.save()
  x.translate(112, -50)
  block(x, -2, -6, 24, 12, 4, C.brass, 3)
  x.rotate(Math.sin(t * 2) * 0.5)
  ball(x, 24, -17, 11, 16, C.brass, 3)
  ball(x, 24, 17, 11, 16, C.brass, 3)
  x.restore()
  // spring pieces orbiting above
  for (let i = 0; i < springs; i++) {
    const a = Math.PI + (i + 0.5) * (Math.PI / 5)
    springPiece(x, Math.cos(a) * 142, -130 + Math.sin(a) * 110 + Math.sin(t * 1.8 + i) * 6, 19, t * 0.6 + i)
  }
  x.restore()
}

/** Black Beetle King: cold steel silhouette with red eyes. Centre of body at (0,0). */
export function beetleKing(x: Ctx, ox: number, oy: number, s: number, t = 0) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  glow(x, 0, -10, 210, '46,60,86', 0.55)
  // legs
  x.lineCap = 'round'
  x.lineJoin = 'round'
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(t * 2 + i + d) * 4
      x.strokeStyle = '#141d2e'
      x.lineWidth = 17
      x.beginPath()
      x.moveTo(d * 60, -10 + i * 32)
      x.lineTo(d * (116 + i * 6), -34 + i * 46 + w)
      x.lineTo(d * (132 + i * 4), 4 + i * 46 + w)
      x.stroke()
    }
  }
  ball(x, 0, 20, 92, 96, C.enemy, 5)
  x.strokeStyle = '#121a2a'
  x.lineWidth = 5
  x.beginPath()
  x.moveTo(0, -20)
  x.lineTo(0, 114)
  x.stroke()
  gloss(x, -46, -8, 14, 42, 0.5, 0.28)
  gear(x, -42, 46, 17, t * 0.4, '#77839c')
  gear(x, 44, 62, 12, -t * 0.6, '#77839c')
  // mandible horns
  for (const d of [-1, 1]) {
    x.beginPath()
    x.moveTo(d * 24, -86)
    x.bezierCurveTo(d * 110, -100, d * 120, -190, d * 62, -212)
    x.bezierCurveTo(d * 82, -170, d * 66, -132, d * 14, -118)
    x.closePath()
    paint(x, '#46557a', d * 60, -150, 80, 4)
  }
  ball(x, 0, -66, 60, 46, '#3a4a6b', 5)
  // crown
  poly(x, [-38, -102, -44, -150, -20, -126, 0, -164, 20, -126, 44, -150, 38, -102])
  paint(x, '#b08a3c', 0, -128, 52, 4)
  ball(x, 0, -118, 7, 9, C.lacquer, 2)
  for (const d of [-1, 1]) {
    glow(x, d * 24, -68, 34, '255,70,40', 0.8)
    x.beginPath()
    x.moveTo(d * 8, -66)
    x.lineTo(d * 42, -84)
    x.quadraticCurveTo(d * 40, -52, d * 8, -66)
    x.fillStyle = '#ff6a3d'
    x.fill()
  }
  x.restore()
}

export function woodBeetle(x: Ctx, ox: number, oy: number, s: number) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 0, 70, 90, 16)
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) ball(x, d * 66, -6 + i * 28, 22, 8, '#5b3519', 3, d * (i - 1) * 0.4)
  ball(x, 0, 10, 66, 58, '#8a5a2c', 5)
  x.strokeStyle = '#4a2a12'
  x.lineWidth = 4
  x.beginPath()
  x.moveTo(0, -18)
  x.lineTo(0, 66)
  x.stroke()
  ball(x, 0, -46, 36, 28, '#6d431f', 4)
  poly(x, [-10, -66, 0, -104, 12, -66])
  paint(x, '#caa06a', 0, -82, 22, 3)
  for (const d of [-1, 1]) ball(x, d * 15, -48, 7, 8, '#ffcf4a', 2)
  x.restore()
}

export function oakTurtle(x: Ctx, ox: number, oy: number, s: number) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 0, 62, 100, 16)
  for (const px of [-56, -20, 24, 56]) ball(x, px, 46, 17, 18, '#7f9a5a', 3.5)
  ball(x, 78, 8, 30, 27, '#94ad66', 4)
  ball(x, 88, 2, 5, 6, C.ink, 0)
  x.beginPath()
  x.ellipse(-8, 32, 82, 82, 0, Math.PI, TAU)
  x.closePath()
  paint(x, '#a5723d', -8, -10, 90, 5)
  gear(x, -8, -8, 24, 0.2)
  block(x, -94, 26, 172, 18, 9, C.brass, 4)
  x.restore()
}

export function bombDragonfly(x: Ctx, ox: number, oy: number, s: number) {
  x.save()
  x.translate(ox, oy)
  x.scale(s, s)
  shadow(x, 0, 78, 60, 10, 0.25)
  for (const d of [-1, 1]) {
    ball(x, d * 56, -34, 54, 17, '#bfe0dc', 3, d * -0.3)
    ball(x, d * 48, -4, 44, 13, '#a9d1cf', 3, d * 0.25)
  }
  for (let i = 3; i >= 0; i--) ball(x, 0, 4 + i * 17, 17 - i * 2.5, 13, i % 2 ? C.brass : '#3f7f86', 3)
  ball(x, 0, -34, 30, 25, '#3f7f86', 4)
  for (const d of [-1, 1]) ball(x, d * 16, -42, 12, 13, C.lacquer, 3)
  ball(x, 0, 70, 17, 17, '#3b3b46', 3.5)
  flame(x, 6, 55, 5, 14)
  x.restore()
}
