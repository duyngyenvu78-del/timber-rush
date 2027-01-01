/** DPR-aware battle renderer: a fixed 420×780 logic area, letterboxed inside whatever box it gets. */
import { C } from '../art/palette.ts'
import { TAU, ellipsePath, gear, glow, poly, rrect } from '../art/prims.ts'
import {
  CANNON_Y, FORT_Y, H, LOOT_TIME, RED_Y, W, isChamp, type GameEvent, type Gate, type State, type Unit, type Wall,
} from '../game/types.ts'
import { SHIELD_HALF, WARN_TIME, chargeBonus, gateLocked, heat, reward, shieldAngle } from '../game/sim.ts'
import { SWAP_ARC, find, ledgeAt, swapAt, windAt } from '../game/mechanics.ts'
import { COVER_DEPTH, COVER_W } from '../game/arsenal.ts'
import { lootPayout } from '../game/perks.ts'
import {
  bakeBoss, bakeFort, bakeGate, bakeTroops, bakeVault, bakeWall, put, type GateLook, type Skins, type Sprite, type Troops, type WallLook,
} from './art.ts'
import { ambient, bakeBoard, sky } from './biomes.ts'
import { TRAIL_COLORS, cannonFx, champFx, drawTrail } from '../art/skins.ts'
import type { TrailSkin } from '../game/skins.ts'

export interface Labels { level: string; fire: string; ice: string; brass: string; boss: string; loot: string; gears: number; surge: string }
export interface RendererOptions {
  labels: Labels
  /** Demo mode: no HUD, red line or warning. */
  bare?: boolean
  /** Camera shake; off when the player or the system asks for calm. */
  shake?: boolean
  /** Golden Chestnut Cannon skin. */
  skins?: Skins & { trail?: TrailSkin }
  /** The Badge's extra on Loot Time gears, so the wallet ends on what is banked. */
  lootMult?: number
  onCoin?: (streak: number) => void
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'chip' | 'puff' | 'ring' | 'plank'; a: number }
interface Coin { x: number; y: number; cx: number; cy: number; t: number }

