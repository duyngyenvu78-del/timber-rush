/** Deterministic battle simulation. No DOM: the renderer and audio only read State and its events. */
import {
  CANNON_MAX, CANNON_MIN, CANNON_Y, ENEMY_RESERVE, FIRE_MULT, FORT_Y, H, LOOT_TIME, MAX_UNITS, RED_Y, STEP, W,
  type Boss, type EventType, type Gate, type Input, type LevelDef, type State, type Unit, type UnitKind,
} from './types.ts'
import { getLevel } from './levels.ts'

const FIRE_EVERY = 0.11
/** Chestnuts per volley. */
const VOLLEY = 2
const MUZZLE_Y = CANNON_Y - 44
const BOSS_Y = 262
const BOSS_R = 46
export const SCARAB_R = 24

const STATS: Record<UnitKind, { r: number; hp: number; speed: number }> = {
  soldier: { r: 9, hp: 1, speed: 98 },
  enemy: { r: 10, hp: 1, speed: 46 },
  armored: { r: 18, hp: 9, speed: 34 },
  scarab: { r: SCARAB_R, hp: 90, speed: 132 },
}

export function createState(def: LevelDef | number): State {
  const level = typeof def === 'number' ? getLevel(def) : def
  return {
    level, phase: 'play', time: 0, units: [],
    gates: level.gates.map((g, id) => ({ ...g, id, baseX: g.x, pulse: 0, charge: g.op === 'add' || g.op === 'sub' ? g.n : 0, cool: 0 })),
    walls: level.walls.map((w) => ({ ...w, baseX: w.x, hp: w.hp ?? Infinity, max: w.hp ?? Infinity })),
    spawners: level.spawners.map((s) => ({ ...s, t: s.delay, recoil: 0 })),
    boss: level.boss ? { x: W / 2, y: BOSS_Y, hp: level.boss.hp, max: level.boss.hp, t: 0, fireT: 3, hurt: 0 } : null,
    fortHp: level.fortHp, crack: 0,
    cannonX: W / 2, recoil: 0, firing: false, fireCool: 0,
    rage: 0, lootT: 0, coins: 0, shots: 0, nextId: 1, seed: 20260101 + level.id, events: [],
  }
}

/** ?loot=1: the fortress just fell with a small army on the field. */
export function createLootState(): State {
  const s = createState(1)
  for (let i = 0; i < 90; i++) spawn(s, 'soldier', 60 + random(s) * 300, 260 + random(s) * 340)
  s.fortHp = 0
  breakFort(s)
  return s
}

function random(s: State) {
  s.seed = (s.seed + 0x6d2b79f5) | 0
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed)
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const emit = (s: State, type: EventType, x: number, y: number, n?: number) => { s.events.push({ type, x, y, n }) }
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)

function addRage(s: State, v: number) {
  if (s.rage >= 1) return
  s.rage = Math.min(1, s.rage + v)
  if (s.rage >= 1) emit(s, 'rage', s.cannonX, CANNON_Y)
}

/**
 * Adds a unit, or, at the cap, folds its strength into one of the same side.
 * Returns the new unit, or null when it was merged.
 */
export function spawn(s: State, kind: UnitKind, x: number, y: number, from?: Unit, share = from?.hp): Unit | null {
  const team = kind === 'soldier' || kind === 'scarab' ? 0 : 1
  const st = STATS[kind]
  const hp = share ?? st.hp
  let mine = 0
  if (team === 0) for (const u of s.units) if (u.team === 0 && !u.dead) mine++
  const full = s.units.length >= MAX_UNITS || (team === 0 && mine >= MAX_UNITS - ENEMY_RESERVE)
  if (full && kind !== 'scarab') {
    const host = from ?? s.units.findLast((u) => u.team === team && u.kind !== 'scarab' && !u.dead)
    if (host) { host.hp += hp; return null }
  }
  if (s.units.length >= MAX_UNITS) {
    // The giant always gets a slot: retire one soldier and keep its strength.
    const i = s.units.findIndex((u) => u.kind !== 'scarab')
    s.units.splice(i, 1)
  }
  const unit: Unit = {
    id: s.nextId++, kind, team, x: clamp(x, st.r, W - st.r), y, vx: 0, r: st.r, hp,
    fire: from?.fire ?? false, age: from ? 1 : 0, passedGateIds: from ? from.passedGateIds.slice() : [], dead: false,
  }
  s.units.push(unit)
  return unit
}

/** A unit moved upward from prevY: apply every gate it just crossed, once each. */
export function passGates(s: State, u: Unit, prevY: number) {
  for (const g of s.gates) {
    if (!(prevY >= g.y && u.y < g.y) || Math.abs(u.x - g.x) > g.w / 2 || u.passedGateIds.includes(g.id)) continue
    u.passedGateIds.push(g.id)
    applyGate(s, g, u)
    if (u.dead) return
  }
}

