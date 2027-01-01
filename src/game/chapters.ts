/** The chapter map's view of progress, grouped straight from the level list: more levels, more chapters. */
import { sealFor, springFor } from './levels.ts'
import type { BossKind, LevelDef } from './types.ts'

export const CHAPTERS_PER_ACT = 5

export type StageState = 'done' | 'current' | 'locked'
export interface Stage { level: number; state: StageState; boss?: BossKind }
export interface Chapter { area: number; state: StageState; stages: Stage[] }

interface Progress { level: number; springs: number[]; actSeals?: { act2: number; act3: number; act4: number } }

/** The first level not yet beaten. The save stops at the last level, whose piece or seal tells whether it was won. */
export function frontier({ level, springs, actSeals }: Progress) {
  const area = springFor(level), seal = sealFor(level)
  const won = area ? springs.includes(area) : !!seal && (actSeals?.[`act${seal.act}` as 'act2'] ?? 0) >= seal.n
  return won ? level + 1 : level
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

/** Acts of five chapters: as many as the level list holds. */
export const acts = (all: Chapter[]) =>
  Array.from({ length: Math.ceil(all.length / CHAPTERS_PER_ACT) }, (_, i) => all.slice(i * CHAPTERS_PER_ACT, (i + 1) * CHAPTERS_PER_ACT))
