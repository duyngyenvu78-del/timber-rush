/**
 * The shop as pure rules: the daily gift, the chest counter (with its pity), the daily market, gem and zone offers,
 * gear bags, skins and the VIP amber. Like meta.ts: no DOM, no storage; a refused action returns null.
 */
import {
  CARD_IDS, MAX_LEVEL, addPerkPoints, apply, bumpQuest, cardCost, dayKey, giftChest, grantPurchase, mergeLoot, ownsProduct,
  passState, wearSkin, PASS_TIERS, type CardId, type ChestTier, type GemSku, type Loot, type Meta, type ProductId, type SkinId, type ZoneSku,
} from './meta.ts'
import { BUNDLES, COLLECTOR, DEFAULT_SKINS, SKINS_OF, SKIN_KINDS, SKIN_PRICE, bundleRefund, collectorPoints, isBundle, type BundleSku, type Look } from './skins.ts'
import {
  MONTHLY, MONTH_DAYS, badgeLevel, dailyKeys, freeRerolls, marketMult, monthlyActive, rerollPriceMult,
} from './perks.ts'
import { PRODUCTS } from './products.ts'
export { SKIN_PRICE }

export interface MarketOffer {
  /** null: the offer is gears. */
  card: CardId | null
  amount: number
  cost: { gears?: number; amber?: number }
  /** Percent off, on the deal slot. */
  off?: number
  sold: boolean
}

export interface ShopState {
  shopDailyDate: string
  dailyFreeGiftClaimed: boolean
  dailyFreeChestUsed: number
  dailyShopRerollsUsed: number
  dailyMarketOffers: MarketOffer[]
  /** Royal chests opened in a row without a rare stack, 0..9: the next after nine is certain. */
  chestPityRoyal: number
  /** Seeds shop chests, so reloading cannot re-roll one. */
  shopChestsOpened: number
  /** Gem tiers whose first-time ×2 is used up. */
  purchasedGemTiers: string[]
  claimedZoneOffers: number[]
  /** zone → when its 24h offer opened. */
  zoneOfferStarts: Record<string, number>
  vipDailyAmberClaimDate: string
}
type Shopper = Meta & ShopState
/** Zone offers also need the areas won. */
type Winner = Shopper & { springs: number[] }

/* ---------- random numbers ---------- */

/** mulberry32 */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)

/* ---------- chests ---------- */

export const RARE_CARDS: CardId[] = ['ember', 'turtle', 'dragonfly']
export const COMMON_CARDS = CARD_IDS.filter((id) => !RARE_CARDS.includes(id))
export const PITY = 10
/** What the odds table shows is exactly what is rolled. `rare`: chance for each stack. */
export const SHOP_CHESTS: Record<ChestTier, { price: number; gears: [number, number]; stacks: number; shards: number; rare: number }> = {
  wood: { price: 40, gears: [60, 100], stacks: 1, shards: 8, rare: 0.04 },
  bronze: { price: 120, gears: [150, 250], stacks: 2, shards: 10, rare: 0.06 },
  royal: { price: 300, gears: [400, 600], stacks: 3, shards: 15, rare: 0.08 },
}
export const BULK = 10
export const chestPrice = (tier: ChestTier, count = 1) => (count === BULK ? Math.round(SHOP_CHESTS[tier].price * BULK * 0.9) : SHOP_CHESTS[tier].price * count)
/** Royal chests still to open until one is certain to hold a rare stack. */
export const pityLeft = (m: ShopState) => PITY - m.chestPityRoyal

