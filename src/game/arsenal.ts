/**
 * The three cannons, three soldiers and three giants, and what their card levels add.
 * Cards (game/meta.ts) unlock and upgrade them.
 */
import type { CannonKind, ChampKind, Mods, SoldierKind } from './types.ts'

export interface CannonDef {
  /** Seconds between volleys. */
  every: number
  /** Sideways offset of each chestnut in a volley. */
  lanes: number[]
  hp: number
  /** Burning pine cones that fly straight. */
  cone?: boolean
  speed: number
}

export const CANNONS: Record<CannonKind, CannonDef> = {
  chestnut: { every: 0.11, lanes: [-6.5, 6.5], hp: 1, speed: 98 },
  twin: { every: 0.11, lanes: [-31, 31], hp: 1, speed: 98 },
  ember: { every: 0.2, lanes: [0], hp: 2, cone: true, speed: 128 },
}

export const CHAMPS: Record<ChampKind, { r: number; hp: number; speed: number; /** Share of the fortress one hit takes. */ fort: number }> = {
  /** Ploughs through packs and cracks the fortress. */
  scarab: { r: 24, hp: 90, speed: 132, fort: 0.18 },
  /** Slow wall of oak: soldiers marching behind it cannot be hurt. */
  turtle: { r: 27, hp: 220, speed: 58, fort: 0.14 },
  /** Flies over every obstacle and bombs the enemy cannons and fortress. */
  dragonfly: { r: 22, hp: 1, speed: 150, fort: 0.024 },
}

export interface SoldierDef {
  hp: number
  speed: number
  /** Extra distance at which it strikes a beetle. */
  reach: number
  /** Share of a beetle's blow that gets through. */
  guard: number
  /** Leaves the barrel already coated in brass. */
  brass?: boolean
}
export const SOLDIERS: Record<SoldierKind, SoldierDef> = {
  wood: { hp: 1, speed: 98, reach: 0, guard: 1 },
  /** Throws pine nuts: hits from further off and takes half the blow. */
  pine: { hp: 1, speed: 92, reach: 26, guard: 0.5 },
  /** The first clash costs nothing, at a heavier step. */
  bronze: { hp: 1, speed: 82, reach: 0, guard: 1, brass: true },
}

export function cardMods(soldier: SoldierKind, cannonLv = 1, soldierLv = 1, champLv = 1): Mods {
  return {
    every: 1 / (1 + 0.025 * (cannonLv - 1)),
    unit: SOLDIERS[soldier].hp * (1 + 0.04 * (soldierLv - 1)),
    champ: 1 + 0.07 * (champLv - 1),
    rage: 1 + 0.03 * (champLv - 1),
    bombs: DRAGONFLY_BOMBS + Math.floor((champLv - 1) / 4),
  }
}

export const DRAGONFLY_BOMBS = 8
/** Half width and depth of the turtle's cover. */
export const COVER_W = 58
export const COVER_DEPTH = 130

export const isCannon = (v: unknown): v is CannonKind => typeof v === 'string' && Object.hasOwn(CANNONS, v)
export const isSoldier = (v: unknown): v is SoldierKind => typeof v === 'string' && Object.hasOwn(SOLDIERS, v)
export const isChampId = (v: unknown): v is ChampKind => typeof v === 'string' && Object.hasOwn(CHAMPS, v)
