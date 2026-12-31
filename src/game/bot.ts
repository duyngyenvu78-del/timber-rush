/** A plain autopilot: drives the background demo, ?auto=1 and the balance tests. */
import { CANNON_Y, RED_Y, W, type Input, type State } from './types.ts'

export function botInput(s: State): Input {
  let target = W / 2
  const threat = s.units.reduce<{ x: number; y: number } | null>(
    (worst, u) => (u.team === 1 && u.y > RED_Y - 190 && (!worst || u.y > worst.y) ? u : worst), null)
  const good = s.gates.filter((g) => g.op !== 'sub')
  // Prefer the biggest multiplier, then alternate with support gates.
  const gate = good.sort((a, b) => (b.op === 'mul' ? b.n : 1.5) - (a.op === 'mul' ? a.n : 1.5))[0]
  const fire = s.gates.find((g) => g.op === 'fire')
  const aim = fire && s.time % 6 < 4 ? fire : gate
  if (aim) {
    // Lead a sliding gate by the time a soldier needs to reach it.
    const eta = (CANNON_Y - 44 - aim.y) / 98
    target = aim.amp ? aim.baseX + Math.sin((s.time + eta) * (aim.speed ?? 1) + (aim.phase ?? 0)) * aim.amp : aim.x
  }
  if (threat) target = threat.x
  return { x: target, firing: true, scarab: s.rage >= 1 }
}
