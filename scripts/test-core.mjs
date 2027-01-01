/** Core rules of the battle simulation, run straight from the TypeScript sources. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  BUNDLES, BUNDLE_SKUS, COLLECTOR, RARITY, SKIN_PRICE as PRICE_OF, DEFAULT_SKINS, SKINS_OF, SKIN_IDS, SKIN_KINDS, collectorFrame, collectorPoints, kindOf, lookWith,
} from '../src/game/skins.ts'
import {
  CHEST_FLOOR, afkCapOf, badgeLevel, chestTimeMult, freeRerolls, lootMult, lootPayout, maxSpeed, monthlyDaysLeft,
} from '../src/game/perks.ts'
import { addPerkPoints, autoQueue, ownsProduct } from '../src/game/meta.ts'
import {
  SKIN_PRICE, buyKeys, claimCollector, claimKeys, claimMonthly, claimWeekly, freeTrialLeft, lookOf, offerCost, rerollPrice, takeFreeTrial,
} from '../src/game/shop.ts'
import { PRODUCTS } from '../src/game/products.ts'
import { test } from 'node:test'
import { LEVELS, sealFor, springFor } from '../src/game/levels.ts'
import { SWAP_ARC, beat, bridgeX, gateAt, ledgeAt, swapAt, windAt } from '../src/game/mechanics.ts'
import { MIN_CORRIDOR, validate } from './validate-levels.mjs'
import {
  GATE_GRACE, RED_MERCY, SHIELD_HALF, SURGE_GAP, SURGE_SIZE, SURGE_WARN, WARN_TIME, createLootState, createState, gateLocked, heat, nearMiss, revive, passGates, reward, shieldAngle, spawn, step, summonChamp,
} from '../src/game/sim.ts'
import { CANNONS, CHAMPS, DRAGONFLY_BOMBS, isCannon, isChampId } from '../src/game/arsenal.ts'
import { easeFor, loadSave, recordLoss, recordWin, writeSave } from '../src/storage.ts'
import {
  AFK_CAP, CARD_IDS, CHEST_TIME, LOGIN_GIFTS, chestReady, MAX_LEVEL, QUEST_IDS, addChest, afkPending, afkRate, cardCost, chestFor, claimAfk,
  claimLogin, claimQuest, equipCard,
  FIRST_CLEAR_SHARDS, trainEquipped, claimAllPass, claimPass, claimQuickAfk, dayKey, grantPurchase, passState, passTier, quickAfkLeft, restorePurchases, speedUpChest, tripleGears, loadoutOf, normalizeMeta, openChest, questState, rushCost, startUnlock, upgradeCard, upgradeWork, winBattle, workCost,
} from '../src/game/meta.ts'
import {
  BULK, GEAR_BAGS, PITY, RARE_CARDS, SHOP_CHESTS, VIP_AMBER, ZONE_TIME, buyGears, buyMarket, buyShopChest, buySkin, chestPrice,
  claimDailyGift, claimVip, equipSkin, gemAmount, grantProduct, normalizeShop, openShopChest, openZoneOffer, rerollMarket,
  rollShopDay, seeded, shopAlert, zoneOffer, comboReady, comboWorn, equipCombo, randomizeEquipped, resetDefaultSkins,
} from '../src/game/shop.ts'
import { acts, chapters, frontier } from '../src/game/chapters.ts'
import { FAST_WIN, winStars } from '../src/game/result.ts'
import { botInput } from '../src/game/bot.ts'
import {
  CANNON_MAX, CANNON_MIN, FIRE_MULT, FORT_Y, LOOT_TIME, MAX_ENEMIES, MAX_UNITS, RED_Y, STEP, W,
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

test('Iron Pincer: throws armored beetles twice the size, seals the fortress', () => {
  const s = createState(5)
  assert.equal(s.boss.hp, s.level.boss.hp)
  run(s, 3.2)
  const armored = s.units.find((u) => u.kind === 'armored')
  assert.equal(armored?.r, 18)
  s.units = []
  spawn(s, 'soldier', 20, FORT_Y + 8)
  step(s, idle)
  assert.equal(s.fortHp, s.level.fortHp)
})

test('10 biomes × 5 levels are well formed', () => {
  assert.equal(LEVELS.length, 50)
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
  assert.deepEqual(ops(2), ['mul3', 'mul2', 'sub2'])
  assert.ok(LEVELS.slice(1).every((l) => l.gates.some((g) => g.op === 'sub')), 'a red gate from level 2 on')
  assert.equal(LEVELS[0].surge, undefined, 'no counter-attack on the first level')
  assert.deepEqual([LEVELS[1].surge.at, LEVELS[1].surge.armored, LEVELS[1].surge.first > 300], [[0.3], 0, true], 'level 2: one late, light push')
  assert.ok(LEVELS.slice(2).every((l) => l.surge && l.surge.every >= SURGE_GAP && l.surge.every <= 12))
  assert.ok(SURGE_GAP >= 7, 'the shared surge budget')
  assert.ok(LEVELS.slice(0, 4).every((l) => !l.surge?.armored), 'no armoured waves early')
  const reds = LEVELS.flatMap((l) => l.gates.filter((g) => g.op === 'sub').map((g) => [l.id, g.n]))
  assert.ok(reds.every(([id, n]) => n <= (id <= 3 ? 2 : id <= 7 ? 3 : 6)), 'red gates stay gentle early on')
  assert.deepEqual(ops(3), ['mul3', 'sub2'])
  assert.ok(ops(4).includes('fire1') && LEVELS[3].walls.some((w) => w.type === 'bar'))
  const has = (area, type) => LEVELS.filter((l) => l.area === area).every((l) => l.walls.some((w) => w.type === type) || l.id % 5 === 1)
  assert.ok(has(2, 'pot') && has(3, 'bridge') && has(4, 'heat'))
  assert.deepEqual(LEVELS.filter((l) => l.boss).map((l) => l.boss.kind), ['pincer', 'cactus', 'crab', 'furnace', 'king', 'mantis', 'termite', 'koi', 'spore', 'miller'])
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

test('a bomb that fells the fortress while others are in the air does not crash', () => {
  const s = bare({ fortHp: 100 })
  s.fortHp = 1
  s.bombs.push({ x: 210, y: FORT_Y + 8, t: 1 }, { x: 210, y: FORT_Y + 8, t: 0 })
  step(s, idle)
  assert.equal(s.phase, 'loot')
  assert.equal(s.bombs.length, 0)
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
  assert.equal(s.warnings.length, 0, 'no boss special during the opening grace')
  s.surgeGap = 0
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
  s.surgeGap = 0 // past the opening grace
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
  assert.equal(loadSave().chestSlots.filter(Boolean).length, 3, 'wins fill the three chest slots and no more')
  assert.equal(recordWin(1, 1), null)
  assert.deepEqual(loadSave().springs, [1, 2, 3, 4, 5])
  assert.equal(loadSave().level, 26, 'Act 2 opens')
  delete globalThis.localStorage
})

test('every cannon and giant can clear every boss', () => {
  for (const cannon of Object.keys(CANNONS)) for (const champ of Object.keys(CHAMPS)) for (const id of BOSS_LEVELS) {
    const s = createState(id, { cannon, champ, ...zoneCards(id) })
    for (let i = 0; i < 180 / STEP && (s.phase === 'play' || s.phase === 'loot'); i++) { step(s, botInput(s)); s.events.length = 0 }
    assert.equal(s.phase, 'win', `level ${id} with ${cannon} + ${champ}`)
  }
})

test('balance: the autopilot wins every level; doing nothing loses where beetles attack', () => {
  for (const level of LEVELS) {
    const s = createState(level, zoneCards(level.id))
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

const BOSS_LEVELS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]

/** Card levels a free player holds on arriving in a level's area. */
const zoneCards = (id) => { const lv = Math.ceil(id / 5); return { cannonLv: lv, soldierLv: lv, champLv: lv } }

/* ---------- counter-attacks ---------- */

const besieged = () => bare({
  fortHp: 1000, spawners: [{ x: 210, every: 999, delay: 999, count: 5, kind: 'enemy' }],
  surge: { first: 9, every: 9, armored: 2 },
})
const beetles = (s, kind) => s.units.filter((u) => u.team === 1 && u.kind === kind).length

test('a wave is announced, then pours out 1.8× a volley behind armour', () => {
  const s = besieged()
  run(s, 9.1)
  assert.equal(s.incoming?.kind, 'wave')
  assert.equal(s.units.length, 0)
  run(s, SURGE_WARN)
  assert.equal(s.incoming, null)
  assert.deepEqual([beetles(s, 'enemy'), beetles(s, 'armored')], [Math.round(5 * SURGE_SIZE), 2])
})

test('falling to 65% and 30% health calls reinforcements, once each', () => {
  const s = besieged()
  for (const [hp, count] of [[660, 0], [640, 1], [500, 1], [290, 2], [100, 2]]) {
    s.fortHp = hp
    s.surgeT = 99
    s.surgeGap = 0
    run(s, SURGE_WARN + 0.1)
    assert.equal(s.reinforced, count, `at ${hp}`)
    s.units = []
  }
  const t = besieged()
  t.fortHp = 640
  run(t, SURGE_WARN + 0.1)
  assert.ok(beetles(t, 'bomber') && beetles(t, 'armored'), 'runners and armour')
})

