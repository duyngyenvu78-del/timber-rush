/** 25 levels in five areas of five. Every area brings one new idea; every fifth level is a boss. */
import type { GateDef, GateOp, LevelDef, SpawnerDef, SurgeDef, WallDef } from './types.ts'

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

type Def = Omit<LevelDef, 'id' | 'area' | 'walls' | 'spawners'> & { walls?: WallDef[]; spawners?: SpawnerDef[] }

const DEFS: Def[] = [
  /* ---------- 1 · the sunny carpenter's bench ---------- */
  { fortHp: 520, gears: 20, gates: [gate('mul', 2, 210, 440, 130, 100, 0.8)],
    spawners: [foe(210, 2, 1, 4)] },
  { fortHp: 1200, gears: 30,
    gates: [gate('mul', 3, 128, 450, 104, 48, 0.9), gate('mul', 2, 288, 450, 138, 48, 0.9), red(4)],
    walls: [wall('spike', 72, 318, 92, 45), wall('spike', 348, 318, 92, 45)],
    spawners: [foe(210, 2.2, 3, 3)] },
  { fortHp: 1300, gears: 40,
    gates: [gate('mul', 3, 118, 440, 150, 12), gate('sub', 4, 302, 440, 150, 12)],
    spawners: [foe(96, 2, 3, 4), foe(324, 2, 4, 4)] },
  { fortHp: 1400, gears: 50,
    gates: [gate('mul', 2, 210, 500, 150, 60, 0.7), gate('fire', 1, 210, 398, 100, 130, 0.75), red(4, 210, 566, 116, 130, 1, 2)],
    walls: [wall('bar', 210, 300, 128, undefined, 132, 1.15)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { fortHp: 600, gears: 80,
    gates: [gate('mul', 3, 130, 470, 128, 40, 0.8), gate('add', 6, 314, 470, 112, 20, 0.8), red(4, 210, 566, 110, 140, 0.9, 1)],
    spawners: [foe(210, 2.6, 4, 4)],
    boss: { kind: 'pincer', hp: 420, every: 5.5, shield: true } },

  /* ---------- 2 · the balcony flowerpot shelf: clay pots and the charge gate ---------- */
  { fortHp: 1300, gears: 45,
    gates: [gate('charge', -2, 210, 470, 150, 60, 0.8), red(4)],
    walls: [wall('pot', 80, 340, 74, 60), wall('pot', 340, 340, 74, 60)],
    spawners: pair(2.4, 3) },
  { fortHp: 1600, gears: 50,
    gates: [gate('charge', 1, 120, 480, 120, 20, 0.9), gate('mul', 2, 300, 480, 130, 20, 0.9), red(4, 210, 566, 116, 130, 1, 2)],
    walls: [wall('pot', 210, 350, 100, 90)],
    spawners: pair(2.2, 3) },
  { fortHp: 1700, gears: 55,
    gates: [gate('ice', 1, 118, 500, 130), gate('brass', 1, 302, 500, 130), gate('mul', 2, 210, 390, 170, 100, 0.8), red(4, 210, 590, 116, 130, 0.8, 4)],
    walls: [wall('pot', 110, 300, 80, 70), wall('pot', 310, 300, 80, 70)],
    spawners: [...pair(2.2, 3), foe(210, 6, 6, 1, 'armored')] },
  { fortHp: 1800, gears: 60,
    gates: [gate('mul', 3, 210, 490, 120, 130, 0.85), gate('charge', -2, 210, 380, 140, 90, 1.1, 2), red(6)],
    walls: [wall('pot', 70, 300, 80, 80), wall('pot', 210, 300, 80, 80), wall('pot', 350, 300, 80, 80)],
    spawners: [...pair(2.3, 4), foe(210, 7, 8, 1, 'armored')] },
  { fortHp: 700, gears: 120,
    gates: [gate('mul', 3, 118, 480, 130, 20, 0.8), gate('brass', 1, 312, 480, 120, 20, 0.8), red(4, 210, 566, 116, 130, 0.9, 1)],
    walls: [wall('pot', 210, 372, 70, 50)],
    spawners: [foe(210, 3, 5, 3)],
    boss: { kind: 'cactus', hp: 160, every: 6, kami: 6.5 } },

  /* ---------- 3 · the garden gutter: narrow bridges over clear water ---------- */
  { fortHp: 1700, gears: 60,
    gates: [gate('mul', 3, 210, 500, 150, 70, 0.8), red(4)],
    walls: [wall('bridge', 210, 360, 150, undefined, 90, 0.8)],
    spawners: pair(2.4, 3) },
  { fortHp: 1900, gears: 65,
    gates: [gate('mul', 2, 120, 510, 130), gate('ice', 1, 305, 510, 120), gate('add', 8, 210, 420, 120, 110, 0.9), red(6, 210, 576, 112, 130, 1, 2)],
    walls: [wall('bridge', 210, 320, 120, undefined, 130, 0.9)],
    spawners: pair(2, 4) },
  { fortHp: 2000, gears: 70,
    gates: [gate('charge', -2, 130, 505, 130, 30), gate('mul', 2, 300, 505, 130, 30), gate('fire', 1, 210, 415, 130, 90, 1), red(4, 210, 580, 116, 130, 0.9, 4)],
    walls: [wall('bridge', 210, 320, 130, undefined, 120, 1, 2), wall('spike', 210, 250, 110, 60, 120, 0.7)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { fortHp: 2200, gears: 75,
    gates: [gate('mul', 3, 112, 500, 120, 20), gate('sub', 6, 308, 500, 120, 20), gate('brass', 1, 210, 405, 130, 120, 0.8), red(6, 210, 576, 112, 140, 1)],
    walls: [wall('bridge', 210, 310, 110, undefined, 140, 1.1)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { fortHp: 800, gears: 160,
    gates: [gate('mul', 3, 112, 515, 125, 10), gate('mul', 3, 308, 515, 125, 10), gate('ice', 1, 210, 440, 130, 100, 0.7), red(4, 210, 300, 120, 130, 0.9)],
    walls: [wall('spike', 210, 365, 130, 260, 110, 0.6), wall('bridge', 210, 585, 210, undefined, 60, 0.6)],
    spawners: [foe(210, 3.2, 5, 3)],
    boss: { kind: 'crab', hp: 200, every: 6, shield: true, web: 8 } },

  /* ---------- 4 · the old brass forge: heat bars that breathe ---------- */
  { fortHp: 2000, gears: 75,
    gates: [gate('mul', 3, 210, 490, 150, 90, 0.9), red(6)],
    walls: [wall('heat', 105, 350, 170), wall('heat', 315, 350, 170, undefined, 0, 1, 1.7)],
    spawners: pair(2.2, 4) },
  { fortHp: 2200, gears: 80,
    gates: [gate('brass', 1, 120, 500, 130), gate('mul', 2, 300, 500, 130), gate('charge', 1, 210, 420, 130, 100, 0.9), red(4, 210, 576, 116, 130, 1, 2)],
    walls: [wall('heat', 210, 330, 230, undefined, 80, 0.7)],
    spawners: [...pair(2.2, 4), foe(210, 6, 6, 1, 'armored')] },
  { fortHp: 2400, gears: 85,
    gates: [gate('mul', 3, 130, 505, 130, 40), gate('add', 10, 310, 505, 110, 30), gate('fire', 1, 210, 400, 130, 120, 1.1), red(6, 210, 576, 116, 130, 0.9, 4)],
    walls: [wall('heat', 100, 320, 160), wall('heat', 320, 320, 160, undefined, 0, 1, 1.7), wall('pot', 210, 270, 90, 90)],
    spawners: [...pair(2, 4), foe(210, 6, 7, 1, 'armored')] },
  { fortHp: 2600, gears: 90,
    gates: [gate('mul', 2, 210, 530, 170, 100, 0.7), gate('brass', 1, 110, 430, 120, 20), gate('mul', 2, 310, 430, 120, 20), red(6, 210, 600, 100, 150, 1.1)],
    walls: [wall('heat', 210, 355, 200, undefined, 100, 0.9), wall('spike', 80, 275, 96, 70), wall('spike', 340, 275, 96, 70)],
    spawners: [...pair(2, 4), foe(150, 7, 6, 1, 'armored'), foe(270, 7, 9, 1, 'armored')] },
  { fortHp: 900, gears: 200,
    gates: [gate('mul', 3, 112, 490, 128, 16), gate('mul', 3, 308, 490, 128, 16), gate('brass', 1, 210, 405, 130, 90, 0.8), red(6, 210, 566, 112, 140, 0.9, 1)],
    walls: [wall('heat', 210, 350, 130, undefined, 140, 0.6)],
    spawners: [foe(210, 3.4, 5, 3)],
    boss: { kind: 'furnace', hp: 360, every: 5.5, web: 9, kami: 7 } },

  /* ---------- 5 · the royal attic: everything at once ---------- */
  { fortHp: 2400, gears: 90,
    gates: [gate('charge', -2, 120, 500, 130, 20), gate('mul', 3, 305, 500, 125, 20), gate('ice', 1, 210, 415, 140, 110, 0.9), red(6, 210, 576)],
    walls: [wall('spike', 210, 310, 120, 90, 120, 0.8)],
    spawners: [...pair(1.9, 4), foe(210, 6, 6, 1, 'armored')] },
  { fortHp: 2600, gears: 95,
    gates: [gate('mul', 3, 210, 510, 130, 110, 0.8), gate('fire', 1, 120, 420, 120, 30), gate('brass', 1, 300, 420, 120, 30), red(6, 210, 590, 110, 140, 1.1, 2)],
    walls: [wall('bar', 210, 320, 150, undefined, 120, 1.2), wall('pot', 70, 260, 80, 90), wall('pot', 350, 260, 80, 90)],
    spawners: [...pair(1.9, 4), foe(210, 5.5, 6, 1, 'armored')] },
  { fortHp: 2800, gears: 100,
    gates: [gate('mul', 2, 115, 520, 130), gate('charge', 1, 305, 520, 130), gate('mul', 2, 210, 425, 150, 120, 1), gate('sub', 5, 210, 345, 90, 140, 1.3, 3), red(4, 210, 590, 110, 140, 1, 4)],
    walls: [wall('heat', 100, 280, 160), wall('heat', 320, 280, 160, undefined, 0, 1, 1.7)],
    spawners: [...pair(1.9, 4), foe(210, 5.5, 5, 1, 'armored')] },
  { fortHp: 3000, gears: 110,
    gates: [gate('mul', 3, 118, 505, 126, 24), gate('add', 10, 308, 505, 112, 24), gate('fire', 1, 120, 410, 120, 40), gate('ice', 1, 300, 410, 120, 40), red(6, 210, 576, 150, 130, 0.9, 1)],
    walls: [wall('bridge', 210, 330, 130, undefined, 120, 1), wall('spike', 210, 265, 130, 100, 110, 0.9, 2)],
    spawners: [...pair(1.8, 4), foe(140, 6, 5, 1, 'armored'), foe(280, 6, 8, 1, 'armored')] },
  { fortHp: 1000, gears: 400,
    gates: [gate('mul', 3, 108, 500, 128, 14), gate('mul', 3, 312, 500, 128, 14), gate('charge', 1, 210, 420, 120, 100, 0.9), gate('brass', 1, 210, 570, 100, 130, 0.6), red(6, 210, 345, 116, 140, 1)],
    spawners: [foe(100, 3.4, 5, 3), foe(320, 3.4, 7, 3)],
    boss: { kind: 'king', hp: 650, every: 5.5, shield: true, web: 9, kami: 7.5 } },
]

/** [beetles per volley, seconds between volleys, beetle health, fortress health]. Tuned with `npm run balance`. */
export type Pressure = [count: number, every: number, tough: number, fortHp: number]

const PRESSURE: Pressure[] = [
  [5, 1, 1.4, 900], [6, 0.8, 2.5, 1200], [5, 1.1, 1.5, 1200], [6, 0.6, 1.9, 1850], [7, 0.95, 1.9, 600],
  [5, 0.79, 2.4, 1900], [5, 0.7, 1.32, 2400], [5, 0.75, 1.3, 2200], [6, 0.76, 1.6, 2400], [8, 1.73, 2.1, 900],
  [6, 1.15, 2.2, 2700], [8, 1.08, 1.6, 2800], [10, 0.95, 4.2, 3000], [7, 0.81, 1.6, 3100], [9, 0.63, 2.4, 500],
  [6, 1.03, 1.4, 3400], [6, 0.94, 2.4, 3600], [6, 0.6, 1.5, 3700], [6, 0.88, 2, 3900], [10, 0.86, 1.7, 1500],
  [6, 0.97, 2.16, 4200], [6, 0.62, 2.9, 4300], [6, 1.1, 1.8, 4500], [9, 0.85, 4.2, 4600], [7, 1.24, 2.6, 1800],
]

/**
 * The opening levels ease the player in: beetles march slower, the first volley comes later and the
 * counter-attacks arrive one idea at a time. `surge: null` means none at all; left out, the usual ones.
 */
const OPENING: { march: number; delay?: number; surge?: SurgeDef | null }[] = [
  { march: 0.55, delay: 3, surge: null },
  { march: 0.75, delay: 2, surge: { first: 12, every: 11, armored: 0, marks: 1 } },
  { march: 0.8, delay: 2, surge: { first: 12, every: 11, armored: 1 } },
  { march: 0.9 },
  { march: 0.9 },
]

/** A level with its plain cannons re-timed, and counter-attacks that quicken as the levels climb. */
export function withPressure(level: LevelDef, [count, every, tough, fortHp]: Pressure): LevelDef {
  const opening = OPENING[level.id - 1]
  let k = 0
  const spawners = level.spawners.map((s) => (s.kind === 'enemy' ? { ...s, count, every, delay: (opening?.delay ?? 1) + (k++ * every) / 2 } : s))
  const surge = {
    first: 7,
    every: level.boss ? 8 : Math.max(8.5, 11 - (level.id - 1) * 0.12),
    armored: level.id >= 8 ? 2 : 1,
  }
  if (!opening) return { ...level, fortHp, tough, spawners, surge }
  return { ...level, fortHp, tough, spawners, march: opening.march, surge: opening.surge === undefined ? surge : (opening.surge ?? undefined) }
}

export const LEVELS: LevelDef[] = DEFS.map((d, i) => {
  const level = { ...d, id: i + 1, area: Math.floor(i / AREA_SIZE) + 1, walls: d.walls ?? [], spawners: d.spawners ?? [] }
  return PRESSURE[i] ? withPressure(level, PRESSURE[i]) : level
})

export const getLevel = (n: number) => LEVELS[Math.min(Math.max(Math.trunc(n) || 1, 1), LEVELS.length) - 1]
/** The area whose Spring Piece a win at this level awards, or 0. */
export const springFor = (level: number) => (level % AREA_SIZE === 0 ? level / AREA_SIZE : 0)
