import type { ChestTier, Loot } from '../game/meta.ts'
import type { ChampKind } from '../game/types.ts'
import type { Save } from '../storage.ts'

/** trial_champion: a giant lent for one battle. */
export interface Trial { champ: ChampKind; lv: number }

/** How lobby tabs change the save: the lobby reads it fresh, applies the rule, writes and re-renders. */
export interface Actions {
  save: Save
  /** A rule that returns the new save, or null when refused. */
  act: (rule: (s: Save, now: number) => Save | null) => void
  /** A rule that also hands something over: its loot is shown in a popup, or as `chest` being opened. */
  take: (rule: (s: Save, now: number) => { meta: Save; loot: Loot } | null, title?: string, chest?: ChestTier) => void
}
