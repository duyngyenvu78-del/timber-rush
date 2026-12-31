/**
 * The retention loop as pure rules: cards, chests, the workshop, idle gears, the 7-day gift and daily quests.
 * No DOM and no storage: every action takes the current data and the clock, and returns new data (or null when refused).
 */
import { isCannon, isChampId, isSoldier } from './arsenal.ts'
import type { CannonKind, ChampKind, SoldierKind } from './types.ts'
import type { Loadout } from './sim.ts'

export type CardId = CannonKind | SoldierKind | ChampKind
export type Slot = 'cannon' | 'soldier' | 'champ'
export const CARD_GROUPS = {
  cannon: ['chestnut', 'twin', 'ember'],
  soldier: ['wood', 'pine', 'bronze'],
  champ: ['scarab', 'turtle', 'dragonfly'],
} as const satisfies Record<Slot, readonly CardId[]>
export const CARD_IDS: CardId[] = Object.values(CARD_GROUPS).flat()
export const slotOf = (id: CardId): Slot => (isCannon(id) ? 'cannon' : isSoldier(id) ? 'soldier' : 'champ')
export const MAX_LEVEL = 15

/** level 0 = still locked. */
export interface Card { level: number; shards: number }

export type ChestTier = 'wood' | 'bronze' | 'royal'
/** readyAt: null while untouched, otherwise the moment it can be opened. */
export interface Chest { tier: ChestTier; readyAt: number | null }
export const CHEST_SLOTS = 3
const MINUTE = 60_000
export const CHEST_TIME: Record<ChestTier, number> = { wood: 15 * MINUTE, bronze: 60 * MINUTE, royal: 180 * MINUTE }

export const WORK_ITEMS = ['saw', 'mill', 'lantern', 'box'] as const
export const WORK_MAX = 3
export const AREAS = 5

export const AFK_CAP = 12 * 60 * MINUTE

export const QUESTS = {
  win1: { goal: 1, gears: 60, amber: 0 },
  win3: { goal: 3, gears: 120, amber: 2 },
  chest: { goal: 1, gears: 50, amber: 1 },
  upgrade: { goal: 1, gears: 80, amber: 1 },
  summon: { goal: 1, gears: 40, amber: 1 },
} as const
export type QuestId = keyof typeof QUESTS
export const QUEST_IDS = Object.keys(QUESTS) as QuestId[]

export interface Quests { date: string; progress: Partial<Record<QuestId, number>>; claimed: QuestId[] }

export interface Meta {
  gears: number
  amber: number
  /** Spring Pieces held, 0..5 (mirrors the areas won). */
  musicShards: number
  cards: Record<CardId, Card>
  equipped: { cannon: CannonKind; soldier: SoldierKind; champ: ChampKind }
  chestSlots: (Chest | null)[]
  /** Seeds the next chest's contents, so reloading cannot re-roll it. */
  chestsOpened: number
  /** [area][item] = 0..3 */
  workshopLevels: number[][]
  afkLastClaimAt: number
  /** The gift waiting to be claimed, 1..7. */
  loginDay: number
  /** Local date of the last claim. */
  loginClaimedOn: string
  dailyQuests: Quests
}

/** What a chest, a gift or a purchase handed over, for the popup. */
export interface Loot {
  gears?: number
  amber?: number
  shards?: [CardId, number][]
  unlocked?: CardId
  chest?: ChestTier
}