test('two counter-attacks never pour out within the gap of each other', () => {
  const s = besieged()
  const poured = []
  s.fortHp = 100 // both reinforcements are due at once, with the regular wave close behind
  for (let i = 0; i < 40 / STEP; i++) {
    step(s, { x: 210, firing: false, summon: false })
    if (s.events.some((e) => e.type === 'wave')) poured.push(s.time)
    s.events.length = 0
    s.units = []
  }
  assert.ok(poured.length >= 3, `waves ${poured.length}`)
  for (let i = 1; i < poured.length; i++) assert.ok(poured[i] - poured[i - 1] >= SURGE_GAP, `${poured}`)
})

test('surge budget: waves, reinforcements and boss specials never stack, on any level', () => {
  for (const level of LEVELS) {
    const s = createState(level)
    let free = 0, last = ''
    for (let i = 0; i < 100 / STEP && (s.phase === 'play' || s.phase === 'loot'); i++) {
      step(s, botInput(s))
      // A warning lands after its own delay; the next one may not even be announced until the budget is back.
      const notes = s.events.filter((e) => e.type === 'surge' || e.type === 'warn')
      assert.ok(notes.length <= 1, `level ${level.id}: two at once at ${s.time.toFixed(1)}s`)
      for (const e of notes) {
        assert.ok(s.time >= free - 1e-6, `level ${level.id}: ${e.type} at ${s.time.toFixed(1)}s, ${last} still holds until ${free.toFixed(1)}s`)
        free = s.time + (e.type === 'warn' ? WARN_TIME : SURGE_WARN) + SURGE_GAP
        last = e.type
      }
      s.events.length = 0
    }
  }
})

test('every level has a safe way past its red gates and walls', () => {
  const at = (o, t) => (o.amp ? o.x + Math.sin(t * (o.speed ?? 1) + (o.phase ?? 0)) * o.amp : o.x)
  const lanes = Array.from({ length: (CANNON_MAX - CANNON_MIN) / 4 + 1 }, (_, i) => CANNON_MIN + i * 4)
  for (const l of LEVELS) {
    let paired = 0, samples = 0
    for (let t = 0; t < 60; t += 0.1) {
      const where = (g) => gateAt(l, l.gates.indexOf(g), t).x
      const clear = lanes.filter((x) => l.gates.every((g) => g.op !== 'sub' || Math.abs(x - where(g)) > g.w / 2 - RED_MERCY))
      assert.ok(clear.length >= 10, `level ${l.id}: the red gates leave no room at ${t.toFixed(1)}s`)
      samples++
      if (clear.some((x) => l.gates.some((g) => g.op !== 'sub' && Math.abs(x - where(g)) <= g.w / 2 + GATE_GRACE))) paired++
      for (const w of l.walls) {
        if (w.type === 'bridge') { assert.ok(w.w >= 100, `level ${l.id}: bridge too narrow`); continue }
        const row = l.walls.filter((o) => o.type !== 'bridge' && Math.abs(o.y - w.y) < 20)
        assert.ok(lanes.some((x) => row.every((o) => Math.abs(x - at(o, t)) > o.w / 2)), `level ${l.id}: wall row ${w.y} is shut at ${t.toFixed(1)}s`)
      }
    }
    assert.ok(paired === samples, `level ${l.id}: a helpful gate beside the red one only ${paired}/${samples}`)
  }
})

test('anti-frustration: two straight defeats ease the beetles, a win resets, test links never save', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const ease = (level) => easeFor(loadSave(), level)
  recordLoss(3)
  assert.equal(ease(3), 0, 'one defeat changes nothing')
  recordLoss(3)
  assert.ok(Math.abs(ease(3) - 0.07) < 1e-9)
  assert.equal(ease(4), 0, 'only on that level')
  for (let i = 0; i < 5; i++) recordLoss(3)
  assert.equal(ease(3), 0.15, 'capped')
  recordWin(3, 1)
  assert.equal(ease(3), 0)
  assert.deepEqual(loadSave().defeats, { level: 0, count: 0 })
  delete globalThis.localStorage

  const plain = createState(8), eased = createState(8, { ease: 0.15 })
  assert.equal(plain.ease, 0, 'off unless asked for')
  run(plain, 8); run(eased, 8)
  assert.ok(eased.units.length < plain.units.length, 'fewer beetles')
  run(eased, 60)
  assert.equal(eased.phase, 'lose', 'idling still loses')
})

test('a free player reaches each area’s card level by moving forward, with no chest opened', () => {
  let m = fresh()
  for (let level = 1; level <= 45; level++) {
    // The level's gears and a modest coin bonus.
    m = trainEquipped({ ...m, gears: m.gears + LEVELS[level - 1].gears + 30 }, level)
    for (let again = true; again;) {
      again = false
      const low = Object.values(m.equipped).sort((a, b) => m.cards[a].level - m.cards[b].level)
      for (const id of low) { const up = upgradeCard(m, id, NOON); if (up) { m = up; again = true; break } }
    }
    if (level % 5 === 0) {
      const want = level / 5 + 1
      for (const id of Object.values(m.equipped)) assert.ok(m.cards[id].level >= want, `area ${want}: ${id} is Lv.${m.cards[id].level}`)
    }
  }
})

test('beetles past the cap are folded together, keeping their strength', () => {
  const s = bare()
  for (let i = 0; i < MAX_ENEMIES + 40; i++) spawn(s, 'enemy', 100, 300)
  assert.equal(s.units.length, MAX_ENEMIES)
  assert.equal(s.units.reduce((n, u) => n + u.hp, 0), MAX_ENEMIES + 40)
  assert.ok(spawn(s, 'armored', 100, 300), 'armour keeps its own shape')
})

/* ---------- retention loop ---------- */
const NOON = new Date(2027, 0, 10, 12).getTime()
const HOUR = 3_600_000
const fresh = (extra = {}) => normalizeMeta(extra, NOON)

test('a new player, and a Prompt 3 save, get complete data without losing progress', () => {
  const m = fresh()
  assert.deepEqual(m.chestSlots, [{ tier: 'wood', readyAt: 0 }, null, null])
  assert.deepEqual(m.equipped, { cannon: 'chestnut', soldier: 'wood', champ: 'scarab' })
  assert.deepEqual(CARD_IDS.filter((id) => m.cards[id].level), ['chestnut', 'wood', 'scarab'])
  const store = new Map([['timber-rush:v1', JSON.stringify({ level: 12, gears: 900, springs: [1, 2], seenIntro: true })]])
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const save = loadSave(NOON)
  assert.deepEqual([save.level, save.gears, save.musicShards, save.seenIntro], [12, 900, 2, true])
  writeSave(save)
  assert.deepEqual(loadSave(NOON), save)
  delete globalThis.localStorage
  // Damaged data and a locked card as equipment fall back safely.
  const bad = fresh({ gears: -5, equipped: { cannon: 'ember' }, cards: { chestnut: { level: 99 } }, chestSlots: [{ tier: 'gold' }], afkLastClaimAt: NOON + HOUR })
  assert.deepEqual([bad.gears, bad.equipped.cannon, bad.cards.chestnut.level, bad.chestSlots[0], bad.afkLastClaimAt], [0, 'chestnut', MAX_LEVEL, null, NOON])
})

test('cards: unlock, upgrade to 20, equip, and the levels reach the battle', () => {
  let m = fresh({ gears: 1e6, cards: Object.fromEntries(CARD_IDS.map((id) => [id, { shards: 1e4 }])) })
  assert.equal(equipCard(m, 'twin'), null)
  const cost = cardCost(0)
  m = upgradeCard(m, 'twin', NOON)
  assert.deepEqual([m.cards.twin.level, m.cards.twin.shards, m.gears], [1, 1e4 - cost.shards, 1e6 - cost.gears])
  for (const id of ['twin', 'pine', 'turtle']) {
    while (m.cards[id].level < MAX_LEVEL) m = upgradeCard(m, id, NOON)
    m = equipCard(m, id)
  }
  assert.equal(upgradeCard(m, 'twin', NOON), null)
  assert.equal(upgradeCard(fresh(), 'twin', NOON), null, 'no shards, no unlock')

  const base = createState(1), max = createState(1, loadoutOf(m))
  assert.deepEqual([max.cannon, max.soldier, max.champ], ['twin', 'pine', 'turtle'])
  const volley = (s) => { run(s, 0.02, () => ({ ...idle, firing: true })); return s }
  volley(base); volley(max)
  assert.ok(max.fireCool < base.fireCool, 'faster fire')
  assert.ok(max.units[0].hp > base.units[0].hp, 'tougher soldiers')
  for (const s of [base, max]) { s.rage = 1; assert.ok(summonChamp(s)) }
  const champ = (s) => s.units.find((u) => u.kind === s.champ)
  assert.ok(Math.abs(champ(max).hp - CHAMPS.turtle.hp * (1 + 0.07 * (MAX_LEVEL - 1))) < 1e-6, 'stronger giant')
  const charge = (s) => { s.rage = 0; spawn(s, 'enemy', 210, 500); spawn(s, 'soldier', 210, 502); run(s, 0.02); return s.rage }
  assert.ok(charge(createState(1, { champLv: MAX_LEVEL })) > charge(createState(1)), 'faster rage')
})

