/**
 * What the paid and earned privileges change: convenience, looks and how fast progress comes.
 * Never damage or health, so the level curve holds for everyone. Pure: fields in, numbers out.
 */
const HOUR = 3_600_000

export interface PerkFields {
  noAds: boolean
  passPremium: boolean
  /** Carpenter's Monthly Card: the moment it runs out, 0 if never bought. */
  monthlyVipExpiresAt: number
  /** Points of the Carpenter Badge, kept for good. */
  perkPoints: number
}

export const MONTH_DAYS = 30
export const MONTHLY = { amber: 300, keys: 2, dailyAmber: 60, dailyGears: 250 } as const
export const monthlyActive = (m: PerkFields, now: number) => m.monthlyVipExpiresAt > now
export const monthlyDaysLeft = (m: PerkFields, now: number) => Math.max(0, Math.ceil((m.monthlyVipExpiresAt - now) / (24 * HOUR)))

export const BADGE_STEPS = [50, 150, 350, 700, 1200, 2200] as const
export const MAX_BADGE = BADGE_STEPS.length
export const badgeLevel = (m: PerkFields) => BADGE_STEPS.filter((at) => m.perkPoints >= at).length
export const QUEST_PERK_POINTS = 1
export const LOGIN_PERK_POINTS = 3

/** Chest timers never drop under this share of their full time. */
export const CHEST_FLOOR = 0.6
export const chestTimeMult = (m: PerkFields) =>
  Math.max(CHEST_FLOOR, 1 - (m.noAds ? 0.15 : 0) - (badgeLevel(m) >= 3 ? 0.1 : 0))

export const afkCapOf = (m: PerkFields, now: number) =>
  (monthlyActive(m, now) ? 24 : 12 + (badgeLevel(m) >= 2 ? 2 : 0)) * HOUR
export const afkRateMult = (m: PerkFields, now: number) =>
  1 + (monthlyActive(m, now) ? 0.2 : 0) + (badgeLevel(m) >= 4 ? 0.2 : 0)

/** The fastest battle speed open to the player. */
export const maxSpeed = (m: PerkFields, now: number): 1 | 2 | 3 =>
  monthlyActive(m, now) || badgeLevel(m) >= 4 ? 3 : m.noAds ? 2 : 1

/** Extra on the gears of Loot Time only. */
export const lootMult = (m: PerkFields) => 1 + (badgeLevel(m) >= 1 ? 0.1 : 0) + (badgeLevel(m) >= 5 ? 0.15 : 0)
/** `total` is what the battle paid, `base` the level's own share. */
export const lootPayout = (total: number, base: number, mult: number) => total + Math.round(Math.max(0, total - base) * (mult - 1))

export const dailyKeys = (m: PerkFields) => (badgeLevel(m) >= 6 ? 2 : badgeLevel(m) >= 5 ? 1 : 0)
export const freeRerolls = (m: PerkFields) => 1 + (badgeLevel(m) >= 2 ? 1 : 0) + (m.passPremium ? 1 : 0)
export const rerollPriceMult = (m: PerkFields) => (m.noAds ? 0.8 : 1)
export const marketMult = (m: PerkFields) => (badgeLevel(m) >= 6 ? 0.9 : 1)
export const passPointMult = (m: PerkFields) => (m.passPremium ? 1.15 : 1)
/** A gilded top bar: the No Ads pack or the last Badge level. */
export const goldTrim = (m: PerkFields) => m.noAds || badgeLevel(m) >= 6
