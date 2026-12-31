/** Core rules of the battle simulation, run straight from the TypeScript sources. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LEVELS } from '../src/game/levels.ts'
import { createLootState, createState, passGates, reward, spawn, step, summonScarab } from '../src/game/sim.ts'
import { botInput } from '../src/game/bot.ts'
import {
  CANNON_MAX, CANNON_MIN, FIRE_MULT, FORT_Y, LOOT_TIME, MAX_UNITS, RED_Y, STEP, W,
} from '../src/game/types.ts'

const idle = { x: W / 2, firing: false, scarab: false }
const bare = (extra = {}) => createState({ id: 1, fortHp: 100, gears: 10, gates: [], walls: [], spawners: [], ...extra })
const gate = (op, n) => bare({ gates: [{ op, n, x: 210, y: 400, w: 120 }] })
/** Put a soldier just past the gate line and let the gates act on it. */
const cross = (s, x = 210) => {
  const u = spawn(s, 'soldier', x, 399)
  if (u) passGates(s, u, 401) // null: merged at the cap
  return u
}
const run = (s, seconds, input = () => idle) => {
  for (let i = 0; i < seconds / STEP; i++) { step(s, input(s)); s.events.length = 0 }
}

test('×N multiplies once; clones never multiply again at the same gate', () => {
  const s = gate('mul', 3)
  const u = cross(s)
  assert.equal(s.units.length, 3)
  assert.deepEqual(u.passedGateIds, [0])
  for (const c of s.units) passGates(s, c, 401)
  assert.equal(s.units.length, 3)
  const t = gate('mul', 2)
  cross(t)
  run(t, 0.5)
  assert.equal(t.units.length, 2)
})

test('a soldier beside the gate is untouched', () => {
  const s = gate('mul', 3)
  cross(s, 40)
  assert.equal(s.units.length, 1)
})

test('+N adds N per charge, then recharges', () => {
  const s = gate('add', 5)
  cross(s)
  assert.equal(s.units.length, 6)
  cross(s)
  assert.equal(s.units.length, 7)
  run(s, 1.5)
  s.units = []
  cross(s)
  assert.equal(s.units.length, 6)
})

test('-N eats exactly N soldiers per charge', () => {
  const s = gate('sub', 4)
  for (let i = 0; i < 6; i++) cross(s)
  assert.equal(s.units.filter((u) => !u.dead).length, 2)
})

test('fire gate: ×1.6 damage on the fortress and splash on nearby beetles', () => {
  const s = gate('fire', 1)
  const u = cross(s)
  assert.ok(u.fire)
  u.y = FORT_Y + 8
  const side = spawn(s, 'enemy', u.x + 24, FORT_Y + 6)
  step(s, idle)
  assert.ok(Math.abs(s.fortHp - (100 - FIRE_MULT)) < 1e-9)
  assert.ok(side.dead, 'splash should kill the beetle beside the blast')
})

test(`never more than ${MAX_UNITS} units; strength is merged instead of lost`, () => {
  const s = gate('mul', 3)
  const strength = () => s.units.reduce((sum, u) => sum + u.hp, 0)
  for (let i = 0; i < 80; i++) cross(s)
  assert.equal(strength(), 240)
  const late = spawn(s, 'soldier', 210, 399) // over the cap: merged into a comrade
  assert.equal(late, null)
  assert.equal(strength(), 241)
  const u = s.units[0]
  u.passedGateIds = []
  u.y = 399
  passGates(s, u, 401) // a ×3 at the cap adds two soldiers' worth of strength
  assert.equal(strength(), 243)
  assert.ok(s.units.length <= MAX_UNITS)
  for (let i = 0; i < 100; i++) spawn(s, 'enemy', 100, 300)
  assert.ok(s.units.length <= MAX_UNITS)
  assert.ok(s.units.some((u) => u.team === 1), 'beetles keep reserved slots')
  s.rage = 1
  assert.ok(summonScarab(s))
  assert.ok(s.units.length <= MAX_UNITS)
  assert.ok(s.units.some((u) => u.kind === 'scarab'))
})

test('rage fills from kills, summons one giant scarab, then empties', () => {
  const s = bare()
  assert.equal(summonScarab(s), false)
  for (let i = 0; i < 200 && s.rage < 1; i++) {
    spawn(s, 'soldier', 200, 400)
    spawn(s, 'enemy', 200, 392)
    step(s, idle)
  }
  assert.equal(s.rage, 1)
  step(s, { ...idle, scarab: true })
  assert.equal(s.rage, 0)
  const giant = s.units.find((u) => u.kind === 'scarab')
  assert.ok(giant)
  assert.ok(Math.abs(giant.r / 9 - 2.6) < 0.1, 'about 2.6× a soldier')
  for (let i = 0; i < 8; i++) spawn(s, 'enemy', giant.x + (i % 4) * 10 - 15, giant.y - 40 - i * 4)
  run(s, 0.6)
  assert.equal(s.units.filter((u) => u.team === 1).length, 0)
  run(s, 4)
  assert.ok(s.fortHp <= 60, 'the giant hits the fortress hard')
})

