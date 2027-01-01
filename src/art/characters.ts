import { C } from './palette.ts'
import { CANNON_PAINT, cannonDeco, cannonFx } from './skins.ts'
import type { CannonSkin, SquirrelSkin } from '../game/skins.ts'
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

/** What the commander wears: apron colour and, for the dressed-up ones, a cape. */
const OUTFIT: Record<SquirrelSkin, { apron: string; pocket: string; cape?: string }> = {
  squirrel_classic: { apron: C.sage, pocket: '#86a97f' },
  squirrel_captain: { apron: '#2f5f9e', pocket: '#4a7fc0' },
  squirrel_mage: { apron: '#6a3f8f', pocket: '#8a5ab0', cape: '#b5561f' },
  squirrel_emperor: { apron: '#a81e30', pocket: '#d0414a', cape: '#8f1a2a' },
  sq_pilot: { apron: '#8a5a34', pocket: '#a8754a' },
  sq_pirate: { apron: '#4a2c1c', pocket: '#6b4128', cape: '#7e1d28' },
  sq_baker: { apron: '#ffe9c4', pocket: '#f29a3d' },
  sq_gardener: { apron: '#2f9e8a', pocket: '#55bda6' },
  sq_moon_knight: { apron: '#2b3a78', pocket: '#3d4f96', cape: '#171f4a' },
}

