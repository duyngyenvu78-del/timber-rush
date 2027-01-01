import type { Mechanic } from './mechanics.ts'

export const W = 420
export const H = 780
export const STEP = 1 / 60
export const FORT_Y = 196
export const RED_Y = 640
export const CANNON_Y = 690
export const CANNON_MIN = 36
export const CANNON_MAX = W - 36
export const MAX_UNITS = 340
/** Plain beetles beyond this are folded into one already marching. */
export const MAX_ENEMIES = 150
/** Slots the player may not fill, so enemies can always arrive. */
export const ENEMY_RESERVE = 100
export const LOOT_TIME = 6
export const FIRE_MULT = 1.6

export type ChampKind = 'scarab' | 'turtle' | 'dragonfly'
export type CannonKind = 'chestnut' | 'twin' | 'ember'
export type SoldierKind = 'wood' | 'pine' | 'bronze'
export type EnemyKind = 'enemy' | 'armored' | 'bomber'
export type UnitKind = 'soldier' | EnemyKind | ChampKind
export const isChamp = (k: UnitKind): k is ChampKind => k === 'scarab' || k === 'turtle' || k === 'dragonfly'

export interface Unit {
  id: number
  kind: UnitKind
  /** 0 = wooden army (marches up), 1 = beetles (march down). */
  team: 0 | 1
  x: number
  y: number
  vx: number
  r: number
  /** Also the damage it deals; units merged at the cap carry more. */
  hp: number
  fire: boolean
  /** Slows whatever it hits. */
  ice: boolean
  /** Brass coat: the first clash costs nothing, then it is `dented`. */
  brass: boolean
  dented: boolean
  /** Ember-cannon pine cone: flies straight. */
  cone: boolean
  /** Fired by the cannon (not a clone): only these charge a Shoot-to-Charge gate. */
  shot: boolean
  /** Marching in the turtle's shadow, safe from clashes. */
  shielded: boolean
  /** Seconds of frost left (beetles). */
  slow: number
  /** Dragonfly: bombs left and seconds to the next drop. */
  bombs: number
  cool: number
  age: number
  /** Seconds left of a mushroom bounce: no steering meanwhile. */
  air: number
  /** Gates already used; a mushroom `i` is remembered as -1 - i. */
  passedGateIds: number[]
  dead: boolean
}

export type GateOp = 'mul' | 'add' | 'sub' | 'fire' | 'ice' | 'brass' | 'charge'
export interface GateDef {
  op: GateOp
  /** charge gates: the starting value (−2 or +1). */
  n: number
  x: number
  y: number
  w: number
  /** Horizontal sine slide. */
  amp?: number
  speed?: number
  phase?: number
}
export interface Gate extends GateDef {
  id: number
  baseX: number
  /** 1 right after a pass, decays to 0: drives the bounce. */
  pulse: number
  /** add/sub: how much of the current charge is left. charge: the live value. */
  charge: number
  /** add/sub: seconds until refill. charge: seconds until the next decay tick. */
  cool: number
}

export interface WallDef {
  /**
   * spike: destroys units. bar: pushes them aside. pot: a bar that can be broken.
   * heat: burns soldiers on a rhythm. bridge: water across the field, x/w is the plank bridge.
   * ledge: a book shelf that pops up and down (popBarrier).
   */
  type: 'spike' | 'bar' | 'pot' | 'heat' | 'bridge' | 'ledge'
  x: number
  y: number
  w: number
  hp?: number
  amp?: number
  speed?: number
  phase?: number
}
export interface Wall extends WallDef {
  baseX: number
  max: number
  hp: number
  /** Which part of the level's mechanic drives this wall. */
  mech?: number
  /** How far a sliding bridge moved in the last step. */
  dx: number
}

export interface SpawnerDef {
  x: number
  every: number
  delay: number
  count: number
  kind: 'enemy' | 'armored'
}
/** `stun`: seconds a dragonfly bomb keeps the cannon quiet. */
export interface Spawner extends SpawnerDef { t: number; recoil: number; stun: number }