/** Rolls one shop chest and adds it straight to the cards and gears. Paying is buyShopChest's job. */
export function openShopChest<T extends Shopper>(m: T, tier: ChestTier, rng = seeded(hash(tier) + m.shopChestsOpened * 2654435761)): { meta: T; loot: Loot } {
  const def = SHOP_CHESTS[tier]
  const open = (list: CardId[]) => list.filter((id) => m.cards[id].level < MAX_LEVEL)
  const rare = open(RARE_CARDS), common = open(COMMON_CARDS)
  const forced = tier === 'royal' && m.chestPityRoyal >= PITY - 1
  const shards: [CardId, number][] = []
  let gotRare = false
  for (let i = 0; i < def.stacks; i++) {
    // The certain stack is the first one.
    const wantRare = (forced && i === 0) || rng() < def.rare
    const pool = (wantRare && rare.length) || !common.length ? rare : common
    if (!pool.length) break
    const id = pool.splice(Math.floor(rng() * pool.length), 1)[0]
    gotRare ||= RARE_CARDS.includes(id)
    shards.push([id, def.shards])
  }
  const gears = def.gears[0] + Math.floor(rng() * (def.gears[1] - def.gears[0] + 1))
  const got = apply(m, { gears, shards })
  const chestPityRoyal = tier !== 'royal' ? m.chestPityRoyal : gotRare ? 0 : Math.min(PITY - 1, m.chestPityRoyal + 1)
  return { meta: { ...got.meta, chestPityRoyal, shopChestsOpened: m.shopChestsOpened + 1 }, loot: got.loot }
}

export const freeChestLeft = (m: Shopper, now: number) => 1 - rollShopDay(m, now).dailyFreeChestUsed

/** `free`: the daily wooden chest (the caller has already shown the rewarded ad). */
export function buyShopChest<T extends Shopper>(m: T, tier: ChestTier, now: number, count = 1, free = false): { meta: T; loot: Loot } | null {
  const day = rollShopDay(m, now)
  if (free && (tier !== 'wood' || count !== 1 || day.dailyFreeChestUsed >= 1)) return null
  if (count !== 1 && !(count === BULK && tier === 'royal')) return null
  const price = free ? 0 : chestPrice(tier, count)
  if (day.amber < price) return null
  let meta: T = { ...day, amber: day.amber - price, dailyFreeChestUsed: free ? 1 : day.dailyFreeChestUsed }
  const got: Loot[] = []
  for (let i = 0; i < count; i++) {
    const one = openShopChest(meta, tier)
    meta = one.meta
    got.push(one.loot)
  }
  return { meta: bumpQuest(meta, ['chest'], now), loot: mergeLoot(got) }
}

/* ---------- the daily gift ---------- */

const dayNumber = (date: string) => {
  const [y, mo, d] = date.split('-').map(Number)
  return Date.UTC(y, mo - 1, d) / 86_400_000
}
export const dailyGift = (now: number): Loot => (dayNumber(dayKey(now)) % 2 ? { amber: 15 } : { gears: 80 })

export function claimDailyGift<T extends Shopper>(m: T, now: number): { meta: T; loot: Loot } | null {
  const day = rollShopDay(m, now)
  return day.dailyFreeGiftClaimed ? null : apply({ ...day, dailyFreeGiftClaimed: true }, dailyGift(now))
}

/* ---------- the daily market ---------- */

export const REROLL_AMBER = 20
/** Free ones first, then one paid reroll. */
export const rerollsPerDay = (m: Meta) => freeRerolls(m) + 1
const MAX_REROLLS = 4
export const rerollPrice = (m: Meta) => Math.round(REROLL_AMBER * rerollPriceMult(m))
/** An offer's price with the player's discount. */
export function offerCost(m: Meta, o: MarketOffer): MarketOffer['cost'] {
  const cut = (v?: number) => (v === undefined ? undefined : Math.ceil(v * marketMult(m)))
  return { gears: cut(o.cost.gears), amber: cut(o.cost.amber) }
}
export const FREE_SHARDS = 10
export const DEAL_OFF = 20

