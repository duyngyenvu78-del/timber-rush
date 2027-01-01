/**
 * 50 levels in ten areas of five, five areas to an act. Every area brings one new idea; every fifth level is a boss.
 */
import type { BossDef, GateDef, GateOp, LevelDef, SpawnerDef, SurgeDef, WallDef } from './types.ts'
import type { BouncePad, CrossWind, Mechanic, PopBarrier, SlidingBridge, SwapGate } from './mechanics.ts'

export const AREA_SIZE = 5
export const AREAS_PER_ACT = 5
export const ACT_SIZE = AREA_SIZE * AREAS_PER_ACT

const gate = (op: GateOp, n: number, x: number, y: number, w: number, amp = 0, speed = 1, phase = 0): GateDef =>
  ({ op, n, x, y, w, amp, speed, phase })
const wall = (type: WallDef['type'], x: number, y: number, w: number, hp?: number, amp = 0, speed = 1, phase = 0): WallDef =>
  ({ type, x, y, w, hp, amp, speed, phase })
const foe = (x: number, every: number, delay: number, count: number, kind: SpawnerDef['kind'] = 'enemy'): SpawnerDef =>
  ({ x, every, delay, count, kind })
/** A red gate that slides across the low ground: anything fired without looking runs into it. */
const red = (n: number, x = 210, y = 566, w = 116, amp = 130, speed = 0.9, phase = 0) => gate('sub', n, x, y, w, amp, speed, phase)
const pair = (every: number, count: number) => [foe(84, every, 3, count), foe(336, every, 4, count)]

/* Act 2's moving parts, with the timings every level of the area shares. */
const wind = (force: number, every: number, dir: -1 | 1): CrossWind => ({ type: 'crossWind', y: 405, h: 160, force, dir, first: 6, every, warn: 1.2, active: 3 })
const ledges = (every: number, active: number, ...pads: PopBarrier['pads']): PopBarrier => ({ type: 'popBarrier', pads, first: 5, every, warn: 1, active })
const ferry = (w: number, from: number, to: number, travel = 3, dwell = 1.5): SlidingBridge => ({ type: 'slidingBridge', y: 345, w, from, to, travel, dwell })
const shroom = (x: number, y: number, toX: number): BouncePad['pads'][number] => ({ x, y, r: 25, toX })
const shrooms = (...pads: BouncePad['pads']): BouncePad => ({ type: 'bouncePad', pads })
const swap = (every: number, pair: [number, number] = [0, 1]): SwapGate => ({ type: 'swapGate', pair, first: 6, every, warn: 1.2, active: 1.4 })