/** Local calendar day, so quests roll over at the player's midnight. */
export function dayKey(now: number) {
  const d = new Date(now)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/* ---------- defaults and migration ---------- */

const int = (v: unknown, fallback: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : fallback
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const isTier = (v: unknown): v is ChestTier => v === 'wood' || v === 'bronze' || v === 'royal'
const STARTERS: CardId[] = ['chestnut', 'wood', 'scarab']

/** Accepts anything (an old save, a damaged one, nothing) and returns complete data. */
export function normalizeMeta(value: unknown, now: number): Meta {
  const raw = obj(value)
  const rawCards = obj(raw.cards)
  const cards = Object.fromEntries(CARD_IDS.map((id) => {
    const c = obj(rawCards[id])
    const floor = STARTERS.includes(id) ? 1 : 0
    return [id, { level: Math.max(floor, int(c.level, floor, MAX_LEVEL)), shards: int(c.shards, 0) }]
  })) as Meta['cards']

  const eq = obj(raw.equipped)
  const owned = <T extends CardId>(v: unknown, ok: (v: unknown) => v is T, fallback: T): T => (ok(v) && cards[v].level > 0 ? v : fallback)

  // A save from before chests existed (and a brand new one) starts with a wooden chest ready to open.
  const chestSlots = Array.isArray(raw.chestSlots)
    ? Array.from({ length: CHEST_SLOTS }, (_, i) => {
        const c = obj((raw.chestSlots as unknown[])[i])
        return isTier(c.tier) ? { tier: c.tier, readyAt: typeof c.readyAt === 'number' ? c.readyAt : null } : null
      })
    : [{ tier: 'wood' as const, readyAt: 0 }, null, null]

  const levels = Array.isArray(raw.workshopLevels) ? raw.workshopLevels : []
  const workshopLevels = Array.from({ length: AREAS }, (_, a) =>
    WORK_ITEMS.map((_, i) => int(Array.isArray(levels[a]) ? levels[a][i] : 0, 0, WORK_MAX)))

  const date = dayKey(now)
  // Yesterday's quests are simply not carried over.
  const q = obj(raw.dailyQuests).date === date ? obj(raw.dailyQuests) : {}
  const dailyQuests: Quests = {
    date,
    progress: Object.fromEntries(QUEST_IDS.filter((id) => int(obj(q.progress)[id], 0)).map((id) => [id, int(obj(q.progress)[id], 0)])),
    claimed: Array.isArray(q.claimed) ? QUEST_IDS.filter((id) => (q.claimed as unknown[]).includes(id)) : [],
  }

  return {
    gears: int(raw.gears, 0),
    amber: int(raw.amber, 3),
    musicShards: int(raw.musicShards, 0, AREAS),
    cards,
    equipped: {
      cannon: owned(eq.cannon, isCannon, 'chestnut'),
      soldier: owned(eq.soldier, isSoldier, 'wood'),
      champ: owned(eq.champ, isChampId, 'scarab'),
    },
    chestSlots,
    chestsOpened: int(raw.chestsOpened, 0),
    workshopLevels,
    // A clock set back must not leave the idle timer stuck in the future.
    afkLastClaimAt: typeof raw.afkLastClaimAt === 'number' ? Math.min(raw.afkLastClaimAt, now) : now,
    loginDay: Math.max(1, int(raw.loginDay, 1, 7)),
    loginClaimedOn: typeof raw.loginClaimedOn === 'string' ? raw.loginClaimedOn : '',
    dailyQuests,
  }
}

/* ---------- quests ---------- */

const questsToday = (m: Meta, now: number): Quests =>
  m.dailyQuests.date === dayKey(now) ? m.dailyQuests : { date: dayKey(now), progress: {}, claimed: [] }

export function bumpQuest<T extends Meta>(m: T, ids: QuestId[], now: number): T {
  const q = questsToday(m, now)
  const progress = { ...q.progress }
  for (const id of ids) progress[id] = Math.min(QUESTS[id].goal, (progress[id] ?? 0) + 1)
  return { ...m, dailyQuests: { ...q, progress } }
}

export function questState(m: Meta, id: QuestId, now: number) {
  const q = questsToday(m, now)
  const have = q.progress[id] ?? 0
  const claimed = q.claimed.includes(id)
  return { have, goal: QUESTS[id].goal, claimed, ready: !claimed && have >= QUESTS[id].goal }
}

export function claimQuest<T extends Meta>(m: T, id: QuestId, now: number): T | null {
  if (!questState(m, id, now).ready) return null
  const q = questsToday(m, now)
  return { ...m, gears: m.gears + QUESTS[id].gears, amber: m.amber + QUESTS[id].amber, dailyQuests: { ...q, claimed: [...q.claimed, id] } }
}

/* ---------- cards ---------- */

/** Price of the next step: unlocking from 0, or one level up. */
export const cardCost = (level: number) =>
  level === 0 ? { shards: 10, gears: 150 } : { shards: 4 + level * 3, gears: 40 + level * 40 }

export function canUpgrade(m: Meta, id: CardId) {
  const c = m.cards[id]
  if (c.level >= MAX_LEVEL) return false
  const cost = cardCost(c.level)
  return c.shards >= cost.shards && m.gears >= cost.gears
}

export function upgradeCard<T extends Meta>(m: T, id: CardId, now: number): T | null {
  if (!canUpgrade(m, id)) return null
  const c = m.cards[id]
  const cost = cardCost(c.level)
  return bumpQuest({ ...m, gears: m.gears - cost.gears, cards: { ...m.cards, [id]: { level: c.level + 1, shards: c.shards - cost.shards } } }, ['upgrade'], now)
}

export function equipCard<T extends Meta>(m: T, id: CardId): T | null {
  return m.cards[id].level > 0 ? { ...m, equipped: { ...m.equipped, [slotOf(id)]: id } } : null
}

export function loadoutOf(m: Meta): Loadout {
  const { cannon, soldier, champ } = m.equipped
  return { cannon, soldier, champ, cannonLv: m.cards[cannon].level, soldierLv: m.cards[soldier].level, champLv: m.cards[champ].level }
}

/** A gift card: unlocks it, or turns into shards when already owned. */
function grantCard<T extends Meta>(m: T, id: CardId): { meta: T; loot: Loot } {
  const c = m.cards[id]
  return c.level === 0
    ? { meta: { ...m, cards: { ...m.cards, [id]: { ...c, level: 1 } } }, loot: { unlocked: id } }
    : apply(m, { shards: [[id, 20]] })
}

function apply<T extends Meta>(m: T, loot: Loot): { meta: T; loot: Loot } {
  const cards = { ...m.cards }
  for (const [id, n] of loot.shards ?? []) cards[id] = { ...cards[id], shards: cards[id].shards + n }
  return { meta: { ...m, gears: m.gears + (loot.gears ?? 0), amber: m.amber + (loot.amber ?? 0), cards }, loot }
}

/* ---------- chests ---------- */

/** Boss levels drop royal chests, every third level a bronze one. */
export const chestFor = (level: number): ChestTier => (level % 5 === 0 ? 'royal' : level % 3 === 0 ? 'bronze' : 'wood')

/** Puts a chest in the first free slot, or returns null when all three are taken. */
export function addChest<T extends Meta>(m: T, tier: ChestTier, readyAt: number | null = null): T | null {
  const i = m.chestSlots.indexOf(null)
  return i < 0 ? null : { ...m, chestSlots: m.chestSlots.map((c, k) => (k === i ? { tier, readyAt } : c)) }
}

export const chestLeft = (c: Chest, now: number) => (c.readyAt === null ? CHEST_TIME[c.tier] : Math.max(0, c.readyAt - now))
export const chestReady = (c: Chest, now: number) => c.readyAt !== null && now >= c.readyAt
/** One amber per started quarter hour still to wait. */
export const rushCost = (c: Chest, now: number) => Math.ceil(chestLeft(c, now) / (15 * MINUTE))

export function startUnlock<T extends Meta>(m: T, slot: number, now: number): T | null {
  const c = m.chestSlots[slot]
  if (!c || c.readyAt !== null) return null
  return { ...m, chestSlots: m.chestSlots.map((v, k) => (k === slot ? { ...c, readyAt: now + CHEST_TIME[c.tier] } : v)) }
}

const LOOT: Record<ChestTier, { gears: number; amber: number; cards: number; shards: number }> = {
  wood: { gears: 50, amber: 1, cards: 1, shards: 6 },
  bronze: { gears: 130, amber: 2, cards: 2, shards: 7 },
  royal: { gears: 350, amber: 6, cards: 3, shards: 10 },
}

export function rollLoot(m: Meta, tier: ChestTier): Loot {
  const def = LOOT[tier]
  let seed = (m.chestsOpened + 1) * 2654435761
  const next = () => (seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 374761393) >>> 0)
  const pool = CARD_IDS.filter((id) => m.cards[id].level < MAX_LEVEL)
  const shards: [CardId, number][] = []
  // The very first chest always opens the way to the Twin Cannon.
  if (m.chestsOpened === 0) shards.push(['twin', 10])
  while (shards.length < def.cards && pool.length) {
    const id = pool.splice((next() >>> 8) % pool.length, 1)[0]
    if (!shards.some(([have]) => have === id)) shards.push([id, def.shards])
  }
  return { gears: def.gears, amber: def.amber, shards }
}

/** Opens a finished chest, or any chest when `rush` pays amber for the wait. */
export function openChest<T extends Meta>(m: T, slot: number, now: number, rush = false): { meta: T; loot: Loot } | null {
  const c = m.chestSlots[slot]
  if (!c) return null
  const price = chestReady(c, now) ? 0 : rush ? rushCost(c, now) : -1
  if (price < 0 || price > m.amber) return null
  const loot = rollLoot(m, c.tier)
  const paid = { ...m, amber: m.amber - price, chestsOpened: m.chestsOpened + 1, chestSlots: m.chestSlots.map((v, k) => (k === slot ? null : v)) }
  const got = apply(paid, loot)
  return { meta: bumpQuest(got.meta, ['chest'], now), loot }
}

/** Everything a victory hands out beyond its gears and Spring Piece. */
export function winBattle<T extends Meta>(m: T, level: number, gears: number, now: number): { meta: T; chest: ChestTier | null } {
  const tier = chestFor(level)
  const paid = bumpQuest({ ...m, gears: m.gears + gears }, ['win1', 'win3'], now)
  const stored = addChest(paid, tier)
  return { meta: stored ?? paid, chest: stored ? tier : null }
}

/* ---------- workshop and idle gears ---------- */

export const workCost = (area: number, level: number) => [80, 160, 300][level] * area

export function upgradeWork<T extends Meta>(m: T, area: number, item: number, openArea: number, now: number): T | null {
  const level = m.workshopLevels[area - 1]?.[item]
  if (level === undefined || level >= WORK_MAX || area > openArea) return null
  const cost = workCost(area, level)
  if (m.gears < cost) return null
  const workshopLevels = m.workshopLevels.map((row, a) => (a === area - 1 ? row.map((v, i) => (i === item ? v + 1 : v)) : row))
  return bumpQuest({ ...m, gears: m.gears - cost, workshopLevels }, ['upgrade'], now)
}

/** Gears per hour: every repaired part turns the workshop a little faster. */
export const afkRate = (m: Meta) => 40 + 8 * m.workshopLevels.flat().reduce((a, b) => a + b, 0)
export const afkElapsed = (m: Meta, now: number) => Math.min(AFK_CAP, Math.max(0, now - m.afkLastClaimAt))
export const afkPending = (m: Meta, now: number) => Math.floor((afkRate(m) * afkElapsed(m, now)) / (60 * MINUTE))

export function claimAfk<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  const gears = afkPending(m, now)
  return gears > 0 ? { meta: { ...m, gears: m.gears + gears, afkLastClaimAt: now }, loot: { gears } } : null
}

