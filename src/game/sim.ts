/** Deterministic battle simulation. No DOM: the renderer and audio only read State and its events. */
import {
  CANNON_MAX, CANNON_MIN, CANNON_Y, ENEMY_RESERVE, FIRE_MULT, FORT_Y, H, LOOT_TIME, MAX_ENEMIES, MAX_UNITS, RED_Y, STEP, W,
  isChamp, type Boss, type CannonKind, type ChampKind, type EnemyKind, type EventType, type Gate, type Input,
  type LevelDef, type SoldierKind, type State, type Unit, type UnitKind, type Wall,
} from './types.ts'
import { getLevel } from './levels.ts'
import { CANNONS, CHAMPS, COVER_DEPTH, COVER_W, SOLDIERS, cardMods } from './arsenal.ts'
import { bridgeX, find, gateAt, ledgeAt, mechanicWalls, windAt } from './mechanics.ts'

const MUZZLE_Y = CANNON_Y - 44
const BOSS_Y = 262
const BOSS_R = 46
/** Half the arc the rotating shield covers, in radians. */
export const SHIELD_HALF = 1.05
export const shieldAngle = (b: Boss) => b.t * 1.5
export const WARN_TIME = 1.2
export const SURGE_WARN = 1
/** A wave is this many ordinary volleys from every cannon at once. */
export const SURGE_SIZE = 1.8
const REINFORCE_AT = [0.65, 0.3]
/**
 * The surge budget, shared by waves, reinforcements, boss webs and boss charges: after one lands, no other
 * lands for at least this long.
 */
export const SURGE_GAP = 7.5
/** A boss holds its first special back this long. */
const BOSS_GRACE = 9
/** How far past its edge a helpful gate still catches a soldier. */
export const GATE_GRACE = 10
/** A red gate is this much narrower than it looks, on each side: brushing its edge costs nothing. */
export const RED_MERCY = 6
/** Scales every source of rage: the giant should answer about twice in a battle. */
const RAGE_GAIN = 1.25
/** A red gate is hungry again this soon after eating its fill. */
const SUB_REFILL = 0.9
const WEB_TIME = 4
const SLOW_TIME = 2.5
const SLOW = 0.45
export const CHARGE_MAX = 20
/** A charge gate's extra soldiers for each one passing, at its current value. */
export const chargeBonus = (v: number) => (v >= 12 ? 2 : v >= 5 ? 1 : 0)

const STATS: Record<UnitKind, { r: number; hp: number; speed: number }> = {
  soldier: { r: 9, hp: 1, speed: 98 },
  enemy: { r: 10, hp: 1, speed: 46 },
  armored: { r: 18, hp: 9, speed: 34 },
  bomber: { r: 13, hp: 3, speed: 112 },
  ...CHAMPS,
}

/** Heat bars are lit for part of every 3.4s cycle; `glowing` warns just before. */
export function heat(w: Wall, time: number) {
  const t = (time + (w.phase ?? 0)) % 3.4
  return { on: t >= 1.9, glowing: t >= 1.3 && t < 1.9 }
}

export interface Loadout {
  cannon?: CannonKind
  champ?: ChampKind
  soldier?: SoldierKind
  cannonLv?: number
  soldierLv?: number
  champLv?: number
  /** See State.ease. */
  ease?: number
}

