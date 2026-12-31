/** One draw function per picture, so a re-render (the countdowns tick every second) keeps the canvases. */
import { cardArt, chestArt, skinArt } from '../../art/workshop.ts'
import { CANNON_SKINS, CARD_IDS, UNIT_SKINS, type CardId, type ChestTier, type SkinId } from '../../game/meta.ts'

const by = <K extends string, V>(keys: readonly K[], make: (k: K) => V) => Object.fromEntries(keys.map((k) => [k, make(k)])) as Record<K, V>
const TIERS: ChestTier[] = ['wood', 'bronze', 'royal']

export const CARD_ART = by<CardId, ReturnType<typeof cardArt>>(CARD_IDS, cardArt)
export const CHEST_ART = by(TIERS, (t) => chestArt(t, false))
export const CHEST_OPEN_ART = by(TIERS, (t) => chestArt(t, true))
export const SKIN_ART = by<SkinId, ReturnType<typeof skinArt>>([...CANNON_SKINS, ...UNIT_SKINS], skinArt)
