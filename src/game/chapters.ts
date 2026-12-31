/** The chapter map's view of progress, grouped straight from the level list: more levels, more chapters. */
import { springFor } from './levels.ts'
import type { BossKind, LevelDef } from './types.ts'

export const CHAPTERS_PER_ACT = 5

export type StageState = 'done' | 'current' | 'locked'
export interface Stage { level: number; state: StageState; boss?: BossKind }
export interface Chapter { area: number; state: StageState; stages: Stage[] }

interface Progress { level: number; springs: number[] }

/** The first level not yet beaten. The save stops at the last level, whose piece tells whether it was won. */
export function frontier({ level, springs }: Progress) {
  const area = springFor(level)
  return area && springs.includes(area) ? level + 1 : level
}

export function chapters(levels: readonly LevelDef[], save: Progress): Chapter[] {
  const at = frontier(save)
  const areas = new Map<number, Stage[]>()
  for (const { id, area, boss } of levels) {
    const stage: Stage = { level: id, boss: boss?.kind, state: id < at ? 'done' : id === at ? 'current' : 'locked' }
    areas.set(area, [...(areas.get(area) ?? []), stage])
  }
  return [...areas].map(([area, stages]) => ({
    area,
    stages,
    state: stages.every((s) => s.state === 'done') ? 'done' : stages.every((s) => s.state === 'locked') ? 'locked' : 'current',
  }))
}

/** Acts of five chapters. */
export const acts = (all: Chapter[]) =>
  Array.from({ length: Math.ceil(all.length / CHAPTERS_PER_ACT) }, (_, i) => all.slice(i * CHAPTERS_PER_ACT, (i + 1) * CHAPTERS_PER_ACT))