export function createState(def: LevelDef | number, loadout: Loadout = {}): State {
  const { cannon = 'chestnut', champ = 'scarab', soldier = 'wood', cannonLv, soldierLv, champLv, ease = 0 } = loadout
  const level = typeof def === 'number' ? getLevel(def) : def
  return {
    level, phase: 'play', time: 0, units: [],
    gates: level.gates.map((g, id) => ({ ...g, id, baseX: g.x, pulse: 0, charge: g.op === 'add' || g.op === 'sub' || g.op === 'charge' ? g.n : 0, cool: 0 })),
    walls: [...level.walls, ...mechanicWalls(level.mechanics)].map((w) => ({ ...w, baseX: w.x, hp: w.hp ?? Infinity, max: w.hp ?? Infinity, dx: 0 })),
    spawners: level.spawners.map((s) => ({ ...s, t: s.delay, recoil: 0, stun: 0 })),
    boss: level.boss ? {
      ...level.boss, x: W / 2, y: BOSS_Y, max: level.boss.hp, t: 0, fireT: 3,
      webT: (level.boss.web ?? 0) * 0.8, kamiT: (level.boss.kami ?? 0) * 0.9, hurt: 0,
    } : null,
    cannon, champ, soldier, mods: cardMods(soldier, cannonLv, soldierLv, champLv), warnings: [], web: null, bombs: [],
    surgeT: level.surge?.first ?? 0, surgeGap: level.boss ? BOSS_GRACE : 0, incoming: null, surgeFx: 0, reinforced: 0,
    fortHp: level.fortHp, ease, crack: 0,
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
  s.rage = Math.min(1, s.rage + v * RAGE_GAIN * s.mods.rage)
  if (s.rage >= 1) emit(s, 'rage', s.cannonX, CANNON_Y)
}

/** The web covers whichever half a gate calls home. */
export const gateLocked = (s: State, g: Gate) => s.web !== null && (g.baseX < W / 2 ? -1 : 1) === s.web.side

/**
 * Adds a unit, or, at the cap, folds its strength into one of the same side.
 * Returns the new unit, or null when it was merged.
 */
export function spawn(s: State, kind: UnitKind, x: number, y: number, from?: Unit, share = from?.hp): Unit | null {
  const champ = isChamp(kind)
  const team = kind === 'soldier' || champ ? 0 : 1
  const st = STATS[kind]
  const hp = share ?? st.hp
  let mine = 0
  for (const u of s.units) if (u.team === team && !u.dead) mine++
  // Armoured beetles keep their own shape until the field itself is full.
  const full = s.units.length >= MAX_UNITS || (team === 0 ? mine >= MAX_UNITS - ENEMY_RESERVE : kind !== 'armored' && mine >= MAX_ENEMIES)
  if (full && !champ) {
    const host = from ?? s.units.findLast((u) => u.team === team && !isChamp(u.kind) && !u.dead)
    if (host) { host.hp += hp; return null }
  }
  if (s.units.length >= MAX_UNITS) {
    // The giant always gets a slot: retire one soldier and keep its strength.
    const i = s.units.findIndex((u) => !isChamp(u.kind))
    s.units.splice(i, 1)
  }
  const unit: Unit = {
    id: s.nextId++, kind, team, x: clamp(x, st.r, W - st.r), y, vx: 0, r: st.r, hp,
    fire: from?.fire ?? false, ice: from?.ice ?? false, brass: from?.brass ?? false, dented: from?.dented ?? false,
    cone: from?.cone ?? false, shot: false, shielded: false, slow: 0, bombs: 0, cool: 0, age: from ? 1 : 0, air: 0, passedGateIds: from ? from.passedGateIds.slice() : [], dead: false,
  }
  s.units.push(unit)
  return unit
}

/** A unit moved upward from prevY: apply every gate it just crossed, once each. */
export function passGates(s: State, u: Unit, prevY: number) {
  for (const g of s.gates) {
    if (!(prevY >= g.y && u.y < g.y) || Math.abs(u.x - g.x) > g.w / 2 + (g.op === 'sub' ? -RED_MERCY : GATE_GRACE) || u.passedGateIds.includes(g.id)) continue
    if (gateLocked(s, g)) continue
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
  } else if (g.op === 'fire' || g.op === 'ice' || g.op === 'brass') {
    g.pulse = 1
    u[g.op] = true
    emit(s, 'gate', u.x, g.y, 0)
  } else if (g.op === 'charge') {
    g.pulse = 0.6
    if (u.shot) {
      if (g.charge < CHARGE_MAX) g.charge++
      g.cool = 1.2 // decay waits while the gate is being fed
      emit(s, 'charge', u.x, g.y, g.charge)
    }
    if (g.charge <= 0) {
      u.dead = true
      emit(s, 'eat', u.x, g.y)
    } else if (chargeBonus(g.charge)) clones(s, g, u, chargeBonus(g.charge))
  } else if (g.charge > 0) {
    g.pulse = 1
    if (g.op === 'add') {
      clones(s, g, u, g.charge)
      g.charge = 0
    } else {
      g.charge--
      u.hp -= s.mods.unit // one soldier's worth, however well trained
      if (u.hp <= 0.001) u.dead = true
      emit(s, 'eat', u.x, g.y)
    }
    if (g.charge === 0) g.cool = g.op === 'add' ? 1.3 : SUB_REFILL
  }
}

export function summonChamp(s: State): boolean {
  if (s.phase !== 'play' || s.rage < 1) return false
  s.rage = 0
  const u = spawn(s, s.champ, s.cannonX, MUZZLE_Y - 10, undefined, CHAMPS[s.champ].hp * s.mods.champ)!
  if (s.champ === 'dragonfly') { u.bombs = s.mods.bombs; u.cool = 0 }
  emit(s, 'scarab', s.cannonX, MUZZLE_Y)
  return true
}

function breakFort(s: State) {
  s.phase = 'loot'
  s.lootT = LOOT_TIME
  s.fortHp = 0
  s.crack = 3
  s.warnings = []
  s.web = null
  s.bombs = []
  s.incoming = null
  s.surgeFx = 0
  for (const u of s.units) if (u.team === 1) { u.dead = true; emit(s, 'kill', u.x, u.y) }
  s.units = s.units.filter((u) => !u.dead)
  emit(s, 'break', W / 2, FORT_Y - 60)
}

/** A giant's own blows (`rage` false) never charge the call for the next one. */
function hitFort(s: State, dmg: number, x: number, rage = true) {
  const before = s.fortHp
  s.fortHp = Math.max(0, s.fortHp - dmg)
  // By share of the fortress, so a tougher one does not hand out giants faster.
  if (rage) addRage(s, ((before - s.fortHp) / s.level.fortHp) * 0.3)
  emit(s, 'fort', x, FORT_Y, before - s.fortHp)
  const stage = Math.min(3, Math.floor((1 - s.fortHp / s.level.fortHp) * 4))
  if (stage > s.crack) { s.crack = stage; emit(s, 'crack', x, FORT_Y - 40) }
  if (s.fortHp <= 0) breakFort(s)
}

function hitBoss(s: State, b: Boss, dmg: number, rage = true) {
  emit(s, 'bossHit', b.x, b.y - 30, Math.min(dmg, b.hp))
  b.hp = Math.max(0, b.hp - dmg)
  b.hurt = 1
  if (rage) addRage(s, dmg * 0.0008)
  if (b.hp <= 0) {
    emit(s, 'bossDown', b.x, b.y)
    s.boss = null
    s.warnings = []
    s.web = null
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
  if (u.team === 1) addRage(s, u.kind === 'armored' ? 0.035 : 0.0065)
  emit(s, 'kill', u.x, u.y, u.team)
}

function explode(s: State, x: number, y: number) {
  emit(s, 'boom', x, y)
  near(x, y, 30, (e) => { if (Math.hypot(e.x - x, e.y - y) < 30 + e.r) hurt(s, e, 1) })
}

/** One soldier or giant trades blows with the beetles touching it. */
function fight(s: State, u: Unit) {
  const scarab = u.kind === 'scarab', turtle = u.kind === 'turtle'
  const { reach, guard } = SOLDIERS[u.kind === 'soldier' && !u.cone ? s.soldier : 'wood']
  near(u.x, u.y, turtle ? COVER_W + 20 : u.r + 20 + reach, (e) => {
    if (u.dead || e.dead) return
    const dx = e.x - u.x, dy = e.y - u.y, min = u.r + e.r + reach
    // The turtle's opened shell is far wider than its body.
    if (turtle ? Math.abs(dx) > COVER_W + e.r || Math.abs(dy) > min : dx * dx + dy * dy > min * min) return
    const mult = u.fire ? FIRE_MULT : 1
    if (scarab) {
      // The giant ploughs through: the whole pack around the contact goes flying.
      const blow = Math.min(u.hp, e.hp, 12)
      hurt(s, e, 12)
      u.hp -= blow * 0.5
      if (u.hp <= 0) u.dead = true
    } else if (turtle) {
      u.hp -= Math.min(e.hp, 6)
      hurt(s, e, 6)
      if (u.hp <= 0) u.dead = true
    } else {
      const give = u.hp * mult, take = e.hp * guard
      hurt(s, e, give)
      if (u.ice) frost(e.x, e.y)
      if (u.shielded) { /* covered by the turtle */ }
      else if (u.brass && !u.dented) u.dented = true
      else {
        u.hp -= Math.min(u.hp, take / mult)
        if (u.hp <= 0.001) u.dead = true
      }
    }
    emit(s, 'clash', (u.x + e.x) / 2, (u.y + e.y) / 2)
    if (u.fire) explode(s, e.x, e.y)
  })
}

function frost(x: number, y: number) {
  near(x, y, 34, (e) => { e.slow = SLOW_TIME })
}

/** Flies over everything, hovers over a target and drops its bombs. */
function moveDragonfly(s: State, u: Unit) {
  const b = s.boss
  const post = s.spawners.length ? s.spawners[((s.mods.bombs - u.bombs) >> 1) % s.spawners.length].x : W / 2
  const tx = b ? b.x : post, ty = b ? b.y : FORT_Y + 8
  const dx = tx - u.x, dy = ty + 70 - u.y, d = Math.hypot(dx, dy)
  const go = Math.min(d, CHAMPS.dragonfly.speed * STEP)
  if (d > 0.01) { u.x += (dx / d) * go; u.y += (dy / d) * go }
  u.cool -= STEP
  if (u.y > ty + 130 || u.cool > 0) return
  u.cool = 0.55
  u.bombs--
  s.bombs.push({ x: u.x + (random(s) - 0.5) * 20, y: ty, t: 0.35 })
  // A second seed falls on whichever beetle is furthest down, so the line holds while it works up top.
  let lead: Unit | undefined
  for (const e of s.units) if (e.team === 1 && !e.dead && (!lead || e.y > lead.y)) lead = e
  if (lead) s.bombs.push({ x: lead.x, y: lead.y, t: 0.35 })
  if (u.bombs <= 0) {
    u.dead = true
    emit(s, 'kill', u.x, u.y, 0)
  }
}

function dropBombs(s: State) {
  // A bomb that fells the fortress clears the rest of the list under our feet.
  for (let i = s.bombs.length - 1; i >= 0 && i < s.bombs.length; i--) {
    const m = s.bombs[i]
    if ((m.t -= STEP) > 0) continue
    s.bombs.splice(i, 1)
    emit(s, 'bomb', m.x, m.y)
    // Enough to crack a plain beetle however thick this level makes its shell.
    const blast = Math.max(4, (s.level.tough ?? 1) * 1.2) * s.mods.champ
    near(m.x, m.y, 46, (e) => { if (Math.hypot(e.x - m.x, e.y - m.y) < 46 + e.r) hurt(s, e, blast) })
    for (const sp of s.spawners) if (m.y < FORT_Y + 40 && Math.abs(sp.x - m.x) < 40) sp.stun = 3
    if (s.boss) { if (Math.hypot(s.boss.x - m.x, s.boss.y - m.y) < BOSS_R + 24) hitBoss(s, s.boss, 14 * s.mods.champ, false) }
    else if (s.phase === 'play' && m.y < FORT_Y + 40) hitFort(s, s.level.fortHp * CHAMPS.dragonfly.fort * s.mods.champ, m.x, false)
  }
}

function moveSoldier(s: State, u: Unit, cover: Unit[]) {
  const prevY = u.y
  const loot = s.phase === 'loot'
  if (u.kind === 'dragonfly' && !loot) return moveDragonfly(s, u)
  let speed = STATS[u.kind].speed
  if (u.kind === 'soldier') {
    speed = u.cone ? CANNONS.ember.speed : SOLDIERS[s.soldier].speed
    u.shielded = cover.some((t) => u.y >= t.y - 6 && u.y - t.y < COVER_DEPTH && Math.abs(u.x - t.x) < COVER_W)
    if (u.shielded) speed = CHAMPS.turtle.speed // march in step behind the shell
    if (u.age < 0.18) speed = 250 // still flying out of the barrel
  }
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
  u.air = Math.max(0, u.air - STEP)
  if (!u.cone && !u.air) {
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
  }
  u.vx *= 0.94
  u.x = clamp(u.x + u.vx * STEP, u.r, W - u.r)
  u.y -= speed * STEP
  if (u.kind === 'soldier') {
    drift(s, u)
    passGates(s, u, prevY)
  }
  if (u.dead) return

  for (const w of s.walls) {
    if (w.hp <= 0) continue
    const over = Math.abs(u.x - w.x) <= w.w / 2 + u.r * 0.5
    if (w.type === 'ledge') {
      // A risen shelf turns soldiers aside, including any caught standing on it; giants step over.
      if (u.kind === 'soldier' && over && Math.abs(u.y - w.y) <= 8 + u.r * 0.5 && raised(s, w)) shove(u, w)
      continue
    }
    if (w.type === 'bridge') {
      ride(u, w)
      // Water: wait on the bank and shuffle along to the planks. Giants simply wade.
      if (u.kind === 'soldier' && Math.abs(u.x - w.x) > w.w / 2 && u.y < w.y + 18 && prevY >= w.y - 18) funnel(u, w, w.y + 18)
      continue
    }
    if (!over || Math.abs(u.y - w.y) > 8 + u.r * 0.5) continue
    if (w.type === 'spike') {
      const bite = Math.min(u.hp, w.hp, isChamp(u.kind) ? 45 : 6)
      w.hp -= bite
      if (u.kind === 'soldier' && u.brass && !u.dented) u.dented = true
      else u.hp -= isChamp(u.kind) ? bite * 0.3 : bite
      if (u.hp <= 0) u.dead = true
      emit(s, 'wall', u.x, w.y)
    } else if (w.type === 'heat') {
      if (u.kind !== 'soldier' || !heat(w, s.time).on || u.shielded) continue
      if (u.brass && !u.dented) { u.dented = true; u.y = w.y - 14 - u.r }
      else { u.dead = true; emit(s, 'burn', u.x, w.y) }
    } else if (w.type === 'pot') {
      // Soldiers chip the clay while being turned aside; a giant smashes straight through.
      const bite = isChamp(u.kind) ? w.hp : STEP * 1.5 * u.hp
      w.hp -= bite
      if (w.hp <= 0) emit(s, 'wall', u.x, w.y, 1)
      else if (u.kind === 'soldier') shove(u, w)
    } else if (u.kind === 'soldier') shove(u, w)
  }
  if (u.dead) return

  const b = s.boss
  if (b && Math.hypot(u.x - b.x, u.y - b.y) < BOSS_R + u.r) {
    const champ = isChamp(u.kind)
    u.dead = true
    if (!champ && b.shield && angleGap(Math.atan2(u.y - b.y, u.x - b.x), shieldAngle(b)) < SHIELD_HALF) {
      emit(s, 'blocked', u.x, u.y)
      return
    }
    emit(s, 'clash', u.x, u.y)
    if (u.fire) explode(s, u.x, u.y)
    hitBoss(s, b, champ ? 110 * s.mods.champ : u.hp * (u.fire ? FIRE_MULT : 1), !champ)
    return
  }
  if (u.y <= FORT_Y + u.r) {
    u.dead = true
    if (s.boss) return // the fortress stays sealed while its boss stands
    if (u.fire) explode(s, u.x, u.y)
    const share = isChamp(u.kind) ? CHAMPS[u.kind].fort : 0
    hitFort(s, share ? Math.max(40, s.level.fortHp * share) * s.mods.champ : u.hp * (u.fire ? FIRE_MULT : 1), u.x, !share)
  }
}

const angleGap = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export const raised = (s: State, w: Wall) => ledgeAt(find(s.level.mechanics, 'popBarrier')!, w.mech!, s.time).phase === 'active'

/** What the ground does to a marching soldier: the wind pushes, a mushroom flings. */
function drift(s: State, u: Unit) {
  const list = s.level.mechanics
  if (!list) return
  const wind = find(list, 'crossWind')
  if (wind && !u.cone && Math.abs(u.y - wind.y) < wind.h / 2) u.x = clamp(u.x + windAt(wind, s.time).push * STEP, u.r, W - u.r)
  find(list, 'bouncePad')?.pads.forEach((p, i) => {
    if (u.passedGateIds.includes(-1 - i) || Math.hypot(u.x - p.x, u.y - p.y) > p.r + u.r * 0.5) return
    u.passedGateIds.push(-1 - i)
    // Sideways speed dies by 6% a step, so this much carries it to toX.
    u.vx = clamp((p.toX - u.x) * 3.83, -620, 620)
    u.air = 0.45
    emit(s, 'bounce', p.x, p.y, i)
  })
}

/** Held under an obstacle and pushed toward its nearer end. */
function shove(u: Unit, w: Wall) {
  u.y = w.y + 8 + u.r * 0.5
  u.x += (u.x < w.x ? -1 : 1) * 95 * STEP
}

/** A sliding bridge carries whoever is on it, so nobody is left in the water. */
function ride(u: Unit, w: Wall) {
  if (w.dx && Math.abs(u.y - w.y) < 18 && Math.abs(u.x - (w.x - w.dx)) <= w.w / 2) u.x = clamp(u.x + w.dx, u.r, W - u.r)
}

/** Held on a river bank and pushed toward the bridge. */
function funnel(u: Unit, w: Wall, bank: number) {
  u.y = bank
  u.x += Math.sign(w.x - u.x) * 130 * STEP
}

function moveEnemy(s: State, u: Unit) {
  const frozen = u.slow > 0 ? 1 - SLOW : 1
  u.slow = Math.max(0, u.slow - STEP)
  if (u.kind !== 'bomber') u.vx += clamp(s.cannonX - u.x, -26, 26) * STEP * 2
  u.vx *= 0.97
  u.x = clamp(u.x + u.vx * STEP, u.r, W - u.r)
  const prevY = u.y
  u.y += STATS[u.kind].speed * (s.level.march ?? 1) * STEP * frozen
  for (const w of s.walls) {
    if (w.type !== 'bridge') continue
    ride(u, w)
    if (Math.abs(u.x - w.x) > w.w / 2 && u.y > w.y - 18 && prevY <= w.y + 18) funnel(u, w, w.y - 18)
  }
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
      if (a.team !== b.team || isChamp(a.kind) || isChamp(b.kind)) continue
      const dx = b.x - a.x, min = (a.r + b.r) * 0.72
      if (Math.abs(dx) >= min) continue
      const push = (min - Math.abs(dx)) * 0.12 * (dx < 0 || (dx === 0 && a.id > b.id) ? -1 : 1)
      a.x = clamp(a.x - push, a.r, W - a.r)
      b.x = clamp(b.x + push, b.r, W - b.r)
    }
  }
}

