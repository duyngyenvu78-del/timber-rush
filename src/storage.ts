import { isLang, type Lang } from './i18n/index.ts'
import { deviceHints, offlineGuess, type LangMode } from './i18n/auto.ts'
import { asCountry } from './i18n/geo.ts'
import { LEVELS, springFor } from './game/levels.ts'
import { normalizeMeta, trainEquipped, winBattle, type ChestTier, type Meta } from './game/meta.ts'
import { normalizeShop, openZoneOffer, type ShopState } from './game/shop.ts'

export interface Save extends Meta, ShopState {
  seenIntro: boolean
  /** The language last shown; in manual mode, the player's pick. */
  lang: Lang
  languageMode: LangMode
  /** Country of the last location answer, for Settings. Never more than the two letters. */
  lastDetectedCountry: string | null
  sound: boolean
  /** Next level to play, 1..25. */
  level: number
  /** Areas whose Spring Piece has been won back, 1..5. */
  springs: number[]
  /** How many of them the lobby has already shown being fitted. */
  springsSeen: number
  /** Camera shake. */
  shake: boolean
  /** ×2 battle speed (No Ads pack only). */
  speed2: boolean
  /** Defeats in a row on one level; a win clears it. */
  defeats: { level: number; count: number }
}

/** How much enemy pressure to quietly take away: nothing until two straight defeats, then 7% a defeat, 15% at most. */
export const easeFor = ({ defeats }: Pick<Save, 'defeats'>, level: number) =>
  defeats.level === level && defeats.count >= 2 ? Math.min(0.15, 0.07 * (defeats.count - 1)) : 0

const KEY = 'timber-rush:v1'
/** Test links (?play, ?loot, ?intro, ?entry, ?auto, ?shop, ?shopTab, ?chestDemo, ?winDemo, ?loseDemo, ?mapDemo) read the real save but keep their changes in memory. */
export const sandbox = typeof location !== 'undefined' && /[?&](play|loot|intro|entry|auto|shop|shopTab|chestDemo|winDemo|loseDemo|mapDemo)=/.test(location.search)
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

/** ?mapDemo=mid stands the player halfway through area 3, in memory only. */
const mapDemo = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('mapDemo') : null

function midSave(stored: string | null) {
  let save: object = {}
  try {
    save = JSON.parse(stored ?? '{}') ?? {}
  } catch {
    /* a damaged save does not matter to a demo */
  }
  return JSON.stringify({ ...save, seenIntro: true, level: 12, springs: [1, 2], springsSeen: 2 })
}

const read = () => {
  if (chestDemo && memory === null) memory = demoSave(localStorage.getItem(KEY))
  if (mapDemo === 'mid' && memory === null) memory = midSave(localStorage.getItem(KEY))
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
  return {
    ...meta,
    defeats,
    ...normalizeShop(raw, meta, now),
    springs,
    musicShards: springs.length,
    springsSeen: Number.isInteger(raw.springsSeen) ? Math.min(Math.max(raw.springsSeen as number, 0), springs.length) : 0,
    shake: bool(raw.shake, true),
    speed2: bool(raw.speed2, false),
    seenIntro: raw.seenIntro === true,
    lang: isLang(raw.lang) ? raw.lang : offlineGuess(deviceHints().languages, deviceHints().timeZone).lang,
    // Saves from before this setting move to automatic.
    languageMode: raw.languageMode === 'manual' ? 'manual' : 'auto',
    lastDetectedCountry: asCountry(raw.lastDetectedCountry),
    sound: bool(raw.sound, true),
    level: Number.isInteger(raw.level) ? Math.min(Math.max(raw.level as number, 1), LEVELS.length) : 1,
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
  const won = winBattle(save, level, gears, now)
  const first = level >= save.level && !(level === LEVELS.length && save.springs.includes(springFor(level)))
  const { chest } = won
  const meta = first ? trainEquipped(won.meta) : won.meta
  const next = { ...meta, defeats: { level: 0, count: 0 }, springs, musicShards: springs.length, level: Math.max(save.level, Math.min(level + 1, LEVELS.length)) }
  // Winning an area for the first time starts its 24h offer.
  writeSave(openZoneOffer(next, now) ?? next)
  return chest
}

export function recordLoss(level: number) {
  const save = loadSave()
  const count = save.defeats.level === level ? save.defeats.count + 1 : 1
  writeSave({ ...save, defeats: { level, count } })
}
