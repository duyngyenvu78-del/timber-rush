/** What the skins paint, shared by the battle sprites, the lobby diorama and the preview stage. */
import { chestnut } from './characters.ts'
import { TAU, ball, ellipsePath, gear, gloss, glow, paint, poly, type Ctx } from './prims.ts'
import type { CannonSkin, ChampSkin, TrailSkin } from '../game/skins.ts'

/** Barrel and band colours; null keeps the plain oak. `smooth` skins are glazed or glass: no wood grain. */
export const CANNON_PAINT: Record<CannonSkin, { body: string; band: string; smooth?: boolean } | null> = {
  oak_default: null,
  cannon_red: { body: '#c4261d', band: '#ffd35a' },
  cannon_snow: { body: '#8fd0ee', band: '#f6fdff' },
  cannon_gold: { body: '#ffcf2e', band: '#fff3b0' },
  cannon_brass: { body: '#9a6232', band: '#4f9a82' },
  cannon_porcelain: { body: '#f4f7f4', band: '#2b5aa8', smooth: true },
  cannon_dragon: { body: '#d8791c', band: '#7a2a16' },
  cannon_glass: { body: '#55cdb0', band: '#e9d27a', smooth: true },
  cannon_master: { body: '#6a2418', band: '#f6c453' },
  cn_propeller: { body: '#eab54e', band: '#9a5a26' },
  cn_corsair: { body: '#4a2b1a', band: '#8a929e' },
  cn_honey: { body: '#f2a516', band: '#9a5220', smooth: true },
}

function star(x: Ctx, cx: number, cy: number, r: number) {
  const k = r * 0.28
  poly(x, [cx, cy - r, cx + k, cy - k, cx + r, cy, cx + k, cy + k, cx, cy + r, cx - k, cy + k, cx - r, cy, cx - k, cy - k])
  x.fill()
}

