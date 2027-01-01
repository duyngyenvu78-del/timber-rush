import { isLang, type Lang } from './i18n/index.ts'
import { deviceHints, offlineGuess, type LangMode } from './i18n/auto.ts'
import { asCountry } from './i18n/geo.ts'
import { ACT_SIZE, LEVELS, sealFor, springFor } from './game/levels.ts'
import { frontier } from './game/chapters.ts'
import { normalizeMeta, trainEquipped, winBattle, type ChestTier, type Meta } from './game/meta.ts'
import { BUNDLES, SQUIRREL_SKINS } from './game/skins.ts'
import { normalizeShop, openZoneOffer, type ShopState } from './game/shop.ts'

export interface Save extends Meta, ShopState {
  seenIntro: boolean
  /** The language last shown; in manual mode, the player's pick. */
  lang: Lang
  languageMode: LangMode
  /** Country of the last location answer, for Settings. Never more than the two letters. */
  lastDetectedCountry: string | null
  sound: boolean
  /** Next level to play, 1..50. */
  level: number
  /** Areas whose Spring Piece has been won back, 1..5. */
  springs: number[]
  /** How many of them the lobby has already shown being fitted. */
  springsSeen: number
  /** Act seals won back (area bosses from Act 2 on), 0..5 an act. */
  actSeals: ActSeals
  /** Acts whose opening cutscene has been shown. */
  seenActIntros: number[]
  /** Camera shake. */
  shake: boolean
  /** The battle speed last chosen; what is actually open is perks.maxSpeed. */
  battleSpeed: 1 | 2 | 3
  /** Defeats in a row on one level; a win clears it. */
  defeats: { level: number; count: number }
}

/** How much enemy pressure to quietly take away: nothing until two straight defeats, then 7% a defeat, 15% at most. */
export const easeFor = ({ defeats }: Pick<Save, 'defeats'>, level: number) =>
  defeats.level === level && defeats.count >= 2 ? Math.min(0.15, 0.07 * (defeats.count - 1)) : 0

export interface ActSeals { act2: number; act3: number; act4: number }
const sealKey = (act: number) => `act${act}` as keyof ActSeals

const KEY = 'timber-rush:v1'
/** Test links (?play, ?loot, ?intro, ?entry, ?auto, ?shop, ?shopTab, ?chestDemo, ?winDemo, ?loseDemo, ?mapDemo, ?wardrobe) read the real save but keep their changes in memory. */
export const sandbox = typeof location !== 'undefined' && /[?&](play|loot|intro|entry|auto|shop|shopTab|vipDemo|skinDemo|chestDemo|winDemo|loseDemo|mapDemo|wardrobe)=/.test(location.search)
let memory: string | null = null
/** ?chestDemo=1|royal lays sample chests over the real save, in memory only. */
const chestDemo = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('chestDemo') : null

function demoSave(stored: string | null) {
  const now = Date.now(), later = now + (42 * 60 + 18) * 1000
  const chestSlots = chestDemo === 'royal'
    ? [{ tier: 'royal', readyAt: 0 }, { tier: 'wood', readyAt: null }, { tier: 'bronze', readyAt: later }]
    : [{ tier: 'wood', readyAt: 0 }, { tier: 'bronze', readyAt: later }, null]
  let save: object = {}
  try {
    save = JSON.parse(stored ?? '{}') ?? {}
  } catch {
    /* a damaged save does not matter to a demo */
  }
  return JSON.stringify({ ...save, seenIntro: true, chestSlots })
}

/** ?mapDemo=mid stands the player halfway through area 3, ?mapDemo=act2 in area 7; both in memory only. */
const mapDemo = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('mapDemo') : null

const MAP_SAVES: Record<string, object> = {
  mid: { level: 12, springs: [1, 2], springsSeen: 2, actSeals: { act2: 0, act3: 0, act4: 0 } },
  act2: { level: 32, springs: [1, 2, 3, 4, 5], springsSeen: 5, actSeals: { act2: 1, act3: 0, act4: 0 }, seenActIntros: [2] },
}

function mapSave(stored: string | null, demo: string) {
  let save: object = {}
  try {
    save = JSON.parse(stored ?? '{}') ?? {}
  } catch {
    /* a damaged save does not matter to a demo */
  }
  return JSON.stringify({ ...save, seenIntro: true, ...MAP_SAVES[demo] })
}

/** ?vipDemo=1 shows every privilege running, ?skinDemo=1 a half-filled wardrobe; both in memory only. */
const perkDemo = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null

function demoPerks(stored: string | null, vip: boolean, skins: boolean) {
  let save: object = {}
  try {
    save = JSON.parse(stored ?? '{}') ?? {}
  } catch {
    /* a damaged save does not matter to a demo */
  }
  const now = Date.now()
  return JSON.stringify({
    ...save, seenIntro: true,
    ...(vip && { noAds: true, passPremium: true, starterBought: true, perkPoints: 760, goldenKeys: 5, monthlyVipExpiresAt: now + 23 * 86_400_000, monthlyClaimDate: '', passPoints: 105 }),
    ...(skins && { amber: 2400, ownedSkins: ['cannon_red', 'cannon_porcelain', 'trail_petal', 'hat_bronze', 'squirrel_captain', 'champ_gold'], collectorClaimed: [5] }),
  })
}

/** ?wardrobe=1 opens the wardrobe on the real save; =demo also lends every combo and commander, in memory only. */
const wardrobeDemo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('wardrobe') === 'demo'

