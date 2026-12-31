/**
 * The only door to money. Two modes:
 *  - sandbox (web): a 1.5s mock rewarded ad and a purchase that charges nothing, so the whole flow can be tried
 *    (the shop's confirm sheet says so before anyone calls purchase);
 *  - SDK: the publisher plugs AdMob + Google Play Billing into AdProvider / BillingProvider with `plugStore`.
 * A native build with no SDK plugged in offers nothing, so a store release can never hand out paid goods for free.
 * What a reward or product actually gives lives in game/meta.ts.
 */
import type { ProductId } from '../game/meta.ts'
import { isNative } from '../platform/native.ts'

export interface Product {
  /** Product id to create in Play Console / App Store Connect. */
  sku: ProductId
  type: 'consumable' | 'non_consumable'
  /** Suggested price tiers; the store's own localized price replaces them once billing is plugged in. */
  vnd: number
  usd: number
}
export const PRODUCTS: Record<ProductId, Product> = {
  first_purchase: { sku: 'first_purchase', type: 'non_consumable', vnd: 25_000, usd: 0.99 },
  no_ads_vip: { sku: 'no_ads_vip', type: 'non_consumable', vnd: 119_000, usd: 4.99 },
  timber_pass: { sku: 'timber_pass', type: 'non_consumable', vnd: 199_000, usd: 9.99 },
  amber_80: { sku: 'amber_80', type: 'consumable', vnd: 25_000, usd: 0.99 },
  amber_200: { sku: 'amber_200', type: 'consumable', vnd: 49_000, usd: 1.99 },
  amber_550: { sku: 'amber_550', type: 'consumable', vnd: 119_000, usd: 4.99 },
  amber_1300: { sku: 'amber_1300', type: 'consumable', vnd: 249_000, usd: 11.99 },
  zone_1: { sku: 'zone_1', type: 'consumable', vnd: 49_000, usd: 1.99 },
  zone_2: { sku: 'zone_2', type: 'consumable', vnd: 69_000, usd: 2.99 },
  zone_3: { sku: 'zone_3', type: 'consumable', vnd: 99_000, usd: 3.99 },
  zone_4: { sku: 'zone_4', type: 'consumable', vnd: 129_000, usd: 4.99 },
  zone_5: { sku: 'zone_5', type: 'consumable', vnd: 199_000, usd: 7.99 },
}

/** Google's public TEST rewarded units. Replace every one with the publisher's own before release. */
const TEST_UNIT = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' }
export const PLACEMENTS = {
  loot_x3_gears: TEST_UNIT,
  chest_speedup_2h: TEST_UNIT,
  trial_champion: TEST_UNIT,
  revive_knockback: TEST_UNIT,
  afk_quick_2h: TEST_UNIT,
  shop_free_chest: TEST_UNIT,
  market_reroll: TEST_UNIT,
}
export type PlacementId = keyof typeof PLACEMENTS

export interface AdProvider {
  /** Resolves true only when the player earned the reward. */
  showRewarded(placement: PlacementId): Promise<boolean>
}
export interface BillingProvider {
  /** Resolves true only after the store confirmed (and the purchase was acknowledged or consumed). */
  purchase(sku: ProductId): Promise<boolean>
  /** The non-consumables this store account owns. */
  restore(): Promise<ProductId[]>
}

/* ---------- sandbox ---------- */

export const SANDBOX_AD_MS = 1500
export interface SandboxRequest { placement: PlacementId; done: (ok: boolean) => void }

let listener: ((r: SandboxRequest) => void) | null = null
/** The overlay (ui/SandboxStore.tsx) registers here. */
export function onSandbox(fn: ((r: SandboxRequest) => void) | null) { listener = fn }

const ask = (placement: PlacementId) =>
  new Promise<boolean>((done) => (listener ? listener({ placement, done }) : done(false)))

/** Test links leave the stored account alone, like the save. */
const testLink = typeof location !== 'undefined' && /[?&](play|loot|intro|auto|shop|shopTab|chestDemo|winDemo|loseDemo|mapDemo)=/.test(location.search)

/** Stands in for the store account, so Restore Purchases has something to find. */
const ACCOUNT = 'timber-rush:sandbox-store'
function account(): ProductId[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(ACCOUNT) ?? '[]')
    return Array.isArray(list) ? list.filter((v): v is ProductId => Object.hasOwn(PRODUCTS, v)) : []
  } catch {
    return []
  }
}

const sandboxAds: AdProvider = { showRewarded: ask }
const sandboxBilling: BillingProvider = {
  async purchase(sku) {
    if (PRODUCTS[sku].type === 'non_consumable' && !testLink) {
      try {
        localStorage.setItem(ACCOUNT, JSON.stringify([...new Set([...account(), sku])]))
      } catch {
        /* private mode */
      }
    }
    return true
  },
  restore: async () => account(),
}

/* ---------- the switch ---------- */

let ads: AdProvider | null = null
let billing: BillingProvider | null = null

/** Call once at start-up with the real SDK adapters. */
export function plugStore(providers: { ads?: AdProvider; billing?: BillingProvider }) {
  ads = providers.ads ?? ads
  billing = providers.billing ?? billing
}

export const isSandbox = () => !isNative() || import.meta.env?.VITE_STORE_SANDBOX === '1'
const adProvider = () => ads ?? (isSandbox() ? sandboxAds : null)
const billingProvider = () => billing ?? (isSandbox() ? sandboxBilling : null)
export const adsAvailable = () => adProvider() !== null
export const billingAvailable = () => billingProvider() !== null

/** No Ads owners get the reward at once. */
export async function watchAd(placement: PlacementId, noAds: boolean): Promise<boolean> {
  if (noAds) return true
  try {
    return (await adProvider()?.showRewarded(placement)) ?? false
  } catch {
    return false
  }
}

export async function purchase(sku: ProductId): Promise<boolean> {
  try {
    return (await billingProvider()?.purchase(sku)) ?? false
  } catch {
    return false
  }
}

/** null: the store could not be reached. */
export async function restore(): Promise<ProductId[] | null> {
  try {
    return (await billingProvider()?.restore()) ?? null
  } catch {
    return null
  }
}

/** Vietnamese dong in Vietnam, dollars elsewhere; without a country the language decides. */
export function priceLabel(sku: ProductId, country: string | null, lang: string) {
  const p = PRODUCTS[sku]
  return (country ? country === 'VN' : lang === 'vi') ? `${p.vnd.toLocaleString('de-DE')}đ` : `$${p.usd}`
}
