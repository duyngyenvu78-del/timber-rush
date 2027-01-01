/**
 * `npm run validate:levels`: a hard audit of every level's layout, sampled through the whole cycle of its moving
 * parts. Fails on the first broken promise: wrong id, biome or boss; bad health; a gate off the field or on top of
 * another; a road shut narrower than MIN_CORRIDOR; a red gate with nothing to aim at instead; bad mechanic numbers.
 */
import { fileURLToPath } from 'node:url'
import { LEVELS } from '../src/game/levels.ts'
import { bridgeX, gateAt, ledgeAt, mechanicWalls, swapAt } from '../src/game/mechanics.ts'
import { heat, RED_MERCY } from '../src/game/sim.ts'
import { CANNON_MAX, CANNON_MIN, CANNON_Y, FORT_Y, RED_Y, W } from '../src/game/types.ts'

export const MIN_CORRIDOR = 60
export const LEVEL_COUNT = 50
/** Longer than any cycle on the field, sampled finely enough to catch a ledge or a gate mid-move. */
const SPAN = 60, TICK = 0.05
const BOSSES = ['pincer', 'cactus', 'crab', 'furnace', 'king', 'mantis', 'termite', 'koi', 'spore', 'miller']
/** The mechanic each Act 2 area is built on. */
const MECHANIC = { 6: 'crossWind', 7: 'popBarrier', 8: 'slidingBridge', 9: 'bouncePad', 10: 'swapGate' }

const finite = (...v) => v.every((n) => Number.isFinite(n))

/** The widest stretch of the field's width that the blocks leave open. */
function widest(blocks) {
  let at = 0, best = 0
  for (const [a, b] of blocks.sort((p, q) => p[0] - q[0])) {
    best = Math.max(best, a - at)
    at = Math.max(at, b)
  }
  return Math.max(best, W - at)
}

function rhythm(m, bad) {
  if (!finite(m.first, m.every, m.warn, m.active) || m.first < 0) bad(`${m.type}: broken timing`)
  if (m.warn < 1) bad(`${m.type}: warns for only ${m.warn}s`)
  if (!(m.active > 0) || m.every < m.warn + m.active + 1) bad(`${m.type}: never rests between beats`)
}

const CHECKS = {
  crossWind(m, l, bad) {
    rhythm(m, bad)
    if (![-1, 1].includes(m.dir) || !finite(m.force, m.y, m.h) || m.force <= 0 || m.force > 80) bad('crossWind: force must be gentle (0..80) with a direction')
    if (m.y - m.h / 2 < FORT_Y || m.y + m.h / 2 > RED_Y) bad('crossWind: band leaves the field')
  },
  popBarrier(m, l, bad) {
    rhythm(m, bad)
    if (!m.pads.length) bad('popBarrier: no shelves')
    for (const p of m.pads) {
      if (!finite(p.x, p.y, p.w, p.off ?? 0) || p.w <= 0) bad('popBarrier: broken shelf')
      // A soldier shoved to either end must have somewhere to go.
      if (p.x - p.w / 2 < MIN_CORRIDOR || p.x + p.w / 2 > W - MIN_CORRIDOR) bad(`popBarrier: shelf at ${p.x} pins soldiers against the edge`)
      if (p.y <= FORT_Y + 40 || p.y >= RED_Y - 40) bad('popBarrier: shelf outside the field')
    }
  },
  slidingBridge(m, l, bad) {
    if (!finite(m.y, m.w, m.from, m.to, m.travel, m.dwell) || m.travel <= 0 || m.dwell < 0) return bad('slidingBridge: broken numbers')
    if (m.w < MIN_CORRIDOR) bad(`slidingBridge: ${m.w} wide is too narrow`)
    for (const x of [m.from, m.to]) if (x - m.w / 2 < 0 || x + m.w / 2 > W) bad('slidingBridge: bridge leaves the field')
    // Smoothstep peaks at 1.5× the mean speed; a soldier walks the bank at 130.
    if ((Math.abs(m.to - m.from) * 1.5) / m.travel >= 130) bad('slidingBridge: faster than soldiers can follow')
  },
  bouncePad(m, l, bad) {
    if (!m.pads.length) bad('bouncePad: no pads')
    for (const p of m.pads) {
      if (!finite(p.x, p.y, p.r, p.toX) || p.r <= 0) { bad('bouncePad: broken pad'); continue }
      if (p.x - p.r < 0 || p.x + p.r > W || p.y <= FORT_Y + 60 || p.y >= RED_Y - 30) bad(`bouncePad: pad at ${p.x},${p.y} off the field`)
      if (p.toX < CANNON_MIN || p.toX > CANNON_MAX || Math.abs(p.toX - p.x) < 30) bad(`bouncePad: pad at ${p.x} flings nowhere`)
    }
  },
  swapGate(m, l, bad) {
    rhythm(m, bad)
    const [a, b] = m.pair
    const ga = l.gates[a], gb = l.gates[b]
    if (a === b || !ga || !gb) return bad('swapGate: needs two different gates')
    if (ga.y !== gb.y || ga.amp || gb.amp || ga.op === 'sub' || gb.op === 'sub') bad('swapGate: the pair must be still, helpful gates on one line')
  },
}