/* ---------- the 7-day gift ---------- */

export type Gift = { gears: number } | { amber: number } | { card: CardId } | { chest: ChestTier }
export const LOGIN_GIFTS: Gift[] = [
  { gears: 100 }, { card: 'twin' }, { amber: 5 }, { gears: 250 }, { chest: 'royal' }, { amber: 10 }, { card: 'turtle' },
]
export const canClaimLogin = (m: Meta, now: number) => dayKey(now) > m.loginClaimedOn

export function claimLogin<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  if (!canClaimLogin(m, now)) return null
  const gift = LOGIN_GIFTS[m.loginDay - 1]
  const base = { ...m, loginDay: (m.loginDay % 7) + 1, loginClaimedOn: dayKey(now) }
  if ('card' in gift) return grantCard(base, gift.card)
  if (!('chest' in gift)) return apply(base, gift)
  // A gifted chest needs no waiting; with every slot taken it is opened on the spot.
  const stored = addChest(base, gift.chest, now)
  if (stored) return { meta: stored, loot: { chest: gift.chest } }
  const got = apply({ ...base, chestsOpened: base.chestsOpened + 1 }, rollLoot(base, gift.chest))
  return { meta: got.meta, loot: got.loot }
}

/* ---------- the market: gears and amber only ---------- */