/** The pattern over a barrel, in barrel space: mouth at y −46, breech at y 8, about 36 wide. */
export function cannonDeco(x: Ctx, skin: CannonSkin) {
  if (skin === 'cannon_snow') {
    for (const [px, r] of [[-11, 4.5], [-3, 5.5], [6, 5], [12, 3.5]]) ball(x, px, -47, r, r * 0.7, '#ffffff', 0.8)
    for (const d of [-1, 1]) { poly(x, [d * 14 - 3, -37, d * 14 + 3, -37, d * 14, -27]); x.fillStyle = '#e6fbff'; x.fill() }
  }
  if (skin === 'cannon_red') gloss(x, 8, -28, 2, 10, -0.09, 0.55)
  if (skin === 'cannon_gold') for (const [px, py, r] of [[9, -30, 4], [-8, -14, 3], [6, 2, 2.5]]) glow(x, px, py, r * 2, '255,255,255', 0.95)
  if (skin === 'cannon_brass') { // patina blotches, rivets and a gear at the hip
    x.fillStyle = 'rgba(84,176,148,.62)'
    for (const [px, py, rx, ry] of [[-9, -31, 5, 7], [8, -14, 6, 4], [-6, 3, 7, 3.5]]) { ellipsePath(x, px, py, rx, ry, 0.5); x.fill() }
    for (const py of [-41.5, -4.5]) for (const px of [-11, -4, 4, 11]) ball(x, px, py, 1.5, 1.5, '#ffe2a8', 0.5)
    gear(x, 11, -22, 6.5, 0.2, '#e0a84a', 8)
  }
  if (skin === 'cannon_porcelain') { // blue blossoms and waves on white glaze
    x.strokeStyle = '#2b5aa8'
    x.lineWidth = 1.5
    for (const py of [-34, -31]) { x.beginPath(); for (let px = -13; px <= 13; px += 6.5) { x.moveTo(px - 3, py); x.quadraticCurveTo(px, py - 3, px + 3, py) } x.stroke() }
    for (const [cx, cy, r] of [[5, -18, 5], [-8, -12, 3.5], [8, -4, 2.5]]) {
      x.fillStyle = '#2b5aa8'
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ellipsePath(x, cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75, r * 0.55, r * 0.34, a); x.fill() }
      ball(x, cx, cy, r * 0.3, r * 0.3, '#f6c453', 0)
    }
    x.beginPath(); x.moveTo(-12, 3); x.bezierCurveTo(-4, -6, -12, -22, -6, -27); x.stroke()
    gloss(x, -9, -22, 2.4, 13, 0.08, 0.9)
  }
  if (skin === 'cannon_dragon') { // amber scales and two golden horns
    x.strokeStyle = '#7a2a0a'
    x.lineWidth = 1.3
    x.fillStyle = 'rgba(255,198,70,.55)'
    for (let row = 0; row < 5; row++) {
      for (let px = -10 + (row % 2) * 4; px <= 11; px += 8) { x.beginPath(); x.arc(px, -34 + row * 7, 4.4, 0, Math.PI); x.fill(); x.stroke() }
    }
    for (const d of [-1, 1]) {
      poly(x, [d * 9, -44, d * 24, -58, d * 17, -44, d * 22, -38, d * 12, -37])
      x.fillStyle = '#ffd35a'; x.fill(); x.stroke()
      ball(x, d * 6, -40, 2.4, 2.4, '#fff27a', 0.8)
    }
  }
  if (skin === 'cannon_glass') { // leaded panes with a light inside
    glow(x, 0, -18, 20, '190,255,230', 0.9)
    x.strokeStyle = 'rgba(30,110,96,.85)'
    x.lineWidth = 1.4
    for (const py of [-32, -18, -5]) { x.beginPath(); x.moveTo(-15, py); x.lineTo(15, py - 5); x.stroke() }
    x.beginPath(); x.moveTo(0, -38); x.lineTo(0, 8); x.stroke()
    gloss(x, -8, -24, 3, 15, 0.08, 0.75)
    gloss(x, 9, -10, 1.6, 8, 0.08, 0.6)
  }
  if (skin === 'cn_propeller') { // pale pine stripes and a brass compass star
    x.strokeStyle = 'rgba(255,240,190,.9)'
    x.lineWidth = 2.4
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * 6, -38); x.lineTo(d * 9, 5); x.stroke() }
    ball(x, 0, -24, 7, 7, '#d9a441', 1.4)
    x.fillStyle = '#fff3b0'
    star(x, 0, -24, 6)
    for (const py of [-41.5, -4.5]) for (const px of [-10, 0, 10]) ball(x, px, py, 1.5, 1.5, '#ffe2a8', 0.5)
  }
  if (skin === 'cn_corsair') { // iron straps and rivets on dark walnut
    x.fillStyle = '#6d757f'
    x.strokeStyle = '#2a2f38'
    x.lineWidth = 1
    for (const py of [-34, -18]) { x.beginPath(); x.roundRect(-17, py, 34, 6, 2); x.fill(); x.stroke() }
    for (const py of [-41.5, -31, -15, -4.5]) for (const px of [-11, -4, 4, 11]) ball(x, px, py, 1.4, 1.4, '#dfe5ee', 0.4)
    gloss(x, -9, -24, 2, 12, 0.09, 0.4)
  }
  if (skin === 'cn_honey') { // a round honey crock with a dripping lip
    const pot = () => {
      x.beginPath()
      x.moveTo(-13, -40); x.bezierCurveTo(-27, -30, -27, -2, -15, 8); x.quadraticCurveTo(0, 17, 15, 8); x.bezierCurveTo(27, -2, 27, -30, 13, -40); x.closePath()
    }
    pot(); paint(x, '#f2a516', 0, -16, 27, 1.8, '#7a3c06')
    x.fillStyle = '#ffd04a'
    x.beginPath(); x.moveTo(-20, -30); x.quadraticCurveTo(-8, -24, 2, -29); x.quadraticCurveTo(12, -34, 21, -27); x.quadraticCurveTo(0, -40, -20, -30); x.fill()
    ball(x, 0, -14, 9.5, 9.5, '#fbe3b0', 1.3)
    chestnut(x, 0, -13.5, 5.5)
    gloss(x, -14, -18, 3.4, 12, 0.12, 0.85)
    gloss(x, 14, -8, 1.6, 6, -0.1, 0.6)
    // lip and drips
    x.beginPath(); x.roundRect(-18, -49, 36, 9, 4); paint(x, '#a8622a', 0, -45, 18, 1.5)
    for (const [px, len] of [[-12, 11], [-2, 6], [10, 15]]) {
      x.beginPath(); x.moveTo(px - 4, -42); x.quadraticCurveTo(px - 2, -42 + len, px, -42 + len + 2); x.quadraticCurveTo(px + 3, -42 + len, px + 4, -42); x.closePath()
      paint(x, '#ffc21e', px, -40 + len / 2, 8, 1, '#a86400')
      gloss(x, px - 1, -41 + len * 0.5, 1, 2, 0, 0.8)
    }
  }
  if (skin === 'cannon_master') { // mahogany inlaid with gold
    x.strokeStyle = '#ffd35a'
    x.lineWidth = 1.8
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * 11, -35); x.quadraticCurveTo(d * 3, -20, d * 13, -11); x.stroke() }
    x.fillStyle = '#ffe58a'
    star(x, 0, -30, 5)
    for (const py of [-41.5, -4.5]) for (const px of [-10, 0, 10]) ball(x, px, py, 1.6, 1.6, '#fff3b0', 0.5)
  }
}