/** Six offers, fixed by the date and the number of rerolls. Cards in use or close to a step come up more often. */
export function rollMarket(m: Meta, date: string, rerolls: number): MarketOffer[] {
  const rng = seeded(hash(`${date}#${rerolls}`))
  const open = CARD_IDS.filter((id) => m.cards[id].level < MAX_LEVEL)
  const weight = (id: CardId) => {
    const c = m.cards[id]
    const near = c.shards >= cardCost(c.level).shards / 2 && c.shards < cardCost(c.level).shards
    return (c.level > 0 ? 3 : 1) + (near ? 4 : 0)
  }
  const take = (): CardId | null => {
    let at = rng() * open.reduce((n, id) => n + weight(id), 0)
    const i = open.findIndex((id) => (at -= weight(id)) < 0)
    return i < 0 ? null : open.splice(i, 1)[0]
  }
  // The free slot alternates between gears and wooden soldier shards.
  const free: MarketOffer = dayNumber(date) % 2 && m.cards.wood.level < MAX_LEVEL
    ? { card: 'wood', amount: FREE_SHARDS, cost: {}, sold: false }
    : { card: null, amount: 50, cost: {}, sold: false }
  const spare = (): MarketOffer => ({ card: null, amount: 300, cost: { amber: 20 }, sold: false })
  const cards = [1, 2, 3, 4].map((): MarketOffer => {
    const card = take()
    if (!card) return spare()
    const cost = RARE_CARDS.includes(card) ? { amber: 30 } : rng() < 0.6 ? { gears: 200 } : { amber: 12 }
    return { card, amount: 10, cost, sold: false }
  })
  const big = take()
  const full = big && RARE_CARDS.includes(big) ? 90 : 36
  const deal: MarketOffer = big
    ? { card: big, amount: 30, cost: { amber: Math.round(full * (1 - DEAL_OFF / 100)) }, off: DEAL_OFF, sold: false }
    : { card: null, amount: 800, cost: { amber: 40 }, off: DEAL_OFF, sold: false }
  return [free, ...cards, deal]
}

/** Yesterday's gift, free chest, rerolls and offers make way at the player's midnight (never when the clock goes back). */
export function rollShopDay<T extends Shopper>(m: T, now: number): T {
  const date = dayKey(now)
  if (date <= m.shopDailyDate && m.dailyMarketOffers.length === 6) return m
  if (date <= m.shopDailyDate) return { ...m, dailyMarketOffers: rollMarket(m, m.shopDailyDate, m.dailyShopRerollsUsed) }
  return {
    ...m, shopDailyDate: date, dailyFreeGiftClaimed: false, dailyFreeChestUsed: 0, dailyShopRerollsUsed: 0,
    dailyMarketOffers: rollMarket(m, date, 0),
  }
}

export function offerRefusal(m: Shopper, i: number): 'sold' | 'gears' | 'amber' | null {
  const o = m.dailyMarketOffers[i]
  if (!o || o.sold) return 'sold'
  const cost = offerCost(m, o)
  if (m.gears < (cost.gears ?? 0)) return 'gears'
  return m.amber < (cost.amber ?? 0) ? 'amber' : null
}

export function buyMarket<T extends Shopper>(m: T, i: number, now: number): { meta: T; loot: Loot } | null {
  const day = rollShopDay(m, now)
  if (offerRefusal(day, i)) return null
  const o = day.dailyMarketOffers[i]
  const paid = {
    ...day, gears: day.gears - (offerCost(day, o).gears ?? 0), amber: day.amber - (offerCost(day, o).amber ?? 0),
    dailyMarketOffers: day.dailyMarketOffers.map((v, k) => (k === i ? { ...v, sold: true } : v)),
  }
  return apply(paid, o.card ? { shards: [[o.card, o.amount]] } : { gears: o.amount })
}