test('soldier cards behave differently, and −N still eats whole soldiers when they are trained', () => {
  const trained = gate('sub', 4)
  trained.mods.unit = 1.56
  for (let i = 0; i < 6; i++) { const u = spawn(trained, 'soldier', 210, 399, undefined, 1.56); passGates(trained, u, 401) }
  assert.equal(trained.units.filter((u) => !u.dead).length, 2)

  const hit = (soldier) => {
    const s = createState({ id: 1, area: 1, fortHp: 100, gears: 1, gates: [], walls: [], spawners: [] }, { soldier })
    const u = spawn(s, 'soldier', 210, 500), e = spawn(s, 'enemy', 210, 465)
    u.age = 1
    step(s, idle)
    return { u, e }
  }
  assert.ok(!hit('wood').e.dead, 'wood cannot reach yet')
  const ranged = hit('pine')
  assert.ok(ranged.e.dead && !ranged.u.dead && ranged.u.hp === 0.5)
  const s = createState(1, { soldier: 'bronze' })
  step(s, { ...idle, firing: true })
  assert.ok(s.units.every((u) => u.brass))
})

test('every soldier can clear every boss at its area’s card level', () => {
  for (const soldier of ['pine', 'bronze']) for (const id of BOSS_LEVELS) {
    const s = createState(id, { soldier, ...zoneCards(id) })
    for (let i = 0; i < 180 / STEP && (s.phase === 'play' || s.phase === 'loot'); i++) { step(s, botInput(s)); s.events.length = 0 }
    assert.equal(s.phase, 'win', `level ${id} with ${soldier}`)
  }
})

test('chests: three slots, timers, amber rush and loot', () => {
  assert.deepEqual([1, 3, 5].map(chestFor), ['wood', 'bronze', 'royal'])
  let m = fresh({ amber: 3 })
  const first = openChest(m, 0, NOON)
  assert.equal(first.meta.chestSlots[0], null)
  assert.equal(first.meta.gears, first.loot.gears)
  assert.deepEqual([first.meta.cards.twin.shards, questState(first.meta, 'chest', NOON).ready], [10, true])
  assert.equal(openChest(first.meta, 0, NOON), null)

  m = winBattle(first.meta, 1, 20, NOON).meta
  m = winBattle(m, 3, 20, NOON).meta
  m = winBattle(m, 5, 20, NOON).meta
  assert.deepEqual(m.chestSlots.map((c) => c.tier), ['wood', 'bronze', 'royal'])
  const full = winBattle(m, 1, 20, NOON)
  assert.deepEqual([full.chest, full.meta.gears, addChest(m, 'wood')], [null, m.gears + 20, null])

  assert.equal(openChest(m, 0, NOON), null, 'locked')
  m = startUnlock(m, 0, NOON)
  assert.equal(m.chestSlots[0].readyAt, NOON + CHEST_TIME.wood)
  assert.equal(openChest(m, 0, NOON + CHEST_TIME.wood - 1), null)
  assert.ok(openChest(m, 0, NOON + CHEST_TIME.wood))
  assert.equal(rushCost(m.chestSlots[2], NOON), 12)
  assert.equal(openChest({ ...m, amber: 11 }, 2, NOON, true), null)
  const rushed = openChest({ ...m, amber: 12 }, 2, NOON, true)
  assert.equal(rushed.meta.amber, rushed.loot.amber)
})

test('workshop upgrades cost gears, respect progress, and speed up idle income capped at 12h', () => {
  let m = fresh({ gears: 1000, afkLastClaimAt: NOON })
  assert.equal(upgradeWork(m, 2, 0, 1, NOON), null, 'area not reached')
  const rate = afkRate(m)
  m = upgradeWork(m, 1, 0, 1, NOON)
  assert.deepEqual([m.workshopLevels[0][0], m.gears], [1, 1000 - workCost(1, 0)])
  assert.ok(afkRate(m) > rate)
  for (let i = 0; i < 2; i++) m = upgradeWork(m, 1, 0, 1, NOON)
  assert.equal(upgradeWork(m, 1, 0, 1, NOON), null, 'maxed')

  assert.equal(AFK_CAP, 12 * HOUR)
  assert.equal(afkPending(m, NOON + 12 * HOUR), afkRate(m) * 12)
  assert.equal(afkPending(m, NOON + 500 * HOUR), afkRate(m) * 12)
  assert.equal(afkPending(m, NOON - HOUR), 0)
  const got = claimAfk(m, NOON + 500 * HOUR)
  assert.equal(got.meta.gears, m.gears + afkRate(m) * 12)
  assert.equal(claimAfk(got.meta, NOON + 500 * HOUR), null)
})

test('7-day gift: once a day, in order, then wraps', () => {
  let m = fresh()
  const day = (i) => NOON + i * 24 * HOUR
  const got = []
  for (let i = 0; i < 7; i++) {
    const r = claimLogin(m, day(i))
    assert.equal(claimLogin(r.meta, day(i) + HOUR), null)
    m = r.meta
    got.push(r.loot)
  }
  assert.equal(LOGIN_GIFTS.length, 7)
  assert.equal(got[1].unlocked, 'twin')
  assert.deepEqual(got[4].chests, ['royal'])
  assert.equal(got[6].unlocked, 'turtle')
  assert.equal(m.loginDay, 1)
  assert.equal(claimLogin(m, day(3)), null, 'a clock set back gives nothing')
  // Day 5 with every slot taken still pays out.
  const full = fresh({ loginDay: 5, chestSlots: [{ tier: 'wood' }, { tier: 'wood' }, { tier: 'wood' }] })
  assert.ok(claimLogin(full, NOON).loot.gears > 0)
})

test('daily quests pay once and reset at the next day', () => {
  let m = fresh()
  assert.equal(QUEST_IDS.length, 5)
  assert.equal(claimQuest(m, 'win1', NOON), null)
  for (let i = 0; i < 3; i++) m = winBattle(m, 1, 0, NOON).meta
  m = claimQuest(m, 'win1', NOON)
  m = claimQuest(m, 'win3', NOON)
  assert.deepEqual([m.gears, m.amber], [180, 5])
  assert.equal(claimQuest(m, 'win1', NOON), null)
  const tomorrow = NOON + 24 * HOUR
  assert.deepEqual(questState(m, 'win1', tomorrow), { have: 0, goal: 1, claimed: false, ready: false })
  assert.deepEqual(normalizeMeta(m, tomorrow).dailyQuests, { date: '2027-01-11', progress: {}, claimed: [] })
})

/* ---------- Prompt 5: store, rewarded placements, pass, revive, languages ---------- */

const T0 = new Date(2027, 0, 5, 12).getTime()
const meta = (extra = {}) => normalizeMeta(extra, T0)

test('old saves get an empty store: nothing bought, pass at zero', () => {
  const m = meta({ gears: 50 })
  assert.equal(m.noAds || m.starterBought || m.passPremium, false)
  assert.equal(m.passPoints, 0)
  assert.deepEqual([m.ownedSkins, m.equippedCannonSkin, m.equippedUnitSkin], [DEFAULT_SKINS, 'oak_default', 'leaf_default'])
  assert.deepEqual([m.goldenKeys, m.monthlyVipExpiresAt, m.perkPoints, m.equippedSquirrelSkin], [0, 0, 0, 'squirrel_classic'])
  assert.deepEqual(m.passClaimed, { free: [], royal: [] })
})

test('starter pack: ember cannon, 300 amber and a royal chest, once', () => {
  const got = grantPurchase(meta(), 'first_purchase', T0)
  assert.equal(got.meta.cards.ember.level, 1)
  assert.equal(got.meta.amber, 303)
  assert.equal(got.meta.chestSlots.filter((c) => c?.tier === 'royal').length, 1)
  assert.equal(grantPurchase(got.meta, 'first_purchase', T0), null)
})

test('starter pack with all chest slots full opens the chest on the spot', () => {
  const full = meta({ chestSlots: [{ tier: 'wood' }, { tier: 'wood' }, { tier: 'wood' }] })
  const got = grantPurchase(full, 'first_purchase', T0)
  assert.ok(got.meta.amber > 303 && got.meta.gears > 0)
  assert.equal(got.meta.amber - full.amber, got.loot.amber)
})

test('restore brings back what lasts, never amber or chests', () => {
  const { meta: m, restored } = restorePurchases(meta(), ['first_purchase', 'no_ads_vip', 'timber_pass', 'amber_200', 'zone_1'])
  assert.equal(restored, 3)
  assert.ok(m.noAds && m.passPremium && m.starterBought && m.cards.ember.level === 1)
  assert.equal(m.amber, 3)
  assert.equal(restorePurchases(m, ['no_ads_vip']).restored, 0)
})

test('rewarded: triple gears, chest −2h, quick idle gears twice a day', () => {
  assert.equal(tripleGears(meta({ gears: 100 }), 40).meta.gears, 180)
  const m = meta({ chestSlots: [{ tier: 'royal', readyAt: T0 + 3 * 3600_000 }, { tier: 'wood', readyAt: T0 + 60_000 }, { tier: 'wood' }] })
  assert.equal(speedUpChest(m, 0, T0).chestSlots[0].readyAt, T0 + 3600_000)
  assert.ok(chestReady(speedUpChest(m, 1, T0).chestSlots[1], T0 - 1000), 'ready even to a clock that ticks once a second')
  assert.equal(speedUpChest(m, 2, T0), null, 'a chest that is not counting cannot be sped up')
  const once = claimQuickAfk(meta(), T0)
  assert.equal(once.loot.gears, afkRate(meta()) * 2)
  const twice = claimQuickAfk(once.meta, T0).meta
  assert.equal(quickAfkLeft(twice, T0), 0)
  assert.equal(claimQuickAfk(twice, T0), null)
  assert.equal(quickAfkLeft(twice, T0 + 86_400_000), 2)
})

