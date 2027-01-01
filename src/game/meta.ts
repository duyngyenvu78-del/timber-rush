/**
 * The retention loop as pure rules: cards, chests, the workshop, idle gears, the 7-day gift and daily quests.
 * No DOM and no storage: every action takes the current data and the clock, and returns new data (or null when refused).
 */
import { isCannon, isChampId, isSoldier } from './arsenal.ts'
import type { CannonKind, ChampKind, SoldierKind } from './types.ts'
import type { Loadout } from './sim.ts'
import { ACT_SIZE } from './levels.ts'
import {
  BUNDLES, DEFAULT_SKINS, SKIN_IDS, SKIN_PRICE, SKINS_OF, CANNON_SKINS, TRAIL_SKINS, UNIT_SKINS, SQUIRREL_SKINS, CHAMP_SKINS, isBundle, COLLECTOR,
  type BundleSku, type CannonSkin, type ChampSkin, type SkinId, type SquirrelSkin, type TrailSkin, type UnitSkin,
} from './skins.ts'
import {
  LOGIN_PERK_POINTS, MONTH_DAYS, QUEST_PERK_POINTS, afkCapOf, afkRateMult, badgeLevel, chestTimeMult, monthlyActive, passPointMult,
} from './perks.ts'
export { CANNON_SKINS, TRAIL_SKINS, UNIT_SKINS, SQUIRREL_SKINS, CHAMP_SKINS, type SkinId, type CannonSkin, type TrailSkin, type UnitSkin, type SquirrelSkin, type ChampSkin }

export type CardId = CannonKind | SoldierKind | ChampKind
export type Slot = 'cannon' | 'soldier' | 'champ'
export const CARD_GROUPS = {
  cannon: ['chestnut', 'twin', 'ember'],
  soldier: ['wood', 'pine', 'bronze'],
  champ: ['scarab', 'turtle', 'dragonfly'],
} as const satisfies Record<Slot, readonly CardId[]>
export const CARD_IDS: CardId[] = Object.values(CARD_GROUPS).flat()
export const slotOf = (id: CardId): Slot => (isCannon(id) ? 'cannon' : isSoldier(id) ? 'soldier' : 'champ')
export const MAX_LEVEL = 20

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
  /* bought with real money (or restored); rules in the "store" section below */
  noAds: boolean
  starterBought: boolean
  amberPackBought: boolean
  passPremium: boolean
  /** Music Box pass points: wins and daily quests; every PASS_STEP opens a tier. */
  passPoints: number
  passClaimed: Record<PassTrack, number[]>
  /* cosmetics only: no skin changes a battle */
  ownedSkins: SkinId[]
  equippedCannonSkin: CannonSkin
  equippedUnitSkin: UnitSkin
  equippedTrailSkin: TrailSkin
  equippedSquirrelSkin: SquirrelSkin
  equippedChampSkin: ChampSkin
  /** Collector milestones already paid. */
  collectorClaimed: number[]
  /** Local date of the last free skin trial. */
  trialDate: string
  /* privileges; what they change is in perks.ts */
  goldenKeys: number
  monthlyVipExpiresAt: number
  monthlyClaimDate: string
  perkPoints: number
  /** Local date the Badge's daily keys were taken, and the week of its wooden chest. */
  perkKeyDate: string
  perkChestWeek: number
  starter2Bought: boolean
  /** Rewarded "2 hours of idle gears" used today. */
  afkQuick: { date: string; used: number }
}

/** What a chest, a gift or a purchase handed over, for the popup. */
export interface Loot {
  gears?: number
  amber?: number
  shards?: [CardId, number][]
  unlocked?: CardId
  chests?: ChestTier[]
  skin?: SkinId
  keys?: number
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

