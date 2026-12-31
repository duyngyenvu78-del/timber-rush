/** DPR-aware battle renderer: a fixed 420×780 logic area, letterboxed inside whatever box it gets. */
import { C } from '../art/palette.ts'
import { TAU, ellipsePath, gear, glow, rrect } from '../art/prims.ts'
import {
  CANNON_Y, FORT_Y, H, LOOT_TIME, RED_Y, W, type GameEvent, type State, type Unit,
} from '../game/types.ts'
import { reward } from '../game/sim.ts'
import {
  bakeBoard, bakeFort, bakeGate, bakeTroops, bakeVault, bakeWall, gateLabel, put, type Sprite, type Troops,
} from './art.ts'

export interface Labels { level: string; fire: string; boss: string; loot: string; gears: number }
export interface RendererOptions {
  labels: Labels
  /** Demo mode: no HUD, red line or warning. */
  bare?: boolean
  onCoin?: (streak: number) => void
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'chip' | 'puff' | 'ring' | 'plank'; a: number }
interface Coin { x: number; y: number; cx: number; cy: number; t: number }

const WALLET = { x: 366, y: 27 }
const MAX_PARTICLES = 260
const CHIP_COLORS = ['#e3a75f', '#b9763c', '#f2c98c', '#8a5430']

export function createRenderer(canvas: HTMLCanvasElement, opts: RendererOptions) {
  const x = canvas.getContext('2d')!
  const L = opts.labels
  let S = 1, scale = 1, dpr = 1, ox = 0, oy = 0, cw = W, ch = H
  let troops: Troops
  let board: Sprite | null = null
  let forts: Sprite[] = []
  let vault: Sprite
  const gateSprites = new Map<string, Sprite>()
  const wallSprites = new Map<string, Sprite>()
  const parts: Particle[] = []
  const coins: Coin[] = []
  let shake = 0, warn = 0, streak = 0, clock = 0

  function rebake() {
    S = Math.max(1, scale * dpr)
    troops = bakeTroops(S)
    board = bakeBoard(S, cw / scale, ch / scale, ox / scale, oy / scale)
    forts = [0, 1, 2, 3].map((i) => bakeFort(S, i))
    vault = bakeVault(S)
    gateSprites.clear()
    wallSprites.clear()
  }

  function resize() {
    cw = canvas.clientWidth
    ch = canvas.clientHeight
    if (!cw || !ch) return
    dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(cw * dpr)
    canvas.height = Math.round(ch * dpr)
    scale = Math.min(cw / W, ch / H)
    ox = (cw - W * scale) / 2
    oy = (ch - H * scale) / 2
    rebake()
  }

  function add(p: Omit<Particle, 'max'>) {
    if (parts.length >= MAX_PARTICLES) parts.shift()
    parts.push({ ...p, max: p.life })
  }
  function burst(px: number, py: number, n: number, speed: number, colors = CHIP_COLORS, kind: Particle['kind'] = 'chip', size = 2.6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65)
      add({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, life: 0.35 + Math.random() * 0.35,
        size: size * (0.6 + Math.random() * 0.8), color: colors[(Math.random() * colors.length) | 0], kind, a })
    }
  }
  const puff = (px: number, py: number, size: number, color = '255,246,225') =>
    add({ x: px, y: py, vx: (Math.random() - 0.5) * 18, vy: -14 - Math.random() * 20, life: 0.4, size, color, kind: 'puff', a: 0 })
  const ring = (px: number, py: number, size: number, color: string) =>
    add({ x: px, y: py, vx: 0, vy: 0, life: 0.34, size, color, kind: 'ring', a: 0 })

  /** Turn simulation events into particles, shake and flying coins. */
  function handle(events: GameEvent[]) {
    let clashes = 0, kills = 0
    for (const e of events) {
      if (e.type === 'shot') { puff(e.x - 6, e.y - 6, 9); puff(e.x + 7, e.y - 2, 7) }
      else if (e.type === 'gate' && Math.random() < 0.3) burst(e.x, e.y, 3, 70, ['#fff3b0', '#ffffff', '#9ff0b8'])
      else if (e.type === 'eat') burst(e.x, e.y, 2, 60, ['#ff7a66', '#d64538'])
      else if (e.type === 'clash' && clashes++ < 6) puff(e.x, e.y, 7)
      else if (e.type === 'kill' && kills++ < 8) burst(e.x, e.y, 3, 90, e.n === 1 ? ['#46557a', '#2e3c56', '#8b97ae'] : ['#f07c29', '#f0c48a', '#6f9a4c'])
      else if (e.type === 'boom') { ring(e.x, e.y, 32, '255,150,40'); burst(e.x, e.y, 3, 90, ['#ffd15a', '#ff7a26']) }
      else if (e.type === 'wall') burst(e.x, e.y, 2, 70)
      else if (e.type === 'fort') { if (Math.random() < 0.25) burst(e.x, e.y - 4, 3, 110) }
      else if (e.type === 'crack') { burst(e.x, e.y, 24, 200, CHIP_COLORS, 'plank', 5); shake = Math.max(shake, 6) }
      else if (e.type === 'scarab') { ring(e.x, e.y, 90, '255,205,70'); burst(e.x, e.y, 18, 180, ['#ffdf6b', '#fff3b0']); shake = 9 }
      else if (e.type === 'bossShot') { puff(e.x, e.y, 22, '150,165,200'); shake = Math.max(shake, 4) }
      else if (e.type === 'bossDown') { burst(e.x, e.y, 46, 260, ['#8b97ae', '#4b566f', '#eef2fb', '#d9a441'], 'plank', 6); ring(e.x, e.y, 120, '255,230,150'); shake = 12 }
      else if (e.type === 'enemyShot') puff(e.x, e.y + 28, 14, '150,165,200')
      else if (e.type === 'break') {
        for (let i = 0; i < 9; i++) burst(40 + i * 42, FORT_Y - 30 - Math.random() * 60, 7, 320, CHIP_COLORS, 'plank', 8)
        ring(W / 2, FORT_Y - 50, 220, '255,230,150')
        shake = 16
      } else if (e.type === 'coin' && coins.length < 70) {
        coins.push({ x: e.x, y: e.y, cx: e.x + (Math.random() - 0.5) * 220, cy: e.y + 40 + Math.random() * 90, t: 0 })
      }
    }
  }

  function tick(dt: number) {
    clock += dt
    shake = Math.max(0, shake - dt * 30)
    warn = Math.max(0, warn - dt * 1.6)
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]
      if ((p.life -= dt) <= 0) { parts.splice(i, 1); continue }
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind === 'chip' || p.kind === 'plank') { p.vy += 420 * dt; p.a += dt * 9 }
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      if ((coins[i].t += dt * 1.5) < 1) continue
      coins.splice(i, 1)
      opts.onCoin?.(streak++)
    }
  }

  function drawUnit(u: Unit) {
    const big = Math.min(1.45, 1 + (u.hp - 1) * 0.05) // merged units look a bit stronger
    if (u.kind === 'soldier') {
      if (u.age < 0.14) return put(x, troops.chestnut, u.x, u.y)
      const k = Math.sin(u.age * 17 + u.id)
      const hop = Math.abs(k) * 3
      put(x, u.fire ? troops.fireSoldier : troops.soldier, u.x, u.y + 10 - hop, big * (1 - k * k * 0.12 + 0.06), big * (1 + k * k * 0.14 - 0.07))
    } else if (u.kind === 'scarab') {
      const k = Math.sin(u.age * 14)
      glow(x, u.x, u.y, 48, '255,214,80', 0.55)
      put(x, troops.scarab, u.x, u.y, 1 + k * 0.04, 1 - k * 0.04)
    } else {
      const k = Math.sin(u.age * 13 + u.id)
      const grow = u.kind === 'enemy' ? big : 1
      put(x, u.kind === 'enemy' ? troops.enemy : troops.armored, u.x + k * 0.8, u.y, grow * (1 + k * 0.05), grow * (1 - k * 0.05))
    }
  }

  function drawShadows(s: State) {
    for (const u of s.units) {
      if (u.kind === 'soldier') { if (u.age >= 0.14) put(x, troops.shadowS, u.x + 3, u.y + 11) }
      else if (u.kind === 'enemy') put(x, troops.shadowS, u.x + 4, u.y + 8, 1.3, 1.3)
      else if (u.kind === 'armored') put(x, troops.shadowM, u.x + 6, u.y + 12)
      else put(x, troops.shadowL, u.x + 8, u.y + 16)
    }
  }

  function drawGates(s: State) {
    for (const g of s.gates) {
      const key = `${g.op}${g.n}:${g.w}`
      let sp = gateSprites.get(key)
      if (!sp) gateSprites.set(key, (sp = bakeGate(S, g.op, g.w, gateLabel(g.op, g.n, L.fire))))
      const idle = (g.op === 'add' || g.op === 'sub') && g.cool > 0
      const bounce = 1 + g.pulse * 0.09 + Math.sin(clock * 3 + g.id) * 0.008
      x.globalAlpha = idle ? 0.5 : 1
      put(x, sp, g.x, g.y, bounce, 1 + g.pulse * 0.16)
      x.globalAlpha = 1
    }
  }

  function drawWalls(s: State) {
    for (const w of s.walls) {
      if (w.hp <= 0) continue
      const key = `${w.type}:${w.w}`
      let sp = wallSprites.get(key)
      if (!sp) wallSprites.set(key, (sp = bakeWall(S, w.type, w.w)))
      put(x, sp, w.x, w.y)
      if (w.type === 'spike' && w.hp < w.max) meter(w.x - 26, w.y - 27, 52, 6, w.hp / w.max, '#f6c453')
    }
  }

  function meter(px: number, py: number, w: number, h: number, k: number, color: string) {
    rrect(x, px - 2, py - 2, w + 4, h + 4, h)
    x.fillStyle = '#3d2413'
    x.fill()
    if (k <= 0) return
    rrect(x, px, py, Math.max(h, w * k), h, h / 2)
    x.fillStyle = color
    x.fill()
    x.fillStyle = 'rgba(255,255,255,.4)'
    x.fillRect(px + 2, py + 1, Math.max(0, w * k - 4), h * 0.25)
  }

  function text(str: string, px: number, py: number, size: number, fill: string = C.parchment, edge = '#5a2a0a') {
    x.font = `800 ${size}px 'Baloo 2', system-ui, sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineJoin = 'round'
    x.lineWidth = size * 0.24
    x.strokeStyle = edge
    x.strokeText(str, px, py)
    x.fillStyle = fill
    x.fillText(str, px, py)
  }

  function drawBoss(s: State) {
    const b = s.boss
    if (!b) return
    put(x, troops.shadowL, b.x + 10, b.y + 34, 1.6, 1.4)
    const hurt = b.hurt * 2.5
    const px = b.x + (Math.random() - 0.5) * hurt, py = b.y + (Math.random() - 0.5) * hurt
    const snap = Math.sin(b.t * 4) * 0.18
    for (const d of [-1, 1]) {
      x.save()
      x.translate(px + d * 36, py + 8)
      x.rotate(-d * (0.35 + snap))
      put(x, troops.claw, 0, 0)
      x.restore()
    }
    put(x, troops.boss, px, py, 1 + b.hurt * 0.03, 1 - b.hurt * 0.03)
    meter(b.x - 46, b.y - 56, 92, 8, b.hp / b.max, '#d64538')
    text(`${L.boss} · ${Math.ceil(b.hp)}`, b.x, b.y - 68, 12)
  }

  function drawCannon(s: State) {
    const px = s.cannonX
    put(x, troops.shadowL, px + 8, CANNON_Y + 20, 1.15, 1.2)
    // rage ring around the base
    x.lineWidth = 5
    x.lineCap = 'round'
    ellipsePath(x, px, CANNON_Y + 8, 46, 29)
    x.strokeStyle = 'rgba(61,36,19,.35)'
    x.stroke()
    if (s.rage > 0.01) {
      if (s.rage >= 1) glow(x, px, CANNON_Y + 6, 66, '255,205,50', 0.55 + Math.sin(clock * 8) * 0.25)
      x.beginPath()
      x.ellipse(px, CANNON_Y + 8, 46, 29, 0, -Math.PI / 2, -Math.PI / 2 + TAU * s.rage)
      x.strokeStyle = '#ffcb45'
      x.stroke()
    }
    put(x, troops.carriage, px, CANNON_Y)
    const r = s.recoil
    put(x, troops.barrel, px, CANNON_Y + 6 + r * 7, 1 + r * 0.1, 1 - r * 0.1)
    if (r > 0.6) glow(x, px, CANNON_Y - 40, 24, '255,226,120', (r - 0.6) * 1.8)
  }

  function drawLine() {
    const pulse = 0.55 + warn * 0.45 * Math.abs(Math.sin(clock * 14))
    x.setLineDash([14, 9])
    x.lineWidth = 4 + warn * 3
    x.strokeStyle = `rgba(214,48,36,${pulse})`
    x.beginPath()
    x.moveTo(0, RED_Y)
    x.lineTo(W, RED_Y)
    x.stroke()
    x.setLineDash([])
  }

  function drawHud(s: State) {
    text(L.level, W / 2, 22, 19)
    const k = s.fortHp / s.level.fortHp
    meter(120, 39, 180, 9, k, '#d64538')
    if (s.phase === 'loot') text(`${L.loot} ${Math.ceil(s.lootT)}s`, W / 2, 242, 34, '#ffe27a', '#7a3a04')
    else if (s.phase === 'play') text(`${Math.ceil(k * 100)}%`, W / 2, 43.5, 11)
    if (s.boss) gear(x, 108, 43, 9, 0, '#c6cede')
    rrect(x, 328, 12, 84, 30, 15)
    x.fillStyle = C.parchment
    x.fill()
    x.lineWidth = 2.5
    x.strokeStyle = C.brass
    x.stroke()
    gear(x, 345, WALLET.y, 11, clock * (coins.length ? 6 : 0))
    x.font = `800 15px 'Baloo 2', system-ui, sans-serif`
    x.textAlign = 'center'
    x.fillStyle = C.ink
    x.fillText(// The wallet fills up during Loot Time and ends exactly on the banked reward.
    String(L.gears + (s.phase === 'loot' || s.phase === 'win' ? Math.round(reward(s) * (1 - s.lootT / LOOT_TIME)) : 0)), 384, WALLET.y + 1)
  }

  function drawFx() {
    for (const p of parts) {
      const k = p.life / p.max
      if (p.kind === 'puff') {
        x.fillStyle = `rgba(${p.color},${k * 0.7})`
        ellipsePath(x, p.x, p.y, p.size * (1.5 - k * 0.6), p.size * (1.5 - k * 0.6))
        x.fill()
      } else if (p.kind === 'ring') {
        x.strokeStyle = `rgba(${p.color},${k})`
        x.lineWidth = 2 + k * 5
        ellipsePath(x, p.x, p.y, p.size * (1.1 - k), p.size * (1.1 - k))
        x.stroke()
      } else {
        x.save()
        x.translate(p.x, p.y)
        x.rotate(p.a)
        x.globalAlpha = Math.min(1, k * 2)
        x.fillStyle = p.color
        const long = p.kind === 'plank' ? 3 : 2
        x.fillRect(-p.size * long / 2, -p.size / 2, p.size * long, p.size)
        x.fillStyle = 'rgba(255,236,200,.5)'
        x.fillRect(-p.size * long / 2, -p.size / 2, p.size * long, p.size * 0.25)
        x.restore()
      }
    }
  }

  function draw(s: State, dt: number) {
    if (!troops || !cw) return
    tick(dt)
    if (s.units.some((u) => u.team === 1 && u.y > RED_Y - 80)) warn = 1
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.clearRect(0, 0, canvas.width, canvas.height)
    x.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (board) x.drawImage(board.c, 0, 0, cw, ch)
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0
    x.setTransform(scale * dpr, 0, 0, scale * dpr, (ox + sx * scale) * dpr, (oy + sy * scale) * dpr)

    const fallen = s.phase === 'loot' || s.phase === 'win'
    if (fallen) put(x, vault, 0, 0)
    else {
      put(x, forts[s.crack], 0, 0)
      for (const sp of s.spawners) {
        put(x, troops.shadowM, sp.x + 6, FORT_Y + 8)
        put(x, troops.foeCannon, sp.x, FORT_Y - 6 - sp.recoil * 6, 1 + sp.recoil * 0.12, 1 - sp.recoil * 0.12)
      }
    }
    if (!opts.bare && !fallen) drawLine()
    drawWalls(s)
    drawShadows(s)
    const order = s.units.slice().sort((a, b) => a.y - b.y)
    // Gate glass sits over the troops walking under it.
    for (const u of order) if (u.kind !== 'scarab') drawUnit(u)
    drawGates(s)
    drawBoss(s)
    // The giant is the star of its moment: nothing covers it.
    for (const u of order) if (u.kind === 'scarab') drawUnit(u)
    drawCannon(s)
    drawFx()
    for (const c of coins) {
      const t = c.t * c.t * (3 - 2 * c.t), m = 1 - t
      put(x, troops.coin, m * m * c.x + 2 * m * t * c.cx + t * t * WALLET.x, m * m * c.y + 2 * m * t * c.cy + t * t * WALLET.y,
        Math.max(0.25, Math.abs(Math.cos(c.t * 12))), 1)
    }
    if (!opts.bare) {
      drawHud(s)
      if (warn > 0 && s.phase === 'play') {
        x.setTransform(dpr, 0, 0, dpr, 0, 0)
        const g = x.createLinearGradient(0, ch, 0, ch * 0.72)
        g.addColorStop(0, `rgba(214,48,36,${warn * 0.3 * (0.6 + 0.4 * Math.sin(clock * 12))})`)
        g.addColorStop(1, 'rgba(214,48,36,0)')
        x.fillStyle = g
        x.fillRect(0, ch * 0.72, cw, ch * 0.28)
      }
    }
  }

  /** Forget effects from the previous battle. */
  function reset() {
    parts.length = 0
    coins.length = 0
    shake = warn = streak = 0
  }

  resize()
  return { resize, rebake: () => { if (cw) rebake() }, handle, draw, reset, get coinsFlying() { return coins.length } }
}
export type Renderer = ReturnType<typeof createRenderer>
