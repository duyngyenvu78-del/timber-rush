/**
 * The five Act 2 mechanics, declared as data on a level. Everything here is a pure function of the battle clock, so
 * the simulation, the autopilot, the renderer and `npm run validate:levels` all read the same positions.
 */
import type { GateDef, WallDef } from './types.ts'

/** A repeating beat: quiet, then `warn` seconds of telegraph, then `active` seconds, then quiet until `every`. */
export interface Rhythm { first: number; every: number; warn: number; active: number }

/** A gentle side wind over a band of the field; it changes sides every time. */
export interface CrossWind extends Rhythm { type: 'crossWind'; y: number; h: number; /** Sideways px/s. */ force: number; dir: -1 | 1 }
/** Book ledges that rise and sink. `off` shifts one ledge against the others, in seconds. */
export interface PopBarrier extends Rhythm { type: 'popBarrier'; pads: { x: number; y: number; w: number; off?: number }[] }
/** A lily-pad bridge ferrying between two bridge centres, resting at each. */
export interface SlidingBridge { type: 'slidingBridge'; y: number; w: number; from: number; to: number; travel: number; dwell: number }
/** Springy mushrooms: a soldier touching one is flung up and across towards `toX`. */
export interface BouncePad { type: 'bouncePad'; pads: { x: number; y: number; r: number; toX: number }[] }
/** Two gates (indices into the level's list) trading places; `active` is how long the trade takes. */
export interface SwapGate extends Rhythm { type: 'swapGate'; pair: [number, number] }

export type Mechanic = CrossWind | PopBarrier | SlidingBridge | BouncePad | SwapGate

/** How far the two gates of a swap duck apart while passing each other. */
export const SWAP_ARC = 34

export interface Beat { phase: 'calm' | 'warn' | 'active'; /** 0..1 through the phase (0 while calm). */ k: number; /** Cycle number, -1 before the first. */ n: number }

export function beat({ first, every, warn, active }: Rhythm, time: number): Beat {
  if (time < first) return { phase: 'calm', k: 0, n: -1 }
  const n = Math.floor((time - first) / every)
  const t = time - first - n * every
  if (t < warn) return { phase: 'warn', k: t / warn, n }
  if (t < warn + active) return { phase: 'active', k: (t - warn) / active, n }
  return { phase: 'calm', k: 0, n }
}

export const find = <T extends Mechanic['type']>(list: readonly Mechanic[] | undefined, type: T) =>
  list?.find((m): m is Extract<Mechanic, { type: T }> => m.type === type)

/** The wind right now. `push` is the signed speed it moves a soldier at: it swells in and dies away. */
export function windAt(m: CrossWind, time: number) {
  const b = beat(m, time)
  const dir = (b.n % 2 === 1 ? -m.dir : m.dir) as -1 | 1
  const push = b.phase === 'active' ? dir * m.force * Math.min(1, b.k * 4, (1 - b.k) * 4) : 0
  return { ...b, dir, push }
}

export const ledgeAt = (m: PopBarrier, i: number, time: number) => beat(m, time - (m.pads[i].off ?? 0))

const smooth = (k: number) => k * k * (3 - 2 * k)

/** Centre of the sliding bridge. It opens at `from`. */
export function bridgeX(m: SlidingBridge, time: number) {
  const leg = m.dwell + m.travel
  const t = time % (leg * 2)
  const back = t >= leg
  const k = smooth(Math.min(1, Math.max(0, (back ? t - leg : t) - m.dwell) / m.travel))
  return back ? m.to + (m.from - m.to) * k : m.from + (m.to - m.from) * k
}

/** Where a swapping gate stands: `mix` 0 is its own home, 1 the other's; `lift` is -1, 0 or 1 × the arc. */
export function swapAt(m: SwapGate, time: number) {
  const b = beat(m, time)
  // Completed trades so far.
  const done = b.n < 0 ? 0 : b.phase === 'warn' ? b.n : b.phase === 'calm' ? b.n + 1 : b.n
  const swapped = done % 2 === 1
  if (b.phase !== 'active') return { ...b, mix: swapped ? 1 : 0, lift: 0 }
  const k = smooth(b.k)
  return { ...b, mix: swapped ? 1 - k : k, lift: Math.sin(Math.PI * b.k) }
}

/** Where gate `i` of a level is at `time`: the one rule for moving gates. `base` is its home under the slide. */
export function gateAt(level: { gates: readonly GateDef[]; mechanics?: readonly Mechanic[] }, i: number, time: number) {
  const g = level.gates[i]
  let base = g.x, y = g.y
  const swap = find(level.mechanics, 'swapGate')
  const side = swap ? swap.pair.indexOf(i) : -1
  if (swap && side >= 0) {
    const s = swapAt(swap, time)
    const other = level.gates[swap.pair[1 - side]]
    base = g.x + (other.x - g.x) * s.mix
    y = g.y + (side ? 1 : -1) * s.lift * SWAP_ARC
  }
  return { base, y, x: g.amp ? base + Math.sin(time * (g.speed ?? 1) + (g.phase ?? 0)) * g.amp : base }
}

/** The walls a mechanic adds to the field, in the order its parts are listed. */
export function mechanicWalls(list: readonly Mechanic[] = []): (WallDef & { mech: number })[] {
  return list.flatMap<WallDef & { mech: number }>((m) => {
    if (m.type === 'popBarrier') return m.pads.map((p, i) => ({ type: 'ledge' as const, x: p.x, y: p.y, w: p.w, mech: i }))
    if (m.type === 'slidingBridge') return [{ type: 'bridge' as const, x: m.from, y: m.y, w: m.w, mech: 0 }]
    return []
  })
}