  const claimedRaw = obj(raw.passClaimed)
  const tiers = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= PASS_TIERS))] : [])
  // The golden cannon used to be an on/off switch.
  const royal = tiers(claimedRaw.royal)
  const hadSkins = Array.isArray(raw.ownedSkins) ? (raw.ownedSkins as unknown[]) : []
  const monthly = int(raw.monthlyVipExpiresAt, 0, now + 400 * 24 * 60 * MINUTE)
  // Points arrived later than the first paid packs: those are counted once, from what is owned.
  const perkPoints = int(raw.perkPoints, (raw.starterBought === true ? 25 : 0) + (raw.noAds === true ? 119 : 0) + (raw.passPremium === true ? 199 : 0), 1_000_000)
  const badge = badgeLevel({ noAds: false, passPremium: false, monthlyVipExpiresAt: 0, perkPoints })
  const ownedSkins = SKIN_IDS.filter((id) => DEFAULT_SKINS.includes(id) || hadSkins.includes(id)
    || (id === 'cannon_gold' && royal.includes(PASS_TIERS))
    // Tier 10 of a pass claimed before it carried the trail.
    || (id === 'trail_stardust' && royal.includes(10))
    || (id === 'cannon_master' && badge >= 6))
  // The emperor is lent for as long as the monthly card runs.
  const usable = (id: SkinId) => ownedSkins.includes(id) || (id === 'squirrel_emperor' && monthly > now)
  const wear = <T extends SkinId>(list: readonly T[], v: unknown) => list.find((id) => id === v && usable(id)) ?? list[0]
  const oldGold = raw.equippedCannonSkin === undefined && raw.goldOn === true ? 'cannon_gold' : raw.equippedCannonSkin

  const quick = obj(raw.afkQuick).date === date ? int(obj(raw.afkQuick).used, 0, QUICK_PER_DAY) : 0

  return {
    noAds: raw.noAds === true,
    starterBought: raw.starterBought === true,
    amberPackBought: raw.amberPackBought === true,
    passPremium: raw.passPremium === true,
    // Saves from before points counted one tier per win.
    passPoints: int(raw.passPoints, int(raw.passWins, 0, PASS_TIERS) * PASS_STEP, PASS_TIERS * PASS_STEP),
    passClaimed: { free: tiers(claimedRaw.free), royal },
    ownedSkins,
    equippedCannonSkin: wear(CANNON_SKINS, oldGold),
    equippedUnitSkin: wear(UNIT_SKINS, raw.equippedUnitSkin),
    equippedTrailSkin: wear(TRAIL_SKINS, raw.equippedTrailSkin),
    equippedSquirrelSkin: wear(SQUIRREL_SKINS, raw.equippedSquirrelSkin),
    equippedChampSkin: wear(CHAMP_SKINS, raw.equippedChampSkin),
    collectorClaimed: Array.isArray(raw.collectorClaimed) ? COLLECTOR.map((c) => c.at).filter((at) => (raw.collectorClaimed as unknown[]).includes(at)) : [],
    trialDate: typeof raw.trialDate === 'string' ? raw.trialDate : '',
    goldenKeys: int(raw.goldenKeys, 0, 9999),
    monthlyVipExpiresAt: monthly,
    monthlyClaimDate: typeof raw.monthlyClaimDate === 'string' ? raw.monthlyClaimDate : '',
    perkPoints,
    perkKeyDate: typeof raw.perkKeyDate === 'string' ? raw.perkKeyDate : '',
    perkChestWeek: int(raw.perkChestWeek, 0),
    starter2Bought: raw.starter2Bought === true,
    afkQuick: { date, used: quick },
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
  const paid = { ...m, gears: m.gears + QUESTS[id].gears, amber: m.amber + QUESTS[id].amber, dailyQuests: { ...q, claimed: [...q.claimed, id] } }
  return addPassPoints(addPerkPoints(paid, QUEST_PERK_POINTS), QUEST_POINTS)
}

