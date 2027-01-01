/** The wardrobe: every skin, how rare it is and how it is had. Looks only: nothing here changes a battle. */

export const SKIN_KINDS = ['cannon', 'trail', 'unit', 'squirrel', 'champ'] as const
export type SkinKind = (typeof SKIN_KINDS)[number]
export type Rarity = 'common' | 'rare' | 'epic' | 'legend'

export const CANNON_SKINS = ['oak_default', 'cannon_red', 'cannon_snow', 'cannon_gold', 'cannon_brass', 'cannon_porcelain', 'cannon_dragon', 'cannon_glass', 'cannon_master', 'cn_propeller', 'cn_corsair', 'cn_honey'] as const
export const TRAIL_SKINS = ['trail_nut', 'trail_ember', 'trail_snow', 'trail_petal', 'trail_stardust', 'tr_cloud', 'tr_honey'] as const
export const UNIT_SKINS = ['leaf_default', 'hat_autumn', 'hat_bronze', 'scarf_red', 'armor_jade', 'un_pilot', 'un_pirate'] as const
export const SQUIRREL_SKINS = ['squirrel_classic', 'squirrel_captain', 'squirrel_mage', 'squirrel_emperor',
  'sq_pilot', 'sq_pirate', 'sq_baker', 'sq_gardener', 'sq_moon_knight'] as const
export const CHAMP_SKINS = ['champ_wood', 'champ_brass', 'champ_gold', 'ch_corsair'] as const
export type CannonSkin = (typeof CANNON_SKINS)[number]
export type TrailSkin = (typeof TRAIL_SKINS)[number]
export type UnitSkin = (typeof UNIT_SKINS)[number]
export type SquirrelSkin = (typeof SQUIRREL_SKINS)[number]
export type ChampSkin = (typeof CHAMP_SKINS)[number]
export type SkinId = CannonSkin | TrailSkin | UnitSkin | SquirrelSkin | ChampSkin

export const SKINS_OF: Record<SkinKind, readonly SkinId[]> = {
  cannon: CANNON_SKINS, trail: TRAIL_SKINS, unit: UNIT_SKINS, squirrel: SQUIRREL_SKINS, champ: CHAMP_SKINS,
}
export const SKIN_IDS: SkinId[] = SKIN_KINDS.flatMap((k) => [...SKINS_OF[k]])
export const kindOf = (id: SkinId): SkinKind => SKIN_KINDS.find((k) => SKINS_OF[k].includes(id))!
export const DEFAULT_SKINS: SkinId[] = SKIN_KINDS.map((k) => SKINS_OF[k][0])

export const RARITY: Record<SkinId, Rarity> = {
  oak_default: 'common', cannon_red: 'rare', cannon_snow: 'rare', cannon_gold: 'legend', cannon_brass: 'epic',
  cannon_porcelain: 'epic', cannon_dragon: 'legend', cannon_glass: 'epic', cannon_master: 'legend',
  trail_nut: 'common', trail_ember: 'rare', trail_snow: 'rare', trail_petal: 'epic', trail_stardust: 'legend',
  leaf_default: 'common', hat_autumn: 'rare', hat_bronze: 'rare', scarf_red: 'epic', armor_jade: 'epic',
  squirrel_classic: 'common', squirrel_captain: 'rare', squirrel_mage: 'epic', squirrel_emperor: 'legend',
  champ_wood: 'common', champ_brass: 'epic', champ_gold: 'legend',
  sq_pilot: 'epic', sq_pirate: 'epic', sq_baker: 'rare', sq_gardener: 'epic', sq_moon_knight: 'legend',
  cn_propeller: 'epic', cn_corsair: 'epic', cn_honey: 'legend', tr_cloud: 'rare', tr_honey: 'epic',
  un_pilot: 'rare', un_pirate: 'rare', ch_corsair: 'epic',
}

