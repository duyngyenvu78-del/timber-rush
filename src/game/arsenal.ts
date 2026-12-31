/**
 * The three cannons and three giants. Prompt 4 will let cards unlock and upgrade them;
 * until then `?cannon=` and `?champ=` pick one to try.
 */
import type { CannonKind, ChampKind } from './types.ts'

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

export const DRAGONFLY_BOMBS = 8
/** Half width and depth of the turtle's cover. */
export const COVER_W = 58
export const COVER_DEPTH = 130

export const isCannon = (v: unknown): v is CannonKind => typeof v === 'string' && Object.hasOwn(CANNONS, v)
export const isChampId = (v: unknown): v is ChampKind => typeof v === 'string' && Object.hasOwn(CHAMPS, v)