/** Badge points; the last level hands over its cannon. */
export function addPerkPoints<T extends Meta>(m: T, n: number): T {
  const next = { ...m, perkPoints: m.perkPoints + n }
  return badgeLevel(next) >= 6 && !next.ownedSkins.includes('cannon_master') ? { ...next, ownedSkins: [...next.ownedSkins, 'cannon_master'] } : next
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

export function apply<T extends Meta>(m: T, loot: Loot): { meta: T; loot: Loot } {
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

/** `mult`: the player's chest-time discount, for a chest not started yet. */
export const chestLeft = (c: Chest, now: number, mult = 1) => (c.readyAt === null ? CHEST_TIME[c.tier] * mult : Math.max(0, c.readyAt - now))
export const chestReady = (c: Chest, now: number) => c.readyAt !== null && now >= c.readyAt
/** One amber per started quarter hour still to wait. */
export const rushCost = (c: Chest, now: number, mult = 1) => Math.ceil(chestLeft(c, now, mult) / (15 * MINUTE))

export function startUnlock<T extends Meta>(m: T, slot: number, now: number): T | null {
  const c = m.chestSlots[slot]
  if (!c || c.readyAt !== null) return null
  return { ...m, chestSlots: m.chestSlots.map((v, k) => (k === slot ? { ...c, readyAt: now + CHEST_TIME[c.tier] * chestTimeMult(m) } : v)) }
}

/**
 * The monthly card's queue: with no chest counting down, the next one starts, from the moment the last one
 * finished (never before the card began), so time away is not lost. null when there is nothing to start.
 */
export function autoQueue<T extends Meta>(m: T, now: number): T | null {
  if (!monthlyActive(m, now)) return null
  const since = m.monthlyVipExpiresAt - MONTH_DAYS * 24 * 60 * MINUTE
  let meta = m, changed = false
  for (;;) {
    if (meta.chestSlots.some((c) => c && c.readyAt !== null && c.readyAt > now)) break
    const slot = meta.chestSlots.findIndex((c) => c && c.readyAt === null)
    if (slot < 0) break
    const done = Math.max(0, ...meta.chestSlots.map((c) => c?.readyAt ?? 0))
    const from = done ? Math.min(now, Math.max(done, since)) : now
    meta = startUnlock(meta, slot, from)!
    changed = true
  }
  return changed ? meta : null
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

/** Opens a finished chest, or any chest when `rush` pays for the wait: amber, or one golden key. */
export function openChest<T extends Meta>(m: T, slot: number, now: number, rush: boolean | 'key' = false): { meta: T; loot: Loot } | null {
  const c = m.chestSlots[slot]
  if (!c) return null
  const ready = chestReady(c, now)
  const key = rush === 'key' && !ready
  if (key && m.goldenKeys < 1) return null
  const price = ready || key ? 0 : rush ? rushCost(c, now, chestTimeMult(m)) : -1
  if (price < 0 || price > m.amber) return null
  const loot = rollLoot(m, c.tier)
  const paid = { ...m, amber: m.amber - price, goldenKeys: m.goldenKeys - (key ? 1 : 0), chestsOpened: m.chestsOpened + 1, chestSlots: m.chestSlots.map((v, k) => (k === slot ? null : v)) }
  const got = apply(paid, loot)
  return { meta: bumpQuest(got.meta, ['chest'], now), loot }
}

/** Everything a victory hands out beyond its gears and Spring Piece. */
export function winBattle<T extends Meta>(m: T, level: number, gears: number, now: number): { meta: T; chest: ChestTier | null } {
  const tier = chestFor(level)
  const paid = bumpQuest(addPassPoints({ ...m, gears: m.gears + gears }, WIN_POINTS), ['win1', 'win3'], now)
  const stored = addChest(paid, tier)
  return { meta: stored ?? paid, chest: stored ? tier : null }
}

/** Shards each equipped card earns the first time a level falls; more from Act 2, where levels cost more. */
export const FIRST_CLEAR_SHARDS = 3
export const ACT2_CLEAR_SHARDS = 6

/**
 * The free path to the card levels the battle curve expects (Lv.2 by area 2, Lv.5 by area 5): moving forward trains
 * the cards in use, with no chest timer, purchase or replay needed.
 */
export const trainEquipped = <T extends Meta>(m: T, level = 1): T =>
  apply(m, { shards: Object.values(m.equipped).map((id): [CardId, number] => [id, level > ACT_SIZE ? ACT2_CLEAR_SHARDS : FIRST_CLEAR_SHARDS]) }).meta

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
export const afkRate = (m: Meta, now = Date.now()) =>
  Math.round((40 + 8 * m.workshopLevels.flat().reduce((a, b) => a + b, 0)) * afkRateMult(m, now))
export const afkElapsed = (m: Meta, now: number) => Math.min(afkCapOf(m, now), Math.max(0, now - m.afkLastClaimAt))
export const afkPending = (m: Meta, now: number) => Math.floor((afkRate(m, now) * afkElapsed(m, now)) / (60 * MINUTE))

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
  const base = addPerkPoints({ ...m, loginDay: (m.loginDay % 7) + 1, loginClaimedOn: dayKey(now) }, LOGIN_PERK_POINTS)
  if ('card' in gift) return grantCard(base, gift.card)
  if (!('chest' in gift)) return apply(base, gift)
  return giftChest(base, gift.chest, now)
}

/** A gifted chest needs no waiting; with every slot taken it is opened on the spot. */
export function giftChest<T extends Meta>(m: T, tier: ChestTier, now: number): { meta: T; loot: Loot } {
  const stored = addChest(m, tier, now)
  if (stored) return { meta: stored, loot: { chests: [tier] } }
  return apply({ ...m, chestsOpened: m.chestsOpened + 1 }, rollLoot(m, tier))
}

/* ---------- rewarded ads: what each placement hands over ---------- */

export const SPEEDUP = 120 * MINUTE
export const QUICK_HOURS = 2
export const QUICK_PER_DAY = 2

/** loot_x3_gears: the win is already banked once, so two more shares arrive. */
export const tripleGears = <T extends Meta>(m: T, banked: number): { meta: T; loot: Loot } => apply(m, { gears: banked * 2 })

export const canSpeedUp = (c: Chest, now: number) => c.readyAt !== null && now < c.readyAt

export function speedUpChest<T extends Meta>(m: T, slot: number, now: number): T | null {
  const c = m.chestSlots[slot]
  if (!c || !canSpeedUp(c, now)) return null
  return { ...m, chestSlots: m.chestSlots.map((v, k) => (k === slot ? { ...c, readyAt: c.readyAt! - SPEEDUP } : v)) }
}

export const quickAfkLeft = (m: Meta, now: number) => QUICK_PER_DAY - (m.afkQuick.date === dayKey(now) ? m.afkQuick.used : 0)

/** afk_quick_2h: two hours of the workshop's rate on top; the running timer is left alone. */
export function claimQuickAfk<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  const left = quickAfkLeft(m, now)
  if (left <= 0) return null
  return apply({ ...m, afkQuick: { date: dayKey(now), used: QUICK_PER_DAY - left + 1 } }, { gears: afkRate(m, now) * QUICK_HOURS })
}

/* ---------- rewards ---------- */

export type Reward = { gears: number } | { amber: number } | { shards: Slot; n: number } | { chest: ChestTier } | { skin: SkinId } | { keys: number }

/** Puts a skin on in its own slot, without asking whether it is owned (equipSkin in shop.ts does that). */
export function wearSkin<T extends Meta>(m: T, id: SkinId): T {
  const has = (list: readonly SkinId[]) => list.includes(id)
  const slot = has(SKINS_OF.cannon) ? 'equippedCannonSkin' : has(SKINS_OF.trail) ? 'equippedTrailSkin'
    : has(SKINS_OF.unit) ? 'equippedUnitSkin' : has(SKINS_OF.squirrel) ? 'equippedSquirrelSkin' : 'equippedChampSkin'
  return { ...m, [slot]: id }
}

/** A shard reward goes to the first locked card of its kind, then to the one in use. */
export const shardTarget = (m: Meta, slot: Slot): CardId =>
  CARD_GROUPS[slot].find((id) => m.cards[id].level === 0) ?? m.equipped[slot]

function give<T extends Meta>(m: T, r: Reward, now: number): { meta: T; loot: Loot } {
  if ('chest' in r) return giftChest(m, r.chest, now)
  if ('shards' in r) return apply(m, { shards: [[shardTarget(m, r.shards), r.n]] })
  if ('skin' in r) {
    // Bought with amber before the pass got there: the amber comes back.
    if (m.ownedSkins.includes(r.skin)) return apply(m, { amber: SKIN_PRICE[r.skin] ?? 0 })
    return { meta: wearSkin({ ...m, ownedSkins: [...m.ownedSkins, r.skin] }, r.skin), loot: { skin: r.skin } }
  }
  if ('keys' in r) return { meta: { ...m, goldenKeys: m.goldenKeys + r.keys }, loot: { keys: r.keys } }
  return apply(m, r)
}

/** Several hand-overs shown as one. */
export function mergeLoot(list: Loot[]): Loot {
  const shards = new Map<CardId, number>()
  for (const l of list) for (const [id, n] of l.shards ?? []) shards.set(id, (shards.get(id) ?? 0) + n)
  const sum = (key: 'gears' | 'amber' | 'keys') => list.reduce((n, l) => n + (l[key] ?? 0), 0) || undefined
  const chests = list.flatMap((l) => l.chests ?? [])
  return {
    gears: sum('gears'), amber: sum('amber'), shards: shards.size ? [...shards] : undefined,
    chests: chests.length ? chests : undefined, unlocked: list.find((l) => l.unlocked)?.unlocked, skin: list.find((l) => l.skin)?.skin, keys: sum('keys'),
  }
}

/* ---------- the Music Box pass ---------- */

export const PASS_TIERS = 20
export const PASS_STEP = 10
export const WIN_POINTS = 10
export const QUEST_POINTS = 5
export const passTier = (m: Meta) => Math.min(PASS_TIERS, Math.floor(m.passPoints / PASS_STEP))
const addPassPoints = <T extends Meta>(m: T, n: number): T =>
  ({ ...m, passPoints: Math.min(PASS_TIERS * PASS_STEP, m.passPoints + Math.round(n * passPointMult(m))) })
export type PassTrack = 'free' | 'royal'

export function passReward(tier: number, track: PassTrack): Reward {
  const slot = (['cannon', 'soldier', 'champ'] as const)[tier % 3]
  if (track === 'free') {
    if (tier === 20) return { chest: 'royal' }
    if (tier % 5 === 0) return { amber: 3 }
    return tier % 2 ? { gears: 60 + tier * 10 } : { shards: slot, n: 4 }
  }
  if (tier === PASS_TIERS) return { skin: 'cannon_gold' }
  if (tier === 10) return { skin: 'trail_stardust' }
  if (tier % 5 === 0) return { keys: 1 }
  return tier % 2 ? { amber: 8 } : { shards: slot, n: 12 }
}

export function passState(m: Meta, tier: number, track: PassTrack): 'locked' | 'premium' | 'ready' | 'claimed' {
  if (m.passClaimed[track].includes(tier)) return 'claimed'
  if (tier > passTier(m)) return 'locked'
  return track === 'royal' && !m.passPremium ? 'premium' : 'ready'
}

export function claimPass<T extends Meta>(m: T, tier: number, track: PassTrack, now: number): { meta: T; loot: Loot } | null {
  if (passState(m, tier, track) !== 'ready') return null
  const passClaimed = { ...m.passClaimed, [track]: [...m.passClaimed[track], tier] }
  return give({ ...m, passClaimed }, passReward(tier, track), now)
}

/** Every open tier at once; null when nothing is waiting. */
export function claimAllPass<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  let meta = m
  const got: Loot[] = []
  for (let tier = 1; tier <= passTier(m); tier++) {
    for (const track of ['free', 'royal'] as const) {
      const one = claimPass(meta, tier, track, now)
      if (one) { meta = one.meta; got.push(one.loot) }
    }
  }
  return got.length ? { meta, loot: mergeLoot(got) } : null
}

