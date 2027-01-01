/**
 * `node scripts/tune.mjs`: finds, for every level, the [pressure, length] pair that puts the curve in
 * src/game/levels.ts on its targets, and writes the TUNE table there. Check the result with `npm run balance`.
 * Uses its own seeds, so the balance check is not graded on the samples it was fitted to.
 * Name the levels to tune (`node scripts/tune.mjs 26 27`): some are hand-nudged, see TUNE in levels.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { isMainThread, parentPort, workerData } from 'node:worker_threads'
import { LEVELS, TUNE, buildLevel } from '../src/game/levels.ts'
import { isBoss, measure, spread } from './balance.mjs'

/** Casual win rate each level is fitted to: the sawtooth itself. */
const AIM = [
  0.99, 0.95, 0.92, 0.89, 0.7,
  0.95, 0.81, 0.8, 0.76, 0.62,
  0.8, 0.76, 0.72, 0.68, 0.56,
  0.81, 0.7, 0.67, 0.64, 0.5,
  0.68, 0.66, 0.63, 0.6, 0.47,
  // Act 2: each area opens on a breather after the boss before it.
  0.72, 0.68, 0.65, 0.62, 0.46,
  0.7, 0.66, 0.63, 0.6, 0.44,
  0.68, 0.65, 0.62, 0.59, 0.43,
  0.67, 0.64, 0.61, 0.58, 0.42,
  0.66, 0.62, 0.59, 0.56, 0.4,
]
const RUNS = 80
const SEED = 1000

function fit(id) {
  const boss = isBoss(id), want = boss ? 53 : id === 1 ? 33 : 37
  let [p, len] = TUNE[id - 1]
  const look = (player, pressure, runs = RUNS) => measure(buildLevel(id, [pressure, len]), player, { runs, seed: SEED })
  for (let round = 0; round < 4; round++) {
    // Pressure: bisect on the casual win rate, which falls as the shells harden.
    let lo = 0.6, hi = 8
    for (let i = 0; i < 7; i++) {
      p = Math.sqrt(lo * hi)
      if (look('casual', p).win > AIM[id - 1]) lo = p
      else hi = p
    }
    if (id === 1) p = Math.min(p, 1.5)
    // Length: stretch or shrink the targets toward the wanted battle time.
    const c = look('casual', p, 40), s = look('smart', p, 40)
    const time = Math.sqrt((c.winTime || want) * (s.winTime || want))
    if (Math.abs(time - want) < 3 || round === 3) break
    len = Math.min(4, Math.max(0.35, len * (want / time) ** 1.3))
  }
  // One unlucky bisection step can strand the answer: settle it among its neighbours with a bigger sample.
  const off = (q) => Math.abs(look('casual', q, 200).win - AIM[id - 1])
  p = [0.8, 0.9, 1, 1.1, 1.25].map((k) => p * k).map((q) => [off(q), q]).sort((a, b) => a[0] - b[0])[0][1]
  if (id === 1) p = Math.min(p, 1.5)
  return [Number(p.toFixed(3)), Number(len.toFixed(3))]
}

if (!isMainThread && workerData?.tune) parentPort.on('message', (id) => parentPort.postMessage([id, fit(id)]))

if (isMainThread) {
  const only = process.argv.slice(2).map(Number)
  const ids = only.length ? only : LEVELS.map((l) => l.id)
  const table = TUNE.map((t) => [...t])
  for (const [id, pair] of await spread(new URL(import.meta.url), ids, { tune: true })) table[id - 1] = pair
  const file = new URL('../src/game/levels.ts', import.meta.url)
  const rows = Array.from({ length: table.length / 5 }, (_, z) => `  ${table.slice(z * 5, z * 5 + 5).map(([a, b]) => `[${a}, ${b}]`).join(', ')},`)
  writeFileSync(file, readFileSync(file, 'utf8').replace(/(\/\* tune:start \*\/\n)[\s\S]*?(\/\* tune:end \*\/)/, `$1${rows.join('\n')}\n$2`))
  console.log(rows.join('\n'))
}