function clones(s: State, g: Gate, u: Unit, count: number) {
  const share = u.hp // fixed up front: merging into the parent must not compound
  for (let i = 0; i < count; i++) {
    const side = (i % 2 ? -1 : 1) * (10 + Math.floor(i / 2) * 11)
    const c = spawn(s, 'soldier', u.x + side + (random(s) - 0.5) * 6, u.y - random(s) * 8, u, share)
    if (c) c.vx = side * 1.6
  }
  addRage(s, count * 0.0007)
  emit(s, 'gate', u.x, g.y, count)
}

function applyGate(s: State, g: Gate, u: Unit) {
  if (g.op === 'mul') {
    g.pulse = 1
    clones(s, g, u, g.n - 1)
  } else if (g.op === 'fire') {
    g.pulse = 1
    u.fire = true
    emit(s, 'gate', u.x, g.y, 0)
  } else if (g.charge > 0) {
    g.pulse = 1
    if (g.op === 'add') {
      clones(s, g, u, g.charge)
      g.charge = 0
    } else {
      g.charge--
      u.hp -= 1
      if (u.hp <= 0) u.dead = true
      emit(s, 'eat', u.x, g.y)
    }
    if (g.charge === 0) g.cool = g.op === 'add' ? 1.3 : 1.6
  }
}

export function summonScarab(s: State): boolean {
  if (s.phase !== 'play' || s.rage < 1) return false
  s.rage = 0
  spawn(s, 'scarab', s.cannonX, MUZZLE_Y - 10)
  emit(s, 'scarab', s.cannonX, MUZZLE_Y)
  return true
}

function breakFort(s: State) {
  s.phase = 'loot'
  s.lootT = LOOT_TIME
  s.fortHp = 0
  s.crack = 3
  for (const u of s.units) if (u.team === 1) { u.dead = true; emit(s, 'kill', u.x, u.y) }
  s.units = s.units.filter((u) => !u.dead)
  emit(s, 'break', W / 2, FORT_Y - 60)
}

function hitFort(s: State, dmg: number, x: number) {
  const before = s.fortHp
  s.fortHp = Math.max(0, s.fortHp - dmg)
  addRage(s, (before - s.fortHp) * 0.0006)
  emit(s, 'fort', x, FORT_Y)
  const stage = Math.min(3, Math.floor((1 - s.fortHp / s.level.fortHp) * 4))
  if (stage > s.crack) { s.crack = stage; emit(s, 'crack', x, FORT_Y - 40) }
  if (s.fortHp <= 0) breakFort(s)
}

function hitBoss(s: State, b: Boss, dmg: number) {
  b.hp = Math.max(0, b.hp - dmg)
  b.hurt = 1
  addRage(s, dmg * 0.0008)
  if (b.hp <= 0) {
    emit(s, 'bossDown', b.x, b.y)
    s.boss = null
  }
}

/* ---------- spatial grid: beetles only, rebuilt each step ---------- */
const CELL = 40
const COLS = Math.ceil(W / CELL)
const ROWS = Math.ceil(H / CELL)
const grid: Unit[][] = Array.from({ length: COLS * ROWS }, () => [])
const col = (x: number) => clamp((x / CELL) | 0, 0, COLS - 1)
const row = (y: number) => clamp((y / CELL) | 0, 0, ROWS - 1)

function fillGrid(s: State) {
  for (const c of grid) c.length = 0
  for (const u of s.units) if (u.team === 1 && !u.dead) grid[row(u.y) * COLS + col(u.x)].push(u)
}

function near(x: number, y: number, reach: number, fn: (e: Unit) => void) {
  for (let j = row(y - reach); j <= row(y + reach); j++) {
    for (let i = col(x - reach); i <= col(x + reach); i++) for (const e of grid[j * COLS + i]) if (!e.dead) fn(e)
  }
}

function hurt(s: State, u: Unit, dmg: number) {
  u.hp -= dmg
  if (u.hp > 0.001 || u.dead) return
  u.dead = true
  if (u.team === 1) addRage(s, u.kind === 'armored' ? 0.06 : 0.012)
  emit(s, 'kill', u.x, u.y, u.team)
}

function explode(s: State, x: number, y: number) {
  emit(s, 'boom', x, y)
  near(x, y, 30, (e) => { if (Math.hypot(e.x - x, e.y - y) < 30 + e.r) hurt(s, e, 1) })
}