/** The first rerolls of a day are free (more with the Badge and the pass); then amber, or a rewarded ad (`ad`). */
export function rerollMarket<T extends Shopper>(m: T, now: number, ad = false): T | null {
  const day = rollShopDay(m, now)
  const used = day.dailyShopRerollsUsed
  const price = used < freeRerolls(day) || ad ? 0 : rerollPrice(day)
  if (used >= rerollsPerDay(day) || day.amber < price) return null
  const offers = rollMarket(day, day.shopDailyDate, used + 1)
  // The free slot stays claimed, or a reroll would hand it out again.
  offers[0] = day.dailyMarketOffers[0]
  return { ...day, amber: day.amber - price, dailyShopRerollsUsed: used + 1, dailyMarketOffers: offers }
}

/* ---------- gem packs and gear bags ---------- */

export const GEM_TIERS: { sku: GemSku; amber: number; tag?: 'popular' | 'saver' }[] = [
  { sku: 'amber_80', amber: 80 }, { sku: 'amber_200', amber: 200, tag: 'popular' },
  { sku: 'amber_550', amber: 550 }, { sku: 'amber_1300', amber: 1300, tag: 'saver' },
]
export const gemAmount = (m: ShopState, sku: GemSku) => GEM_TIERS.find((g) => g.sku === sku)!.amber * (m.purchasedGemTiers.includes(sku) ? 1 : 2)

export const GEAR_BAGS = [{ gears: 500, amber: 40 }, { gears: 1600, amber: 110 }] as const
export function buyGears<T extends Shopper>(m: T, i: number): { meta: T; loot: Loot } | null {
  const bag = GEAR_BAGS[i]
  return bag && m.amber >= bag.amber ? apply({ ...m, amber: m.amber - bag.amber }, { gears: bag.gears }) : null
}

/* ---------- zone offers ---------- */

export const ZONE_TIME = 24 * 3_600_000
export const ZONE_OFFERS = [
  { sku: 'zone_1', amber: 200, gears: 500 }, { sku: 'zone_2', amber: 300, gears: 1000 }, { sku: 'zone_3', amber: 450, gears: 1800 },
  { sku: 'zone_4', amber: 600, gears: 2500 }, { sku: 'zone_5', amber: 900, gears: 4000 },
] as const satisfies readonly { sku: ZoneSku; amber: number; gears: number }[]
const topZone = (m: Winner) => Math.max(0, ...m.springs)

/** Starts the 24h clock for the highest area won, once. */
export function openZoneOffer<T extends Winner>(m: T, now: number): T | null {
  const zone = topZone(m)
  if (!zone || m.claimedZoneOffers.includes(zone) || m.zoneOfferStarts[zone] !== undefined) return null
  return { ...m, zoneOfferStarts: { ...m.zoneOfferStarts, [zone]: now } }
}

export function zoneOffer(m: Winner, now: number) {
  const zone = topZone(m)
  const start = m.zoneOfferStarts[zone]
  if (!zone || start === undefined || m.claimedZoneOffers.includes(zone)) return null
  const left = Math.min(ZONE_TIME, start + ZONE_TIME - now)
  return left > 0 ? { zone, left, ...ZONE_OFFERS[zone - 1] } : null
}

/* ---------- what a paid product hands over ---------- */

export function grantProduct<T extends Shopper>(m: T, id: ProductId, now: number): { meta: T; loot: Loot } | null {
  const got = deliver(m, id, now)
  // Every paid pack counts towards the Badge: a point per thousand dong of its list price.
  return got && { meta: addPerkPoints(got.meta, Math.round(PRODUCTS[id].vnd / 1000)), loot: got.loot }
}

export const KEY_PACK = { keys: 3, amber: 180 } as const
export const STARTER2 = { amber: 450, keys: 2 } as const
const DAY_MS = 86_400_000