/* ---------- the store: what a paid product unlocks ---------- */

export type GemSku = 'amber_80' | 'amber_200' | 'amber_550' | 'amber_1300'
export type ZoneSku = 'zone_1' | 'zone_2' | 'zone_3' | 'zone_4' | 'zone_5'
export type ProductId = 'first_purchase' | 'starter_bundle_2' | 'no_ads_vip' | 'monthly_vip' | 'timber_pass' | 'golden_key_pack' | BundleSku | GemSku | ZoneSku
export const STARTER_AMBER = 300

/** A consumable is never "owned" (the monthly card can always be topped up). A pack is owned once all its skins are. */
export const ownsProduct = (m: Meta, id: ProductId) =>
  id === 'first_purchase' ? m.starterBought : id === 'starter_bundle_2' ? m.starter2Bought : id === 'no_ads_vip' ? m.noAds
    : id === 'timber_pass' ? m.passPremium : isBundle(id) && BUNDLES[id].skins.every((s) => m.ownedSkins.includes(s))

/** The three lasting products; consumables are granted in game/shop.ts. */
export function grantPurchase<T extends Meta>(m: T, id: ProductId, now: number): { meta: T; loot: Loot } | null {
  if (ownsProduct(m, id)) return null
  if (id === 'no_ads_vip') return { meta: { ...m, noAds: true }, loot: {} }
  if (id === 'timber_pass') return { meta: { ...m, passPremium: true }, loot: {} }
  if (id !== 'first_purchase') return null
  const card = grantCard({ ...m, starterBought: true }, 'ember')
  const paid = apply(card.meta, { amber: STARTER_AMBER })
  const chest = giftChest(paid.meta, 'royal', now)
  const loot = mergeLoot([card.loot, { amber: STARTER_AMBER }, chest.loot])
  return { meta: chest.meta, loot }
}