interface Pop { x: number; y: number; life: number; text: string; size: number; color: string }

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
  let bossSprite: Sprite | null = null
  let bossKind = ''
  let area = 1
  const pops: Pop[] = []
  /** Damage and gold are summed for a moment so the numbers stay readable. */
  const tally = { fort: 0, fortX: W / 2, boss: 0, bossX: W / 2, bossY: 0, gold: 0, shown: 0, t: 0 }
  const gateSprites = new Map<string, Sprite>()
  const wallSprites = new Map<string, Sprite>()
  const parts: Particle[] = []
  const coins: Coin[] = []
  let shake = 0, warn = 0, streak = 0, clock = 0
  /** When each mushroom last flung someone, for its squash. */
  const bounced: number[] = []

  function rebake() {
    S = Math.max(1, scale * dpr)
    troops = bakeTroops(S, opts.skins)
    bakeArea()
    bossKind = ''
    vault = bakeVault(S)
    gateSprites.clear()
    wallSprites.clear()
  }

  function bakeArea() {
    board = bakeBoard(S, cw / scale, ch / scale, ox / scale, oy / scale, area)
    forts = [0, 1, 2, 3].map((i) => bakeFort(S, i, area))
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
    let clashes = 0, kills = 0, sparks = 0
    const trail = TRAIL_COLORS[opts.skins?.trail ?? 'trail_nut']
    for (const e of events) {
      if (e.type === 'shot') {
        puff(e.x - 6, e.y - 6, 9)
        puff(e.x + 7, e.y - 2, 7)
        if (trail) burst(e.x, e.y - 8, 2, 60, trail, 'chip', 2.4)
      } else if (e.type === 'gate' && trail && sparks < 5 && Math.random() < 0.5) { sparks++; burst(e.x, e.y, 5, 110, trail, 'chip', 3.2) }
      else if (e.type === 'gate' && Math.random() < 0.3) burst(e.x, e.y, 3, 70, ['#fff3b0', '#ffffff', '#9ff0b8'])
      else if (e.type === 'eat') burst(e.x, e.y, 2, 60, ['#ff7a66', '#d64538'])
      else if (e.type === 'charge') { if (Math.random() < 0.35) burst(e.x, e.y, 2, 80, ['#fff3a0', '#ffffff']) }
      else if (e.type === 'blocked') { ring(e.x, e.y, 16, '190,225,255'); if (Math.random() < 0.5) burst(e.x, e.y, 2, 80, ['#dbe8ff', '#8b97ae']) }
      else if (e.type === 'burn') { puff(e.x, e.y - 6, 10, '80,60,50'); burst(e.x, e.y, 2, 60, ['#ffb04a', '#ff6a26']) }
      else if (e.type === 'bomb') { ring(e.x, e.y, 56, '255,170,60'); burst(e.x, e.y, 12, 160, ['#ffd15a', '#ff7a26', '#fff1c0']); shake = Math.max(shake, 4) }
      else if (e.type === 'web') { burst(e.x, e.y, 14, 120, ['#ffffff', '#dfe6f2']) }
      else if (e.type === 'clash' && clashes++ < 6) puff(e.x, e.y, 7)
      else if (e.type === 'kill' && kills++ < 8) burst(e.x, e.y, 3, 90, e.n === 1 ? ['#46557a', '#2e3c56', '#8b97ae'] : ['#f07c29', '#f0c48a', '#6f9a4c'])
      else if (e.type === 'boom') { ring(e.x, e.y, 32, '255,150,40'); burst(e.x, e.y, 3, 90, ['#ffd15a', '#ff7a26']) }
      else if (e.type === 'wall') burst(e.x, e.y, 2, 70)
      else if (e.type === 'bounce') { bounced[e.n ?? 0] = clock; if (Math.random() < 0.3) ring(e.x, e.y, 34, '190,255,220') }
      else if (e.type === 'fort') { tally.fort += e.n ?? 0; tally.fortX = e.x; if (Math.random() < 0.25) burst(e.x, e.y - 4, 3, 110) }
      else if (e.type === 'bossHit') { tally.boss += e.n ?? 0; tally.bossX = e.x; tally.bossY = e.y }
      else if (e.type === 'crack') { burst(e.x, e.y, 24, 200, CHIP_COLORS, 'plank', 5); shake = Math.max(shake, 6) }
      else if (e.type === 'scarab') { ring(e.x, e.y, 90, '255,205,70'); burst(e.x, e.y, 18, 180, ['#ffdf6b', '#fff3b0']); shake = 9 }
      else if (e.type === 'bossShot') { puff(e.x, e.y, 22, '150,165,200'); shake = Math.max(shake, 4) }
      else if (e.type === 'bossDown') { burst(e.x, e.y, 46, 260, ['#8b97ae', '#4b566f', '#eef2fb', '#d9a441'], 'plank', 6); ring(e.x, e.y, 120, '255,230,150'); shake = 12 }
      else if (e.type === 'enemyShot') puff(e.x, e.y + 28, 14, '150,165,200')
      else if (e.type === 'wave') { burst(e.x, e.y, 22, 190, ['#ff6a4a', '#d62f1c', '#ffd15a']); ring(e.x, e.y, 130, '235,60,40'); shake = Math.max(shake, 7) }
      else if (e.type === 'break') {
        for (let i = 0; i < 9; i++) burst(40 + i * 42, FORT_Y - 30 - Math.random() * 60, 7, 320, CHIP_COLORS, 'plank', 8)
        ring(W / 2, FORT_Y - 50, 220, '255,230,150')
        shake = 16
      } else if (e.type === 'coin' && coins.length < 70) {
        if (Math.random() < 0.12) pop(e.x + (Math.random() - 0.5) * 30, e.y - 10, '+1', 16, '#ffe27a')
        coins.push({ x: e.x, y: e.y, cx: e.x + (Math.random() - 0.5) * 220, cy: e.y + 40 + Math.random() * 90, t: 0 })
      }
    }
  }

  function pop(px: number, py: number, str: string, size: number, color: string) {
    if (pops.length >= 24) pops.shift()
    pops.push({ x: px, y: py, life: 0.8, text: str, size, color })
  }

  function tick(dt: number) {
    clock += dt
    if ((tally.t += dt) > 0.22) {
      tally.t = 0
      const jitter = () => (Math.random() - 0.5) * 40
      if (tally.fort >= 1) pop(tally.fortX + jitter(), FORT_Y - 24, `-${Math.round(tally.fort)}`, tally.fort > 40 ? 26 : 17, '#ffffff')
      if (tally.boss >= 1) pop(tally.bossX + jitter(), tally.bossY, `-${Math.round(tally.boss)}`, tally.boss > 40 ? 28 : 18, '#ffd23f')
      tally.fort = tally.boss = 0
      if (tally.gold >= 1) pop(WALLET.x, WALLET.y + 34, `+${tally.gold}`, 18, '#ffe27a')
      tally.gold = 0
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      if ((pops[i].life -= dt) <= 0) pops.splice(i, 1)
      else pops[i].y -= dt * 34
    }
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

  function drawUnit(u: Unit, pine: boolean) {
    const big = Math.min(1.45, 1 + (u.hp - 1) * 0.05) // merged units look a bit stronger
    if (u.kind === 'soldier') {
      const wake = opts.skins?.trail
      if (wake && (u.cone || (u.shot && u.age < 0.6))) drawTrail(x, wake, u.x, u.y + 4, u.id, clock, u.cone ? 30 : Math.min(30, 8 + u.age * 60))
      if (u.cone) return put(x, troops.pinecone, u.x, u.y, 1, 1)
      if (u.age < 0.14) return put(x, troops.chestnut, u.x, u.y)
      const k = Math.sin(u.age * 17 + u.id)
      const hop = Math.abs(k) * 3
      const sprite = u.fire ? troops.fireSoldier : u.ice ? troops.iceSoldier : u.brass && !u.dented ? troops.brassSoldier : pine ? troops.pineSoldier : troops.soldier
      put(x, sprite, u.x, u.y + 10 - hop, big * (1 - k * k * 0.12 + 0.06), big * (1 + k * k * 0.14 - 0.07))
      if (u.shielded) {
        x.strokeStyle = 'rgba(255,232,140,.8)'
        x.lineWidth = 1.6
        ellipsePath(x, u.x, u.y + 10, 9, 4)
        x.stroke()
      }
    } else if (u.kind === 'scarab') {
      const k = Math.sin(u.age * 14)
      glow(x, u.x, u.y, 48, '255,214,80', 0.55)
      put(x, troops.scarab, u.x, u.y, 1 + k * 0.04, 1 - k * 0.04)
    } else if (u.kind === 'turtle') {
      const k = Math.sin(u.age * 7)
      glow(x, u.x, u.y - 10, 70, '255,225,130', 0.45)
      put(x, troops.turtle, u.x + k * 1.2, u.y, 1, 1 + k * 0.02)
    } else if (u.kind === 'dragonfly') {
      const flap = 0.72 + Math.abs(Math.sin(u.age * 38)) * 0.32
      glow(x, u.x, u.y, 52, '150,240,230', 0.45)
      put(x, troops.wings, u.x, u.y - 8, flap, 1)
      put(x, troops.dragonfly, u.x, u.y)
    } else {
      if (u.slow > 0) glow(x, u.x, u.y, u.r * 2.1, '130,220,255', 0.75)
      const k = Math.sin(u.age * (u.kind === 'bomber' ? 22 : 13) + u.id)
      const sprite = u.kind === 'enemy' ? troops.enemy : u.kind === 'bomber' ? troops.bomber : troops.armored
      const grow = u.kind === 'enemy' ? big : 1
      put(x, sprite, u.x + k * 0.8, u.y, grow * (1 + k * 0.05), grow * (1 - k * 0.05))
      if (u.slow > 0) {
        ellipsePath(x, u.x, u.y, u.r * 0.95, u.r * 1.1)
        x.fillStyle = 'rgba(170,232,255,.34)'
        x.fill()
      }
    }
  }

  function drawShadows(s: State) {
    for (const u of s.units) {
      if (u.kind === 'soldier') { if (u.age >= 0.14) put(x, troops.shadowS, u.x + 3, u.y + 11) }
      else if (u.kind === 'enemy') put(x, troops.shadowS, u.x + 4, u.y + 8, 1.3, 1.3)
      else if (u.kind === 'armored' || u.kind === 'bomber') put(x, troops.shadowM, u.x + 6, u.y + 12)
      else if (u.kind === 'dragonfly') put(x, troops.shadowM, u.x + 22, u.y + 46)
      else put(x, troops.shadowL, u.x + 8, u.y + 16)
      // The turtle's cover, so the player sees where to march.
      if (u.kind === 'turtle') {
        const g = x.createLinearGradient(0, u.y, 0, u.y + COVER_DEPTH)
        g.addColorStop(0, 'rgba(255,226,120,.42)')
        g.addColorStop(1, 'rgba(255,226,120,0)')
        x.fillStyle = g
        x.fillRect(u.x - COVER_W, u.y, COVER_W * 2, COVER_DEPTH)
      }
    }
  }

  function gateSprite(g: Gate) {
    let look: GateLook, label: string, note = ''
    if (g.op === 'charge') {
      look = g.charge >= 5 ? 'chargeHigh' : 'chargeLow'
      label = g.charge > 0 ? `+${g.charge}` : `${g.charge}`.replace('-', '−')
      const bonus = chargeBonus(g.charge)
      if (bonus) note = `×${bonus + 1}`
    } else {
      look = g.op
      label = g.op === 'mul' ? `×${g.n}` : g.op === 'add' ? `+${g.n}` : g.op === 'sub' ? `−${g.n}`
        : g.op === 'fire' ? L.fire : g.op === 'ice' ? L.ice : L.brass
    }
    const key = `${look}|${label}|${g.w}`
    let sp = gateSprites.get(key)
    if (!sp) gateSprites.set(key, (sp = bakeGate(S, look, g.w, label, note)))
    return sp
  }

  function drawWeb(px: number, py: number, w: number, h: number) {
    x.strokeStyle = 'rgba(240,245,255,.92)'
    x.lineWidth = 1.4
    x.beginPath()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      x.moveTo(px, py)
      x.lineTo(px + Math.cos(a) * w, py + Math.sin(a) * h)
    }
    for (const k of [0.35, 0.65, 0.95]) {
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * TAU
        x[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * w * k, py + Math.sin(a) * h * k)
      }
    }
    x.stroke()
  }

  function drawGates(s: State) {
    for (const g of s.gates) {
      const sp = gateSprite(g)
      const locked = gateLocked(s, g)
      const idle = (g.op === 'add' || g.op === 'sub') && g.cool > 0
      const bounce = 1 + g.pulse * 0.09 + Math.sin(clock * 3 + g.id) * 0.008
      x.globalAlpha = idle || locked ? 0.5 : 1
      put(x, sp, g.x, g.y, bounce, 1 + g.pulse * 0.16)
      x.globalAlpha = 1
      if (locked) drawWeb(g.x, g.y, g.w / 2 + 6, 36)
    }
  }

  function drawBridge(w: Wall) {
    const top = w.y - 20, left = w.x - w.w / 2, right = w.x + w.w / 2
    const g = x.createLinearGradient(0, top, 0, top + 40)
    g.addColorStop(0, '#2f7f9a')
    g.addColorStop(0.5, '#63c3d0')
    g.addColorStop(1, '#3b90a8')
    x.fillStyle = g
    x.fillRect(-20, top, W + 40, 40)
    x.strokeStyle = 'rgba(235,255,255,.75)'
    x.lineWidth = 1.6
    for (let i = 0; i < 12; i++) {
      const px = (i * 41 + clock * 30) % (W + 40) - 20, py = top + 9 + (i % 3) * 11
      x.beginPath()
      x.moveTo(px, py)
      x.quadraticCurveTo(px + 8, py - 4, px + 16, py)
      x.stroke()
    }
    // planks across the gap, rope posts at the ends
    for (let px = left, i = 0; px < right - 1; px += 15, i++) {
      rrect(x, px + 1, top - 5, Math.min(13, right - px - 1), 50, 3)
      x.fillStyle = i % 2 ? '#c99a62' : '#b98752'
      x.fill()
      x.strokeStyle = '#5a3419'
      x.lineWidth = 1.2
      x.stroke()
    }
    for (const px of [left, right]) {
      rrect(x, px - 5, top - 9, 10, 58, 5)
      x.fillStyle = '#8a5430'
      x.fill()
      x.stroke()
    }
  }

  /** The same water, crossed on lily pads. */
  function drawLilies(w: Wall) {
    const top = w.y - 20
    const g = x.createLinearGradient(0, top, 0, top + 40)
    g.addColorStop(0, '#2b6f9c')
    g.addColorStop(0.5, '#4ba6c8')
    g.addColorStop(1, '#2f7fa8')
    x.fillStyle = g
    x.fillRect(-20, top, W + 40, 40)
    x.strokeStyle = 'rgba(235,255,255,.8)'
    x.lineWidth = 2
    for (const edge of [top + 1, top + 39]) { x.beginPath(); x.moveTo(-20, edge); x.lineTo(W + 20, edge); x.stroke() }
    const n = Math.max(3, Math.round(w.w / 40)), each = w.w / n
    for (let i = 0; i < n; i++) {
      const px = w.x - w.w / 2 + each * (i + 0.5)
      ellipsePath(x, px, w.y, each * 0.62, 25)
      x.fillStyle = i % 2 ? '#6fb35a' : '#5a9e4c'
      x.fill()
      x.strokeStyle = '#2c5a2a'
      x.lineWidth = 2
      x.stroke()
      x.strokeStyle = 'rgba(220,255,190,.6)'
      x.lineWidth = 1.2
      for (const d of [-1, 0, 1]) { x.beginPath(); x.moveTo(px, w.y); x.lineTo(px + d * each * 0.35, w.y - 17 + Math.abs(d) * 6); x.stroke() }
    }
    for (const d of [-1, 1]) {
      const px = w.x + d * (w.w / 2)
      ellipsePath(x, px, w.y - 16, 7, 9)
      x.fillStyle = '#e8502a'
      x.fill()
      x.stroke()
      glow(x, px, w.y - 16, 16, '255,200,90', 0.7)
    }
  }

  /** A shelf: flat and open while down, a lit strip just before it moves, a row of books once up. */
  function drawLedge(s: State, w: Wall) {
    const b = ledgeAt(find(s.level.mechanics, 'popBarrier')!, w.mech!, s.time)
    const left = w.x - w.w / 2
    rrect(x, left - 4, w.y - 9, w.w + 8, 18, 5)
    x.fillStyle = 'rgba(70,34,10,.45)'
    x.fill()
    x.lineWidth = 2
    x.strokeStyle = '#5a3419'
    x.stroke()
    if (b.phase === 'warn') {
      const beat = 0.5 + 0.5 * Math.sin(clock * 18)
      glow(x, w.x, w.y, w.w * 0.55, '255,226,80', 0.5 + beat * 0.4)
      rrect(x, left, w.y - 4, w.w * b.k, 8, 4)
      x.fillStyle = '#ffe14a'
      x.fill()
      return
    }
    if (b.phase !== 'active') return
    const rise = Math.min(1, b.k * 10, (1 - b.k) * 10)
    const n = Math.max(3, Math.round(w.w / 15)), each = w.w / n
    for (let i = 0; i < n; i++) {
      const tall = (26 + ((i * 7) % 9)) * rise
      rrect(x, left + i * each + 0.5, w.y + 9 - tall, each - 1, tall, 2.5)
      x.fillStyle = ['#b23a34', '#2f6f6a', '#d9a441', '#5b4a8a', '#c96a2c'][i % 5]
      x.fill()
      x.lineWidth = 1.4
      x.stroke()
      x.fillStyle = 'rgba(255,240,200,.8)'
      x.fillRect(left + i * each + 3, w.y + 13 - tall, each - 6, 2)
    }
  }

  /** Mushroom caps, each with a chevron showing which way it flings. */
  function drawPads(s: State) {
    find(s.level.mechanics, 'bouncePad')?.pads.forEach((p, i) => {
      const squash = Math.max(0, 1 - (clock - (bounced[i] ?? -9)) * 5)
      glow(x, p.x, p.y, p.r * 2, '170,255,210', 0.6 + 0.2 * Math.sin(clock * 4 + i))
      ellipsePath(x, p.x, p.y, p.r * (1 + squash * 0.18), p.r * 0.68 * (1 - squash * 0.3))
      x.fillStyle = '#e0663c'
      x.fill()
      x.lineWidth = 3
      x.strokeStyle = '#fff0c2'
      x.stroke()
      x.lineWidth = 1.4
      x.strokeStyle = '#6b2a10'
      ellipsePath(x, p.x, p.y, p.r * (1 + squash * 0.18) + 2, p.r * 0.68 * (1 - squash * 0.3) + 2)
      x.stroke()
      const d = Math.sign(p.toX - p.x)
      for (let k = 0; k < 2; k++) {
        const px = p.x + d * (k * 10 - 7)
        x.beginPath()
        x.moveTo(px - d * 3, p.y + 1)
        x.lineTo(px + d * 5, p.y - 5)
        x.lineTo(px - d * 1, p.y - 11)
        x.lineWidth = 3.4
        x.strokeStyle = '#fff8e0'
        x.stroke()
      }
    })
  }

  /** Flying leaves: faint while calm, lined up with arrows before a gust, racing while it blows. */
  function drawWind(s: State) {
    const m = find(s.level.mechanics, 'crossWind')
    if (!m || s.phase !== 'play') return
    const w = windAt(m, s.time)
    if (w.phase === 'calm') return
    const blowing = w.phase === 'active'
    x.fillStyle = blowing ? 'rgba(255,255,255,.14)' : `rgba(255,236,140,${0.12 + 0.1 * Math.sin(clock * 14)})`
    x.fillRect(-10, m.y - m.h / 2, W + 20, m.h)
    for (let i = 0; i < 14; i++) {
      const run = (i * 67 + clock * (blowing ? 230 : 45)) % (W + 60) - 30
      const px = w.dir > 0 ? run : W - run, py = m.y - m.h / 2 + 12 + ((i * 41) % (m.h - 24)) + Math.sin(clock * 5 + i) * 5
      ellipsePath(x, px, py, 7, 3.2, Math.sin(clock * 6 + i) * 0.7)
      x.fillStyle = i % 2 ? '#e8892c' : '#7fa83e'
      x.fill()
      x.strokeStyle = '#4a3a10'
      x.lineWidth = 1
      x.stroke()
    }
    // Big chevrons say which way, before anything moves.
    for (const px of [70, 210, 350]) {
      const at = px + (w.dir * ((clock * 60) % 24)) - w.dir * 12
      x.beginPath()
      x.moveTo(at - w.dir * 8, m.y - 13)
      x.lineTo(at + w.dir * 8, m.y)
      x.lineTo(at - w.dir * 8, m.y + 13)
      x.lineCap = 'round'
      x.lineJoin = 'round'
      x.lineWidth = 9
      x.strokeStyle = '#2f6f6a'
      x.stroke()
      x.lineWidth = 4.5
      x.strokeStyle = '#fffbe8'
      x.stroke()
    }
  }

  /** Before two gates trade places, two curved arrows show the way each will go. */
  function drawSwap(s: State) {
    const m = find(s.level.mechanics, 'swapGate')
    if (!m || s.phase !== 'play') return
    const b = swapAt(m, s.time)
    if (b.phase !== 'warn') return
    const [a, c] = m.pair.map((i) => s.gates[i])
    const beat = 0.55 + 0.45 * Math.sin(clock * 14)
    for (const [from, to, side] of [[a, c, -1], [c, a, 1]] as const) {
      const d = Math.sign(to.x - from.x)
      const start = from.x + d * 24, end = to.x - d * 24, y = from.y + side * 30, bend = y + side * SWAP_ARC
      x.beginPath()
      x.moveTo(start, y)
      x.quadraticCurveTo((start + end) / 2, bend, end, y)
      x.lineCap = 'round'
      x.lineWidth = 8
      x.strokeStyle = '#6b3208'
      x.stroke()
      x.lineWidth = 4
      x.strokeStyle = `rgba(255,226,90,${beat})`
      x.stroke()
      poly(x, [end + d * 10, y - side * 3, end - d * 7, y + side * 10, end - d * 9, y - side * 8])
      x.fillStyle = '#ffe25a'
      x.fill()
      x.lineWidth = 2
      x.strokeStyle = '#6b3208'
      x.stroke()
    }
  }

  function drawWalls(s: State) {
    for (const w of s.walls) {
      if (w.hp <= 0) continue
      if (w.type === 'bridge') { (s.level.mechanics && find(s.level.mechanics, 'slidingBridge') ? drawLilies : drawBridge)(w); continue }
      if (w.type === 'ledge') { drawLedge(s, w); continue }
      const h = w.type === 'heat' ? heat(w, s.time) : null
      const look: WallLook = w.type === 'heat' ? (h!.on ? 'heatOn' : 'heatOff') : (w.type as WallLook)
      const key = `${look}:${w.w}`
      let sp = wallSprites.get(key)
      if (!sp) wallSprites.set(key, (sp = bakeWall(S, look, w.w)))
      if (h?.glowing) glow(x, w.x, w.y, w.w * 0.5, '255,140,40', 0.35 + Math.sin(clock * 20) * 0.25)
      put(x, sp, w.x, w.y)
      if ((w.type === 'spike' || w.type === 'pot') && w.hp < w.max) meter(w.x - 26, w.y - 31, 52, 6, w.hp / w.max, '#f6c453')
    }
  }

  /** Lanes and halves about to be hit, drawn on the ground before the attack lands. */
  function drawWarnings(s: State) {
    for (const w of s.warnings) {
      const beat = 0.5 + 0.5 * Math.sin((WARN_TIME - w.t) * 18)
      const px = w.type === 'kami' ? w.x - 24 : w.side < 0 ? 0 : W / 2
      const wide = w.type === 'kami' ? 48 : W / 2
      const top = w.type === 'kami' ? FORT_Y + 60 : 360
      const tall = w.type === 'kami' ? RED_Y - top : 250
      x.fillStyle = w.type === 'kami' ? `rgba(230,40,20,${0.14 + beat * 0.2})` : `rgba(235,240,255,${0.14 + beat * 0.2})`
      x.fillRect(px, top, wide, tall)
      x.setLineDash([10, 7])
      x.strokeStyle = w.type === 'kami' ? '#d62f1c' : '#ffffff'
      x.lineWidth = 2.5
      x.strokeRect(px + 2, top, wide - 4, tall)
      x.setLineDash([])
      text('!', px + wide / 2, top + tall - 40, 30 + beat * 6, '#fff3a0', '#8a1a08')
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
    if (bossKind !== b.kind) { bossKind = b.kind; bossSprite = bakeBoss(S, b.kind) }
    put(x, troops.shadowL, b.x + 10, b.y + 34, 1.6, 1.4)
    const hurt = b.hurt * 2.5
    const px = b.x + (Math.random() - 0.5) * hurt, py = b.y + (Math.random() - 0.5) * hurt
    const snap = Math.sin(b.t * 4) * 0.18
    if (b.kind === 'pincer' || b.kind === 'crab') {
      for (const d of [-1, 1]) {
        x.save()
        x.translate(px + d * (b.kind === 'crab' ? 48 : 36), py + 8)
        x.rotate(-d * (0.35 + snap))
        put(x, troops.claw, 0, 0, b.kind === 'crab' ? 1.25 : 1, b.kind === 'crab' ? 1.25 : 1)
        x.restore()
      }
    }
    put(x, bossSprite!, px, py, 1 + b.hurt * 0.03, 1 - b.hurt * 0.03 + Math.sin(b.t * 2.4) * 0.015)
    if (b.shield) {
      const a = shieldAngle(b)
      x.lineCap = 'round'
      for (const [w, col] of [[15, '#4a2a0a'], [10, '#d9a441'], [3, '#fff0b8']] as const) {
        x.strokeStyle = col
        x.lineWidth = w
        x.beginPath()
        x.arc(b.x, b.y, 56, a - SHIELD_HALF, a + SHIELD_HALF)
        x.stroke()
      }
      for (const k of [-0.7, 0, 0.7]) {
        x.fillStyle = '#7a4a12'
        ellipsePath(x, b.x + Math.cos(a + k) * 56, b.y + Math.sin(a + k) * 56, 3.4, 3.4)
        x.fill()
      }
    }
    // Under the wallet and above the boss, wherever it roams.
    const mx = Math.min(W - 66, Math.max(66, b.x))
    meter(mx - 56, b.y - 68, 112, 9, b.hp / b.max, '#d64538')
    text(`${L.boss} · ${Math.ceil(b.hp)}`, mx, b.y - 82, 13)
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
    put(x, troops.barrel[s.cannon], px, CANNON_Y + 6 + r * 7, 1 + r * 0.1, 1 - r * 0.1)
    cannonFx(x, opts.skins?.cannon ?? 'oak_default', px, CANNON_Y + 6 + r * 7, clock)
    if (r > 0.6) glow(x, px, CANNON_Y - 40, 24, '255,226,120', (r - 0.6) * 1.8)
  }

  /** The fortress flashes while a counter-attack gathers and pours out. */
  function drawSurge(s: State) {
    if (s.phase !== 'play' || (!s.incoming && s.surgeFx <= 0)) return
    const beat = 0.5 + 0.5 * Math.sin(clock * 16)
    glow(x, W / 2, FORT_Y - 24, 190, '235,45,25', 0.35 + beat * 0.4)
    const g = x.createLinearGradient(0, FORT_Y, 0, FORT_Y + 74)
    g.addColorStop(0, `rgba(225,40,22,${0.25 + beat * 0.3})`)
    g.addColorStop(1, 'rgba(225,40,22,0)')
    x.fillStyle = g
    x.fillRect(0, FORT_Y, W, 74)
  }

  function drawSurgeLabel(s: State) {
    if (s.phase !== 'play' || (!s.incoming && s.surgeFx <= 0)) return
    x.font = `800 21px 'Baloo 2', system-ui, sans-serif`
    const half = Math.min(W - 24, x.measureText(L.surge).width + 40) / 2
    const y = FORT_Y + 30
    x.save()
    x.translate(W / 2, y)
    const grow = 1 + 0.05 * Math.sin(clock * 16)
    x.scale(grow, grow)
    rrect(x, -half, -17, half * 2, 34, 12)
    x.fillStyle = '#b92d20'
    x.fill()
    x.lineWidth = 3
    x.strokeStyle = '#ffd977'
    x.stroke()
    text(L.surge, 0, 1, 21, '#fff4df', '#5a1008')
    x.restore()
  }

  /** A beetle in the last quarter of the field: the line throbs. */
  function drawDanger(s: State) {
    if (s.phase !== 'play') return
    const last = RED_Y - (RED_Y - FORT_Y) * 0.25
    if (!s.units.some((u) => u.team === 1 && u.y > last)) return
    warn = 1
    const beat = 0.5 + 0.5 * Math.sin(clock * 10)
    const g = x.createLinearGradient(0, RED_Y, 0, RED_Y - 54)
    g.addColorStop(0, `rgba(230,35,20,${0.3 + beat * 0.35})`)
    g.addColorStop(1, 'rgba(230,35,20,0)')
    x.fillStyle = g
    x.fillRect(0, RED_Y - 54, W, 54)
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
    if (s.boss) gear(x, 108, 43, 9, 0, '#c6cede') // the fortress is sealed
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
    // The wallet fills up during Loot Time and ends exactly on the banked reward.
    const paid = lootPayout(reward(s), s.level.gears, opts.lootMult ?? 1)
    const earned = s.phase === 'loot' || s.phase === 'win' ? Math.round(paid * (1 - s.lootT / LOOT_TIME)) : 0
    if (earned > tally.shown) tally.gold += earned - tally.shown
    tally.shown = earned
    x.fillText(String(L.gears + earned), 384, WALLET.y + 1)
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
    if (s.level.area !== area) { area = s.level.area; bakeArea() }
    tick(dt)
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.clearRect(0, 0, canvas.width, canvas.height)
    x.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (board) x.drawImage(board.c, 0, 0, cw, ch)
    const amp = opts.shake === false ? 0 : Math.min(shake, 14)
    const sx = amp ? (Math.random() - 0.5) * amp : 0, sy = amp ? (Math.random() - 0.5) * amp : 0
    x.setTransform(scale * dpr, 0, 0, scale * dpr, (ox + sx * scale) * dpr, (oy + sy * scale) * dpr)

    const fallen = s.phase === 'loot' || s.phase === 'win'
    ambient(x, area, clock)
    if (fallen) put(x, vault, 0, 0)
    else {
      put(x, forts[s.crack], 0, 0)
      for (const sp of s.spawners) {
        put(x, troops.shadowM, sp.x + 6, FORT_Y + 8)
        put(x, troops.foeCannon, sp.x, FORT_Y - 6 - sp.recoil * 6, 1 + sp.recoil * 0.12, 1 - sp.recoil * 0.12)
        if (sp.stun > 0) for (let i = 0; i < 3; i++) gear(x, sp.x + Math.cos(clock * 6 + i * 2.1) * 18, FORT_Y - 28 + Math.sin(clock * 6 + i * 2.1) * 6, 4, clock, '#ffe27a', 5)
      }
    }
    sky(x, area)
    drawWalls(s)
    if (!opts.bare && !fallen) {
      drawSurge(s)
      drawDanger(s)
      drawLine()
    }
    drawPads(s)
    drawWarnings(s)
    drawShadows(s)
    const order = s.units.slice().sort((a, b) => a.y - b.y)
    // Gate glass sits over the troops walking under it.
    for (const u of order) if (!isChamp(u.kind)) drawUnit(u, s.soldier === 'pine')
    drawWind(s)
    drawGates(s)
    drawSwap(s)
    drawBoss(s)
    // The giant is the star of its moment: nothing covers it.
    for (const u of order) {
      if (!isChamp(u.kind)) continue
      drawUnit(u, false)
      champFx(x, opts.skins?.champ ?? 'champ_wood', u.x, u.y, clock)
      // Golden giants twinkle.
      if (opts.skins?.champ === 'champ_gold') {
        for (let i = 0; i < 4; i++) glow(x, u.x + Math.sin(i * 2.4 + u.id) * u.r, u.y + Math.cos(i * 1.9) * u.r, 9 * Math.max(0, Math.sin(clock * 5 + i * 1.7)), '255,255,220', 1)
      }
    }
    for (const m of s.bombs) put(x, troops.bombSeed, m.x, m.y - m.t * 190)
    drawCannon(s)
    drawFx()
    for (const p of pops) {
      x.globalAlpha = Math.min(1, p.life * 3)
      text(p.text, p.x, p.y, p.size * (1 + Math.max(0, p.life - 0.65) * 2), p.color, '#4a1e06')
    }
    x.globalAlpha = 1
    if (!opts.bare) drawSurgeLabel(s)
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
    pops.length = 0
    tally.fort = tally.boss = tally.gold = tally.shown = 0
    shake = warn = streak = 0
    bounced.length = 0
  }

  resize()
  const glyphs = `${L.fire}${L.ice}${L.brass}×−+0123456789`
  return { glyphs, resize, rebake: () => { if (cw) rebake() }, handle, draw, reset, get coinsFlying() { return coins.length } }
}
export type Renderer = ReturnType<typeof createRenderer>