function deliver<T extends Shopper>(m: T, id: ProductId, now: number): { meta: T; loot: Loot } | null {
  if (id === 'golden_key_pack') return { meta: { ...m, goldenKeys: m.goldenKeys + KEY_PACK.keys }, loot: { keys: KEY_PACK.keys } }
  if (id === 'monthly_vip') {
    // Buying again adds 30 days to what is left.
    const got = apply(m, { amber: MONTHLY.amber })
    return {
      meta: { ...got.meta, goldenKeys: m.goldenKeys + MONTHLY.keys, monthlyVipExpiresAt: Math.max(now, m.monthlyVipExpiresAt) + MONTH_DAYS * DAY_MS },
      loot: { amber: MONTHLY.amber, keys: MONTHLY.keys },
    }
  }
  if (isBundle(id)) {
    if (ownsProduct(m, id)) return null
    const { skins, keys } = BUNDLES[id]
    const back = bundleRefund(m.ownedSkins, id)
    let meta: T = { ...m, amber: m.amber + back, goldenKeys: m.goldenKeys + keys, ownedSkins: [...new Set([...m.ownedSkins, ...skins])] }
    for (const skin of skins) meta = wearSkin(meta, skin)
    return { meta, loot: { amber: back || undefined, keys: keys || undefined } }
  }
  if (id === 'starter_bundle_2') {
    // The second starter pack follows the first.
    if (m.starter2Bought || !m.starterBought) return null
    const paid = apply({ ...m, starter2Bought: true, goldenKeys: m.goldenKeys + STARTER2.keys }, { amber: STARTER2.amber })
    const chest = giftChest(paid.meta, 'royal', now)
    return { meta: chest.meta, loot: mergeLoot([paid.loot, { keys: STARTER2.keys }, chest.loot]) }
  }
  const gem = GEM_TIERS.find((g) => g.sku === id)
  if (gem) {
    const got = apply(m, { amber: gemAmount(m, gem.sku) })
    return { meta: { ...got.meta, purchasedGemTiers: [...new Set([...m.purchasedGemTiers, gem.sku])] }, loot: got.loot }
  }
  const zone = ZONE_OFFERS.findIndex((z) => z.sku === id) + 1
  if (zone) {
    if (m.claimedZoneOffers.includes(zone)) return null
    const offer = ZONE_OFFERS[zone - 1]
    const paid = apply({ ...m, claimedZoneOffers: [...m.claimedZoneOffers, zone] }, { gears: offer.gears, amber: offer.amber })
    const chest = giftChest(paid.meta, 'royal', now)
    return { meta: chest.meta, loot: mergeLoot([paid.loot, chest.loot]) }
  }
  return ownsProduct(m, id) ? null : grantPurchase(m, id, now)
}

/* ---------- VIP amber ---------- */

export const VIP_AMBER = 40
export const canClaimVip = (m: Shopper, now: number) => m.noAds && dayKey(now) > m.vipDailyAmberClaimDate
export function claimVip<T extends Shopper>(m: T, now: number): { meta: T; loot: Loot } | null {
  return canClaimVip(m, now) ? apply({ ...m, vipDailyAmberClaimDate: dayKey(now) }, { amber: VIP_AMBER }) : null
}

/* ---------- skins (looks only) ---------- */

export const canWear = (m: Meta, id: SkinId, now: number) => m.ownedSkins.includes(id) || (id === 'squirrel_emperor' && monthlyActive(m, now))
/** What the player is wearing right now (a lent skin goes back when its card runs out). */
export const lookOf = (m: Meta, now = Date.now()): Look => ({
  cannon: m.equippedCannonSkin, trail: m.equippedTrailSkin, unit: m.equippedUnitSkin, champ: m.equippedChampSkin,
  squirrel: canWear(m, m.equippedSquirrelSkin, now) ? m.equippedSquirrelSkin : 'squirrel_classic',
})
export function equipSkin<T extends Meta>(m: T, id: SkinId, now = Date.now()): T | null {
  return canWear(m, id, now) ? wearSkin(m, id) : null
}

