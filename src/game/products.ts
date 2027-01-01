/** The paid catalogue. Delivery is in shop.ts, the store adapter in monetization/hooks.ts. */
import type { ProductId } from './meta.ts'

export interface Product {
  /** Product id to create in Play Console / App Store Connect. */
  sku: ProductId
  type: 'consumable' | 'non_consumable'
  /** Suggested price tiers; the store's own localized price replaces them once billing is plugged in. */
  vnd: number
  usd: number
}
const once = (sku: ProductId, vnd: number, usd: number): Product => ({ sku, type: 'non_consumable', vnd, usd })
const each = (sku: ProductId, vnd: number, usd: number): Product => ({ sku, type: 'consumable', vnd, usd })

export const PRODUCTS: Record<ProductId, Product> = {
  first_purchase: once('first_purchase', 25_000, 0.99),
  starter_bundle_2: once('starter_bundle_2', 49_000, 1.99),
  no_ads_vip: once('no_ads_vip', 119_000, 4.99),
  /** 30 days, bought again by hand: not a subscription. */
  monthly_vip: each('monthly_vip', 79_000, 3.49),
  timber_pass: once('timber_pass', 199_000, 9.99),
  golden_key_pack: each('golden_key_pack', 39_000, 1.49),
  skin_bundle_brass: once('skin_bundle_brass', 69_000, 2.99),
  skin_bundle_wind: once('skin_bundle_wind', 89_000, 3.99),
  skin_bundle_royal: once('skin_bundle_royal', 149_000, 6.49),
  skin_bundle_pilot: once('skin_bundle_pilot', 99_000, 4.49),
  skin_bundle_pirate: once('skin_bundle_pirate', 119_000, 4.99),
  skin_bundle_baker: once('skin_bundle_baker', 89_000, 3.99),
  amber_80: each('amber_80', 25_000, 0.99),
  amber_200: each('amber_200', 49_000, 1.99),
  amber_550: each('amber_550', 119_000, 4.99),
  amber_1300: each('amber_1300', 249_000, 11.99),
  zone_1: each('zone_1', 49_000, 1.99),
  zone_2: each('zone_2', 69_000, 2.99),
  zone_3: each('zone_3', 99_000, 3.99),
  zone_4: each('zone_4', 129_000, 4.99),
  zone_5: each('zone_5', 199_000, 7.99),
}