/** The moving part of a cannon skin, over the barrel: drawn every frame. */
export function cannonFx(x: Ctx, skin: CannonSkin, px: number, py: number, t: number, k = 1) {
  x.save()
  x.translate(px, py)
  x.scale(k, k)
  if (skin === 'cannon_brass') { gear(x, -19, -6, 8.5, t * 2.2, '#c88a3c', 9); gear(x, 19, -2, 6.5, -t * 3, '#5fa890', 8) }
  if (skin === 'cannon_dragon') {
    for (let i = 0; i < 4; i++) {
      const a = (t * 0.7 + i / 4) % 1
      x.fillStyle = `rgba(255,${190 + i * 12},60,${(1 - a) * 0.75})`
      ellipsePath(x, Math.sin(a * 6 + i * 2) * 9 * a, -50 - a * 26, 3 + a * 6, 3 + a * 6)
      x.fill()
    }
  }
  if (skin === 'cannon_master') { // a thin halo behind the mouth
    x.strokeStyle = `rgba(255,214,90,${0.75 + 0.25 * Math.sin(t * 3)})`
    x.lineWidth = 2.2
    ellipsePath(x, 0, -55, 19, 5.5)
    x.stroke()
    x.fillStyle = '#fff3b0'
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + (i * TAU) / 3; star(x, Math.cos(a) * 24, -34 + Math.sin(a) * 14, 3.4) }
  }
  if (skin === 'cn_propeller') { // two little wooden fans turning beside the barrel
    for (const d of [-1, 1]) {
      x.save()
      x.translate(d * 20, -20)
      x.beginPath(); x.roundRect(d < 0 ? 0 : -8, -2.5, 8, 5, 2); paint(x, '#9a5a26', 0, 0, 6, 1)
      x.rotate(d * t * 2.2)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU
        ellipsePath(x, Math.cos(a) * 7.5, Math.sin(a) * 7.5, 8, 3.6, a)
        paint(x, '#ffd98a', 0, 0, 14, 1.2, '#7a4a12')
      }
      ball(x, 0, 0, 3.2, 3.2, '#d9a441', 1)
      x.restore()
    }
  }
  if (skin === 'cn_corsair') { // a gold chestnut crest standing proud on the mount
    ball(x, 0, 7, 11.5, 11.5, '#f4c04a', 1.8)
    chestnut(x, 0, 7.5, 6.8)
    x.fillStyle = '#fff6c8'
    star(x, 7, 0, 3.6 * Math.max(0, Math.sin(t * 2.4)))
  }
  if (skin === 'cn_honey') { // a drop swelling and falling from the lip
    const k = (t * 0.7) % 1
    ball(x, 13, -40 + k * k * 34, 2.6 + (1 - k) * 0.8, 3.4 + k * 1.4, '#ffc21e', 1)
    x.fillStyle = '#ffffff'
    star(x, -11, -31, 3.4 * Math.max(0, Math.sin(t * 2.2)))
  }
  if (skin === 'cannon_glass' || skin === 'cannon_gold') {
    x.fillStyle = '#ffffff'
    for (let i = 0; i < 3; i++) star(x, [-11, 10, 3][i], [-34, -22, -6][i], 3.6 * Math.max(0, Math.sin(t * 2.6 + i * 2.1)))
  }
  x.restore()
}