/** Every piece of a pack is at hand (owned, or lent). */
export const comboReady = (m: Meta, sku: BundleSku, now: number) => BUNDLES[sku].skins.every((id) => canWear(m, id, now))
export const comboWorn = (m: Meta, sku: BundleSku, now: number) => {
  const worn: string[] = Object.values(lookOf(m, now))
  return BUNDLES[sku].skins.every((id) => worn.includes(id))
}
/** Puts the whole pack on; slots the pack has nothing for stay as they are. */
export function equipCombo<T extends Meta>(m: T, sku: BundleSku, now = Date.now()): T | null {
  return comboReady(m, sku, now) ? BUNDLES[sku].skins.reduce(wearSkin<T>, m) : null
}
/** A surprise outfit out of what the player already has, slot by slot. */
export function randomizeEquipped<T extends Meta>(m: T, now = Date.now(), rng: () => number = Math.random): T {
  return SKIN_KINDS.reduce((next, kind) => {
    const mine = SKINS_OF[kind].filter((id) => canWear(m, id, now))
    return wearSkin(next, mine[Math.floor(rng() * mine.length)])
  }, m)
}
/** Back to the plain oak set. */
export const resetDefaultSkins = <T extends Meta>(m: T): T => DEFAULT_SKINS.reduce(wearSkin<T>, m)

/** Buys and puts it on. A skin without a price comes from the pass or the Badge only. */
export function buySkin<T extends Meta>(m: T, id: SkinId): T | null {
  const price = SKIN_PRICE[id]
  if (price === undefined || m.ownedSkins.includes(id) || m.amber < price) return null
  return wearSkin({ ...m, amber: m.amber - price, ownedSkins: [...m.ownedSkins, id] }, id)
}

/** Whether today's free skin trial (monthly card or No Ads) is still unused. */
export const freeTrialLeft = (m: Meta, now: number) => (m.noAds || monthlyActive(m, now)) && dayKey(now) > m.trialDate
export const takeFreeTrial = <T extends Meta>(m: T, now: number): T | null => (freeTrialLeft(m, now) ? { ...m, trialDate: dayKey(now) } : null)

export const collectorReady = (m: Meta) => COLLECTOR.find((c) => !m.collectorClaimed.includes(c.at) && collectorPoints(m.ownedSkins) >= c.at)
export function claimCollector<T extends Meta>(m: T): { meta: T; loot: Loot } | null {
  const step = collectorReady(m)
  if (!step) return null
  const got = apply({ ...m, goldenKeys: m.goldenKeys + (step.keys ?? 0), collectorClaimed: [...m.collectorClaimed, step.at] }, { amber: step.amber })
  return { meta: got.meta, loot: { amber: step.amber, keys: step.keys } }
}

/* ---------- golden keys and privileges ---------- */

export function buyKeys<T extends Meta>(m: T): { meta: T; loot: Loot } | null {
  if (m.amber < KEY_PACK.amber) return null
  return { meta: { ...m, amber: m.amber - KEY_PACK.amber, goldenKeys: m.goldenKeys + KEY_PACK.keys }, loot: { keys: KEY_PACK.keys } }
}

export const canClaimMonthly = (m: Meta, now: number) => monthlyActive(m, now) && dayKey(now) > m.monthlyClaimDate
export function claimMonthly<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  return canClaimMonthly(m, now) ? apply({ ...m, monthlyClaimDate: dayKey(now) }, { amber: MONTHLY.dailyAmber, gears: MONTHLY.dailyGears }) : null
}

export const canClaimKeys = (m: Meta, now: number) => dailyKeys(m) > 0 && dayKey(now) > m.perkKeyDate
export function claimKeys<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  if (!canClaimKeys(m, now)) return null
  return { meta: { ...m, goldenKeys: m.goldenKeys + dailyKeys(m), perkKeyDate: dayKey(now) }, loot: { keys: dailyKeys(m) } }
}

