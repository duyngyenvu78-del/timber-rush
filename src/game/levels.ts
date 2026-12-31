import type { LevelDef } from './types.ts'

/** Area 1, the sunny carpenter's bench: each level teaches one new thing. */
export const LEVELS: LevelDef[] = [
  { // 1 · a wide ×2
    id: 1, fortHp: 520, gears: 20,
    gates: [{ op: 'mul', n: 2, x: 210, y: 440, w: 210 }],
    walls: [],
    spawners: [],
  },
  { // 2 · sliding ×3 / ×2 pair and spike walls
    id: 2, fortHp: 1200, gears: 30,
    gates: [
      { op: 'mul', n: 3, x: 128, y: 450, w: 104, amp: 48, speed: 0.9 },
      { op: 'mul', n: 2, x: 288, y: 450, w: 138, amp: 48, speed: 0.9 },
    ],
    walls: [
      { type: 'spike', x: 72, y: 318, w: 92, hp: 45 },
      { type: 'spike', x: 348, y: 318, w: 92, hp: 45 },
    ],
    spawners: [{ x: 210, every: 2.2, delay: 3, count: 3, kind: 'enemy' }],
  },
  { // 3 · good gate or bad gate, two enemy cannons
    id: 3, fortHp: 1300, gears: 40,
    gates: [
      { op: 'mul', n: 3, x: 118, y: 440, w: 150, amp: 12, speed: 1 },
      { op: 'sub', n: 4, x: 302, y: 440, w: 150, amp: 12, speed: 1 },
    ],
    walls: [],
    spawners: [
      { x: 96, every: 2, delay: 3, count: 4, kind: 'enemy' },
      { x: 324, every: 2, delay: 4, count: 4, kind: 'enemy' },
    ],
  },
  { // 4 · fire gate behind a moving bar
    id: 4, fortHp: 1400, gears: 50,
    gates: [
      { op: 'mul', n: 2, x: 210, y: 500, w: 190 },
      { op: 'fire', n: 1, x: 210, y: 398, w: 148, amp: 96, speed: 0.75 },
    ],
    walls: [{ type: 'bar', x: 210, y: 300, w: 128, amp: 132, speed: 1.15 }],
    spawners: [
      { x: 80, every: 2, delay: 3, count: 4, kind: 'enemy' },
      { x: 340, every: 2, delay: 4, count: 4, kind: 'enemy' },
    ],
  },
  { // 5 · mini boss Iron Pincer
    id: 5, fortHp: 600, gears: 80,
    gates: [
      { op: 'mul', n: 3, x: 130, y: 470, w: 128, amp: 40, speed: 0.8 },
      { op: 'add', n: 6, x: 314, y: 470, w: 112, amp: 20, speed: 0.8 },
    ],
    walls: [],
    spawners: [{ x: 210, every: 2.6, delay: 4, count: 4, kind: 'enemy' }],
    boss: { hp: 420, every: 5.5 },
  },
]

export const getLevel = (n: number) => LEVELS[Math.min(Math.max(Math.trunc(n) || 1, 1), LEVELS.length) - 1]