/** Burst colours where a trail's shot meets a gate. */
export const TRAIL_COLORS: Record<TrailSkin, string[] | null> = {
  trail_nut: null,
  trail_ember: ['#ff7a26', '#ffd15a', '#e8351c'],
  trail_snow: ['#ffffff', '#bdeeff', '#6fc8f0'],
  trail_petal: ['#ff9ec2', '#ffd3e2', '#e8618f'],
  trail_stardust: ['#fff6b0', '#ffd23f', '#ffffff'],
  tr_cloud: ['#ffffff', '#e4f4ff', '#c4e4fa'],
  tr_honey: ['#ffc21e', '#ffab0a', '#ffd95a'],
}

/** The wake behind a shot flying up the field: `len` units of it below (px, py). */
export function drawTrail(x: Ctx, skin: TrailSkin, px: number, py: number, seed: number, t: number, len = 30) {
  const colors = TRAIL_COLORS[skin]
  if (!colors) return
  x.save()
  for (let i = 0; i < 5; i++) {
    const k = i / 5
    const dx = Math.sin(t * 9 + seed * 1.7 + i * 2.3) * (1.5 + k * 5), cy = py + 4 + k * len
    const r = (1 - k * 0.55) * 3.6
    x.globalAlpha = 1 - k * 0.75
    x.fillStyle = colors[(seed + i) % colors.length]
    if (skin === 'trail_ember') { ellipsePath(x, px + dx, cy, r * 0.9, r * 1.4); x.fill() }
    else if (skin === 'trail_snow') {
      poly(x, [px + dx, cy - r * 1.4, px + dx + r, cy, px + dx, cy + r * 1.4, px + dx - r, cy])
      x.fill()
      x.strokeStyle = '#3f8ab4'; x.lineWidth = 0.7; x.stroke()
    } else if (skin === 'trail_petal') {
      ellipsePath(x, px + dx * 1.4, cy, r * 1.35, r * 0.75, t * 5 + i + seed)
      x.fill()
      x.strokeStyle = '#a83560'; x.lineWidth = 0.7; x.stroke()
    } else if (skin === 'tr_cloud') { // soft little clouds
      const c = r * 1.15
      x.strokeStyle = '#5c9ac4'; x.lineWidth = 0.8
      for (const [ox, oy, k2] of [[-c * 0.8, c * 0.2, 0.75], [c * 0.8, c * 0.25, 0.7], [0, -c * 0.25, 1]]) {
        ellipsePath(x, px + dx + ox, cy + oy, c * k2, c * k2 * 0.9); x.stroke(); x.fill()
      }
    } else if (skin === 'tr_honey') { // falling amber drops
      const c = r * 1.15
      x.beginPath()
      x.moveTo(px + dx, cy - c * 2)
      x.quadraticCurveTo(px + dx + c * 1.3, cy, px + dx, cy + c)
      x.quadraticCurveTo(px + dx - c * 1.3, cy, px + dx, cy - c * 2)
      x.fill()
      x.strokeStyle = '#8a4a04'; x.lineWidth = 0.8; x.stroke()
      gloss(x, px + dx - c * 0.3, cy - c * 0.1, c * 0.2, c * 0.4, 0.3, 0.9)
    } else {
      star(x, px + dx, cy, r * 1.6)
      x.strokeStyle = '#a8660a'; x.lineWidth = 0.6; x.stroke()
    }
  }
  x.restore()
}

