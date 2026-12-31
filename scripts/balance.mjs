/**
 * Balance check (`npm run balance`): runs the real simulation with three kinds of player on each level.
 * AFK never fires; Careless sweeps about without looking; Smart is the autopilot in src/game/bot.ts.
 */
import { createState, step } from '../src/game/sim.ts'
import { botInput } from '../src/game/bot.ts'
import { CANNON_MAX, CANNON_MIN, W, H, STEP } from '../src/game/types.ts'

export const BALANCE_LEVELS = [1, 2, 3, 4, 5, 10, 15, 20, 25]
const RUNS = Number(process.env.RUNS) || 20
const LIMIT = 150

/** Small seeded generator, so every run of the table is the same. */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const PLAYERS = {
  afk: () => () => ({ x: W / 2, firing: false, summon: false }),
  /** Always firing, drifting to a new random spot every so often; calls the giant late. */
  careless: (seed) => {
    const r = rng(seed)
    let x = W / 2, until = 0, wait = 0
    return (s) => {
      if (s.time >= until) {
        x = CANNON_MIN + r() * (CANNON_MAX - CANNON_MIN)
        until = s.time + 0.5 + r() * 1.4
      }
      if (s.rage < 1) wait = 0
      else if (!wait) wait = s.time + 1 + r() * 4
      return { x, firing: true, summon: wait > 0 && s.time >= wait }
    }
  },
  /** The autopilot, with a human's small aim wobble so the runs differ. */
  smart: (seed) => {
    const r = rng(seed)
    let off = 0, until = 0
    return (s) => {
      if (s.time >= until) { off = (r() - 0.5) * 24; until = s.time + 0.4 }
      const i = botInput(s)
      return { ...i, x: i.x + off }
    }
  },
}

export function play(level, player, seed) {
  const s = createState(level)
  s.seed += seed * 7919
  const input = PLAYERS[player](seed * 31 + level)
  let deepest = 0, peak = 0, crowd = 0, steps = 0
  while (s.time < LIMIT && (s.phase === 'play' || s.phase === 'loot')) {
    step(s, input(s))
    s.events.length = 0
    if (s.phase === 'play') {
      steps++
      for (const u of s.units) if (u.team === 1) { crowd++; if (u.y > deepest) deepest = u.y }
    }
    if (s.units.length > peak) peak = s.units.length
  }
  return { won: s.phase === 'win', lost: s.phase === 'lose', time: s.phase === 'win' ? s.time - 6 : s.time, deepest, peak, crowd: crowd / Math.max(1, steps) }
}

export function measure(level, player, runs = RUNS) {
  const all = Array.from({ length: player === 'afk' ? 3 : runs }, (_, i) => play(level, player, i))
  const avg = (list, k) => (list.length ? list.reduce((a, r) => a + r[k], 0) / list.length : 0)
  const wins = all.filter((r) => r.won), losses = all.filter((r) => r.lost)
  return {
    win: wins.length / all.length, loss: losses.length / all.length,
    winTime: avg(wins, 'time'), loseTime: avg(losses, 'time'),
    /** Share of runs in which a beetle got past the middle of the field. */
    pushed: all.filter((r) => r.deepest > H / 2).length / all.length,
    deepest: avg(all, 'deepest'), crowd: avg(all, 'crowd'), peak: Math.max(...all.map((r) => r.peak)),
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pct = (v) => `${Math.round(v * 100)}%`.padStart(4)
  const sec = (v) => (v ? `${v.toFixed(0)}s` : '-').padStart(4)
  console.log(`runs per player: ${RUNS}   (win% · time · beetles past mid-field)`)
  console.log('level | AFK lose%  time | Careless win%  win/lose time | Smart win%  time  pushed  beetles on field | peak units')
  for (const level of BALANCE_LEVELS) {
    const a = measure(level, 'afk'), c = measure(level, 'careless'), m = measure(level, 'smart')
    console.log(`${String(level).padStart(5)} | ${pct(a.loss)}     ${sec(a.loseTime)} | ${pct(c.win)}           ${sec(c.winTime)} /${sec(c.loseTime)} | ` +
      `${pct(m.win)}     ${sec(m.winTime)}  ${pct(m.pushed)}         ${m.crowd.toFixed(0).padStart(3)}       | ${Math.max(a.peak, c.peak, m.peak)}`)
  }
}