function moveWorld(s: State) {
  s.gates.forEach((g, i) => {
    const at = gateAt(s.level, i, s.time)
    g.x = at.x
    g.y = at.y
    g.baseX = at.base
    g.pulse = Math.max(0, g.pulse - STEP * 6)
    if (g.op === 'charge') {
      // Left alone, the number sags back to where it started.
      if (g.charge > g.n && (g.cool -= STEP) <= 0) { g.cool = 0.25; g.charge-- }
    } else if (g.cool > 0 && (g.cool -= STEP) <= 0) g.charge = g.n
  })
  const bridge = find(s.level.mechanics, 'slidingBridge')
  for (const w of s.walls) {
    if (w.amp) w.x = w.baseX + Math.sin(s.time * (w.speed ?? 1) + (w.phase ?? 0)) * w.amp
    else if (bridge && w.type === 'bridge' && w.mech !== undefined) {
      const x = bridgeX(bridge, s.time)
      w.dx = x - w.x
      w.x = x
    }
  }
  if (s.web && (s.web.t -= STEP) <= 0) s.web = null
}

function launch(s: State, kind: EnemyKind, x: number, y: number) {
  const tough = s.level.tough ?? 1
  // Armour and speed grow more slowly than a plain beetle's shell.
  const hp = kind === 'enemy' ? tough : STATS[kind].hp * (1 + (tough - 1) * 0.5)
  spawn(s, kind, x, y, undefined, hp)
}