function demoWardrobe(stored: string | null) {
  let save: Record<string, unknown> = {}
  try {
    save = JSON.parse(stored ?? '{}') ?? {}
  } catch {
    /* a damaged save does not matter to a demo */
  }
  const had = Array.isArray(save.ownedSkins) ? save.ownedSkins : []
  const lent = [...SQUIRREL_SKINS, ...Object.values(BUNDLES).flatMap((b) => b.skins)]
  return JSON.stringify({ ...save, seenIntro: true, ownedSkins: [...new Set([...had, ...lent])] })
}

const read = () => {
  if (wardrobeDemo && memory === null) memory = demoWardrobe(localStorage.getItem(KEY))
  const vip = perkDemo?.get('vipDemo') === '1', skins = perkDemo?.get('skinDemo') === '1'
  if ((vip || skins) && memory === null) memory = demoPerks(localStorage.getItem(KEY), vip, skins)
  if (chestDemo && memory === null) memory = demoSave(localStorage.getItem(KEY))
  if (mapDemo && Object.hasOwn(MAP_SAVES, mapDemo) && memory === null) memory = mapSave(localStorage.getItem(KEY), mapDemo)
  return memory ?? localStorage.getItem(KEY)
}

export function loadSave(now = Date.now()): Save {
  let raw: Record<string, unknown> = {}
  try {
    raw = JSON.parse(read() ?? '{}') ?? {}
  } catch {
    /* unreadable or private mode: start fresh */
  }
  const springs = Array.isArray(raw.springs)
    ? [...new Set<number>(raw.springs.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5))]
    : []
  const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
  const meta = normalizeMeta(raw, now)
  const lost = (raw.defeats ?? {}) as Partial<Save['defeats']>
  const defeats = Number.isInteger(lost.level) && Number.isInteger(lost.count) && lost.count! > 0
    ? { level: lost.level!, count: lost.count! }
    : { level: 0, count: 0 }
  const seals = (raw.actSeals ?? {}) as Partial<ActSeals>
  const seal = (v: unknown) => (Number.isInteger(v) ? Math.min(Math.max(v as number, 0), 5) : 0)
  const actSeals = { act2: seal(seals.act2), act3: seal(seals.act3), act4: seal(seals.act4) }
  let level = Number.isInteger(raw.level) ? Math.min(Math.max(raw.level as number, 1), LEVELS.length) : 1
  // Before Act 2 the save stopped at level 25, and only its Spring Piece said whether it had been beaten.
  if (level === ACT_SIZE && springs.includes(5)) level = ACT_SIZE + 1
  return {
    ...meta,
    defeats,
    actSeals,
    seenActIntros: Array.isArray(raw.seenActIntros) ? [...new Set<number>(raw.seenActIntros.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 2 && (n as number) <= 4))] : [],
    ...normalizeShop(raw, meta, now),
    springs,
    musicShards: springs.length,
    springsSeen: Number.isInteger(raw.springsSeen) ? Math.min(Math.max(raw.springsSeen as number, 0), springs.length) : 0,
    shake: bool(raw.shake, true),
    battleSpeed: raw.battleSpeed === 2 || raw.battleSpeed === 3 ? raw.battleSpeed : raw.battleSpeed === undefined && raw.speed2 === true ? 2 : 1,
    seenIntro: raw.seenIntro === true,
    lang: isLang(raw.lang) ? raw.lang : offlineGuess(deviceHints().languages, deviceHints().timeZone).lang,
    // Saves from before this setting move to automatic.
    languageMode: raw.languageMode === 'manual' ? 'manual' : 'auto',
    lastDetectedCountry: asCountry(raw.lastDetectedCountry),
    sound: bool(raw.sound, true),
    level,
  }
}

export function writeSave(save: Save) {
  const text = JSON.stringify(save)
  if (sandbox) {
    memory = text
    return
  }
  try {
    localStorage.setItem(KEY, text)
  } catch {
    /* private mode: the game still works, it just forgets */
  }
}

export const patchSave = (patch: Partial<Save>) => writeSave({ ...loadSave(), ...patch })

/** Bank a victory: gears are added, the next level opens and a chest drops (null: no free slot). */
export function recordWin(level: number, gears: number, now = Date.now()): ChestTier | null {
  const save = loadSave(now)
  const area = springFor(level)
  const springs = area && !save.springs.includes(area) ? [...save.springs, area] : save.springs
  const seal = sealFor(level)
  // Levels fall in order, so the highest boss beaten in an act is also how many of its seals are held.
  const actSeals = seal ? { ...save.actSeals, [sealKey(seal.act)]: Math.max(save.actSeals[sealKey(seal.act)], seal.n) } : save.actSeals
  const won = winBattle(save, level, gears, now)
  const first = level >= frontier(save)
  const { chest } = won
  const meta = first ? trainEquipped(won.meta, level) : won.meta
  const next = { ...meta, defeats: { level: 0, count: 0 }, springs, actSeals, musicShards: springs.length, level: Math.max(save.level, Math.min(level + 1, LEVELS.length)) }
  // Winning an area for the first time starts its 24h offer.
  writeSave(openZoneOffer(next, now) ?? next)
  return chest
}

export function recordLoss(level: number) {
  const save = loadSave()
  const count = save.defeats.level === level ? save.defeats.count + 1 : 1
  writeSave({ ...save, defeats: { level, count } })
}