test('pass: points from wins and quests open tiers, royal needs the pass, tier 20 gives the golden cannon', () => {
  let m = winBattle(meta(), 1, 10, T0).meta
  assert.deepEqual([m.passPoints, passTier(m)], [10, 1])
  assert.equal(claimQuest(m, 'win1', T0).passPoints, 15)
  assert.equal(passState(m, 1, 'free'), 'ready')
  assert.equal(passState(m, 1, 'royal'), 'premium')
  assert.equal(passState(m, 2, 'free'), 'locked')
  m = claimPass(m, 1, 'free', T0).meta
  assert.equal(claimPass(m, 1, 'free', T0), null)
  for (let i = 0; i < 30; i++) m = winBattle(m, 1, 0, T0).meta
  assert.equal(passTier(m), 20)
  m = grantPurchase(m, 'timber_pass', T0).meta
  assert.ok(!m.ownedSkins.includes('cannon_gold'))
  assert.equal(buySkin({ ...m, amber: 9999 }, 'cannon_gold'), null, 'the golden cannon cannot be bought')
  const skin = claimPass(m, 20, 'royal', T0)
  assert.ok(skin.loot.skin === 'cannon_gold' && skin.meta.equippedCannonSkin === 'cannon_gold')

  // With free slots the pass chests wait in the Arena; with none they open on the spot.
  const all = claimAllPass({ ...m, chestSlots: [null, null, null] }, T0)
  // Tiers 5 and 15 hand over keys, tier 10 the stardust trail; the free track keeps its chest.
  assert.ok(all.loot.skin && all.loot.gears > 0 && all.loot.amber > 0 && all.loot.chests.length === 1)
  assert.equal(all.meta.goldenKeys, 2)
  assert.ok(all.meta.ownedSkins.includes('trail_stardust'))
  assert.equal(claimAllPass(m, T0).loot.chests, undefined)
  assert.equal(claimAllPass(all.meta, T0), null)
  assert.equal(all.meta.passClaimed.royal.length, 20)
  // An old save: one tier per win, and the golden cannon was a switch.
  const old = meta({ passWins: 7, goldOn: true, passClaimed: { royal: [20] } })
  assert.deepEqual([old.passPoints, old.equippedCannonSkin], [70, 'cannon_gold'])
  assert.equal(meta({ goldOn: true }).equippedCannonSkin, 'oak_default', 'not earned, not worn')
})

/* ---------- the shop ---------- */

const shopper = (extra = {}) => {
  const m = normalizeMeta(extra, T0)
  return { ...m, ...normalizeShop(extra, m, T0), springs: extra.springs ?? [] }
}
const DAY = 86_400_000

test('shop: a save from before the shop keeps its progress and today’s market gift stays claimed', () => {
  const m = shopper({ gears: 77, freeClaimedOn: dayKey(T0) })
  assert.deepEqual([m.gears, m.dailyFreeGiftClaimed, m.dailyMarketOffers.length, m.chestPityRoyal], [77, true, 6, 0])
  const damaged = shopper({ dailyMarketOffers: [{ card: 'x' }], chestPityRoyal: 99, purchasedGemTiers: ['amber_80', 'nope'], equippedUnitSkin: 'hat_bronze' })
  assert.deepEqual([damaged.dailyMarketOffers.length, damaged.chestPityRoyal, damaged.purchasedGemTiers, damaged.equippedUnitSkin],
    [6, PITY - 1, ['amber_80'], 'leaf_default'])
})

test('shop: the free gift comes back each day, never for a clock set back', () => {
  const first = claimDailyGift(shopper(), T0)
  assert.ok(first.loot.gears === 80 || first.loot.amber === 15)
  assert.equal(claimDailyGift(first.meta, T0 + 3600_000), null)
  const next = claimDailyGift(first.meta, T0 + DAY)
  assert.notDeepEqual(next.loot, first.loot, 'gears and amber take turns')
  assert.equal(claimDailyGift(next.meta, T0), null)
})

test('shop chests: price, the free wooden one, the ×10 discount and honest odds', () => {
  const free = buyShopChest(shopper({ amber: 0 }), 'wood', T0, 1, true)
  assert.ok(free.loot.gears >= 60 && free.loot.gears <= 100 && free.loot.shards.length === 1)
  assert.equal(buyShopChest(free.meta, 'wood', T0, 1, true), null, 'once a day')
  assert.ok(buyShopChest(free.meta, 'wood', T0 + DAY, 1, true))
  assert.equal(buyShopChest(shopper({ amber: 9999 }), 'royal', T0, 1, true), null, 'only wood is free')
  assert.equal(buyShopChest(shopper({ amber: 119 }), 'bronze', T0), null)
  assert.equal(chestPrice('royal', BULK), 2700)
  const ten = buyShopChest(shopper({ amber: 2700 }), 'royal', T0, BULK)
  assert.equal(ten.meta.amber, 0)
  assert.equal(ten.meta.shopChestsOpened, 10)
  assert.equal(ten.loot.shards.reduce((n, [, v]) => n + v, 0), 10 * 3 * 15)
  for (const [id, n] of ten.loot.shards) assert.equal(ten.meta.cards[id].shards, n, 'shards land on the cards')
  assert.equal(ten.meta.gears, ten.loot.gears)
  assert.equal(questState(ten.meta, 'chest', T0).ready, true)

  const rng = seeded(7)
  for (const tier of ['wood', 'bronze', 'royal']) {
    let rare = 0, stacks = 0, m = shopper()
    for (let i = 0; i < 6000; i++) {
      // Pity would raise the royal rate above the per-stack figure.
      const got = openShopChest({ ...m, chestPityRoyal: 0 }, tier, rng)
      stacks += got.loot.shards.length
      rare += got.loot.shards.filter(([id]) => RARE_CARDS.includes(id)).length
    }
    assert.ok(Math.abs(rare / stacks - SHOP_CHESTS[tier].rare) < 0.008, `${tier}: ${rare / stacks}`)
  }
})

test('royal pity: ten chests in a row always hold a rare stack', () => {
  const never = () => 0.999999 // the worst luck there is
  let m = shopper()
  const rareAt = []
  for (let i = 1; i <= 30; i++) {
    const got = openShopChest(m, 'royal', never)
    m = got.meta
    if (got.loot.shards.some(([id]) => RARE_CARDS.includes(id))) rareAt.push(i)
  }
  assert.deepEqual(rareAt, [10, 20, 30])
  assert.equal(openShopChest(shopper({ chestPityRoyal: 4 }), 'royal', () => 0).meta.chestPityRoyal, 0, 'a lucky rare resets the count')
  assert.equal(openShopChest(shopper({ chestPityRoyal: 4 }), 'wood', never).meta.chestPityRoyal, 4, 'other chests leave it alone')
})

test('daily market: six offers, the first free, one free reroll then amber or an ad', () => {
  let m = shopper({ gears: 1e5, amber: 1000 })
  assert.equal(m.dailyMarketOffers.length, 6)
  assert.deepEqual(m.dailyMarketOffers[0].cost, {})
  assert.deepEqual(shopper({ gears: 1e5 }).dailyMarketOffers, shopper().dailyMarketOffers, 'fixed for the day')
  assert.equal(m.dailyMarketOffers[5].off, 20)
  assert.equal(new Set(m.dailyMarketOffers.slice(1).map((o) => o.card)).size, 5)
  const free = buyMarket(m, 0, T0)
  assert.equal(free.meta.amber, m.amber)
  assert.equal(buyMarket(free.meta, 0, T0), null)
  const card = buyMarket(free.meta, 1, T0)
  const offer = m.dailyMarketOffers[1]
  assert.equal(card.meta.cards[offer.card].shards, offer.amount)
  assert.deepEqual([card.meta.gears, card.meta.amber], [1e5 - (offer.cost.gears ?? 0), 1000 - (offer.cost.amber ?? 0)])

  const once = rerollMarket(card.meta, T0)
  assert.equal(once.amber, card.meta.amber, 'first reroll free')
  assert.ok(once.dailyMarketOffers[0].sold, 'the free slot cannot be claimed twice')
  assert.ok(!once.dailyMarketOffers[1].sold)
  assert.equal(rerollMarket(once, T0).amber, once.amber - 20)
  assert.equal(rerollMarket(once, T0, true).amber, once.amber, 'or a watched ad')
  assert.equal(rerollMarket(rerollMarket(once, T0), T0), null, 'two a day')
  assert.equal(rerollMarket({ ...once, amber: 19 }, T0), null)
  const tomorrow = rollShopDay(rerollMarket(once, T0), T0 + DAY)
  assert.deepEqual([tomorrow.dailyShopRerollsUsed, tomorrow.dailyMarketOffers[0].sold], [0, false])
})

test('gem packs double once each; gear bags spend amber', () => {
  const a = grantProduct(shopper(), 'amber_80', T0)
  assert.equal(a.loot.amber, 160)
  assert.equal(grantProduct(a.meta, 'amber_80', T0).loot.amber, 80)
  assert.equal(gemAmount(a.meta, 'amber_1300'), 2600, 'every tier has its own first time')
  assert.equal(grantProduct(a.meta, 'amber_550', T0).loot.amber, 1100)
  const bag = buyGears(shopper({ amber: 40 }), 0)
  assert.deepEqual([bag.meta.gears, bag.meta.amber, GEAR_BAGS[1].gears], [500, 0, 1600])
  assert.equal(buyGears(shopper({ amber: 109 }), 1), null)
})

