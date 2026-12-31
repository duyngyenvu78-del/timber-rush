/** 25 levels in five areas of five. Every area brings one new idea; every fifth level is a boss. */
import type { BossDef, GateDef, GateOp, LevelDef, SpawnerDef, SurgeDef, WallDef } from './types.ts'

export const AREA_SIZE = 5

const gate = (op: GateOp, n: number, x: number, y: number, w: number, amp = 0, speed = 1, phase = 0): GateDef =>
  ({ op, n, x, y, w, amp, speed, phase })
const wall = (type: WallDef['type'], x: number, y: number, w: number, hp?: number, amp = 0, speed = 1, phase = 0): WallDef =>
  ({ type, x, y, w, hp, amp, speed, phase })
const foe = (x: number, every: number, delay: number, count: number, kind: SpawnerDef['kind'] = 'enemy'): SpawnerDef =>
  ({ x, every, delay, count, kind })
/** A red gate that slides across the low ground: anything fired without looking runs into it. */
const red = (n: number, x = 210, y = 566, w = 116, amp = 130, speed = 0.9, phase = 0) => gate('sub', n, x, y, w, amp, speed, phase)
const pair = (every: number, count: number) => [foe(84, every, 3, count), foe(336, every, 4, count)]

/** A level's layout. Its numbers (health, volleys, counter-attacks) all come from `curve` below. */
type Def = Pick<LevelDef, 'gears' | 'gates'> & { walls?: WallDef[]; spawners?: SpawnerDef[]; boss?: Omit<BossDef, 'hp' | 'every'> }

