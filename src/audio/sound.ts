/** Procedural wooden-toy sound effects (Web Audio, no files). Muting and iOS unlock live in ../audio.ts. */
import { audio } from '../audio.ts'
import type { GameEvent } from '../game/types.ts'

let out: GainNode | null = null
let owner: AudioContext | null = null
let noise: AudioBuffer | null = null
const last: Record<string, number> = {}
let combo = 0
let comboAt = 0

function bus(ctx: AudioContext) {
  if (owner !== ctx) {
    owner = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.connect(ctx.destination)
    out = ctx.createGain()
    out.gain.value = 0.8
    out.connect(comp)
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return out!
}

/** At most one sound of a kind per `gap` seconds, so hundreds of events stay pleasant. */
function ready(ctx: AudioContext, key: string, gap: number) {
  if (ctx.currentTime - (last[key] ?? -1) < gap) return false
  last[key] = ctx.currentTime
  return true
}

function tone(ctx: AudioContext, type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0) {
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(bus(ctx))
  o.start(t)
  o.stop(t + dur + 0.02)
}

function hiss(ctx: AudioContext, filter: BiquadFilterType, freq: number, q: number, dur: number, vol: number, delay = 0) {
  const t = ctx.currentTime + delay
  const dest = bus(ctx)
  const src = ctx.createBufferSource()
  const f = ctx.createBiquadFilter()
  const g = ctx.createGain()
  src.buffer = noise
  f.type = filter
  f.frequency.value = freq
  f.Q.value = q
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(dest)
  src.start(t, Math.random() * 0.2, dur + 0.02)
}

const sfx = {
  /** Soft wooden thump of a chestnut leaving the barrel. */
  shot(ctx: AudioContext) {
    if (!ready(ctx, 'shot', 0.1)) return
    tone(ctx, 'sine', 170 + Math.random() * 20, 62, 0.11, 0.2)
    hiss(ctx, 'lowpass', 700, 0.7, 0.045, 0.1)
  },
  /** Pop that climbs a pentatonic ladder while the multiplying keeps going. */
  pop(ctx: AudioContext) {
    if (!ready(ctx, 'pop', 0.055)) return
    if (ctx.currentTime - comboAt > 0.5) combo = 0
    comboAt = ctx.currentTime
    const step = [0, 2, 4, 7, 9][combo % 5] + 12 * Math.floor((combo % 15) / 5)
    combo++
    const f = 420 * 2 ** (step / 12)
    tone(ctx, 'sine', f, f * 1.6, 0.07, 0.1)
  },
  clack(ctx: AudioContext) {
    if (!ready(ctx, 'clack', 0.07)) return
    hiss(ctx, 'bandpass', 1500 + Math.random() * 700, 6, 0.04, 0.32)
    tone(ctx, 'triangle', 520, 340, 0.035, 0.06)
  },
  boom(ctx: AudioContext) {
    if (!ready(ctx, 'boom', 0.12)) return
    hiss(ctx, 'lowpass', 900, 0.8, 0.18, 0.22)
  },
  /** The giant lands. */
  slam(ctx: AudioContext) {
    tone(ctx, 'sine', 110, 34, 0.55, 0.55)
    tone(ctx, 'triangle', 220, 55, 0.3, 0.2)
    hiss(ctx, 'lowpass', 320, 0.9, 0.5, 0.5)
  },
  crack(ctx: AudioContext) {
    if (!ready(ctx, 'crack', 0.2)) return
    for (let i = 0; i < 5; i++) hiss(ctx, 'highpass', 1800 + Math.random() * 1500, 1.5, 0.03 + Math.random() * 0.03, 0.3, i * 0.028 + Math.random() * 0.015)
    tone(ctx, 'square', 240, 90, 0.09, 0.05)
  },
  knock(ctx: AudioContext) {
    if (!ready(ctx, 'knock', 0.09)) return
    tone(ctx, 'triangle', 190, 120, 0.06, 0.14)
  },
  /** Bright coin bell; each one a little higher. */
  keng(ctx: AudioContext, streak: number) {
    if (!ready(ctx, 'keng', 0.06)) return
    const f = 880 * 2 ** (Math.min(streak, 36) / 24)
    tone(ctx, 'sine', f, f, 0.22, 0.11)
    tone(ctx, 'sine', f * 2.76, f * 2.76, 0.1, 0.045)
  },
  chime(ctx: AudioContext, notes: number[], gap: number) {
    notes.forEach((f, i) => tone(ctx, 'triangle', f, f, 0.3, 0.13, i * gap))
  },
}

export function coinSound(streak: number) {
  const ctx = audio()
  if (ctx) sfx.keng(ctx, streak)
}

export function playEvents(events: GameEvent[]) {
  const ctx = audio()
  if (!ctx || ctx.state !== 'running') return
  for (const { type } of events) {
    if (type === 'shot') sfx.shot(ctx)
    else if (type === 'gate') sfx.pop(ctx)
    else if (type === 'clash' || type === 'wall' || type === 'eat') sfx.clack(ctx)
    else if (type === 'boom') sfx.boom(ctx)
    else if (type === 'fort') sfx.knock(ctx)
    else if (type === 'crack') sfx.crack(ctx)
    else if (type === 'scarab' || type === 'bossShot') sfx.slam(ctx)
    else if (type === 'blocked' || type === 'charge') sfx.knock(ctx)
    else if (type === 'bomb' || type === 'burn') sfx.boom(ctx)
    else if (type === 'warn' && ready(ctx, 'warn', 0.5)) sfx.chime(ctx, [880, 880, 880], 0.16)
    else if (type === 'web') sfx.crack(ctx)
    // War drums: a counter-attack is coming.
    else if (type === 'surge' && ready(ctx, 'surge', 0.8)) {
      for (const d of [0, 0.22, 0.44]) { tone(ctx, 'sine', 140, 55, 0.2, 0.3, d); hiss(ctx, 'lowpass', 420, 1, 0.09, 0.12, d) }
    } else if (type === 'wave') sfx.slam(ctx)
    else if (type === 'break' || type === 'bossDown') { sfx.slam(ctx); sfx.crack(ctx) }
    else if (type === 'rage') sfx.chime(ctx, [523, 784], 0.09)
    else if (type === 'near' && ready(ctx, 'near', 1)) sfx.chime(ctx, [311, 262], 0.14)
    else if (type === 'win') sfx.chime(ctx, [523, 659, 784, 1047], 0.11)
    else if (type === 'lose') sfx.chime(ctx, [392, 330, 262, 196], 0.16)
  }
}