test('zone offer: opens when an area boss falls, lasts 24h, sells once', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  recordWin(4, 1, T0)
  assert.equal(zoneOffer(loadSave(T0), T0), null)
  recordWin(5, 1, T0)
  const won = loadSave(T0)
  delete globalThis.localStorage
  const offer = zoneOffer(won, T0)
  assert.deepEqual([offer.zone, offer.sku, offer.amber, offer.gears, offer.left], [1, 'zone_1', 200, 500, ZONE_TIME])
  assert.equal(openZoneOffer(won, T0 + 1000), null, 'the clock starts once')
  assert.equal(zoneOffer(won, T0 + ZONE_TIME), null)
  const got = grantProduct({ ...won, chestSlots: [null, null, null] }, 'zone_1', T0)
  assert.deepEqual([got.loot.amber, got.loot.gears, got.loot.chests], [200, 500, ['royal']])
  assert.equal(zoneOffer(got.meta, T0), null)
  assert.equal(grantProduct(got.meta, 'zone_1', T0), null)
})

test('skins: bought once with amber, worn at will, looks only', () => {
  assert.equal(buySkin(shopper({ amber: 249 }), 'cannon_red'), null)
  const red = buySkin(shopper({ amber: 400 }), 'cannon_red')
  assert.deepEqual([red.amber, red.equippedCannonSkin], [150, 'cannon_red'])
  assert.equal(buySkin(red, 'cannon_red'), null)
  const hat = buySkin(red, 'hat_autumn')
  assert.deepEqual([hat.amber, hat.equippedUnitSkin, hat.equippedCannonSkin], [0, 'hat_autumn', 'cannon_red'])
  assert.equal(equipSkin(hat, 'oak_default').equippedCannonSkin, 'oak_default')
  assert.equal(equipSkin(hat, 'cannon_snow'), null)
  assert.deepEqual(loadoutOf(hat), loadoutOf(shopper()), 'no pay-to-win')
})

test('VIP amber once a day, and the red dot follows what is free', () => {
  assert.equal(claimVip(shopper(), T0), null)
  const vip = shopper({ noAds: true })
  const got = claimVip(vip, T0)
  assert.equal(got.meta.amber - vip.amber, VIP_AMBER)
  assert.equal(claimVip(got.meta, T0), null)
  assert.ok(claimVip(got.meta, T0 + DAY))

  const idle = claimDailyGift(shopper(), T0).meta
  assert.ok(shopAlert(idle, T0, true), 'free chest left')
  assert.ok(!shopAlert(idle, T0, false))
  const spent = buyShopChest(idle, 'wood', T0, 1, true).meta
  assert.ok(!shopAlert(spent, T0, true))
  assert.ok(shopAlert(winBattle(spent, 1, 0, T0).meta, T0, true), 'a pass tier to claim')
  assert.ok(shopAlert({ ...spent, noAds: true }, T0, true), 'VIP amber')
  assert.ok(shopAlert(spent, T0 + DAY, false), 'a new day')
})

test('near-miss revive throws every beetle back and the battle goes on', () => {
  const s = bare({ fortHp: 100 })
  s.fortHp = 30
  const bug = spawn(s, 'enemy', 200, RED_Y - 2)
  run(s, 1)
  assert.equal(s.phase, 'lose')
  assert.ok(nearMiss(s))
  assert.ok(revive(s))
  assert.equal(s.phase, 'play')
  assert.ok(bug.y < 260)
  assert.equal(revive(s), false, 'only a lost battle can be revived')
  s.fortHp = 90
  assert.ok(!nearMiss(s))
})

test('browser language tags map to a supported language, never ru', async () => {
  const { LANGS, detectLang } = await import('../src/i18n/index.ts')
  assert.equal(LANGS.length, 12)
  assert.ok(!LANGS.includes('ru'))
  for (const [tag, want] of [['vi-VN', 'vi'], ['zh-Hant-HK', 'zh-TW'], ['zh', 'zh-CN'], ['pt-BR', 'pt'], ['in-ID', 'id'], ['ru-RU', 'en']]) {
    assert.equal(detectLang(tag), want)
  }
})

test('store prices follow the country, then the language', async () => {
  const { priceLabel } = await import('../src/monetization/hooks.ts')
  assert.equal(priceLabel('first_purchase', 'VN', 'en'), '25.000đ')
  assert.equal(priceLabel('no_ads_vip', 'US', 'vi'), '$4.99')
  assert.equal(priceLabel('timber_pass', null, 'vi'), '199.000đ')
})

/* ---------- language by location ---------- */

const { countryToLang, asCountry } = await import('../src/i18n/geo.ts')
const { offlineGuess, resolveLanguage, urlOverride } = await import('../src/i18n/auto.ts')
const { answer: geoAnswer, default: geoHandler } = await import('../api/geo.ts')

test('country codes map to their language; everything else is English', () => {
  const want = {
    VN: 'vi', JP: 'ja', KR: 'ko', CN: 'zh-CN', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', TH: 'th', ID: 'id',
    FR: 'fr', BE: 'fr', MC: 'fr', DE: 'de', AT: 'de', CH: 'de', ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es',
    BR: 'pt', PT: 'pt', US: 'en', GB: 'en', SG: 'en', AU: 'en', RU: 'en', ZZ: 'en',
  }
  for (const [code, lang] of Object.entries(want)) assert.equal(countryToLang(code), lang, code)
  assert.deepEqual(['jp', 'XX', 'T1', 'VNM', '', null, 7].map(asCountry), ['JP', null, null, null, null, null, null])
})

test('api/geo: host headers, ?country= for tests, never cached, no cookie', async () => {
  const ask = (query = '', headers = {}) => new Request(`https://game.test/api/geo${query}`, { headers })
  assert.deepEqual(geoAnswer(ask('', { 'x-vercel-ip-country': 'JP', 'cf-ipcountry': 'DE' })), { country: 'JP', lang: 'ja' })
  assert.deepEqual(geoAnswer(ask('', { 'cf-ipcountry': 'DE' })), { country: 'DE', lang: 'de' })
  assert.deepEqual(geoAnswer(ask('?country=th', { 'x-vercel-ip-country': 'JP' })), { country: 'TH', lang: 'th' })
  assert.deepEqual(geoAnswer(ask()), { country: null, lang: 'en' })
  const reply = geoHandler(ask('?country=VN'))
  assert.equal(reply.status, 200)
  assert.equal(reply.headers.get('cache-control'), 'no-store')
  assert.equal(reply.headers.get('set-cookie'), null)
})

const asking = (extra = {}) => ({
  search: '', mode: 'auto', savedLang: 'fr', savedCountry: 'FR', fetchCountry: async () => 'JP',
  languages: ['ko-KR'], timeZone: 'Asia/Bangkok', ...extra,
})

test('priority: test URL, then a manual pick, then location', async () => {
  assert.deepEqual(await resolveLanguage(asking()), { lang: 'ja', country: 'JP', source: 'geo' })
  assert.equal((await resolveLanguage(asking({ fetchCountry: async () => 'TH' }))).lang, 'th', 'auto follows a new location')
  let asked = 0
  const manual = await resolveLanguage(asking({ mode: 'manual', fetchCountry: async () => (asked++, 'JP') }))
  assert.deepEqual([manual.lang, manual.source, asked], ['fr', 'manual', 0])
  for (const [search, lang] of [['?lang=en', 'en'], ['?country=DE', 'de'], ['?lang=es&country=JP', 'es']]) {
    for (const mode of ['auto', 'manual']) {
      const got = await resolveLanguage(asking({ search, mode }))
      assert.deepEqual([got.lang, got.source], [lang, 'url'], `${search} ${mode}`)
    }
  }
  assert.deepEqual(urlOverride('?lang=ru&country=123'), { lang: null, country: null })
})

test('no answer (offline, error, slow): time zone, then device languages, then English', async () => {
  const dead = [async () => null, async () => { throw new Error('offline') }, () => new Promise(() => {})]
  for (const fetchCountry of dead) {
    assert.deepEqual(await resolveLanguage(asking({ fetchCountry, timeoutMs: 20, timeZone: 'Asia/Ho_Chi_Minh', languages: ['en-US'] })),
      { lang: 'vi', country: 'VN', source: 'zone' })
  }
  assert.deepEqual(offlineGuess(['ru-RU', 'pt-BR'], 'Europe/Moscow'), { lang: 'pt', country: null, source: 'offline' })
  for (const [zone, lang] of [['Asia/Saigon', 'vi'], ['Asia/Tokyo', 'ja'], ['Asia/Seoul', 'ko'], ['Asia/Bangkok', 'th'],
    ['Asia/Jakarta', 'id'], ['Europe/Zurich', 'de'], ['Europe/Moscow', 'en'], [undefined, 'en']]) {
    assert.equal(offlineGuess(['ru-RU'], zone).lang, lang, String(zone))
  }
})

test('saves: new players and old saves are automatic; a URL override leaves the saved choice alone', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.equal(loadSave().languageMode, 'auto')
  store.set('timber-rush:v1', JSON.stringify({ lang: 'vi', level: 7, seenIntro: true }))
  const old = loadSave()
  assert.deepEqual([old.languageMode, old.lastDetectedCountry, old.lang, old.level], ['auto', null, 'vi', 7])
  writeSave({ ...old, lang: 'fr', languageMode: 'manual', lastDetectedCountry: 'FR' })
  const before = store.get('timber-rush:v1')
  const kept = loadSave()
  const got = await resolveLanguage(asking({ search: '?country=JP', mode: kept.languageMode, savedLang: kept.lang }))
  assert.equal(got.source, 'url') // App only saves 'geo' and 'offline' answers
  assert.equal(store.get('timber-rush:v1'), before)
  assert.deepEqual([kept.languageMode, kept.lang, kept.lastDetectedCountry], ['manual', 'fr', 'FR'])
  delete globalThis.localStorage
})