/** Weeks start on Monday. */
const weekNumber = (now: number) => Math.floor((dayNumber(dayKey(now)) + 3) / 7)
export const canClaimWeekly = (m: Meta, now: number) => badgeLevel(m) >= 3 && weekNumber(now) > m.perkChestWeek
export function claimWeekly<T extends Meta>(m: T, now: number): { meta: T; loot: Loot } | null {
  return canClaimWeekly(m, now) ? giftChest({ ...m, perkChestWeek: weekNumber(now) }, 'wood', now) : null
}

/* ---------- the red dot ---------- */

/** Something free is waiting in the shop. */
export function shopAlert(m: Shopper, now: number, canWatch: boolean): boolean {
  const day = rollShopDay(m, now)
  if (!day.dailyFreeGiftClaimed || (day.dailyFreeChestUsed < 1 && (canWatch || m.noAds)) || canClaimVip(m, now)) return true
  if (canClaimMonthly(m, now) || canClaimKeys(m, now) || canClaimWeekly(m, now)) return true
  for (let tier = 1; tier <= PASS_TIERS; tier++) {
    if (passState(m, tier, 'free') === 'ready' || passState(m, tier, 'royal') === 'ready') return true
  }
  return false
}

/* ---------- migration ---------- */

/** Completes the shop half of any save; `meta` is its already normalised other half. */
export function normalizeShop(value: unknown, meta: Meta, now: number): ShopState {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const int = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : 0)
  const text = (v: unknown) => (typeof v === 'string' ? v : '')
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
  const count = (v: unknown) => v === undefined || (Number.isInteger(v) && (v as number) >= 0)
  const offers = list(raw.dailyMarketOffers).filter((o): o is MarketOffer => {
    const v = o as MarketOffer | null
    return !!v && (v.card === null || CARD_IDS.includes(v.card)) && Number.isInteger(v.amount) && v.amount > 0
      && !!v.cost && count(v.cost.gears) && count(v.cost.amber)
  })
  const starts = Object.entries((raw.zoneOfferStarts ?? {}) as Record<string, unknown>)
    .filter(([zone, at]) => /^[1-5]$/.test(zone) && typeof at === 'number')
  // The old market gift and today's new one are the same visit.
  const claimedOld = raw.shopDailyDate === undefined && raw.freeClaimedOn === dayKey(now)
  const state: ShopState = {
    shopDailyDate: claimedOld ? dayKey(now) : text(raw.shopDailyDate),
    dailyFreeGiftClaimed: claimedOld || raw.dailyFreeGiftClaimed === true,
    dailyFreeChestUsed: int(raw.dailyFreeChestUsed, 1),
    dailyShopRerollsUsed: int(raw.dailyShopRerollsUsed, MAX_REROLLS),
    dailyMarketOffers: offers.length === 6 ? offers.map((o) => ({ ...o, sold: o.sold === true })) : [],
    chestPityRoyal: int(raw.chestPityRoyal, PITY - 1),
    shopChestsOpened: int(raw.shopChestsOpened, Number.MAX_SAFE_INTEGER),
    purchasedGemTiers: GEM_TIERS.map((g) => g.sku).filter((sku) => list(raw.purchasedGemTiers).includes(sku)),
    claimedZoneOffers: [1, 2, 3, 4, 5].filter((z) => list(raw.claimedZoneOffers).includes(z)),
    zoneOfferStarts: Object.fromEntries(starts) as Record<string, number>,
    vipDailyAmberClaimDate: text(raw.vipDailyAmberClaimDate),
  }
  const { shopDailyDate, dailyFreeGiftClaimed, dailyFreeChestUsed, dailyShopRerollsUsed, dailyMarketOffers } = rollShopDay({ ...meta, ...state }, now)
  return { ...state, shopDailyDate, dailyFreeGiftClaimed, dailyFreeChestUsed, dailyShopRerollsUsed, dailyMarketOffers }
}