/** A level's layout. Its numbers (health, volleys, counter-attacks) all come from `curve` below. */
type Def = Pick<LevelDef, 'gears' | 'gates'> & { walls?: WallDef[]; spawners?: SpawnerDef[]; boss?: Omit<BossDef, 'hp' | 'every'>; mech?: Mechanic }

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

  /* ---------- 6 · the glass greenhouse: a side wind that shows itself first ---------- */
  { gears: 110, mech: wind(38, 9, 1),
    gates: [gate('mul', 3, 210, 480, 150, 70, 0.7), red(6)],
    spawners: pair(2.2, 4) },
  { gears: 120, mech: wind(42, 8.8, -1),
    gates: [gate('mul', 3, 128, 490, 130, 24), gate('add', 8, 308, 490, 120, 24), red(6, 210, 576, 112, 130, 0.9, 2)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 130, mech: wind(46, 8.5, 1),
    gates: [gate('charge', -2, 210, 485, 150, 60, 0.8), gate('fire', 1, 210, 395, 130, 100, 0.8), red(6, 210, 576, 112, 140, 1)],
    walls: [wall('pot', 85, 290, 80, 80), wall('pot', 335, 290, 80, 80)],
    spawners: [...pair(2.1, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 140, mech: wind(50, 8.2, -1),
    gates: [gate('mul', 2, 122, 495, 130, 20), gate('brass', 1, 304, 495, 130, 20), gate('mul', 2, 210, 405, 150, 100, 0.9), red(6, 210, 590, 110, 140, 1.1, 3)],
    walls: [wall('spike', 210, 280, 120, 90, 100, 0.8)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 450, mech: wind(48, 8.5, 1),
    gates: [gate('mul', 3, 112, 500, 150, 16), gate('mul', 3, 308, 500, 150, 16), gate('ice', 1, 210, 420, 130, 100, 0.7), red(6, 210, 576, 112, 140, 0.9, 1)],
    spawners: [foe(210, 3.2, 5, 3)],
    boss: { kind: 'mantis', kami: 7.5 } },

  /* ---------- 7 · the old library: shelves that pop up, lit before they move ---------- */
  { gears: 130, mech: ledges(6.6, 2, { x: 210, y: 335, w: 170 }),
    gates: [gate('mul', 3, 210, 485, 160, 70, 0.8), red(6)],
    spawners: pair(2.2, 4) },
  { gears: 140, mech: ledges(6.4, 2.1, { x: 140, y: 335, w: 120 }, { x: 298, y: 335, w: 100, off: 3.2 }),
    gates: [gate('mul', 3, 122, 490, 130, 24), gate('brass', 1, 310, 490, 120, 24), gate('add', 8, 210, 415, 120, 100, 0.9), red(6, 210, 576, 112, 130, 1, 2)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 150, mech: ledges(6.2, 2.2, { x: 210, y: 340, w: 150 }, { x: 135, y: 268, w: 110, off: 3 }),
    gates: [gate('charge', -2, 135, 495, 130, 30), gate('mul', 2, 302, 495, 130, 30), gate('fire', 1, 210, 410, 130, 90, 1), red(6, 210, 588, 112, 130, 0.9, 4)],
    spawners: [...pair(2.1, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 160, mech: ledges(6, 2.3, { x: 130, y: 335, w: 112 }, { x: 290, y: 335, w: 112, off: 3 }),
    gates: [gate('mul', 3, 112, 500, 150, 20), gate('sub', 6, 312, 500, 110, 20), gate('ice', 1, 210, 410, 150, 120, 0.8), red(6, 210, 588, 108, 140, 1)],
    walls: [wall('pot', 210, 262, 90, 90)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 500, mech: ledges(6.5, 2, { x: 210, y: 345, w: 140 }),
    gates: [gate('mul', 3, 112, 495, 150, 16), gate('mul', 3, 308, 495, 150, 16), gate('brass', 1, 210, 415, 130, 100, 0.8), red(6, 210, 576, 112, 140, 0.9, 1)],
    spawners: [foe(210, 3.2, 5, 3)],
    boss: { kind: 'termite', shield: true, web: 13 } },

  /* ---------- 8 · the lantern koi pond: a lily-pad bridge that ferries across ---------- */
  { gears: 140, mech: ferry(160, 120, 300),
    gates: [gate('mul', 3, 210, 490, 180, 70, 0.8), red(6)],
    spawners: pair(2.3, 4) },
  { gears: 150, mech: ferry(145, 110, 310),
    gates: [gate('mul', 3, 122, 495, 140, 20), gate('ice', 1, 308, 495, 120, 20), gate('add', 8, 210, 418, 120, 110, 0.9), red(6, 210, 578, 112, 130, 1, 2)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 160, mech: ferry(135, 100, 320, 3.2, 1.2),
    gates: [gate('charge', -2, 132, 500, 130, 30), gate('mul', 2, 302, 500, 130, 30), gate('fire', 1, 210, 420, 130, 90, 1), red(6, 210, 582, 112, 130, 0.9, 4)],
    walls: [wall('spike', 210, 270, 110, 70, 100, 0.7)],
    spawners: [...pair(2.1, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 170, mech: ferry(128, 100, 320, 3, 1.1),
    gates: [gate('mul', 3, 112, 500, 150, 20), gate('sub', 6, 312, 500, 110, 20), gate('brass', 1, 210, 420, 150, 120, 0.8), red(6, 210, 580, 108, 140, 1)],
    walls: [wall('pot', 85, 275, 80, 90), wall('pot', 335, 275, 80, 90)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 550, mech: ferry(190, 130, 290, 3.5, 1.5),
    gates: [gate('mul', 3, 112, 500, 150, 16), gate('mul', 3, 308, 500, 150, 16), gate('charge', 1, 210, 420, 130, 100, 0.9), red(6, 210, 580, 112, 140, 0.9, 1)],
    spawners: [foe(210, 3.3, 5, 3)],
    boss: { kind: 'koi', shield: true, kami: 8 } },

  /* ---------- 9 · the glowing mushroom wood: caps that fling soldiers across ---------- */
  { gears: 150, mech: shrooms(shroom(55, 560, 190), shroom(365, 560, 230)),
    gates: [gate('mul', 3, 210, 465, 160, 50, 0.8), red(6, 210, 600, 104)],
    spawners: pair(2.2, 4) },
  { gears: 160, mech: shrooms(shroom(210, 545, 320), shroom(60, 390, 190)),
    gates: [gate('mul', 3, 312, 465, 120, 20), gate('add', 8, 110, 465, 120, 20), gate('brass', 1, 210, 380, 130, 80, 0.9), red(6, 210, 608, 100, 140, 1, 2)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 170, mech: shrooms(shroom(120, 550, 80), shroom(300, 550, 340)),
    gates: [gate('mul', 3, 82, 470, 120, 20), gate('mul', 2, 338, 470, 120, 20), gate('fire', 1, 210, 400, 130, 110, 0.9), red(6, 210, 608, 100, 140, 0.9, 4)],
    walls: [wall('pot', 210, 290, 100, 100)],
    spawners: [...pair(2.1, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 180, mech: shrooms(shroom(52, 540, 190), shroom(210, 385, 90), shroom(368, 540, 230)),
    gates: [gate('charge', -2, 210, 470, 140, 80, 0.8), gate('ice', 1, 90, 320, 120, 20), gate('mul', 2, 325, 320, 120, 20), red(6, 210, 605, 104, 140, 1.1)],
    walls: [wall('spike', 210, 265, 110, 90, 110, 0.8)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 600, mech: shrooms(shroom(55, 555, 190), shroom(365, 555, 230)),
    gates: [gate('mul', 3, 112, 485, 150, 16), gate('mul', 3, 308, 485, 150, 16), gate('brass', 1, 210, 405, 130, 100, 0.8), red(6, 210, 605, 104, 140, 0.9, 1)],
    spawners: [foe(210, 3.3, 5, 3)],
    boss: { kind: 'spore', web: 13, kami: 8 } },

  /* ---------- 10 · the windmill tower: gates that trade places ---------- */
  { gears: 160, mech: swap(8),
    gates: [gate('mul', 3, 112, 480, 130), gate('add', 6, 308, 480, 130), red(6)],
    spawners: pair(2.2, 4) },
  { gears: 170, mech: swap(7.6),
    gates: [gate('mul', 3, 112, 490, 130), gate('ice', 1, 308, 490, 130), gate('add', 8, 210, 395, 120, 110, 0.9), red(6, 210, 578, 112, 130, 1, 2)],
    spawners: [...pair(2.2, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 180, mech: swap(7.2),
    gates: [gate('mul', 3, 112, 495, 128), gate('charge', -2, 308, 495, 128), gate('fire', 1, 210, 400, 130, 100, 1), red(6, 210, 582, 112, 130, 0.9, 4)],
    walls: [wall('heat', 105, 300, 170), wall('heat', 315, 300, 170, undefined, 0, 1, 1.7)],
    spawners: [...pair(2.1, 4), foe(210, 6, 7, 1, 'armored')] },
  { gears: 200, mech: swap(6.8),
    gates: [gate('mul', 3, 112, 500, 128), gate('add', 10, 308, 500, 120), gate('brass', 1, 210, 405, 150, 120, 0.8), red(6, 210, 590, 108, 140, 1)],
    walls: [wall('bar', 210, 300, 130, undefined, 110, 1.1)],
    spawners: [...pair(2, 4), foe(210, 6, 6, 1, 'armored')] },
  { gears: 800, mech: swap(7.5),
    gates: [gate('mul', 3, 112, 500, 130), gate('mul', 2, 308, 500, 130), gate('charge', 1, 210, 415, 130, 100, 0.9), red(6, 210, 590, 108, 140, 0.9, 1)],
    spawners: [foe(100, 3.4, 5, 3), foe(320, 3.4, 7, 3)],
    boss: { kind: 'miller', shield: true, web: 9, kami: 7.5 } },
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
  // Act 2 keeps Act 1's top sizes: cards grow only modestly past Lv.6, so its ramp lives in TUNE and the mechanics.
  const size = Math.min(zone, AREAS_PER_ACT)
  return {
    zone, stage, boss, size,
    /** Beetle speed and the seconds before the first volley: together they set how long idling survives. */
    march: id === 1 ? 0.55 : Math.min(0.8, 0.66 + 0.006 * id),
    delay: id === 1 ? 3 : id === 2 ? 2.8 : 2.4,
    count: [4, 5, 5, 6, 6][size - 1],
    every: 1.2 - 0.03 * (size - 1) - 0.02 * (stage - 1),
    tough: 1 + 0.2 * (size - 1) + climb,
    fortHp: (boss ? 0.45 : 1) * (900 + 450 * (size - 1) + 80 * (stage - 1)),
    bossHp: 220 + 80 * (zone - 1),
    bossEvery: 6.5 - 0.2 * (size - 1),
    /** The most one red gate eats before it has to chew. */
    red: id <= 3 ? 2 : id <= 7 ? 3 : id <= 17 ? 4 : id <= 22 ? 5 : 6,
  }
}

/** Counter-attacks arrive one idea at a time: none, one late reinforcement, waves, then armour. */
function surgeFor(id: number): SurgeDef | undefined {
  if (id === 1) return undefined
  if (id === 2) return { first: 1e9, every: 1e9, armored: 0, at: [0.3] }
  const { size, stage, boss } = curve(id)
  return { first: 9, every: boss ? 10 : 12 - 0.4 * (size - 1) - 0.2 * (stage - 1), armored: id < 5 ? 0 : size < 4 ? 1 : 2 }
}

/**
 * [pressure, length] per level: one layout's gates and walls help the player far more than another's, and these two
 * factors level that out so the curve above is what is actually felt. Written by `node scripts/tune.mjs`, then a few
 * levels nudged by hand to keep each area's opener a clear rest and the autopilot above its floor: re-running the
 * tuner on those (5, 6, 16, 30, 31, 33, 35, 41, 43, 45, 46, 49) loses the nudge.
 */
export const TUNE: [pressure: number, length: number][] = [
/* tune:start */
  [1.5, 1], [7.84, 0.654], [1.17, 1.682], [3.489, 0.783], [4.75, 1],
  [1.646, 1], [2.85, 0.578], [2.095, 0.35], [3.09, 1], [2.968, 0.665],
  [3.634, 0.35], [3.489, 0.35], [7.84, 0.35], [3.218, 0.35], [5.671, 0.35],
  [1.612, 0.35], [2.328, 1], [2.424, 1], [1.617, 0.689], [3.489, 0.664],
  [2.236, 0.367], [3.634, 1], [1.754, 1.117], [6.403, 1], [3.94, 1.256],
  [2.328, 0.575], [1.98, 0.5], [4.632, 1.571], [2.062, 0.5], [3.915, 0.547],
  [2.153, 0.561], [2.629, 0.5], [4.261, 1.274], [1.902, 0.5], [4.4, 0.643],
  [3.218, 0.5], [2.85, 0.5], [7.23, 0.956], [2.891, 0.701], [7.84, 0.908],
  [1.124, 2.526], [2.236, 1.705], [3.784, 2.197], [2.524, 0.853], [5.763, 0.596],
  [2.424, 2.029], [2.968, 0.577], [5.23, 1.119], [3.489, 1.226], [3.351, 1.25],
/* tune:end */
]

/** Level `id` built from its layout and the curve; `pressure` thickens the beetles' shells (never their number:
 * more beetles only feed the rage meter), `length` the targets. */
export function buildLevel(id: number, [pressure, length]: [number, number] = TUNE[id - 1]): LevelDef {
  const d = DEFS[id - 1]
  const { mech, ...layout } = d
  const c = curve(id)
  let k = 0
  const spawners = (d.spawners ?? []).map((s) => (s.kind === 'enemy' ? { ...s, count: c.count, every: c.every, delay: c.delay + (k++ * c.every) / 2 } : s))
  return {
    ...layout, id, area: c.zone, walls: d.walls ?? [], spawners, mechanics: mech && [mech],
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
export const actOf = (level: number) => Math.ceil(level / ACT_SIZE)
/** The area whose Spring Piece a win at this level awards (Act 1 only), or 0. */
export const springFor = (level: number) => (level % AREA_SIZE === 0 && level <= ACT_SIZE ? level / AREA_SIZE : 0)
/** The act seal a win at this level awards from Act 2 on: `n` is 1..5 within the act. */
export const sealFor = (level: number) =>
  level % AREA_SIZE === 0 && level > ACT_SIZE ? { act: actOf(level), n: (level - (actOf(level) - 1) * ACT_SIZE) / AREA_SIZE } : null