test('all 12 locale files on disk have the same keys, none empty, and there is no ru', async () => {
  const { readFileSync, readdirSync } = await import('node:fs')
  const dir = new URL('../src/i18n/', import.meta.url)
  const source = readFileSync(new URL('index.ts', dir), 'utf8')
  // vi and en live in index.ts; the other ten are one file each.
  const block = (from, to) => Object.fromEntries(
    [...source.split(from)[1].split(to)[0].matchAll(/(?:^\s*|,\s*)([A-Za-z_][\w-]*):\s*'((?:[^'\\\n]|\\.)*)'/gm)].map((m) => [m[1], m[2]]))
  const dicts = { vi: block('const vi = {', 'export type Dict'), en: block('const en: Dict = {', 'export interface Locale') }
  const files = readdirSync(new URL('locales/', dir)).map((f) => f.replace('.ts', '')).sort()
  assert.deepEqual(files, ['de', 'es', 'fr', 'id', 'ja', 'ko', 'pt', 'th', 'zh-CN', 'zh-TW'])
  for (const lang of files) dicts[lang] = (await import(new URL(`locales/${lang}.ts`, dir))).default.dict
  const keys = Object.keys(dicts.vi).sort()
  assert.ok(keys.length > 200, `only ${keys.length} keys parsed`)
  for (const [lang, dict] of Object.entries(dicts)) {
    assert.deepEqual(Object.keys(dict).sort(), keys, lang)
    for (const k of keys) assert.ok(dict[k].trim(), `${lang}.${k} is empty`)
  }
  assert.ok(!('ru' in dicts))
})

test('result stars: one for the win, one for the giant, one for a quick win', () => {
  assert.equal(winStars(FAST_WIN + 1, false), 1)
  assert.equal(winStars(FAST_WIN, false), 2)
  assert.equal(winStars(FAST_WIN + 1, true), 2)
  assert.equal(winStars(20, true), 3)
})

test('chapter map: stages follow the save, the last level counts once its piece is won', () => {
  const mid = chapters(LEVELS, { level: 12, springs: [1, 2] })
  assert.deepEqual(mid.map((c) => c.state), ['done', 'done', 'current', ...Array(7).fill('locked')])
  assert.deepEqual(mid[2].stages.map((s) => s.state), ['done', 'current', 'locked', 'locked', 'locked'])
  assert.ok(mid.every((c) => c.stages.at(-1).boss))
  assert.equal(frontier({ level: 25, springs: [1, 2, 3, 4] }), 25)
  assert.equal(frontier({ level: 25, springs: [1, 2, 3, 4, 5] }), 26)
  const seals = (act2) => ({ level: 50, springs: [1, 2, 3, 4, 5], actSeals: { act2, act3: 0, act4: 0 } })
  assert.deepEqual([frontier(seals(4)), frontier(seals(5))], [50, 51])
  assert.ok(chapters(LEVELS, seals(5)).every((c) => c.state === 'done'))
})

test('chapter map: twenty chapters make four acts', () => {
  const many = Array.from({ length: 100 }, (_, i) => ({ ...LEVELS[i % 25], id: i + 1, area: Math.floor(i / 5) + 1 }))
  assert.deepEqual(acts(chapters(many, { level: 27, springs: [1, 2, 3, 4, 5] })).map((a) => a.length), [5, 5, 5, 5])
})

/* ---------- Act 2 ---------- */

const field = (mechanics, extra = {}) => createState({ id: 1, area: 1, fortHp: 1000, gears: 1, gates: [], walls: [], spawners: [], mechanics: [mechanics], ...extra })
const gusts = { type: 'crossWind', y: 400, h: 160, force: 40, dir: 1, first: 2, every: 8, warn: 1.2, active: 3 }

test('a mechanic beats: quiet, a warning of at least a second, then it acts', () => {
  assert.deepEqual([0, 2.1, 3.3, 7].map((t) => beat(gusts, t).phase), ['calm', 'warn', 'active', 'calm'])
  for (const l of LEVELS) for (const m of l.mechanics ?? []) if ('warn' in m) assert.ok(m.warn >= 1, `level ${l.id}`)
})

test('crossWind: warns with no push, then nudges soldiers one way and the other way next time', () => {
  assert.equal(windAt(gusts, 2.5).push, 0)
  assert.equal(windAt(gusts, 4.7).push, 40)
  assert.equal(windAt(gusts, 12.7).push, -40)
  const s = field(gusts)
  s.time = 4.2
  const u = spawn(s, 'soldier', 200, 420), cone = spawn(s, 'soldier', 300, 420), out = spawn(s, 'soldier', 100, 600)
  u.age = cone.age = out.age = 1
  cone.cone = true
  run(s, 0.5)
  assert.ok(u.x > 210 && u.x < 225, `${u.x}`)
  assert.deepEqual([cone.x, out.x], [300, 100])
})

test('popBarrier: a risen shelf shoves a soldier to the side and never kills', () => {
  const pop = { type: 'popBarrier', pads: [{ x: 210, y: 340, w: 160 }], first: 2, every: 6, warn: 1, active: 2 }
  assert.deepEqual([1, 2.5, 3.5, 5.5].map((t) => ledgeAt(pop, 0, t).phase), ['calm', 'warn', 'active', 'calm'])
  const s = field(pop)
  s.time = 2.98
  const u = spawn(s, 'soldier', 230, 342)
  u.age = 1
  run(s, 0.5)
  assert.ok(!u.dead && u.y >= 340 && u.x > 250, `${u.x}, ${u.y}`)
  run(s, 2)
  assert.ok(!u.dead && u.y < 320, 'through once it sinks')
})

test('slidingBridge: rests at each bank, and carries whoever is on it', () => {
  const ferry = { type: 'slidingBridge', y: 345, w: 140, from: 110, to: 310, travel: 3, dwell: 1.5 }
  assert.deepEqual([0, 1.4, 4.5, 5.9, 9].map((t) => Math.round(bridgeX(ferry, t))), [110, 110, 310, 310, 110])
  const s = field(ferry)
  s.time = 2.5
  step(s, idle)
  const u = spawn(s, 'soldier', s.walls[0].x, 355), wait = spawn(s, 'soldier', 400, 380)
  u.age = wait.age = 1
  const off = u.x - s.walls[0].x
  run(s, 0.15)
  assert.ok(Math.abs(u.x - s.walls[0].x - off) < 6, 'still on the planks')
  run(s, 6)
  assert.equal(s.fortHp, 998, 'both make it across and reach the fortress: nobody is lost to the water')
})

test('bouncePad: flings a soldier towards its target once', () => {
  const caps = { type: 'bouncePad', pads: [{ x: 60, y: 540, r: 25, toX: 210 }] }
  const s = field(caps)
  const u = spawn(s, 'soldier', 60, 545)
  u.age = 1
  step(s, idle)
  assert.ok(u.vx > 0 && u.air > 0)
  run(s, 1)
  assert.ok(Math.abs(u.x - 210) < 25, `${u.x}`)
  assert.deepEqual(u.passedGateIds, [-1])
})

test('swapGate: the two gates trade places without ever touching', () => {
  const l = LEVELS[45]
  const m = l.mechanics[0]
  const [a, b] = m.pair
  const at = (i, t) => gateAt(l, i, t)
  assert.deepEqual([at(a, 0).x, at(b, 0).x], [l.gates[a].x, l.gates[b].x])
  const after = m.first + m.warn + m.active + 0.1
  assert.deepEqual([at(a, after).x, at(b, after).x], [l.gates[b].x, l.gates[a].x])
  assert.equal(swapAt(m, after + m.every).mix, 0, 'and back again')
  const mid = m.first + m.warn + m.active / 2
  assert.ok(Math.abs(at(a, mid).y - at(b, mid).y - -2 * SWAP_ARC) < 1e-6)
  const s = createState(46)
  run(s, after)
  assert.equal(s.gates[a].x, l.gates[b].x)
})

test('the validator passes all 50 levels and catches broken ones', () => {
  assert.deepEqual(validate(LEVELS), [])
  const broken = (id, patch) => validate(LEVELS.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  for (const [id, patch] of [
    [3, { fortHp: NaN }], [3, { area: 4 }], [5, { boss: undefined }],
    [3, { gates: [{ op: 'mul', n: 2, x: 400, y: 400, w: 120 }] }],
    [3, { gates: [{ op: 'sub', n: 2, x: 210, y: 560, w: 100 }] }],
    [3, { walls: [{ type: 'bar', x: 210, y: 300, w: 420 - MIN_CORRIDOR }] }],
    [26, { mechanics: [{ ...gusts, force: 500 }] }], [31, { mechanics: [] }],
    [41, { mechanics: [{ type: 'bouncePad', pads: [{ x: 60, y: 540, r: 25, toX: 900 }] }] }],
  ]) assert.ok(broken(id, patch).length, `level ${id} ${JSON.stringify(patch)}`)
})

test('act seals: each Act 2 boss adds one, once, and Act 1 pieces stay as they were', () => {
  assert.deepEqual([25, 30, 31, 50].map(sealFor), [null, { act: 2, n: 1 }, null, { act: 2, n: 5 }])
  assert.deepEqual([25, 30, 50].map(springFor), [5, 0, 0])
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  for (let level = 1; level <= 50; level++) recordWin(level, 1)
  recordWin(30, 1)
  recordWin(50, 1)
  const save = loadSave()
  assert.deepEqual([save.level, save.springs, save.actSeals], [50, [1, 2, 3, 4, 5], { act2: 5, act3: 0, act4: 0 }])
  delete globalThis.localStorage
})

test('migration: an old save keeps its pieces and, if it had beaten level 25, opens Act 2', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const load = (save) => (store.set('timber-rush:v1', JSON.stringify(save)), loadSave())
  const done = load({ level: 25, springs: [1, 2, 3, 4, 5], gears: 70, cards: { chestnut: { level: 15, shards: 3 } } })
  assert.deepEqual([done.level, done.springs, done.gears, done.cards.chestnut.level], [26, [1, 2, 3, 4, 5], 70, 15])
  assert.deepEqual([done.actSeals, done.seenActIntros], [{ act2: 0, act3: 0, act4: 0 }, []])
  assert.equal(load({ level: 25, springs: [1, 2, 3, 4] }).level, 25)
  assert.equal(load({ level: 12, springs: [1, 2] }).level, 12)
  assert.deepEqual(load({ actSeals: { act2: 9, act3: -1 }, seenActIntros: [2, 2, 'x'] }).actSeals, { act2: 5, act3: 0, act4: 0 })
  assert.equal(MAX_LEVEL, 20)
  delete globalThis.localStorage
})