export function validate(levels) {
  const errors = []
  if (levels.length !== LEVEL_COUNT) errors.push(`expected ${LEVEL_COUNT} levels, found ${levels.length}`)
  const bosses = []
  levels.forEach((l, i) => {
    const seen = new Set()
    const bad = (why) => { if (!seen.has(why)) { seen.add(why); errors.push(`level ${l.id}: ${why}`) } }
    const id = i + 1, area = Math.ceil(id / 5)
    if (l.id !== id) bad(`id should be ${id}`)
    if (l.area !== area) bad(`biome ${l.area}, expected ${area}`)
    if (!!l.boss !== (id % 5 === 0)) bad('boss on the wrong level')
    if (l.boss) {
      bosses.push(l.boss.kind)
      if (l.boss.kind !== BOSSES[area - 1]) bad(`boss ${l.boss.kind}, expected ${BOSSES[area - 1]}`)
      if (!finite(l.boss.hp, l.boss.every) || l.boss.hp <= 0 || l.boss.every <= 0) bad('boss health or pace is not a positive number')
    }
    for (const [name, v] of [['fortHp', l.fortHp], ['gears', l.gears], ['tough', l.tough ?? 1], ['march', l.march ?? 1]]) {
      if (!Number.isFinite(v) || v <= 0) bad(`${name} = ${v}`)
    }
    if (l.surge && l.surge.every < 7) bad(`counter-attacks every ${l.surge.every}s, under the 7s budget`)
    for (const s of l.spawners) {
      if (!finite(s.x, s.every, s.delay, s.count) || s.x < CANNON_MIN || s.x > CANNON_MAX || s.every <= 0 || s.count <= 0) bad('broken enemy cannon')
    }

    const want = MECHANIC[area]
    if (want && !l.mechanics?.some((m) => m.type === want)) bad(`area ${area} needs ${want}`)
    for (const m of l.mechanics ?? []) {
      if (!CHECKS[m.type]) bad(`unknown mechanic ${m.type}`)
      else CHECKS[m.type](m, l, bad)
    }
    if (seen.size) return

    if (l.gates.some((g) => g.op === 'sub') && !l.gates.some((g) => g.op !== 'sub')) bad('a red gate with no other gate')
    for (const g of l.gates) if (!finite(g.x, g.y, g.w, g.n) || g.w <= 0) bad('broken gate')

    const fixed = [...l.walls, ...mechanicWalls(l.mechanics)]
    for (const w of fixed) if (!finite(w.x, w.y, w.w) || w.w <= 0) bad('broken wall')
    const pops = l.mechanics?.find((m) => m.type === 'popBarrier')
    const ferry = l.mechanics?.find((m) => m.type === 'slidingBridge')
    const trade = l.mechanics?.find((m) => m.type === 'swapGate')
    for (let t = 0; t <= SPAN; t += TICK) {
      const when = `at ${t.toFixed(2)}s`
      const gates = l.gates.map((g, k) => ({ ...g, ...gateAt(l, k, t) }))
      gates.forEach((g, a) => {
        if (g.x - g.w / 2 < -0.5 || g.x + g.w / 2 > W + 0.5 || g.y <= FORT_Y || g.y >= RED_Y) bad(`${g.op} gate leaves the field`)
        for (const h of gates.slice(a + 1)) {
          if (Math.abs(g.y - h.y) < 36 && Math.abs(g.x - h.x) < (g.w + h.w) / 2) bad(`${g.op} and ${h.op} gates overlap`)
        }
      })
      // A lane that slips past every red gate and still reaches a helpful one.
      const reds = gates.filter((g) => g.op === 'sub')
      if (reds.length) {
        let safe = 0
        for (let x = CANNON_MIN; x <= CANNON_MAX; x += 4) if (reds.every((g) => Math.abs(x - g.x) > g.w / 2 - RED_MERCY)) safe++
        if (safe < 10) bad(`red gates leave no room ${when}`)
      }
      if (trade && swapAt(trade, t).lift > 1) bad('swapGate: arc out of range')

      const walls = fixed.map((w, k) => {
        if (w.type === 'bridge' && w.mech !== undefined) return { ...w, x: bridgeX(ferry, t) }
        return { ...w, k, x: w.amp ? w.x + Math.sin(t * (w.speed ?? 1) + (w.phase ?? 0)) * w.amp : w.x }
      })
      const shut = (w) => (w.type === 'heat' ? heat(w, t).on : w.type === 'ledge' ? ledgeAt(pops, w.mech, t).phase === 'active' : true)
      for (const w of walls) {
        if (w.type === 'bridge') {
          if (w.w < MIN_CORRIDOR) bad(`bridge narrower than ${MIN_CORRIDOR}`)
          continue
        }
        const row = walls.filter((o) => o.type !== 'bridge' && Math.abs(o.y - w.y) < 24 && shut(o))
        const gap = widest(row.map((o) => [o.x - o.w / 2, o.x + o.w / 2]))
        if (gap < MIN_CORRIDOR) bad(`road at y=${w.y} narrowed to ${gap.toFixed(0)} ${when}`)
      }
    }
    if (CANNON_Y <= RED_Y) bad('cannon above the red line')
  })
  if (new Set(bosses).size !== BOSSES.length) errors.push(`expected ${BOSSES.length} different bosses, found ${new Set(bosses).size}`)
  return errors
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = validate(LEVELS)
  for (const e of errors) console.log(`FAIL ${e}`)
  console.log(errors.length ? `\n${errors.length} problem(s)` : `PASS all ${LEVELS.length} levels`)
  if (errors.length) process.exitCode = 1
}
