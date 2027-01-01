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

export { PRODUCTS, type Product } from '../game/products.ts'
import { PRODUCTS } from '../game/products.ts'

/** Google's public TEST rewarded units. Replace every one with the publisher's own before release. */
const TEST_UNIT = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' }
export const PLACEMENTS = {
  loot_x3_gears: TEST_UNIT,
  chest_speedup_2h: TEST_UNIT,
  trial_champion: TEST_UNIT,
  trial_skin: TEST_UNIT,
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
const testLink = typeof location !== 'undefined' && /[?&](play|loot|intro|auto|shop|shopTab|vipDemo|skinDemo|chestDemo|winDemo|loseDemo|mapDemo|wardrobe)=/.test(location.search)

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