/** Recolours a finished giant sprite in place: only its own pixels are touched. */
export function champCoat(x: Ctx, skin: ChampSkin, w: number, h: number) {
  if (skin === 'champ_wood') return
  x.save()
  x.globalCompositeOperation = 'source-atop'
  if (skin === 'ch_corsair') { // dark ship timber bound with iron
    const wood = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
    ;['rgba(112,68,40,.82)', 'rgba(70,40,24,.86)', 'rgba(38,22,16,.88)'].forEach((c, i) => wood.addColorStop(i / 2, c))
    x.fillStyle = wood
    x.fillRect(-w, -h, w * 2, h * 2)
    for (const py of [-9, 13]) {
      x.strokeStyle = '#7f8894'; x.lineWidth = 4.5
      x.beginPath(); x.moveTo(-w, py); x.quadraticCurveTo(0, py + 9, w, py); x.stroke()
      for (let px = -18; px <= 18; px += 12) ball(x, px, py + 4.5, 1.7, 1.7, '#e4e9f2', 0)
    }
    x.restore()
    return
  }
  const gold = skin === 'champ_gold'
  const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  const stops = gold ? ['rgba(255,246,160,.88)', 'rgba(255,192,20,.78)', 'rgba(186,112,0,.82)'] : ['rgba(205,140,84,.8)', 'rgba(128,72,36,.7)', 'rgba(70,132,112,.75)']
  stops.forEach((c, i) => g.addColorStop(i / 2, c))
  x.fillStyle = g
  x.fillRect(-w, -h, w * 2, h * 2)
  if (gold) { // bright bands of reflection
    x.strokeStyle = 'rgba(255,255,255,.75)'
    for (const [at, lw] of [[-14, 5], [6, 2]]) { x.lineWidth = lw; x.beginPath(); x.moveTo(at - h / 2, h / 2); x.lineTo(at + h / 2, -h / 2); x.stroke() }
  } else { // riveted plate lines
    x.strokeStyle = 'rgba(40,18,4,.7)'
    x.lineWidth = 2
    for (const py of [-10, 10]) { x.beginPath(); x.moveTo(-w, py); x.quadraticCurveTo(0, py + 9, w, py); x.stroke() }
    for (let px = -18; px <= 18; px += 12) for (const py of [-6, 14]) ball(x, px, py + 2, 2, 2, '#ffe2a8', 0)
  }
  x.restore()
}

/** What a giant skin carries, drawn over the sprite every frame. Corsair: a little red pennant flying behind. */
export function champFx(x: Ctx, skin: ChampSkin, px: number, py: number, t: number, k = 1) {
  if (skin !== 'ch_corsair') return
  x.save()
  x.translate(px + 9 * k, py + 12 * k)
  x.scale(k, k)
  x.lineCap = 'round'
  x.strokeStyle = '#3d2413'; x.lineWidth = 4.4
  x.beginPath(); x.moveTo(0, 6); x.lineTo(8, -30); x.stroke()
  x.strokeStyle = '#c9904f'; x.lineWidth = 2.2; x.stroke()
  const a = Math.sin(t * 6) * 3, b = Math.sin(t * 6 + 1.8) * 4
  x.beginPath()
  x.moveTo(8, -30); x.quadraticCurveTo(18, -32 + a, 33, -21 + b); x.quadraticCurveTo(18, -20 + a, 4.5, -14)
  x.closePath()
  x.fillStyle = '#d9362c'; x.fill()
  x.strokeStyle = '#5a140c'; x.lineWidth = 1.5; x.stroke()
  ball(x, 14, -23 + a * 0.4, 2.8, 2.8, '#ffd35a', 0)
  ball(x, 8, -31, 2.4, 2.4, '#f4c65a', 1)
  x.restore()
}