/** Amber price; a skin without one comes from the pass (cannon_gold) or the Badge (cannon_master). */
export const SKIN_PRICE: Partial<Record<SkinId, number>> = {
  cannon_red: 250, cannon_snow: 350, cannon_brass: 420, cannon_porcelain: 480, cannon_dragon: 550, cannon_glass: 600,
  trail_ember: 180, trail_snow: 220, trail_petal: 260, trail_stardust: 380,
  hat_autumn: 150, hat_bronze: 220, scarf_red: 280, armor_jade: 360,
  squirrel_captain: 280, squirrel_mage: 380, squirrel_emperor: 520,
  champ_brass: 320, champ_gold: 450,
  sq_pilot: 320, sq_pirate: 420, sq_baker: 280, sq_gardener: 360, sq_moon_knight: 560,
  cn_propeller: 440, cn_corsair: 480, cn_honey: 520, tr_cloud: 240, tr_honey: 300,
  un_pilot: 220, un_pirate: 260, ch_corsair: 380,
}

/** What an equipped set looks like; anything left out is the default. */
export interface Look { cannon?: CannonSkin; trail?: TrailSkin; unit?: UnitSkin; squirrel?: SquirrelSkin; champ?: ChampSkin }
export const lookWith = (look: Look, id: SkinId): Look => ({ ...look, [kindOf(id)]: id })

/* ---------- combo packs ---------- */

export type BundleSku = 'skin_bundle_brass' | 'skin_bundle_wind' | 'skin_bundle_royal'
  | 'skin_bundle_pilot' | 'skin_bundle_pirate' | 'skin_bundle_baker'
export const BUNDLES: Record<BundleSku, { skins: SkinId[]; keys: number }> = {
  skin_bundle_brass: { skins: ['cannon_brass', 'hat_bronze', 'champ_brass'], keys: 0 },
  skin_bundle_wind: { skins: ['cannon_glass', 'trail_petal', 'squirrel_mage'], keys: 0 },
  skin_bundle_royal: { skins: ['trail_stardust', 'squirrel_emperor', 'champ_gold'], keys: 2 },
  skin_bundle_pilot: { skins: ['sq_pilot', 'cn_propeller', 'tr_cloud', 'un_pilot'], keys: 0 },
  skin_bundle_pirate: { skins: ['sq_pirate', 'cn_corsair', 'un_pirate', 'ch_corsair'], keys: 0 },
  skin_bundle_baker: { skins: ['sq_baker', 'cn_honey', 'tr_honey'], keys: 0 },
}
export const BUNDLE_SKUS = Object.keys(BUNDLES) as BundleSku[]
export const BUNDLE_OFF = 30
export const isBundle = (id: string): id is BundleSku => Object.hasOwn(BUNDLES, id)
/** Amber handed back for the pieces of a pack the player already has, so nothing is paid for twice. */
export const bundleRefund = (owned: readonly SkinId[], sku: BundleSku) =>
  BUNDLES[sku].skins.reduce((n, id) => n + (owned.includes(id) ? SKIN_PRICE[id] ?? 0 : 0), 0)

/* ---------- the collector track ---------- */

export const RARITY_POINTS: Record<Rarity, number> = { common: 1, rare: 2, epic: 4, legend: 7 }
export const collectorPoints = (owned: readonly SkinId[]) => owned.reduce((n, id) => n + RARITY_POINTS[RARITY[id]], 0)
export type Frame = 'none' | 'bronze' | 'silver' | 'gold'
export const COLLECTOR: { at: number; amber?: number; keys?: number; frame?: Exclude<Frame, 'none'> }[] = [
  { at: 5, amber: 30 }, { at: 10, keys: 1 }, { at: 18, amber: 80, frame: 'bronze' },
  { at: 28, keys: 2, frame: 'silver' }, { at: 40, amber: 200, keys: 2, frame: 'gold' },
  { at: 55, amber: 250, keys: 3 }, { at: 75, amber: 400, keys: 4 },
]
export const collectorFrame = (claimed: readonly number[]): Frame =>
  COLLECTOR.reduce<Frame>((best, c) => (c.frame && claimed.includes(c.at) ? c.frame : best), 'none')
