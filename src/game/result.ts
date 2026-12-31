/** The result panel's own rules. Stars are a badge only: nothing is paid for them. */

/** A win at least this quick earns a star, in seconds. */
export const FAST_WIN = 60

/** One star for winning, one for calling the giant, one for a quick win. */
export const winStars = (time: number, summoned: boolean) => 1 + Number(summoned) + Number(time <= FAST_WIN)

/** The ?winDemo= and ?loseDemo= test links. */
export type ResultDemo = 'win' | 'boss' | 'full' | 'lose'
export const DEMO_LEVEL: Record<ResultDemo, number> = { win: 1, boss: 5, full: 3, lose: 3 }
/** `fort` is the enemy health left, 0..1. */
export const DEMO: Record<ResultDemo, { gears: number; bonus: number; survivors: number; time: number; summoned: boolean; fort: number }> = {
  win: { gears: 80, bonus: 12, survivors: 37, time: 34, summoned: false, fort: 0 },
  boss: { gears: 180, bonus: 40, survivors: 52, time: 58, summoned: true, fort: 0 },
  full: { gears: 110, bonus: 0, survivors: 24, time: 72, summoned: true, fort: 0 },
  lose: { gears: 0, bonus: 0, survivors: 0, time: 41, summoned: false, fort: 0.138 },
}