/** A cluster fans out from its cannon in ranks of four. */
function volley(s: State, kind: EnemyKind, x: number, count: number) {
  for (let i = 0; i < count; i++) {
    const wide = Math.min(4, count - ((i / 4) | 0) * 4)
    launch(s, kind, x + ((i % 4) - (wide - 1) / 2) * 24 + (random(s) - 0.5) * 12, FORT_Y + 14 + ((i / 4) | 0) * 17 + random(s) * 10)
  }
}

/** Health of whatever the army is attacking right now, 0..1. */
export const targetHealth = (s: State) => (s.boss ? s.boss.hp / s.boss.max : s.fortHp / s.level.fortHp)

function counterAttack(s: State) {
  const def = s.level.surge
  if (!def) return
  s.surgeFx = Math.max(0, s.surgeFx - STEP)
  s.surgeT -= STEP
  const health = targetHealth(s)
  if (!s.incoming) {
    // Reinforcements answer each health mark once; a slain boss leaves the fortress its own set.
    const marks = def.at ?? REINFORCE_AT
    const boss = s.level.boss !== undefined && s.boss === null
    if (boss && s.reinforced < marks.length) s.reinforced = marks.length
    // Whatever falls due while the budget is spent waits its turn.
    if (s.surgeGap > 0) return
    if (s.reinforced < marks.length * (boss ? 2 : 1) && health <= marks[s.reinforced % marks.length]) {
      s.reinforced++
      s.incoming = { t: SURGE_WARN, kind: 'rush' }
    } else if (s.surgeT <= 0) {
      s.surgeT = def.every
      s.incoming = { t: SURGE_WARN, kind: 'wave' }
    } else return
    s.surgeGap = SURGE_WARN + SURGE_GAP
    emit(s, 'surge', W / 2, FORT_Y)
    return
  }
  if ((s.incoming.t -= STEP) > 0) return
  const { kind } = s.incoming
  s.incoming = null
  s.surgeFx = 1.4
  const lanes = s.spawners.map((sp) => sp.x)
  if (!lanes.length) lanes.push(W / 2)
  const size = Math.round(s.spawners.reduce((n, sp) => n + (sp.kind === 'enemy' ? sp.count : 0), 0) * SURGE_SIZE * (1 - s.ease))
  // Armour leads the way.
  for (let i = 0; i < def.armored; i++) launch(s, 'armored', W / 2 + (i - (def.armored - 1) / 2) * 120 + (random(s) - 0.5) * 40, FORT_Y + 58)
  if (kind === 'wave') lanes.forEach((x, i) => volley(s, 'enemy', x, Math.floor((size + i) / lanes.length)))
  else {
    // Reinforcements are fast: runners down every lane, and a smaller pack behind them.
    for (const x of lanes) volley(s, 'bomber', x, 2)
    lanes.forEach((x, i) => volley(s, 'enemy', x, Math.floor((size / 2 + i) / lanes.length)))
  }
  emit(s, 'wave', W / 2, FORT_Y)
}

