/** A plain autopilot: drives the background demo, ?auto=1 and the balance tests. */
import { CANNON_MAX, CANNON_MIN, CANNON_Y, RED_Y, W, type Gate, type Input, type State } from './types.ts'
import { chargeBonus, gateLocked } from './sim.ts'

const worth = (g: Gate) =>
  g.op === 'mul' ? g.n : g.op === 'add' ? 1.6 : g.op === 'charge' ? 2.5 + chargeBonus(g.charge) : 1.4

export function botInput(s: State): Input {
  let target = W / 2
  // The beetle closest to the line, bombers counting as closer than they look.
  let threat: { x: number; y: number } | null = null, worst = RED_Y - 190
  for (const u of s.units) {
    if (u.team !== 1) continue
    const urgency = u.y + (u.kind === 'bomber' ? 160 : 0)
    if (urgency > worst) { worst = urgency; threat = u }
  }
  const good = s.gates.filter((g) => g.op !== 'sub' && !gateLocked(s, g))
  const best = good.sort((a, b) => worth(b) - worth(a))[0]
  // Now and then visit a support gate too.
  const support = good.find((g) => g.op === 'fire' || g.op === 'ice' || g.op === 'brass')
  const aim = support && s.time % 6 < 2 ? support : best
  if (aim) {
    // Lead a sliding gate by the time a soldier needs to reach it.
    const eta = (CANNON_Y - 44 - aim.y) / 98
    target = aim.amp ? aim.baseX + Math.sin((s.time + eta) * (aim.speed ?? 1) + (aim.phase ?? 0)) * aim.amp : aim.x
  }
  const lane = s.warnings.find((w) => w.type === 'kami')
  if (lane) target = lane.x
  if (threat) target = threat.x
  // Step round any red gate that will be in the way when the volley gets there.
  for (const g of s.gates) {
    // One above the beetle being shot at never gets in the way.
    if (g.op !== 'sub' || (threat && threat.y > g.y)) continue
    const eta = (CANNON_Y - 44 - g.y) / 98
    const at = g.amp ? g.baseX + Math.sin((s.time + eta) * (g.speed ?? 1) + (g.phase ?? 0)) * g.amp : g.x
    const half = g.w / 2 + 12
    if (Math.abs(target - at) >= half) continue
    const left = at - half, right = at + half
    target = left < CANNON_MIN || (right <= CANNON_MAX && target > at) ? right : left
  }
  return { x: target, firing: true, summon: s.rage >= 1 }
}