test('chapter map: fifty levels make two acts, and a third appears with its data alone', () => {
  const save = { level: 32, springs: [1, 2, 3, 4, 5], actSeals: { act2: 1, act3: 0, act4: 0 } }
  const two = acts(chapters(LEVELS, save))
  assert.deepEqual(two.map((a) => a.map((c) => c.area)), [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]])
  assert.deepEqual(two[1].map((c) => c.state), ['done', 'current', 'locked', 'locked', 'locked'])
  const more = [...LEVELS, ...LEVELS.slice(0, 5).map((l, i) => ({ ...l, id: 51 + i, area: 11 }))]
  assert.equal(acts(chapters(more, save)).length, 3)
})

/* ---------- wardrobe and privileges ---------- */

const rich = (extra = {}) => shopper({ amber: 20_000, ...extra })

test('skins: 25+ pieces in five slots, each bought and worn in its own; looks never reach the battle', () => {
  assert.ok(SKIN_IDS.length >= 25)
  assert.deepEqual(SKIN_KINDS.map((k) => SKINS_OF[k].length), [12, 7, 7, 9, 4])
  let m = rich()
  const before = loadoutOf(m)
  for (const id of SKIN_IDS.filter((id) => SKIN_PRICE[id])) {
    m = buySkin(m, id)
    assert.ok(m, id)
    assert.equal(lookOf(m, T0)[kindOf(id)], id, id)
  }
  assert.deepEqual(loadoutOf(m), before)
  assert.equal(equipSkin(m, 'champ_wood').equippedChampSkin, 'champ_wood')
  for (const id of ['cannon_gold', 'cannon_master']) assert.equal(buySkin(rich(), id), null, `${id} is not for sale`)
  // Survives a save and load.
  const back = normalizeMeta(JSON.parse(JSON.stringify(m)), T0)
  assert.deepEqual([[...back.ownedSkins].sort(), back.equippedTrailSkin, back.equippedSquirrelSkin], [[...m.ownedSkins].sort(), m.equippedTrailSkin, m.equippedSquirrelSkin])
})

test('combo packs: owned pieces come back as amber, and a complete pack cannot be bought again', () => {
  const part = buySkin(rich({ amber: 420 }), 'cannon_brass')
  const got = grantProduct(part, 'skin_bundle_brass', T0)
  assert.equal(got.loot.amber, SKIN_PRICE.cannon_brass)
  assert.equal(got.meta.amber, SKIN_PRICE.cannon_brass)
  assert.deepEqual(BUNDLES.skin_bundle_brass.skins.filter((id) => !got.meta.ownedSkins.includes(id)), [])
  assert.deepEqual([got.meta.equippedCannonSkin, got.meta.equippedUnitSkin, got.meta.equippedChampSkin], ['cannon_brass', 'hat_bronze', 'champ_brass'])
  assert.ok(ownsProduct(got.meta, 'skin_bundle_brass'))
  assert.equal(grantProduct(got.meta, 'skin_bundle_brass', T0), null)
  assert.equal(grantProduct(rich(), 'skin_bundle_royal', T0).meta.goldenKeys, 2)
  assert.equal(grantProduct(rich(), 'skin_bundle_wind', T0).meta.equippedSquirrelSkin, 'squirrel_mage')
  const restored = restorePurchases(meta(), ['skin_bundle_wind']).meta
  assert.ok(restored.ownedSkins.includes('cannon_glass') && restored.perkPoints === 89)
})

test('collector points follow rarity and each milestone pays once, in order', () => {
  assert.equal(collectorPoints(DEFAULT_SKINS), 5)
  let m = rich({ ownedSkins: ['cannon_red', 'cannon_gold'] }) // 5 + 2 + 7 = 14
  const first = claimCollector(m)
  assert.equal(first.loot.amber, 30)
  const second = claimCollector(first.meta)
  assert.equal(second.meta.goldenKeys, 1)
  assert.equal(claimCollector(second.meta), null)
  assert.equal(collectorFrame(second.meta.collectorClaimed), 'none')
  assert.equal(collectorFrame([5, 10, 18, 28]), 'silver')
})

test('a free skin trial: once a day for No Ads or the monthly card, never saved as worn', () => {
  assert.equal(freeTrialLeft(meta(), T0), false)
  const m = meta({ noAds: true })
  const used = takeFreeTrial(m, T0)
  assert.equal(takeFreeTrial(used, T0), null)
  assert.ok(freeTrialLeft(used, T0 + DAY))
  assert.equal(used.equippedCannonSkin, 'oak_default')
  assert.deepEqual(lookWith(lookOf(used, T0), 'cannon_dragon').cannon, 'cannon_dragon')
  assert.equal(lookOf(used, T0).cannon, 'oak_default', 'the look of the next battle is untouched')
})

test('monthly card: gifts now and daily, 24h idle, queued chests, ×3, and the lent emperor goes back', () => {
  const m = grantProduct(shopper({ amber: 0 }), 'monthly_vip', T0).meta
  assert.deepEqual([m.amber, m.goldenKeys, m.perkPoints], [300, 2, 79])
  assert.equal(monthlyDaysLeft(m, T0), 30)
  assert.equal(monthlyDaysLeft(grantProduct(m, 'monthly_vip', T0).meta, T0), 60)
  const day = claimMonthly(m, T0)
  assert.deepEqual([day.meta.amber, day.meta.gears - m.gears], [360, 250])
  assert.equal(claimMonthly(day.meta, T0), null)
  assert.ok(claimMonthly(day.meta, T0 + DAY))

  assert.equal(afkCapOf(m, T0), 24 * 3_600_000)
  assert.equal(afkRate(m, T0), Math.round(afkRate(meta(), T0) * 1.2))
  assert.equal(afkPending({ ...m, afkLastClaimAt: T0 - 40 * 3_600_000 }, T0), 24 * afkRate(m, T0))
  assert.equal(maxSpeed(m, T0), 3)
  assert.equal(maxSpeed(meta({ noAds: true }), T0), 2)
  assert.equal(maxSpeed(meta(), T0), 1)

  // One chest counts at a time; each starts where the last one ended.
  const tray = { ...m, chestSlots: [{ tier: 'wood', readyAt: null }, { tier: 'wood', readyAt: null }, null] }
  const queued = autoQueue(tray, T0)
  assert.deepEqual(queued.chestSlots.map((c) => c?.readyAt ?? null), [T0 + CHEST_TIME.wood, null, null])
  assert.equal(autoQueue(queued, T0 + 60_000), null)
  const later = autoQueue(queued, T0 + CHEST_TIME.wood + 5 * 60_000)
  assert.equal(later.chestSlots[1].readyAt, T0 + 2 * CHEST_TIME.wood)
  assert.equal(autoQueue(meta({ chestSlots: [{ tier: 'wood' }] }), T0), null, 'no card, no queue')

  const worn = equipSkin(m, 'squirrel_emperor', T0)
  assert.equal(lookOf(worn, T0).squirrel, 'squirrel_emperor')
  const after = T0 + 31 * DAY
  assert.equal(lookOf(worn, after).squirrel, 'squirrel_classic')
  assert.equal(normalizeMeta(worn, after).equippedSquirrelSkin, 'squirrel_classic')
  assert.deepEqual([afkCapOf(worn, after), maxSpeed(worn, after), claimMonthly(worn, after)], [12 * 3_600_000, 1, null])
})