test('fortress at 0 → loot for 6s → win', () => {
  const s = bare({ fortHp: 1 })
  spawn(s, 'soldier', 210, FORT_Y + 8)
  step(s, idle)
  assert.equal(s.phase, 'loot')
  run(s, LOOT_TIME - 0.2)
  assert.equal(s.phase, 'loot')
  run(s, 0.4)
  assert.equal(s.phase, 'win')
  assert.ok(s.coins > 0 && reward(s) > s.level.gears)
  assert.equal(createLootState().phase, 'loot')
})

test('a beetle crossing the red line loses the battle', () => {
  const s = bare()
  spawn(s, 'enemy', 100, RED_Y - 5)
  step(s, idle)
  assert.equal(s.phase, 'lose')
  assert.equal(s.fortHp, 100)
})

test('spike walls eat soldiers and break; bars only hold them back', () => {
  const s = bare({ walls: [{ type: 'spike', x: 210, y: 400, w: 90, hp: 2 }] })
  for (let i = 0; i < 2; i++) spawn(s, 'soldier', 210, 405)
  step(s, idle)
  assert.equal(s.units.length, 0)
  assert.equal(s.walls[0].hp, 0)
  const t = bare({ walls: [{ type: 'bar', x: 210, y: 400, w: 120 }] })
  spawn(t, 'soldier', 230, 412)
  run(t, 0.3)
  assert.equal(t.units.length, 1)
  assert.ok(t.units[0].x > 230)
})

test('Iron Pincer: 420 HP, throws armored beetles twice the size, seals the fortress', () => {
  const s = createState(5)
  assert.equal(s.boss.hp, 420)
  run(s, 3.2)
  const armored = s.units.find((u) => u.kind === 'armored')
  assert.equal(armored?.r, 18)
  s.units = []
  spawn(s, 'soldier', 20, FORT_Y + 8)
  step(s, idle)
  assert.equal(s.fortHp, s.level.fortHp)
})

test('the five levels are well formed', () => {
  assert.equal(LEVELS.length, 5)
  LEVELS.forEach((l, i) => {
    assert.equal(l.id, i + 1)
    assert.ok(l.fortHp > 0 && l.gates.length > 0 && l.gears > 0)
    for (const g of l.gates) {
      assert.ok(g.x - g.w / 2 - (g.amp ?? 0) >= 0 && g.x + g.w / 2 + (g.amp ?? 0) <= W, `level ${l.id} gate off screen`)
      assert.ok(g.y > FORT_Y && g.y < RED_Y)
    }
    for (const sp of l.spawners) assert.ok(sp.x >= CANNON_MIN && sp.x <= CANNON_MAX)
  })
  const ops = (n) => LEVELS[n - 1].gates.map((g) => g.op + g.n)
  assert.deepEqual(ops(2), ['mul3', 'mul2'])
  assert.deepEqual(ops(3), ['mul3', 'sub4'])
  assert.ok(ops(4).includes('fire1') && LEVELS[3].walls.some((w) => w.type === 'bar'))
  assert.ok(LEVELS[4].boss)
})

test('balance: the autopilot wins every level; doing nothing loses where beetles attack', () => {
  for (const level of LEVELS) {
    const s = createState(level)
    let peak = 0, slowest = 0
    for (let i = 0; i < 150 / STEP && (s.phase === 'play' || s.phase === 'loot'); i++) {
      const t0 = performance.now()
      step(s, botInput(s))
      slowest += performance.now() - t0
      peak = Math.max(peak, s.units.length)
      s.events.length = 0
    }
    console.log(`  level ${level.id}: ${s.phase} at ${s.time.toFixed(1)}s, peak ${peak} units, ` +
      `fort ${Math.round(s.fortHp)}, ${(slowest / (s.time / STEP)).toFixed(3)} ms/step`)
    assert.equal(s.phase, 'win', `level ${level.id}`)
    if (level.spawners.length) {
      const lazy = createState(level)
      run(lazy, 60)
      assert.equal(lazy.phase, 'lose', `level ${level.id} should punish idling`)
    }
  }
})
