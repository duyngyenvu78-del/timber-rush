/**
 * Balance check (`npm run balance`): the real simulation, three kinds of player, every level, anti-frustration OFF.
 * AFK never fires; Casual aims at gates about 60% of the time and calls the giant late; Smart is src/game/bot.ts.
 * GAME=<dir> measures another copy of src/game. RUNS (default 100, at least 20) and SEED shift the sample.
 */
import { existsSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

const DIR = process.env.GAME ? pathToFileURL(resolve(process.env.GAME) + '/').href : new URL('../src/game/', import.meta.url).href
const { createState, step } = await import(`${DIR}sim.ts`)
const { botInput } = await import(`${DIR}bot.ts`)
const { LEVELS } = await import(`${DIR}levels.ts`)
const { CANNON_MAX, CANNON_MIN, W, STEP } = await import(`${DIR}types.ts`)

const RUNS = Math.max(20, Number(process.env.RUNS) || 100)
const SEED = Number(process.env.SEED) || 0
const LIMIT = 150

/** The card level a free player holds on arriving in each area. */
export const ZONE_CARDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
export const zoneOf = (level) => Math.ceil(level / 5)
export const isBoss = (level) => level % 5 === 0
export const cardsFor = (level, under = 0) => {
  const lv = Math.max(1, ZONE_CARDS[zoneOf(level) - 1] - under)
  return { cannonLv: lv, soldierLv: lv, champLv: lv }
}

/** [casual min, casual max, smart min] */
export function targets(level) {
  const casual = [
    [[0.9, 1], [0.8, 1], [0.6, 0.85]],
    [[0.7, 0.9], [0.7, 0.9], [0.5, 0.75]],
    [[0.6, 0.85], [0.6, 0.85], [0.45, 0.7]],
    [[0.55, 0.8], [0.55, 0.8], [0.4, 0.65]],
    [[0.5, 0.75], [0.5, 0.75], [0.35, 0.6]],
    // Act 2.
    [[0.55, 0.85], [0.5, 0.8], [0.35, 0.6]],
    [[0.55, 0.85], [0.5, 0.8], [0.32, 0.58]],
    [[0.55, 0.82], [0.48, 0.78], [0.3, 0.56]],
    [[0.52, 0.82], [0.46, 0.76], [0.3, 0.55]],
    [[0.5, 0.8], [0.45, 0.75], [0.28, 0.54]],
  ][zoneOf(level) - 1][isBoss(level) ? 2 : level === 1 ? 0 : 1]
  return [...casual, isBoss(level) ? 0.8 : 0.9]
}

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
  casual: (seed) => {
    const r = rng(seed)
    let x = W / 2, mode = 0, until = 0, think = 0, off = 0, wait = 0
    return (s) => {
      if (s.time >= until) {
        mode = r() < 0.6 ? 1 : 0
        off = (r() - 0.5) * 50
        if (!mode) x = CANNON_MIN + r() * (CANNON_MAX - CANNON_MIN)
        until = s.time + 0.7 + r() * 1.1
      }
      // A thumb follows what the eye saw a moment ago.
      if (mode && s.time >= think) { x = botInput(s).x + off; think = s.time + 0.3 }
      if (s.rage < 1) wait = 0
      else if (!wait) wait = s.time + 0.8 + r() * 2.5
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

export function play(def, player, seed, loadout) {
  const s = createState(def, loadout)
  s.seed += seed * 7919
  const input = PLAYERS[player](seed * 31 + s.level.id)
  let peak = 0, giants = 0, firstGiant = 0
  while (s.time < LIMIT && (s.phase === 'play' || s.phase === 'loot')) {
    step(s, input(s))
    for (const e of s.events) if (e.type === 'scarab') { giants++; firstGiant ||= s.time }
    s.events.length = 0
    if (s.units.length > peak) peak = s.units.length
  }
  return { giants, firstGiant, peak, won: s.phase === 'win', lost: s.phase === 'lose', time: s.phase === 'win' ? s.time - 6 : s.time }
}

export function measure(def, player, { runs = RUNS, under = 0, seed = SEED } = {}) {
  const id = typeof def === 'number' ? def : def.id
  const all = Array.from({ length: runs }, (_, i) => play(def, player, seed + i, cardsFor(id, under)))
  const avg = (list, k) => (list.length ? list.reduce((a, r) => a + r[k], 0) / list.length : 0)
  const wins = all.filter((r) => r.won), losses = all.filter((r) => r.lost)
  return {
    win: wins.length / runs, loss: losses.length / runs, winTime: avg(wins, 'time'), loseTime: avg(losses, 'time'),
    giants: avg(all, 'giants'), firstGiant: avg(all.filter((r) => r.firstGiant), 'firstGiant'), peak: Math.max(...all.map((r) => r.peak)),
  }
}

export const row = (id) => ({
  id, afk: measure(id, 'afk', { runs: 20 }), casual: measure(id, 'casual'), smart: measure(id, 'smart'),
  under: zoneOf(id) > 1 ? measure(id, 'smart', { under: 1 }) : null,
})

/** Runs one job per level over the machine's cores. */
export function spread(script, jobs, data) {
  const out = new Array(jobs.length)
  let next = 0
  return Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((done, fail) => {
    const w = new Worker(script, { workerData: { ...data, worker: true } })
    let at = -1
    const feed = () => {
      if (next >= jobs.length) { void w.terminate(); return done() }
      at = next++
      w.postMessage(jobs[at])
    }
    w.on('message', (m) => { out[at] = m; feed() })
    w.on('error', fail)
    feed()
  }))).then(() => out)
}

const main = process.argv[1] === fileURLToPath(import.meta.url)
if (!isMainThread && workerData?.balance) parentPort.on('message', (id) => parentPort.postMessage(row(id)))

if (isMainThread && main) {
  const rows = await spread(new URL(import.meta.url), LEVELS.map((l) => l.id), { balance: true })
  if (process.env.JSON_OUT) console.log(JSON.stringify(rows))
  else report(rows)
}

function report(rows) {
  const file = new URL('./balance-before.json', import.meta.url)
  const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
  const pct = (v) => (v === undefined ? '-' : `${Math.round(v * 100)}%`).padStart(4)
  const sec = (v) => (v ? `${v.toFixed(0)}s` : '-').padStart(3)
  console.log(`anti-frustration OFF · ${RUNS} runs per player (AFK 20) · seed ${SEED} · times exclude the 6s of loot`)
  console.log('lvl  cards | BEFORE  AFK  casual smart | AFK lose  | casual win/lose      | smart win      | -1 card | peak | result')
  let failed = 0
  rows.forEach((r, i) => {
    const { id, afk: a, casual: c, smart: m, under: u } = r
    const [low, high, smart] = targets(id)
    const boss = isBoss(id), prev = rows[i - 1]
    // `bad` breaks a promise and fails the run; `soft` is a comfort target, printed for the designer to weigh.
    const bad = [], soft = []
    if (a.loss < 1) bad.push('AFK survives')
    if (a.loseTime < (id === 1 ? 18 : 12) || a.loseTime > (id === 1 ? 35 : 28)) soft.push('AFK time')
    if (c.win < low || c.win > high) soft.push('casual band')
    if (m.win < smart) bad.push('smart')
    for (const p of [c, m]) if (p.winTime && (p.winTime < (boss ? 40 : 28) || p.winTime > (boss ? 70 : 50))) { soft.push(`time ${p.winTime.toFixed(0)}s`); break }
    if (prev && !boss && !isBoss(prev.id) && prev.casual.win - c.win > 0.251) bad.push('cliff')
    if (prev && id % 5 === 1 && c.win - prev.casual.win < 0.099) bad.push('no rest after boss')
    if (u && u.win < 0.5) soft.push('underleveled')
    if (id === 1 && c.giants < 1) soft.push('no giant')
    if (bad.length) failed++
    const b = before[i]
    console.log(`${String(id).padStart(3)}${boss ? '*' : ' '} Lv.${cardsFor(id).cannonLv}  | ${b ? `${sec(b.afk.loseTime)} ${pct(b.casual.win)} ${pct(b.smart.win)}`.padStart(19) : '-'.padStart(19)} | ` +
      `${pct(a.loss)} ${sec(a.loseTime)}  | ${pct(c.win)}  ${sec(c.winTime)} / ${sec(c.loseTime)}     | ${pct(m.win)}  ${sec(m.winTime)}     | ${pct(u?.win)}    | ` +
      `${String(Math.max(c.peak, m.peak)).padStart(4)} | ${bad.length ? `FAIL ${bad.join(', ')}` : 'PASS'}${soft.length ? ` (note: ${soft.join(', ')})` : ''}`)
  })
  console.log(failed ? `\n${failed} level(s) off target` : '\nall levels on target')
  if (failed) process.exitCode = 1
}
