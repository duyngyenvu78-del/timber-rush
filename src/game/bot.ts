/** A plain autopilot: drives ?auto=1 and the balance tests. */
import { CANNON_MAX, CANNON_MIN, CANNON_Y, RED_Y, W, type Gate, type Input, type State } from './types.ts'
import { chargeBonus, gateLocked } from './sim.ts'
import { find, gateAt, windAt } from './mechanics.ts'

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
  /** Where a gate will be by the time a soldier fired now reaches it. */
  const ahead = (g: Gate) => gateAt(s.level, g.id, s.time + (CANNON_Y - 44 - g.y) / 98).x
  if (aim) {
    target = ahead(aim)
    // Aim into the wind by as much as it will carry a soldier on the way up.
    const wind = find(s.level.mechanics, 'crossWind')
    if (wind && aim.y < wind.y + wind.h / 2) {
      const reach = s.time + (CANNON_Y - 44 - wind.y) / 98
      target -= windAt(wind, reach).push * (Math.min(wind.h, wind.y + wind.h / 2 - aim.y) / 98)
    }
  }
  const lane = s.warnings.find((w) => w.type === 'kami')
  if (lane) target = lane.x
  if (threat) target = threat.x
  // Step round any red gate that will be in the way when the volley gets there.
  for (const g of s.gates) {
    // One above the beetle being shot at never gets in the way.
    if (g.op !== 'sub' || (threat && threat.y > g.y)) continue
    const at = ahead(g)
    const half = g.w / 2 + 12
    if (Math.abs(target - at) >= half) continue
    const left = at - half, right = at + half
    target = left < CANNON_MIN || (right <= CANNON_MAX && target > at) ? right : left
  }
  return { x: target, firing: true, summon: s.rage >= 1 }
}