test('Carpenter Badge: six levels, capped chest discount, daily keys and the master cannon', () => {
  const at = (perkPoints, extra = {}) => meta({ perkPoints, ...extra })
  assert.deepEqual([0, 50, 150, 350, 700, 1200, 2200].map((p) => badgeLevel(at(p))), [0, 1, 2, 3, 4, 5, 6])
  assert.equal(afkCapOf(at(150), T0), 14 * 3_600_000)
  assert.equal(afkRate(at(700), T0), Math.round(afkRate(meta(), T0) * 1.2))
  assert.equal(maxSpeed(at(700), T0), 3)
  assert.deepEqual([0, 50, 1200].map((p) => lootPayout(120, 100, lootMult(at(p)))), [120, 122, 125])
  for (const p of [0, 350, 2200]) {
    for (const noAds of [false, true]) assert.ok(chestTimeMult(at(p, { noAds })) >= CHEST_FLOOR, `${p}`)
  }
  assert.equal(chestTimeMult(at(350, { noAds: true })), 0.75)
  const chest = startUnlock(at(350, { chestSlots: [{ tier: 'royal' }] }), 0, T0)
  assert.equal(chest.chestSlots[0].readyAt, T0 + CHEST_TIME.royal * 0.9)
  assert.equal(claimKeys(at(700), T0), null)
  assert.equal(claimKeys(at(1200), T0).meta.goldenKeys, 1)
  const six = claimKeys(at(2200), T0)
  assert.equal(six.meta.goldenKeys, 2)
  assert.equal(claimKeys(six.meta, T0), null)
  assert.ok(at(2200).ownedSkins.includes('cannon_master'))
  assert.ok(addPerkPoints(at(2199), 1).ownedSkins.includes('cannon_master'))
  assert.ok(!at(2199).ownedSkins.includes('cannon_master'))
  const week = claimWeekly(at(350), T0)
  assert.ok(week.loot.chests || week.loot.gears)
  assert.equal(claimWeekly(week.meta, T0), null)
  assert.ok(claimWeekly(week.meta, T0 + 7 * DAY))
  // Free players climb too, slowly.
  assert.equal(claimLogin(meta(), T0).meta.perkPoints, 3)
  assert.equal(claimQuest(winBattle(meta(), 1, 0, T0).meta, 'win1', T0).perkPoints, 1)
})

test('golden keys open any chest at once, without amber; the key pack and the second starter pack', () => {
  const m = meta({ goldenKeys: 1, amber: 0, chestSlots: [{ tier: 'royal' }, { tier: 'wood' }] })
  const got = openChest(m, 0, T0, 'key')
  assert.deepEqual([got.meta.goldenKeys, got.meta.chestSlots[0]], [0, null])
  assert.equal(openChest(got.meta, 1, T0, 'key'), null)
  const ready = meta({ goldenKeys: 2, chestSlots: [{ tier: 'wood', readyAt: 0 }] })
  assert.equal(openChest(ready, 0, T0, 'key').meta.goldenKeys, 2, 'a finished chest costs no key')
  assert.equal(buyKeys(meta({ amber: 179 })), null)
  assert.deepEqual([buyKeys(meta({ amber: 180 })).meta.goldenKeys, buyKeys(meta({ amber: 180 })).meta.amber], [3, 0])
  assert.equal(grantProduct(shopper(), 'golden_key_pack', T0).meta.goldenKeys, 3)
  assert.equal(grantProduct(shopper(), 'starter_bundle_2', T0), null, 'only after the first pack')
  const first = grantProduct(shopper(), 'first_purchase', T0).meta
  const second = grantProduct(first, 'starter_bundle_2', T0)
  assert.equal(second.meta.goldenKeys, 2)
  assert.equal(grantProduct(second.meta, 'starter_bundle_2', T0), null)
})

test('market: extra free rerolls and discounts from the Badge, No Ads and the pass', () => {
  const plain = shopper()
  assert.deepEqual([freeRerolls(plain), rerollPrice(plain)], [1, 20])
  const perked = shopper({ noAds: true, passPremium: true, perkPoints: 2200, amber: 100 })
  assert.deepEqual([freeRerolls(perked), rerollPrice(perked)], [3, 16])
  let m = rollShopDay(perked, T0)
  for (let i = 0; i < 3; i++) m = rerollMarket(m, T0)
  assert.equal(m.amber, 100)
  assert.equal(rerollMarket(m, T0).amber, 84)
  assert.equal(offerCost(perked, { cost: { gears: 200 } }).gears, 180)
  assert.equal(winBattle(meta({ passPremium: true }), 1, 0, T0).meta.passPoints, 12)
})

test('wardrobe: a whole set goes on at once and leaves the other slots alone', () => {
  for (const sku of BUNDLE_SKUS) {
    const start = rich({ ownedSkins: [...BUNDLES[sku].skins, 'trail_ember', 'champ_gold', 'hat_autumn'], equippedTrailSkin: 'trail_ember', equippedChampSkin: 'champ_gold', equippedUnitSkin: 'hat_autumn' })
    const worn = equipCombo(start, sku, T0)
    assert.ok(worn && comboWorn(worn, sku, T0), sku)
    const inSet = new Set(BUNDLES[sku].skins.map(kindOf))
    for (const kind of SKIN_KINDS) {
      const want = inSet.has(kind) ? BUNDLES[sku].skins.find((id) => kindOf(id) === kind) : lookOf(start, T0)[kind]
      assert.equal(lookOf(worn, T0)[kind], want, `${sku} ${kind}`)
    }
    assert.equal(comboReady(rich({ ownedSkins: BUNDLES[sku].skins.slice(1) }), sku, T0), false, sku)
    assert.equal(equipCombo(rich({ ownedSkins: BUNDLES[sku].skins.slice(1) }), sku, T0), null, sku)
    assert.equal(worn.amber, start.amber, 'wearing costs nothing')
  }
})

test('wardrobe: a random outfit only uses what is owned, and default goes back to plain oak', () => {
  const m = rich({ ownedSkins: ['cn_honey', 'tr_cloud', 'un_pirate', 'sq_baker', 'ch_corsair'] })
  const seen = new Set()
  for (let i = 0; i < 200; i++) {
    const look = lookOf(randomizeEquipped(m, T0, seeded(i)), T0)
    for (const id of Object.values(look)) {
      assert.ok(DEFAULT_SKINS.includes(id) || m.ownedSkins.includes(id), id)
      seen.add(id)
    }
  }
  assert.equal(seen.size, 10, 'every owned piece and default can come up')
  // The edges of the random range stay inside the list.
  for (const edge of [0, 0.999999]) assert.ok(Object.values(lookOf(randomizeEquipped(m, T0, () => edge), T0)).every(Boolean))
  const back = resetDefaultSkins(randomizeEquipped(m, T0, () => 0.999999))
  assert.deepEqual(Object.values(lookOf(back, T0)).sort(), [...DEFAULT_SKINS].sort())
  assert.deepEqual(back.ownedSkins, m.ownedSkins)
  // The lent emperor is only picked while the monthly card runs.
  const lent = meta({ monthlyVipExpiresAt: T0 + DAY })
  assert.equal(randomizeEquipped(lent, T0, () => 0.999999).equippedSquirrelSkin, 'squirrel_emperor')
  assert.equal(randomizeEquipped(lent, T0 + 2 * DAY, () => 0.999999).equippedSquirrelSkin, 'squirrel_classic')
})

test('the three new packs: delivered and worn, owned pieces refunded, restorable, looks only', () => {
  const expected = { skin_bundle_pilot: [4, 99], skin_bundle_pirate: [4, 119], skin_bundle_baker: [3, 89] }
  for (const [sku, [size, thousands]] of Object.entries(expected)) {
    assert.equal(BUNDLES[sku].skins.length, size)
    assert.equal(PRODUCTS[sku].vnd, thousands * 1000)
    const got = grantProduct(rich({ amber: 0 }), sku, T0)
    assert.ok(comboWorn(got.meta, sku, T0) && ownsProduct(got.meta, sku), sku)
    assert.deepEqual(loadoutOf(got.meta), loadoutOf(rich()), 'no strength comes with a pack')
    assert.equal(grantProduct(got.meta, sku, T0), null)
    const [first] = BUNDLES[sku].skins
    const part = buySkin(rich({ amber: PRICE_OF[first] }), first)
    assert.equal(grantProduct(part, sku, T0).meta.amber, PRICE_OF[first])
    const restored = restorePurchases(meta(), [sku]).meta
    assert.ok(ownsProduct(restored, sku))
    assert.equal(restored.perkPoints, thousands)
  }
})

test('five new commanders, and two higher collector steps that keep old progress', () => {
  const NEW = { sq_pilot: [320, 'epic'], sq_pirate: [420, 'epic'], sq_baker: [280, 'rare'], sq_gardener: [360, 'epic'], sq_moon_knight: [560, 'legend'] }
  for (const [id, [price, rarity]] of Object.entries(NEW)) {
    assert.deepEqual([PRICE_OF[id], RARITY[id], kindOf(id)], [price, rarity, 'squirrel'], id)
    const m = buySkin(rich({ amber: price }), id)
    assert.equal(normalizeMeta(JSON.parse(JSON.stringify(m)), T0).equippedSquirrelSkin, id)
  }
  assert.deepEqual(COLLECTOR.map((c) => c.at), [5, 10, 18, 28, 40, 55, 75])
  const old = meta({ ownedSkins: SKIN_IDS, collectorClaimed: [5, 10, 18, 28, 40] })
  assert.deepEqual(old.collectorClaimed, [5, 10, 18, 28, 40])
  assert.ok(collectorPoints(old.ownedSkins) >= 75)
  const high = claimCollector(old)
  assert.ok(high.loot.keys > 0 && high.loot.amber > 0)
  assert.deepEqual(claimCollector(high.meta).meta.collectorClaimed, [5, 10, 18, 28, 40, 55, 75])
})

test('wardrobe test links never write the save', () => {
  for (const file of ['../src/storage.ts', '../src/monetization/hooks.ts']) {
    assert.match(readFileSync(new URL(file, import.meta.url), 'utf8'), /\]\(play\|[^)]*wardrobe\)=/, file)
  }
})

test('test links for the perks never write the save', () => {
  const source = readFileSync(new URL('../src/storage.ts', import.meta.url), 'utf8')
  assert.match(source, /sandbox = .*vipDemo\|skinDemo/)
})