function enemyFire(s: State) {
  for (const sp of s.spawners) {
    sp.recoil = Math.max(0, sp.recoil - STEP * 5)
    if (sp.stun > 0) { sp.stun -= STEP; continue }
    if ((sp.t -= STEP) > 0) continue
    sp.t += sp.every / (1 - s.ease)
    volley(s, sp.kind, sp.x, sp.count)
    sp.recoil = 1
    emit(s, 'enemyShot', sp.x, FORT_Y)
  }
  const b = s.boss
  if (b) bossAct(s, b)
}

function bossAct(s: State, b: Boss) {
  b.t += STEP
  b.hurt = Math.max(0, b.hurt - STEP * 5)
  b.x = W / 2 + Math.sin(b.t * 0.7) * 110
  if ((b.fireT -= STEP) <= 0) {
    b.fireT += b.every / (1 - s.ease)
    launch(s, 'armored', b.x, b.y + BOSS_R)
    emit(s, 'bossShot', b.x, b.y + BOSS_R)
  }
  const def = s.level.boss!
  if (def.web && (b.webT -= STEP) <= 0 && s.surgeGap <= 0) {
    b.webT = def.web
    s.surgeGap = WARN_TIME + SURGE_GAP
    const side = random(s) < 0.5 ? -1 : 1
    s.warnings.push({ type: 'web', side, x: W / 2 + side * W / 4, t: WARN_TIME })
    emit(s, 'warn', b.x, b.y)
  }
  if (def.kami && (b.kamiT -= STEP) <= 0 && s.surgeGap <= 0) {
    b.kamiT = def.kami
    s.surgeGap = WARN_TIME + SURGE_GAP
    // One lane aims at the cannon, one is anywhere else.
    const first = s.cannonX
    const second = ((first - CANNON_MIN + 100 + random(s) * 150) % (CANNON_MAX - CANNON_MIN)) + CANNON_MIN
    for (const x of [first, second]) s.warnings.push({ type: 'kami', side: x < W / 2 ? -1 : 1, x, t: WARN_TIME })
    emit(s, 'warn', b.x, b.y)
  }
  for (let i = s.warnings.length - 1; i >= 0; i--) {
    const w = s.warnings[i]
    if ((w.t -= STEP) > 0) continue
    s.warnings.splice(i, 1)
    if (w.type === 'web') {
      s.web = { side: w.side, t: WEB_TIME }
      emit(s, 'web', w.x, 470)
    } else {
      for (let k = 0; k < 2; k++) launch(s, 'bomber', w.x, b.y + 40 - k * 28)
      emit(s, 'bossShot', w.x, b.y + 40)
    }
  }
}