const RESTORABLE: Partial<Record<ProductId, number>> = {
  first_purchase: 25, starter_bundle_2: 49, no_ads_vip: 119, timber_pass: 199,
  skin_bundle_brass: 69, skin_bundle_wind: 89, skin_bundle_royal: 149,
  skin_bundle_pilot: 99, skin_bundle_pirate: 119, skin_bundle_baker: 89,
}
/** Restore Purchases: only what lasts comes back, never the consumable part (amber, chest, keys). */
export function restorePurchases<T extends Meta>(m: T, ids: ProductId[]): { meta: T; restored: number } {
  let meta = m, restored = 0
  for (const id of new Set(ids)) {
    if (RESTORABLE[id] === undefined || ownsProduct(meta, id)) continue
    if (id === 'no_ads_vip') meta = { ...meta, noAds: true }
    else if (id === 'timber_pass') meta = { ...meta, passPremium: true }
    else if (id === 'starter_bundle_2') meta = { ...meta, starter2Bought: true }
    else if (isBundle(id)) meta = { ...meta, ownedSkins: [...new Set([...meta.ownedSkins, ...BUNDLES[id].skins])] }
    else {
      const ember = meta.cards.ember
      meta = { ...meta, starterBought: true, cards: { ...meta.cards, ember: { ...ember, level: Math.max(1, ember.level) } } }
    }
    // Points travel with the purchase to a fresh device.
    meta = addPerkPoints(meta, RESTORABLE[id]!)
    restored++
  }
  return { meta, restored }
}