/** Brown squirrel carpenter. Feet at (0,0), about 270 units tall. */
export function squirrel(x: Ctx, ox: number, oy: number, s: number, t = 0, torch = true, skin: SquirrelSkin = 'squirrel_classic') {
  const outfit = OUTFIT[skin]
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

  if (outfit.cape) {
    const sway = Math.sin(t * 2) * 6
    x.beginPath()
    x.moveTo(-40, -108)
    x.lineTo(40, -108)
    x.quadraticCurveTo(82 + sway, -50, 92 + sway, -8)
    x.quadraticCurveTo(0, 14, -92 + sway, -8)
    x.quadraticCurveTo(-82 + sway, -50, -40, -108)
    paint(x, outfit.cape, 0, -60, 100, 4.5)
    if (skin === 'squirrel_emperor') { // ermine hem and gold edge
      for (let i = -3; i <= 3; i++) { ball(x, i * 25 + sway * 0.6, -5 + Math.abs(i) * -1.4, 14, 9, '#fff8ea', 2); ball(x, i * 25 + sway * 0.6, -4, 2.4, 3.4, '#3a2012', 0) }
    } else if (skin === 'sq_moon_knight') { // a night sky full of twinkling stars
      for (const [i, [px, py]] of [[-66, -34], [-48, -70], [-72, -12], [60, -40], [48, -76], [76, -16], [40, -10]].entries()) {
        spark(x, px + sway * 0.6, py, 5 + 3 * Math.abs(Math.sin(t * 2.4 + i * 1.9)), '#fff3b0')
      }
    } else if (skin === 'sq_pirate') { // a gold hem
      x.strokeStyle = '#e9b64a'
      x.lineWidth = 6
      x.beginPath(); x.moveTo(-86 + sway, -12); x.quadraticCurveTo(0, 9, 86 + sway, -12); x.stroke()
    } else for (const [px, py] of [[-66, -30], [62, -44], [70, -16]]) { ellipsePath(x, px + sway, py, 11, 6, px); paint(x, '#f0b23c', px, py, 11, 2) }
  }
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
  paint(x, outfit.apron, 0, -48, 46, 3.5)
  apronDeco(x, skin, outfit.pocket)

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

  if (skin === 'squirrel_captain') { // a folded paper boat of a hat
    poly(x, [-78, -184, 0, -272, 78, -184])
    paint(x, '#fdfaf0', 0, -214, 80, 4, '#5a3419')
    poly(x, [-78, -184, 78, -184, 54, -164, -54, -164])
    paint(x, '#e9e2cd', 0, -174, 70, 4, '#5a3419')
    x.strokeStyle = '#2f5f9e'
    x.lineWidth = 7
    x.beginPath(); x.moveTo(-50, -190); x.lineTo(50, -190); x.stroke()
    x.strokeStyle = 'rgba(90,52,25,.45)'
    x.lineWidth = 2.5
    x.beginPath(); x.moveTo(0, -270); x.lineTo(0, -196); x.stroke()
    gear(x, 0, -215, 12, 0.2, '#f4c65a', 9)
  } else if (skin === 'squirrel_mage') { // a bent pointed hat with an autumn leaf
    x.beginPath()
    x.moveTo(-50, -188)
    x.quadraticCurveTo(-18, -246, 6, -286)
    x.quadraticCurveTo(30, -300, 58, -272)
    x.quadraticCurveTo(28, -272, 26, -254)
    x.quadraticCurveTo(40, -220, 50, -188)
    x.closePath()
    paint(x, '#6a3f8f', 0, -226, 60, 4.5)
    ball(x, 0, -188, 82, 15, '#5a3480', 4)
    block(x, -50, -207, 100, 13, 5, '#d9a441', 3)
    ellipsePath(x, 20, -222, 24, 13, -0.6)
    paint(x, '#e8641f', 20, -222, 24, 3)
    x.strokeStyle = '#7a2a0a'; x.lineWidth = 2.5
    x.beginPath(); x.moveTo(2, -208); x.lineTo(38, -234); x.stroke()
  } else if (skin === 'squirrel_emperor') { // a crown over red velvet
    ball(x, 0, -208, 46, 34, '#b81e30', 4)
    poly(x, [-56, -184, -66, -250, -34, -216, -18, -262, 0, -222, 18, -262, 34, -216, 66, -250, 56, -184])
    paint(x, '#ffc93c', 0, -214, 70, 4.5, '#7a4a06')
    block(x, -58, -196, 116, 20, 8, '#ffd865', 3.5)
    for (const [px, py] of [[-66, -252], [-18, -265], [18, -265], [66, -252]]) ball(x, px, py, 8, 8, '#fff3b0', 3)
    for (const [px, col] of [[-34, '#3fc493'], [0, '#e8352a'], [34, '#4a90e0']] as const) ball(x, px, -186, 7, 7, col, 2.5)
    gloss(x, -32, -226, 10, 16, 0.3, 0.6)
  } else if (DRESSED.has(skin)) {
    headwear(x, skin, t)
  } else {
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
  }

  // arms
  ball(x, -46, -68, 16, 28, FUR, 4, 0.5)
  if (DRESSED.has(skin)) handheld(x, skin, t)
  else if (skin !== 'squirrel_classic') {
    x.save()
    x.translate(66, -82)
    x.rotate(skin === 'squirrel_captain' ? 0.9 : 0.25)
    if (skin === 'squirrel_captain') { // a brass spyglass
      block(x, -11, -70, 22, 42, 6, '#d9a441', 3)
      block(x, -8, -30, 16, 44, 5, '#a8713f', 3)
      ball(x, 0, -70, 14, 7, '#bfe4e0', 3)
    } else {
      block(x, -6, -104, 12, 128, 5, skin === 'squirrel_mage' ? '#8a5430' : '#ffc93c', 3)
      glow(x, 0, -114, 46, skin === 'squirrel_mage' ? '255,150,40' : '255,236,130', 0.8)
      if (skin === 'squirrel_mage') for (const a of [-0.9, 0, 0.9]) { ellipsePath(x, Math.sin(a) * 16, -118 - Math.cos(a) * 8, 10, 19, a); paint(x, a ? '#e8641f' : '#f0b23c', 0, -118, 20, 2.5) }
      else { ball(x, 0, -114, 20, 20, '#d0414a', 3.5); gear(x, 0, -114, 12, t, '#ffd865', 9) }
    }
    x.restore()
  } else if (torch) {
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

/** The commanders drawn by headwear() and handheld() below. */
const DRESSED = new Set<SquirrelSkin>(['sq_pilot', 'sq_pirate', 'sq_baker', 'sq_gardener', 'sq_moon_knight'])

/** A four-pointed twinkle. */
function spark(x: Ctx, cx: number, cy: number, r: number, color: string) {
  const k = r * 0.26
  poly(x, [cx, cy - r, cx + k, cy - k, cx + r, cy, cx + k, cy + k, cx, cy + r, cx - k, cy + k, cx - r, cy, cx - k, cy - k])
  x.fillStyle = color
  x.fill()
}

/** A crescent moon of radius r, horns to the right. */
function crescent(x: Ctx, cx: number, cy: number, r: number) {
  x.beginPath()
  x.arc(cx, cy, r, Math.PI * 0.35, Math.PI * 1.65)
  x.quadraticCurveTo(cx - r * 0.55, cy, cx + Math.cos(Math.PI * 0.35) * r, cy + Math.sin(Math.PI * 0.35) * r)
  x.closePath()
  paint(x, '#eef4ff', cx - r * 0.4, cy, r, 2.5, '#5a6a9a')
}

function daisy(x: Ctx, cx: number, cy: number, r: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    ellipsePath(x, cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.5, r * 0.26, a)
    paint(x, '#ffffff', cx, cy, r, 2, '#8a7a5a')
  }
  ball(x, cx, cy, r * 0.4, r * 0.4, '#ffc21e', 2.5)
}

/** What is worn on the apron, over the body. */
function apronDeco(x: Ctx, skin: SquirrelSkin, pocket: string) {
  if (skin === 'sq_baker') { // orange and cream checks
    x.save()
    x.beginPath(); x.moveTo(-27, -74); x.lineTo(27, -74); x.quadraticCurveTo(42, -30, 29, -15); x.quadraticCurveTo(0, -6, -29, -15); x.quadraticCurveTo(-42, -30, -27, -74)
    x.clip()
    x.fillStyle = 'rgba(242,140,40,.55)'
    for (let i = -3; i <= 3; i++) x.fillRect(i * 16 - 4, -78, 8, 74)
    for (let j = 0; j < 5; j++) x.fillRect(-44, -70 + j * 16, 88, 8)
    x.restore()
    block(x, -16, -46, 32, 20, 7, pocket, 2.5)
    chestnut(x, 0, -37, 7)
    return
  }
  if (skin === 'sq_moon_knight') { // a silver-trimmed breastplate with a moon
    x.beginPath(); x.moveTo(-34, -94); x.quadraticCurveTo(0, -82, 34, -94); x.quadraticCurveTo(36, -52, 0, -34); x.quadraticCurveTo(-36, -52, -34, -94)
    paint(x, '#33468c', 0, -70, 40, 5, '#c9d6f4')
    crescent(x, 2, -67, 16)
    spark(x, 15, -74, 7, '#fff3b0')
    for (const d of [-1, 1]) { ball(x, d * 44, -94, 20, 15, '#33468c', 4, d * 0.4); ball(x, d * 44, -99, 7, 5, '#e6eeff', 2) }
    return
  }
  block(x, -16, -48, 32, 22, 7, pocket, 2.5)
  if (skin === 'sq_gardener') { // overall straps with brass buttons
    for (const d of [-1, 1]) {
      block(x, d * 24 - 6, -104, 12, 36, 5, '#2f9e8a', 2.5)
      ball(x, d * 24, -74, 6, 6, '#f4c65a', 2)
    }
    daisy(x, 0, -37, 10)
  } else if (skin === 'sq_pirate') { // a broad belt
    block(x, -36, -56, 72, 13, 5, '#2e1a0e', 2.5)
    block(x, -12, -59, 24, 19, 4, '#f4c65a', 2.5)
    block(x, -6, -54, 12, 9, 2, '#2e1a0e', 0)
  } else if (skin === 'sq_pilot') { // jacket buttons
    for (const py of [-66, -57]) for (const d of [-1, 1]) ball(x, d * 12, py, 4.5, 4.5, '#f4c65a', 2)
    gear(x, 0, -37, 8, 0.3)
  } else gear(x, 0, -37, 8, 0.3)
}

function headwear(x: Ctx, skin: SquirrelSkin, t: number) {
  if (skin === 'sq_pilot') {
    // the scarf goes first, so the cap sits over its knot
    const wave = Math.sin(t * 3.2) * 7
    x.beginPath()
    x.moveTo(36, -100); x.quadraticCurveTo(80, -116 + wave, 122, -96 - wave); x.lineTo(112, -76 - wave); x.quadraticCurveTo(76, -90 + wave, 34, -80)
    x.closePath()
    paint(x, '#ffe9b0', 80, -96, 50, 3.5, '#9a6a20')
    x.beginPath()
    x.moveTo(-46, -108); x.quadraticCurveTo(0, -84, 46, -108); x.quadraticCurveTo(46, -82, 0, -74); x.quadraticCurveTo(-46, -82, -46, -108)
    paint(x, '#ffe9b0', 0, -92, 46, 3.5, '#9a6a20')
    // leather flying cap with ear flaps
    for (const d of [-1, 1]) {
      x.beginPath()
      x.moveTo(d * 56, -188); x.quadraticCurveTo(d * 88, -160, d * 74, -118); x.quadraticCurveTo(d * 62, -104, d * 52, -122); x.quadraticCurveTo(d * 58, -158, d * 44, -180)
      x.closePath()
      paint(x, '#6b3f22', d * 62, -150, 36, 4)
      ball(x, d * 63, -116, 13, 9, '#fbeed0', 3, d * 0.5)
    }
    x.beginPath()
    x.moveTo(-68, -180); x.bezierCurveTo(-68, -244, 68, -244, 68, -180); x.quadraticCurveTo(0, -204, -68, -180)
    paint(x, '#6b3f22', 0, -208, 70, 4.5)
    for (let i = -5; i <= 5; i++) ball(x, i * 12.6, -184 - (25 - i * i) * 0.5, 10, 8, '#fbeed0', 2)
    // brass goggles pushed up on the cap
    block(x, -62, -216, 124, 10, 4, '#3d2413', 2)
    for (const d of [-1, 1]) {
      ball(x, d * 25, -211, 23, 22, '#e8ae45', 4)
      ball(x, d * 25, -211, 15, 14, '#a8e0ea', 2.5)
      gloss(x, d * 25 - 5, -217, 4, 6, 0.6, 0.95)
    }
    block(x, -6, -215, 12, 8, 3, '#e8ae45', 2.5)
  } else if (skin === 'sq_pirate') {
    // eye patch: a brass-rimmed disc on a strap
    x.strokeStyle = '#2e1a0e'; x.lineWidth = 6; x.lineCap = 'round'
    x.beginPath(); x.moveTo(-62, -176); x.quadraticCurveTo(0, -172, 66, -138); x.stroke()
    ball(x, 27, -154, 17, 18, '#e0a843', 3)
    ball(x, 27, -154, 13, 14, '#2e1a0e', 2)
    gloss(x, 22, -159, 3, 4, 0.5, 0.6)
    // three-cornered hat
    x.beginPath()
    x.moveTo(-92, -188); x.quadraticCurveTo(-66, -206, -50, -232); x.quadraticCurveTo(0, -268, 50, -232); x.quadraticCurveTo(66, -206, 92, -188)
    x.quadraticCurveTo(44, -198, 0, -178); x.quadraticCurveTo(-44, -198, -92, -188)
    x.closePath()
    paint(x, '#5a321c', 0, -218, 86, 5)
    x.strokeStyle = '#f4c65a'; x.lineWidth = 6
    x.beginPath(); x.moveTo(-86, -189); x.quadraticCurveTo(-44, -201, 0, -182); x.quadraticCurveTo(44, -201, 86, -189); x.stroke()
    ball(x, 0, -216, 22, 22, '#f4c65a', 3.5)
    chestnut(x, 0, -215, 13)
    gloss(x, -30, -236, 14, 7, -0.4, 0.5)
  } else if (skin === 'sq_baker') { // a tall puffy toque
    for (const [px, py, rx, ry] of [[-34, -236, 30, 28], [34, -236, 30, 28], [0, -249, 36, 30]]) ball(x, px, py, rx, ry, '#fdfbf4', 4)
    block(x, -38, -236, 76, 34, 6, '#fdfbf4', 0)
    x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 3
    for (const px of [-20, 2, 24]) { x.beginPath(); x.moveTo(px, -212); x.quadraticCurveTo(px - 4, -228, px, -240); x.stroke() }
    block(x, -52, -210, 104, 30, 10, '#ffffff', 4)
    block(x, -52, -192, 104, 8, 3, '#f29a3d', 2)
  } else if (skin === 'sq_gardener') { // a wide straw hat with two daisies
    ball(x, 0, -194, 104, 22, '#eec566', 4.5)
    x.beginPath()
    x.moveTo(-58, -196); x.bezierCurveTo(-58, -262, 58, -262, 58, -196); x.quadraticCurveTo(0, -182, -58, -196)
    paint(x, '#f5d479', 0, -220, 60, 4.5)
    x.strokeStyle = 'rgba(160,110,30,.55)'; x.lineWidth = 2.5
    for (const py of [-232, -220]) { x.beginPath(); x.moveTo(-44, py); x.quadraticCurveTo(0, py - 8, 44, py); x.stroke() }
    x.beginPath(); x.moveTo(-57, -205); x.quadraticCurveTo(0, -192, 57, -205); x.lineWidth = 12; x.strokeStyle = '#2f9e8a'; x.stroke()
    daisy(x, -40, -210, 22)
    daisy(x, -8, -198, 16)
  } else if (skin === 'sq_moon_knight') {
    // white plume
    const sway = Math.sin(t * 2.2) * 5
    x.beginPath()
    x.moveTo(-4, -226); x.bezierCurveTo(-20, -278, 42 + sway, -292, 72 + sway, -250); x.bezierCurveTo(50 + sway, -258, 36, -250, 38, -238); x.bezierCurveTo(28, -246, 16, -240, 12, -224)
    x.closePath()
    paint(x, '#ffffff', 24, -256, 46, 3.5, '#7a88b4')
    // indigo helm with a silver rim and cheek guards
    for (const d of [-1, 1]) {
      x.beginPath()
      x.moveTo(d * 58, -188); x.quadraticCurveTo(d * 80, -156, d * 62, -126); x.quadraticCurveTo(d * 54, -156, d * 42, -178)
      x.closePath()
      paint(x, '#2b3a78', d * 60, -160, 28, 4, '#c9d6f4')
    }
    x.beginPath()
    x.moveTo(-68, -180); x.bezierCurveTo(-68, -250, 68, -250, 68, -180); x.quadraticCurveTo(34, -192, 0, -176); x.quadraticCurveTo(-34, -192, -68, -180)
    paint(x, '#2b3a78', 0, -210, 70, 4.5)
    x.strokeStyle = '#dbe6ff'; x.lineWidth = 7
    x.beginPath(); x.moveTo(-66, -183); x.quadraticCurveTo(-34, -195, 0, -179); x.quadraticCurveTo(34, -195, 66, -183); x.stroke()
    ball(x, 0, -228, 9, 9, '#dbe6ff', 2.5)
    crescent(x, 0, -205, 17)
    gloss(x, -36, -214, 8, 15, 0.5, 0.55)
  }
}

/** What the right paw holds. */
function handheld(x: Ctx, skin: SquirrelSkin, t: number) {
  x.save()
  x.translate(66, -82)
  if (skin === 'sq_pilot') { // a wooden toy propeller, turning
    x.rotate(0.2)
    block(x, -5, -56, 10, 70, 4, '#a8713f', 3)
    x.translate(0, -60)
    x.rotate(t * 2.5)
    for (const d of [0, Math.PI]) { ellipsePath(x, Math.cos(d) * 25, Math.sin(d) * 25, 27, 9, d); paint(x, '#e9b65a', 0, 0, 40, 3) }
    ball(x, 0, 0, 8, 8, '#f4c65a', 2.5)
  } else if (skin === 'sq_pirate') { // a little brass spyglass
    x.rotate(0.6)
    block(x, -11, -64, 22, 38, 6, '#e0a843', 3)
    block(x, -8, -30, 16, 42, 5, '#7a4a24', 3)
    ball(x, 0, -65, 13, 7, '#bfe4e0', 3)
  } else if (skin === 'sq_baker') { // a wooden spoon dripping honey
    x.rotate(0.35)
    block(x, -6, -74, 12, 92, 6, '#c9904f', 3)
    ball(x, 0, -88, 22, 27, '#d9a05c', 3.5)
    ball(x, 0, -90, 16, 19, '#ffb21e', 0)
    const drop = (t * 0.8) % 1
    x.beginPath(); x.moveTo(8, -76); x.quadraticCurveTo(20, -66, 17, -54 + drop * 10); x.quadraticCurveTo(10, -50 + drop * 10, 11, -60); x.closePath()
    paint(x, '#ffb21e', 14, -62, 12, 2, '#a86400')
    gloss(x, -7, -96, 4, 8, 0.4, 0.8)
  } else if (skin === 'sq_gardener') { // a tiny copper watering can
    x.rotate(0.12)
    x.strokeStyle = '#8a4418'; x.lineWidth = 7
    x.beginPath(); x.arc(2, -34, 22, Math.PI, TAU); x.stroke()
    poly(x, [20, -20, 54, -48, 60, -38, 24, -2])
    paint(x, '#d9824a', 40, -26, 26, 3)
    block(x, -26, -34, 52, 44, 9, '#e08c50', 3.5)
    block(x, -29, -34, 58, 9, 4, '#f4c65a', 2.5)
    ball(x, 58, -45, 7, 11, '#f4c65a', 2.5, -0.7)
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.3 + i / 3) % 1
      ball(x, 66 + k * 14 + i * 3, -42 + k * 38, 3.5, 5, '#8fd6ee', 1.5)
    }
    gloss(x, -15, -18, 4, 11, 0.1, 0.65)
  } else if (skin === 'sq_moon_knight') { // a moon-tipped lance
    x.rotate(0.2)
    block(x, -5, -96, 10, 122, 5, '#c9d6f4', 3)
    glow(x, 0, -112, 44, '190,214,255', 0.9)
    crescent(x, 2, -112, 24)
    spark(x, 17, -114, 9 + Math.sin(t * 3) * 2, '#fff3b0')
  }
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
export function cannon(x: Ctx, ox: number, oy: number, s: number, t = 0, angle = -0.62, skin: CannonSkin = 'oak_default') {
  const p = CANNON_PAINT[skin]
  const band = p?.band ?? C.brass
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
  if (p) paint(x, p.body, 10, 0, 90, 4.5)
  else {
    x.fillStyle = g
    x.fill()
    x.lineWidth = 4.5
    x.strokeStyle = '#6e2b0b'
    x.stroke()
  }
  block(x, -34, -37, 18, 74, 6, band, 3)
  block(x, 40, -34, 14, 68, 5, band, 3)
  block(x, 92, -37, 24, 74, 9, band, 4)
  if (p) {
    x.save()
    x.translate(6, 0)
    x.rotate(Math.PI / 2)
    x.translate(0, 38)
    x.scale(1.7, 2)
    cannonDeco(x, skin)
    x.restore()
  }
  ball(x, 116, 0, 12, 30, '#4a2410', 3)
  chestnut(x, 122, -1, 24)
  gloss(x, 6, -21, 40, 6, 0, 0.6)
  if (!p) gear(x, 11, 2, 19, t * 0.4)
  else {
    x.save()
    x.translate(6, 0)
    x.rotate(Math.PI / 2)
    cannonFx(x, skin, 0, 0, t, 2)
    x.restore()
  }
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