function fight(s: State, u: Unit) {
  const scarab = u.kind === 'scarab'
  near(u.x, u.y, u.r + 20, (e) => {
    if (u.dead || e.dead) return
    const dx = e.x - u.x, dy = e.y - u.y, min = u.r + e.r
    if (dx * dx + dy * dy > min * min) return
    const mult = u.fire ? FIRE_MULT : 1
    if (scarab) {
      // The giant ploughs through: the whole pack around the contact goes flying.
      const blow = Math.min(u.hp, e.hp, 12)
      hurt(s, e, 12)
      u.hp -= blow * 0.5
      if (u.hp <= 0) u.dead = true
    } else {
      const give = u.hp * mult, take = e.hp
      const used = Math.min(u.hp, take / mult)
      hurt(s, e, give)
      u.hp -= used
      if (u.hp <= 0.001) u.dead = true
    }
    emit(s, 'clash', (u.x + e.x) / 2, (u.y + e.y) / 2)
    if (u.fire) explode(s, e.x, e.y)
  })
}

function moveSoldier(s: State, u: Unit) {
  const prevY = u.y
  const loot = s.phase === 'loot'
  let speed = STATS[u.kind].speed
  if (u.kind === 'soldier' && u.age < 0.18) speed = 250 // still flying out of the barrel
  if (loot) {
    // Everyone mobs the gold vault behind the broken gate, bouncing off it again and again.
    const tx = W / 2 + ((u.id * 47) % 190) - 95
    const ty = 128 + ((u.id * 29) % 60)
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy)
    if (d < 8) {
      u.y += 34 + (u.id % 5) * 7
      s.coins++
      emit(s, 'coin', u.x, ty)
    } else {
      u.x += (dx / d) * 250 * STEP
      u.y += (dy / d) * 250 * STEP
    }
    return
  }
  // Steer: lean into nearby beetles, then toward the target once past the gates.
  let pull = 0
  let best = 56 * 56
  if (u.y < RED_Y && (u.id + Math.floor(s.time * 30)) % 3 === 0) {
    near(u.x, u.y - 24, 48, (e) => {
      const d = (e.x - u.x) ** 2 + (e.y - u.y) ** 2
      if (e.y < u.y && d < best) { best = d; pull = Math.sign(e.x - u.x) * 55 }
    })
    if (pull) u.vx = pull
  }
  if (u.y < 350) {
    const tx = s.boss ? s.boss.x : W / 2 + ((u.id * 31) % 160) - 80
    u.vx += clamp(tx - u.x, -60, 60) * STEP * 4
  }
  u.vx *= 0.94
  u.x = clamp(u.x + u.vx * STEP, u.r, W - u.r)
  u.y -= speed * STEP
  if (u.kind === 'soldier') passGates(s, u, prevY)
  if (u.dead) return

  for (const w of s.walls) {
    if (w.hp <= 0 || Math.abs(u.x - w.x) > w.w / 2 + u.r * 0.5 || Math.abs(u.y - w.y) > 8 + u.r * 0.5) continue
    if (w.type === 'spike') {
      const bite = Math.min(u.hp, w.hp, u.kind === 'scarab' ? 45 : 6)
      w.hp -= bite
      u.hp -= u.kind === 'scarab' ? bite * 0.3 : bite
      if (u.hp <= 0) u.dead = true
      emit(s, 'wall', u.x, w.y)
    } else if (u.kind === 'soldier') {
      // Held under the bar and shoved toward the nearer end.
      u.y = w.y + 8 + u.r * 0.5
      u.x += (u.x < w.x ? -1 : 1) * 95 * STEP
    }
  }
  if (u.dead) return

  const b = s.boss
  if (b && Math.hypot(u.x - b.x, u.y - b.y) < BOSS_R + u.r) {
    const dmg = u.kind === 'scarab' ? 110 : u.hp * (u.fire ? FIRE_MULT : 1)
    u.dead = true
    emit(s, 'clash', u.x, u.y)
    if (u.fire) explode(s, u.x, u.y)
    hitBoss(s, b, dmg)
    return
  }
  if (u.y <= FORT_Y + u.r) {
    u.dead = true
    if (s.boss) return // the fortress stays sealed while Iron Pincer stands
    if (u.fire) explode(s, u.x, u.y)
    hitFort(s, u.kind === 'scarab' ? Math.max(40, s.level.fortHp * 0.18) : u.hp * (u.fire ? FIRE_MULT : 1), u.x)
  }
}

function moveEnemy(s: State, u: Unit) {
  u.vx += clamp(s.cannonX - u.x, -26, 26) * STEP * 2
  u.vx *= 0.97
  u.x = clamp(u.x + u.vx * STEP, u.r, W - u.r)
  const prevY = u.y
  u.y += STATS[u.kind].speed * STEP
  if (prevY < RED_Y - 80 && u.y >= RED_Y - 80) emit(s, 'near', u.x, u.y)
  if (u.y + u.r * 0.5 >= RED_Y && s.phase === 'play') {
    s.phase = 'lose'
    emit(s, 'lose', u.x, RED_Y)
  }
}