const DEFS: Def[] = [
  /* ---------- 1 · the sunny carpenter's bench ---------- */
  { gears: 20, gates: [gate('mul', 2, 210, 440, 130, 100, 0.8)],
    spawners: [foe(210, 2, 1, 4)] },
  { gears: 30,
    gates: [gate('mul', 3, 128, 450, 104, 48, 0.9), gate('mul', 2, 288, 450, 138, 48, 0.9), red(4)],
    walls: [wall('spike', 72, 318, 92, 45), wall('spike', 348, 318, 92, 45)],
    spawners: [foe(210, 2.2, 3, 3)] },
  { gears: 40,
    gates: [gate('mul', 3, 118, 440, 150, 12), gate('sub', 4, 302, 440, 150, 12)],
    spawners: [foe(96, 2, 3, 4), foe(324, 2, 4, 4)] },
  { gears: 50,
    gates: [gate('mul', 2, 210, 500, 150, 60, 0.7), gate('fire', 1, 210, 398, 100, 130, 0.75), red(4, 210, 566, 116, 130, 1, 2)],
    walls: [wall('bar', 210, 300, 128, undefined, 132, 1.15)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 80,
    gates: [gate('mul', 3, 130, 470, 128, 40, 0.8), gate('add', 6, 314, 470, 112, 20, 0.8), red(4, 210, 566, 110, 140, 0.9, 1)],
    spawners: [foe(210, 2.6, 4, 4)],
    boss: { kind: 'pincer', shield: true } },

  /* ---------- 2 · the balcony flowerpot shelf: clay pots and the charge gate ---------- */
  { gears: 45,
    gates: [gate('charge', -2, 210, 470, 150, 60, 0.8), red(4)],
    walls: [wall('pot', 80, 340, 74, 60), wall('pot', 340, 340, 74, 60)],
    spawners: pair(2.4, 3) },
  { gears: 50,
    gates: [gate('charge', 1, 120, 480, 120, 20, 0.9), gate('mul', 2, 300, 480, 130, 20, 0.9), red(4, 210, 566, 116, 130, 1, 2)],
    walls: [wall('pot', 210, 350, 100, 90)],
    spawners: pair(2.2, 3) },
  { gears: 55,
    gates: [gate('ice', 1, 118, 500, 130), gate('brass', 1, 302, 500, 130), gate('mul', 2, 210, 390, 170, 100, 0.8), red(4, 210, 590, 116, 130, 0.8, 4)],
    walls: [wall('pot', 110, 300, 80, 70), wall('pot', 310, 300, 80, 70)],
    spawners: [...pair(2.2, 3), foe(210, 6, 6, 1, 'armored')] },
  { gears: 60,
    gates: [gate('mul', 3, 210, 490, 120, 130, 0.85), gate('charge', -2, 210, 380, 140, 90, 1.1, 2), red(6)],
    walls: [wall('pot', 70, 300, 80, 80), wall('pot', 210, 300, 80, 80), wall('pot', 350, 300, 80, 80)],
    spawners: [...pair(2.3, 4), foe(210, 7, 8, 1, 'armored')] },
  { gears: 120,
    gates: [gate('mul', 3, 118, 480, 130, 20, 0.8), gate('brass', 1, 312, 480, 120, 20, 0.8), red(4, 210, 566, 116, 130, 0.9, 1)],
    walls: [wall('pot', 210, 372, 70, 50)],
    spawners: [foe(210, 3, 5, 3)],
    boss: { kind: 'cactus', kami: 6.5 } },

  /* ---------- 3 · the garden gutter: narrow bridges over clear water ---------- */
  { gears: 60,
    gates: [gate('mul', 3, 210, 500, 190, 70, 0.8), red(4)],
    walls: [wall('bridge', 210, 360, 150, undefined, 90, 0.8)],
    spawners: pair(2.4, 3) },
  { gears: 65,
    gates: [gate('mul', 3, 120, 510, 150), gate('ice', 1, 305, 510, 120), gate('add', 8, 210, 420, 120, 110, 0.9), red(6, 210, 576, 112, 130, 1, 2)],
    walls: [wall('bridge', 210, 320, 120, undefined, 130, 0.9)],
    spawners: pair(2, 4) },
  { gears: 70,
    gates: [gate('charge', -2, 130, 505, 130, 30), gate('mul', 2, 300, 505, 130, 30), gate('fire', 1, 210, 415, 130, 90, 1), red(4, 210, 580, 116, 130, 0.9, 4)],
    walls: [wall('bridge', 210, 320, 130, undefined, 120, 1, 2), wall('spike', 210, 250, 110, 60, 120, 0.7)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 75,
    gates: [gate('mul', 3, 112, 500, 160, 20), gate('sub', 6, 308, 500, 120, 20), gate('brass', 1, 210, 405, 150, 120, 0.8), red(6, 210, 576, 112, 140, 1)],
    walls: [wall('bridge', 210, 310, 110, undefined, 140, 1.1)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 160,
    gates: [gate('mul', 3, 112, 515, 150, 10), gate('mul', 3, 308, 515, 150, 10), gate('ice', 1, 210, 440, 130, 100, 0.7), red(4, 210, 300, 120, 130, 0.9)],
    walls: [wall('spike', 210, 365, 130, 260, 110, 0.6), wall('bridge', 210, 585, 210, undefined, 60, 0.6)],
    spawners: [foe(210, 3.2, 5, 3)],
    boss: { kind: 'crab', shield: true, web: 8 } },

  /* ---------- 4 · the old brass forge: heat bars that breathe ---------- */
  { gears: 75,
    gates: [gate('mul', 3, 210, 490, 190, 90, 0.9), red(6)],
    walls: [wall('heat', 105, 350, 170), wall('heat', 315, 350, 170, undefined, 0, 1, 1.7)],
    spawners: pair(2.2, 4) },
  { gears: 80,
    gates: [gate('brass', 1, 120, 500, 130), gate('mul', 2, 300, 500, 130), gate('charge', 1, 210, 420, 130, 100, 0.9), red(4, 210, 576, 116, 130, 1, 2)],
    walls: [wall('heat', 210, 330, 230, undefined, 80, 0.7)],
    spawners: [...pair(2.2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 85,
    gates: [gate('mul', 3, 130, 505, 130, 40), gate('add', 10, 310, 505, 110, 30), gate('fire', 1, 210, 400, 130, 120, 1.1), red(6, 210, 576, 116, 130, 0.9, 4)],
    walls: [wall('heat', 100, 320, 160), wall('heat', 320, 320, 160, undefined, 0, 1, 1.7), wall('pot', 210, 270, 90, 90)],
    spawners: [...pair(2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 90,
    gates: [gate('mul', 2, 210, 530, 170, 100, 0.7), gate('brass', 1, 110, 430, 120, 20), gate('mul', 2, 310, 430, 120, 20), red(6, 210, 600, 100, 150, 1.1)],
    walls: [wall('heat', 210, 355, 200, undefined, 100, 0.9), wall('spike', 80, 275, 96, 70), wall('spike', 340, 275, 96, 70)],
    spawners: [...pair(2, 4), foe(150, 7, 6, 1, 'armored'), foe(270, 7, 9, 1, 'armored')] },
  { gears: 200,
    gates: [gate('mul', 3, 112, 490, 150, 16), gate('mul', 3, 308, 490, 150, 16), gate('brass', 1, 210, 405, 130, 90, 0.8), red(6, 210, 566, 112, 140, 0.9, 1)],
    walls: [wall('heat', 210, 350, 130, undefined, 140, 0.6)],
    spawners: [foe(210, 3.4, 5, 3)],
    boss: { kind: 'furnace', web: 9, kami: 7 } },

  /* ---------- 5 · the royal attic: everything at once ---------- */
  { gears: 90,
    gates: [gate('charge', -2, 120, 500, 130, 20), gate('mul', 3, 305, 500, 125, 20), gate('ice', 1, 210, 415, 140, 110, 0.9), red(6, 210, 576)],
    walls: [wall('spike', 210, 310, 120, 90, 120, 0.8)],
    spawners: [...pair(1.9, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 95,
    gates: [gate('mul', 3, 210, 510, 130, 110, 0.8), gate('fire', 1, 120, 420, 120, 30), gate('brass', 1, 300, 420, 120, 30), red(6, 210, 590, 110, 140, 1.1, 2)],
    walls: [wall('bar', 210, 320, 150, undefined, 120, 1.2), wall('pot', 70, 260, 80, 90), wall('pot', 350, 260, 80, 90)],
    spawners: [...pair(1.9, 4), foe(210, 5.5, 6, 1, 'armored')] },
  { gears: 100,
    gates: [gate('mul', 2, 115, 520, 130), gate('charge', 1, 305, 520, 130), gate('mul', 2, 210, 425, 150, 120, 1), gate('sub', 5, 210, 345, 90, 140, 1.3, 3), red(4, 210, 590, 110, 140, 1, 4)],
    walls: [wall('heat', 100, 280, 160), wall('heat', 320, 280, 160, undefined, 0, 1, 1.7)],
    spawners: [...pair(1.9, 4), foe(210, 5.5, 5, 1, 'armored')] },
  { gears: 110,
    gates: [gate('mul', 3, 118, 505, 126, 24), gate('add', 10, 308, 505, 112, 24), gate('fire', 1, 120, 410, 120, 40), gate('ice', 1, 300, 410, 120, 40), red(6, 210, 576, 150, 130, 0.9, 1)],
    walls: [wall('bridge', 210, 330, 130, undefined, 120, 1), wall('spike', 210, 265, 130, 100, 110, 0.9, 2)],
    spawners: [...pair(1.8, 4), foe(140, 6, 5, 1, 'armored'), foe(280, 6, 8, 1, 'armored')] },
  { gears: 400,
    gates: [gate('mul', 3, 108, 500, 128, 14), gate('mul', 3, 312, 500, 128, 14), gate('charge', 1, 210, 420, 120, 100, 0.9), gate('brass', 1, 210, 570, 100, 130, 0.6), red(6, 210, 345, 116, 140, 1)],
    spawners: [foe(100, 3.4, 5, 3), foe(320, 3.4, 7, 3)],
    boss: { kind: 'king', shield: true, web: 9, kami: 7.5 } },
]

/**
 * The sawtooth: each area opens on a breather, climbs a little every level and peaks at its boss.
 * Everything follows from (area, stage inside the area, level number).
 */
export function curve(id: number) {
  const zone = Math.ceil(id / AREA_SIZE)
  const stage = id - (zone - 1) * AREA_SIZE
  const boss = stage === AREA_SIZE
  const climb = 0.06 * (stage - 1) + (boss ? 0.1 : 0)
  return {
    zone, stage, boss,
    /** Beetle speed and the seconds before the first volley: together they set how long idling survives. */
    march: id === 1 ? 0.55 : Math.min(0.8, 0.66 + 0.006 * id),
    delay: id === 1 ? 3 : id === 2 ? 2.8 : 2.4,
    count: [4, 5, 5, 6, 6][zone - 1],
    every: 1.2 - 0.03 * (zone - 1) - 0.02 * (stage - 1),
    tough: 1 + 0.2 * (zone - 1) + climb,
    fortHp: (boss ? 0.45 : 1) * (900 + 450 * (zone - 1) + 80 * (stage - 1)),
    bossHp: 220 + 80 * (zone - 1),
    bossEvery: 6.5 - 0.2 * (zone - 1),
    /** The most one red gate eats before it has to chew. */
    red: id <= 3 ? 2 : id <= 7 ? 3 : id <= 17 ? 4 : id <= 22 ? 5 : 6,
  }
}

/** Counter-attacks arrive one idea at a time: none, one late reinforcement, waves, then armour. */
function surgeFor(id: number): SurgeDef | undefined {
  if (id === 1) return undefined
  if (id === 2) return { first: 1e9, every: 1e9, armored: 0, at: [0.3] }
  const { zone, stage, boss } = curve(id)
  return { first: 9, every: boss ? 10 : 12 - 0.4 * (zone - 1) - 0.2 * (stage - 1), armored: id < 5 ? 0 : zone < 4 ? 1 : 2 }
}

/**
 * [pressure, length] per level: one layout's gates and walls help the player far more than another's, and these two
 * factors level that out so the curve above is what is actually felt. Written by `node scripts/tune.mjs`.
 */
export const TUNE: [pressure: number, length: number][] = [
/* tune:start */
  [1.5, 1], [7.84, 0.654], [1.17, 1.682], [3.489, 0.783], [4.632, 1],
  [2.147, 1], [2.85, 0.578], [2.095, 0.35], [3.09, 1], [2.968, 0.665],
  [3.634, 0.35], [3.489, 0.35], [7.84, 0.35], [3.218, 0.35], [5.671, 0.35],
  [1.684, 0.35], [2.328, 1], [2.424, 1], [1.617, 0.689], [3.489, 0.664],
  [2.236, 0.367], [3.634, 1], [1.754, 1.117], [6.403, 1], [3.94, 1.256],
/* tune:end */
]

/** Level `id` built from its layout and the curve; `pressure` thickens the beetles' shells (never their number:
 * more beetles only feed the rage meter), `length` the targets. */
export function buildLevel(id: number, [pressure, length]: [number, number] = TUNE[id - 1]): LevelDef {
  const d = DEFS[id - 1]
  const c = curve(id)
  let k = 0
  const spawners = (d.spawners ?? []).map((s) => (s.kind === 'enemy' ? { ...s, count: c.count, every: c.every, delay: c.delay + (k++ * c.every) / 2 } : s))
  return {
    ...d, id, area: c.zone, walls: d.walls ?? [], spawners,
    gates: d.gates.map((g) => (g.op === 'sub' ? { ...g, n: c.red } : g)),
    boss: d.boss && { ...d.boss, hp: Math.round(c.bossHp * length), every: c.bossEvery },
    fortHp: Math.round(c.fortHp * length),
    tough: c.tough * pressure,
    march: c.march,
    surge: surgeFor(id),
  }
}

export const LEVELS: LevelDef[] = DEFS.map((_, i) => buildLevel(i + 1))

export const getLevel = (n: number) => LEVELS[Math.min(Math.max(Math.trunc(n) || 1, 1), LEVELS.length) - 1]
/** The area whose Spring Piece a win at this level awards, or 0. */
export const springFor = (level: number) => (level % AREA_SIZE === 0 ? level / AREA_SIZE : 0)