/** A defeat that was this close (boss or fortress health left) may be revived. */
export const NEAR_MISS = 0.4
export const nearMiss = (s: State) => (s.boss ? s.boss.hp / s.boss.max : s.fortHp / s.level.fortHp) <= NEAR_MISS

/** revive_knockback: every beetle is thrown back to the fortress and the guns hold their fire for a moment. */
export function revive(s: State): boolean {
  if (s.phase !== 'lose') return false
  s.phase = 'play'
  for (const u of s.units) {
    if (u.team !== 1) continue
    u.y = FORT_Y + 16 + (u.id % 5) * 9
    u.vx = 0
  }
  s.warnings = []
  s.web = null
  for (const sp of s.spawners) sp.t = Math.max(sp.t, 2.5)
  if (s.boss) { s.boss.fireT += 2.5; s.boss.kamiT += 2.5; s.boss.webT += 2.5 }
  s.incoming = null
  s.surgeGap = Math.max(s.surgeGap, 5)
  s.surgeT = Math.max(s.surgeT, 5)
  emit(s, 'bomb', W / 2, RED_Y - 60)
  return true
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
    const gun = CANNONS[s.cannon]
    s.fireCool = gun.every * s.mods.every
    s.recoil = 1
    s.shots++
    for (const lane of gun.lanes) {
      const u = spawn(s, 'soldier', s.cannonX + lane + (random(s) - 0.5) * 8, MUZZLE_Y - random(s) * 6, undefined, gun.hp * s.mods.unit)
      if (!u) continue
      u.shot = true
      if (SOLDIERS[s.soldier].brass && !gun.cone) u.brass = true
      if (gun.cone) u.cone = u.fire = true
    }
    emit(s, 'shot', s.cannonX, MUZZLE_Y)
  }
  if (input.summon) summonChamp(s)
  if (s.phase === 'play') {
    s.surgeGap = Math.max(0, s.surgeGap - STEP)
    enemyFire(s)
    counterAttack(s)
  }

  fillGrid(s)
  const cover = s.units.filter((u) => u.kind === 'turtle')
  // Snapshot the length: clones born this step start moving next step.
  for (let i = 0, n = s.units.length; i < n; i++) {
    const u = s.units[i]
    if (!u || u.dead) continue
    u.age += STEP
    if (u.team === 0) {
      moveSoldier(s, u, cover)
      if (!u.dead && u.kind !== 'dragonfly' && s.phase === 'play') fight(s, u)
    } else {
      moveEnemy(s, u)
    }
  }
  dropBombs(s)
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