/** Keeps neighbours of one side from stacking into a single dot. */
function separate(s: State) {
  const sorted = s.units.slice().sort((a, b) => a.y - b.y)
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]
    for (let j = i + 1; j < sorted.length && j < i + 7; j++) {
      const b = sorted[j]
      if (b.y - a.y > 14) break
      if (a.team !== b.team || a.kind === 'scarab' || b.kind === 'scarab') continue
      const dx = b.x - a.x, min = (a.r + b.r) * 0.72
      if (Math.abs(dx) >= min) continue
      const push = (min - Math.abs(dx)) * 0.12 * (dx < 0 || (dx === 0 && a.id > b.id) ? -1 : 1)
      a.x = clamp(a.x - push, a.r, W - a.r)
      b.x = clamp(b.x + push, b.r, W - b.r)
    }
  }
}

function moveWorld(s: State) {
  for (const g of s.gates) {
    if (g.amp) g.x = g.baseX + Math.sin(s.time * (g.speed ?? 1) + (g.phase ?? 0)) * g.amp
    g.pulse = Math.max(0, g.pulse - STEP * 6)
    if (g.cool > 0 && (g.cool -= STEP) <= 0) g.charge = g.n
  }
  for (const w of s.walls) if (w.amp) w.x = w.baseX + Math.sin(s.time * (w.speed ?? 1)) * w.amp
}

function enemyFire(s: State) {
  for (const sp of s.spawners) {
    sp.recoil = Math.max(0, sp.recoil - STEP * 5)
    if ((sp.t -= STEP) > 0) continue
    sp.t += sp.every
    for (let i = 0; i < sp.count; i++) spawn(s, sp.kind, sp.x + (i - (sp.count - 1) / 2) * 22 + (random(s) - 0.5) * 14, FORT_Y + 14 + random(s) * 18)
    sp.recoil = 1
    emit(s, 'enemyShot', sp.x, FORT_Y)
  }
  const b = s.boss
  if (!b) return
  b.t += STEP
  b.hurt = Math.max(0, b.hurt - STEP * 5)
  b.x = W / 2 + Math.sin(b.t * 0.7) * 110
  if ((b.fireT -= STEP) <= 0) {
    b.fireT += s.level.boss!.every
    spawn(s, 'armored', b.x, b.y + BOSS_R)
    emit(s, 'bossShot', b.x, b.y + BOSS_R)
  }
}

/** Advance exactly one fixed step. */
export function step(s: State, input: Input) {
  if (s.phase === 'win' || s.phase === 'lose') return
  s.time += STEP
  moveWorld(s)

  const dx = clamp(input.x, CANNON_MIN, CANNON_MAX) - s.cannonX
  s.cannonX += clamp(dx, -900 * STEP, 900 * STEP)
  s.recoil = Math.max(0, s.recoil - STEP * 9)
  s.fireCool = Math.max(0, s.fireCool - STEP)
  // During loot the cannon celebrates on its own, so there is always a crowd.
  s.firing = input.firing || s.phase === 'loot'
  if (s.firing && s.fireCool <= 0) {
    s.fireCool = FIRE_EVERY
    s.recoil = 1
    s.shots++
    for (let i = 0; i < VOLLEY; i++) spawn(s, 'soldier', s.cannonX + (i - (VOLLEY - 1) / 2) * 13 + (random(s) - 0.5) * 8, MUZZLE_Y - random(s) * 6)
    emit(s, 'shot', s.cannonX, MUZZLE_Y)
  }
  if (input.scarab) summonScarab(s)
  if (s.phase === 'play') enemyFire(s)

  fillGrid(s)
  // Snapshot the length: clones born this step start moving next step.
  for (let i = 0, n = s.units.length; i < n; i++) {
    const u = s.units[i]
    if (!u || u.dead) continue
    u.age += STEP
    if (u.team === 0) {
      moveSoldier(s, u)
      if (!u.dead && s.phase === 'play') fight(s, u)
    } else {
      moveEnemy(s, u)
    }
  }
  separate(s)
  s.units = s.units.filter((u) => !u.dead)

  if (s.phase === 'loot') {
    s.lootT -= STEP
    if (s.lootT <= 0) {
      s.lootT = 0
      s.phase = 'win'
      emit(s, 'win', W / 2, H / 2)
    }
  }
}

export const reward = (s: State) => s.level.gears + Math.min(60, Math.floor(s.coins / 12))