export type BossKind = 'pincer' | 'cactus' | 'crab' | 'furnace' | 'king' | 'mantis' | 'termite' | 'koi' | 'spore' | 'miller'
export interface BossDef {
  kind: BossKind
  hp: number
  /** Seconds between armoured beetles. */
  every: number
  /** Rotating shield that blocks soldiers. */
  shield?: boolean
  /** Seconds between webs that lock the gates of one side. */
  web?: number
  /** Seconds between kamikaze charges. */
  kami?: number
}
export interface Boss extends Omit<BossDef, 'web' | 'kami'> {
  x: number
  y: number
  max: number
  t: number
  fireT: number
  webT: number
  kamiT: number
  hurt: number
}
/** A telegraphed attack: it lands when `t` runs out. `x` is a lane, `side` a half of the field. */
export interface Warning { type: 'web' | 'kami'; x: number; side: -1 | 1; t: number }
export interface Bomb { x: number; y: number; t: number }

export interface SurgeDef {
  /** Seconds to the first wave, then between waves. */
  first: number
  every: number
  /** Armoured beetles leading each wave. */
  armored: number
  /** Health shares answered with reinforcements, high to low; 65% and 30% when absent. */
  at?: number[]
}

export interface LevelDef {
  id: number
  /** 1..10: which of the toy biomes. Five areas make an act. */
  area: number
  /** Act 2's moving parts (game/mechanics.ts). */
  mechanics?: Mechanic[]
  fortHp: number
  gates: GateDef[]
  walls: WallDef[]
  spawners: SpawnerDef[]
  boss?: BossDef
  gears: number
  /** Health of one plain beetle; 1 when absent. */
  tough?: number
  /** Multiplies how fast beetles march; 1 when absent. */
  march?: number
  /** Counter-attacks: regular waves, plus reinforcements at 65% and 30% health. */
  surge?: SurgeDef
}

export type EventType =
  | 'shot' | 'gate' | 'eat' | 'clash' | 'kill' | 'boom' | 'wall' | 'fort' | 'crack' | 'scarab'
  | 'bossShot' | 'bossDown' | 'enemyShot' | 'near' | 'break' | 'coin' | 'win' | 'lose' | 'rage'
  | 'charge' | 'blocked' | 'warn' | 'web' | 'bomb' | 'bossHit' | 'burn' | 'surge' | 'wave' | 'bounce'
export interface GameEvent { type: EventType; x: number; y: number; n?: number }

export type Phase = 'play' | 'loot' | 'win' | 'lose'

export interface Mods {
  /** Multiplies the seconds between volleys. */
  every: number
  /** Health (and so damage) of one soldier. */
  unit: number
  /** Giant health and damage. */
  champ: number
  /** Rage filling speed. */
  rage: number
  /** Bombs per dragonfly. */
  bombs: number
}

export interface State {
  level: LevelDef
  phase: Phase
  time: number
  units: Unit[]
  gates: Gate[]
  walls: Wall[]
  spawners: Spawner[]
  boss: Boss | null
  cannon: CannonKind
  champ: ChampKind
  soldier: SoldierKind
  /** What the equipped cards' levels add; all 1 at level 1. */
  mods: Mods
  warnings: Warning[]
  /** A web currently locking one side's gates. */
  web: { side: -1 | 1; t: number } | null
  bombs: Bomb[]
  /** Seconds to the next regular wave. */
  surgeT: number
  /** Shared budget: seconds before another wave, reinforcement or boss special may be announced. */
  surgeGap: number
  /** A counter-attack on its way: it pours out when `t` runs out. */
  incoming: { t: number; kind: 'wave' | 'rush' } | null
  /** Seconds the fortress keeps flashing after a wave leaves it. */
  surgeFx: number
  /** Health marks (65%, 30%) already answered with reinforcements. */
  reinforced: number
  fortHp: number
  /** Anti-frustration: share of enemy pressure taken away after repeated defeats; 0 normally. */
  ease: number
  crack: number
  cannonX: number
  recoil: number
  firing: boolean
  fireCool: number
  rage: number
  lootT: number
  coins: number
  shots: number
  nextId: number
  seed: number
  events: GameEvent[]
}

export interface Input {
  /** Wanted cannon position. */
  x: number
  firing: boolean
  /** Edge-triggered request for the giant champion. */
  summon: boolean
}