export const OFFERS = [
  { id: 'woodChest', gears: 150, amber: 0 },
  { id: 'bronzeChest', gears: 0, amber: 8 },
  { id: 'royalChest', gears: 0, amber: 22 },
  { id: 'cannonShards', gears: 200, amber: 0 },
  { id: 'soldierShards', gears: 200, amber: 0 },
  { id: 'champShards', gears: 200, amber: 0 },
  { id: 'amber', gears: 400, amber: 0 },
] as const
export type OfferId = (typeof OFFERS)[number]['id']

/** A shard pack goes to the first locked card of its kind, then to the one in use. */
export const shardTarget = (m: Meta, slot: Slot): CardId =>
  CARD_GROUPS[slot].find((id) => m.cards[id].level === 0) ?? m.equipped[slot]

export function offerRefusal(m: Meta, id: OfferId): 'gears' | 'amber' | 'slots' | 'max' | null {
  const o = OFFERS.find((o) => o.id === id)!
  if (m.gears < o.gears) return 'gears'
  if (m.amber < o.amber) return 'amber'
  if (id.endsWith('Chest') && !m.chestSlots.includes(null)) return 'slots'
  if (id.endsWith('Shards') && m.cards[shardTarget(m, id.replace('Shards', '') as Slot)].level >= MAX_LEVEL) return 'max'
  return null
}

export function buyOffer<T extends Meta>(m: T, id: OfferId): { meta: T; loot: Loot } | null {
  if (offerRefusal(m, id)) return null
  const o = OFFERS.find((o) => o.id === id)!
  const paid = { ...m, gears: m.gears - o.gears, amber: m.amber - o.amber }
  if (id === 'amber') return apply(paid, { amber: 5 })
  if (id.endsWith('Chest')) {
    const tier = id.replace('Chest', '') as ChestTier
    return { meta: addChest(paid, tier)!, loot: { chest: tier } }
  }
  return apply(paid, { shards: [[shardTarget(m, id.replace('Shards', '') as Slot), 10]] })
}
