/** Core rules of the battle simulation, run straight from the TypeScript sources. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LEVELS, springFor } from '../src/game/levels.ts'
import {
  SHIELD_HALF, WARN_TIME, createLootState, createState, gateLocked, heat, passGates, reward, shieldAngle, spawn, step, summonChamp,
} from '../src/game/sim.ts'
import { CANNONS, CHAMPS, DRAGONFLY_BOMBS, isCannon, isChampId } from '../src/game/arsenal.ts'
import { loadSave, recordWin } from '../src/storage.ts'
import { botInput } from '../src/game/bot.ts'
import {
  CANNON_MAX, CANNON_MIN, FIRE_MULT, FORT_Y, LOOT_TIME, MAX_UNITS, RED_Y, STEP, W,
} from '../src/game/types.ts'

const idle = { x: W / 2, firing: false, summon: false }
const bare = (extra = {}) => createState({ id: 1, area: 1, fortHp: 100, gears: 10, gates: [], walls: [], spawners: [], ...extra })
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
  assert.ok(summonChamp(s))
  assert.ok(s.units.length <= MAX_UNITS)
  assert.ok(s.units.some((u) => u.kind === 'scarab'))
})

test('rage fills from kills, summons one giant scarab, then empties', () => {
  const s = bare()
  assert.equal(summonChamp(s), false)
  for (let i = 0; i < 200 && s.rage < 1; i++) {
    spawn(s, 'soldier', 200, 400)
    spawn(s, 'enemy', 200, 392)
    step(s, idle)
  }
  assert.equal(s.rage, 1)
  step(s, { ...idle, summon: true })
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

test('5 biomes × 5 levels are well formed', () => {
  assert.equal(LEVELS.length, 25)
  LEVELS.forEach((l, i) => {
    assert.equal(l.id, i + 1)
    assert.equal(l.area, Math.floor(i / 5) + 1)
    assert.ok(l.fortHp > 0 && l.gates.length > 0 && l.gears > 0)
    for (const g of l.gates) {
      assert.ok(g.x - g.w / 2 - (g.amp ?? 0) >= 0 && g.x + g.w / 2 + (g.amp ?? 0) <= W, `level ${l.id} gate off screen`)
      assert.ok(g.y > FORT_Y && g.y < RED_Y)
    }
    for (const sp of l.spawners) assert.ok(sp.x >= CANNON_MIN && sp.x <= CANNON_MAX)
    assert.equal(!!l.boss, l.id % 5 === 0, `level ${l.id} boss`)
  })
  const ops = (n) => LEVELS[n - 1].gates.map((g) => g.op + g.n)
  assert.deepEqual(ops(2), ['mul3', 'mul2'])
  assert.deepEqual(ops(3), ['mul3', 'sub4'])
  assert.ok(ops(4).includes('fire1') && LEVELS[3].walls.some((w) => w.type === 'bar'))
  const has = (area, type) => LEVELS.filter((l) => l.area === area).every((l) => l.walls.some((w) => w.type === type) || l.id % 5 === 1)
  assert.ok(has(2, 'pot') && has(3, 'bridge') && has(4, 'heat'))
  assert.deepEqual(LEVELS.filter((l) => l.boss).map((l) => l.boss.kind), ['pincer', 'cactus', 'crab', 'furnace', 'king'])
})

test('ice gate: beetles hit by frosted soldiers march 45% slower for 2.5s', () => {
  const s = gate('ice', 1)
  const u = cross(s)
  assert.ok(u.ice)
  const tough = spawn(s, 'armored', u.x, u.y - 12)
  step(s, idle)
  assert.ok(Math.abs(tough.slow - 2.5) < 0.05)
  const y = tough.y
  step(s, idle)
  assert.ok(Math.abs((tough.y - y) - 34 * STEP * 0.55) < 1e-9)
  run(s, 2.6)
  assert.equal(tough.slow, 0)
})

test('brass gate: the soldier survives one clash and dies on the second', () => {
  const s = gate('brass', 1)
  const u = cross(s)
  assert.ok(u.brass)
  spawn(s, 'enemy', u.x, u.y - 8)
  step(s, idle)
  assert.ok(!u.dead && u.dented)
  assert.equal(s.units.filter((e) => e.team === 1).length, 0)
  spawn(s, 'enemy', u.x, u.y - 8)
  step(s, idle)
  assert.ok(u.dead)
})

test('charge gate: every chestnut raises it, red eats, +5 doubles, and it sags when left alone', () => {
  const s = gate('charge', -2)
  const shoot = () => {
    s.units = []
    const u = spawn(s, 'soldier', 210, 399)
    u.shot = true
    passGates(s, u, 401)
    return u
  }
  assert.ok(shoot().dead, '−1: the chestnut is spent charging')
  assert.ok(shoot().dead)
  assert.ok(!shoot().dead)
  assert.equal(s.gates[0].charge, 1)
  for (let i = 0; i < 4; i++) shoot()
  assert.equal(s.gates[0].charge, 5)
  assert.equal(s.units.length, 2)
  cross(s) // a clone does not charge the gate
  assert.equal(s.gates[0].charge, 5)
  for (let i = 0; i < 40; i++) shoot()
  assert.equal(s.gates[0].charge, 20)
  assert.equal(s.units.length, 3)
  s.units = []
  run(s, 12)
  assert.equal(s.gates[0].charge, -2)
})

test('the three cannons: twin fires two wide lanes, ember lobs slow burning pine cones', () => {
  const fire = (cannon) => {
    const s = createState({ ...bare().level }, { cannon })
    run(s, 1, () => ({ ...idle, firing: true }))
    return s
  }
  const one = fire('chestnut'), two = fire('twin'), ember = fire('ember')
  assert.ok(ember.shots < one.shots)
  assert.ok(ember.units.every((u) => u.cone && u.fire && u.hp === 2))
  const spread = (s) => Math.max(...s.units.map((u) => u.x)) - Math.min(...s.units.map((u) => u.x))
  assert.ok(spread(two) > 60 && spread(one) < 45, `${spread(two)} vs ${spread(one)}`)
  assert.ok(Object.keys(CANNONS).every(isCannon) && !isCannon('x') && !isChampId('toString'))
})

const giant = (champ, extra = {}) => {
  const s = createState({ ...bare().level, ...extra }, { champ })
  s.rage = 1
  assert.ok(summonChamp(s))
  return [s, s.units.find((u) => u.kind === champ)]
}

test('turtle: slow, and the soldiers behind its shield cannot be hurt', () => {
  const [s, turtle] = giant('turtle')
  assert.ok(CHAMPS.turtle.speed < CHAMPS.scarab.speed / 2)
  const u = spawn(s, 'soldier', turtle.x + 20, turtle.y + 60)
  step(s, idle)
  assert.ok(u.shielded)
  spawn(s, 'enemy', u.x, u.y - 6)
  step(s, idle)
  assert.ok(!u.dead)
  const wide = spawn(s, 'enemy', turtle.x + 55, turtle.y - 8)
  step(s, idle)
  assert.ok(wide.dead, 'the open shell is wider than the turtle')
  run(s, 1)
  assert.ok(u.y > turtle.y, 'the army stays behind the shield')
})

test('dragonfly: flies over spike walls, bombs the enemy cannons and the fortress', () => {
  const [s] = giant('dragonfly', {
    fortHp: 1000, walls: [{ type: 'spike', x: 210, y: 400, w: 400, hp: 50 }],
    spawners: [{ x: 120, every: 99, delay: 99, count: 1, kind: 'enemy' }],
  })
  let bombs = 0, stunned = false
  for (let i = 0; i < 10 / STEP; i++) {
    step(s, idle)
    bombs += s.events.filter((e) => e.type === 'bomb').length
    stunned ||= s.spawners[0].stun > 0
    s.events.length = 0
  }
  assert.equal(bombs, DRAGONFLY_BOMBS)
  assert.ok(stunned)
  assert.equal(s.walls[0].hp, 50)
  assert.ok(s.fortHp < 850, `fort ${s.fortHp}`)
  assert.equal(s.units.length, 0)
})

test('boss shield turns soldiers away, but not from the open side', () => {
  const s = createState(5)
  const b = s.boss
  const at = (angle) => {
    const u = spawn(s, 'soldier', b.x + Math.cos(angle) * 40, b.y + Math.sin(angle) * 40)
    step(s, idle)
    assert.ok(u.dead)
  }
  b.t = (Math.PI / 2) / 1.5 // shield faces the army
  b.x = W / 2 + Math.sin(b.t * 0.7) * 110
  at(shieldAngle(b))
  assert.equal(b.hp, b.max)
  at(shieldAngle(b) + SHIELD_HALF + 0.6)
  assert.equal(b.hp, b.max - 1)
})

test('boss web locks the gates of one side for a while, after a warning', () => {
  const s = createState(15)
  s.boss.webT = 0
  step(s, idle)
  const warning = s.warnings.find((w) => w.type === 'web')
  assert.ok(warning && !s.web)
  run(s, WARN_TIME + 0.05)
  assert.equal(s.web.side, warning.side)
  const locked = s.gates.filter((g) => gateLocked(s, g))
  assert.ok(locked.length >= 1 && locked.length < s.gates.length)
  s.units = []
  const g = locked[0]
  const u = spawn(s, 'soldier', g.x, g.y - 1)
  passGates(s, u, g.y + 1)
  assert.equal(s.units.length, 1)
  run(s, 4.1)
  assert.equal(s.web, null)
})

test('kamikaze charge: lanes are marked 1.2s before the bombers run', () => {
  const s = createState(10)
  s.boss.kamiT = 0
  step(s, idle)
  assert.equal(s.warnings.filter((w) => w.type === 'kami').length, 2)
  run(s, WARN_TIME - 0.1)
  assert.ok(!s.units.some((u) => u.kind === 'bomber'))
  run(s, 0.2)
  assert.equal(s.units.filter((u) => u.kind === 'bomber').length, 4)
  assert.equal(WARN_TIME, 1.2)
})

test('heat bars breathe; a narrow bridge funnels both armies', () => {
  const bar = { type: 'heat', x: 210, y: 400, w: 200 }
  assert.deepEqual([0, 1.5, 2.5].map((t) => heat(bar, t).on), [false, false, true])
  const s = bare({ walls: [{ type: 'bridge', x: 210, y: 400, w: 100 }] })
  const u = spawn(s, 'soldier', 80, 422), e = spawn(s, 'enemy', 340, 378)
  run(s, 0.3)
  assert.ok(u.y >= 418 && u.x > 80)
  assert.ok(e.y <= 382 && e.x < 340)
})

test('each area boss awards its Spring Piece exactly once', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.deepEqual([4, 5, 10, 25].map(springFor), [0, 1, 2, 5])
  assert.deepEqual(loadSave().springs, [])
  for (let level = 1; level <= 25; level++) recordWin(level, 1)
  recordWin(5, 1)
  assert.deepEqual(loadSave().springs, [1, 2, 3, 4, 5])
  assert.equal(loadSave().level, 25)
  delete globalThis.localStorage
})

test('every cannon and giant can clear every boss', () => {
  for (const cannon of Object.keys(CANNONS)) for (const champ of Object.keys(CHAMPS)) for (const id of [5, 10, 15, 20, 25]) {
    const s = createState(id, { cannon, champ })
    for (let i = 0; i < 180 / STEP && (s.phase === 'play' || s.phase === 'loot'); i++) { step(s, botInput(s)); s.events.length = 0 }
    assert.equal(s.phase, 'win', `level ${id} with ${cannon} + ${champ}`)
  }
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
