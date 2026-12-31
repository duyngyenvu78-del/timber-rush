export const W = 420
export const H = 780
export const STEP = 1 / 60
export const FORT_Y = 196
export const RED_Y = 640
export const CANNON_Y = 690
export const CANNON_MIN = 36
export const CANNON_MAX = W - 36
export const MAX_UNITS = 280
/** Slots the player may not fill, so enemies can always arrive. */
export const ENEMY_RESERVE = 40
export const LOOT_TIME = 6
export const FIRE_MULT = 1.6

export type UnitKind = 'soldier' | 'enemy' | 'armored' | 'scarab'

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
  age: number
  passedGateIds: number[]
  dead: boolean
}

export type GateOp = 'mul' | 'add' | 'sub' | 'fire'
export interface GateDef {
  op: GateOp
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
  /** add/sub: how much of the current charge is left, and seconds until refill. */
  charge: number
  cool: number
}

export interface WallDef {
  /** spike walls destroy units, bars only push them aside. */
  type: 'spike' | 'bar'
  x: number
  y: number
  w: number
  hp?: number
  amp?: number
  speed?: number
}
export interface Wall extends WallDef { baseX: number; max: number; hp: number }

export interface SpawnerDef {
  x: number
  every: number
  delay: number
  count: number
  kind: 'enemy' | 'armored'
}
export interface Spawner extends SpawnerDef { t: number; recoil: number }

export interface Boss { x: number; y: number; hp: number; max: number; t: number; fireT: number; hurt: number }

export interface LevelDef {
  id: number
  fortHp: number
  gates: GateDef[]
  walls: WallDef[]
  spawners: SpawnerDef[]
  boss?: { hp: number; every: number }
  gears: number
}

export type EventType =
  | 'shot' | 'gate' | 'eat' | 'clash' | 'kill' | 'boom' | 'wall' | 'fort' | 'crack' | 'scarab'
  | 'bossShot' | 'bossDown' | 'enemyShot' | 'near' | 'break' | 'coin' | 'win' | 'lose' | 'rage'
export interface GameEvent { type: EventType; x: number; y: number; n?: number }

export type Phase = 'play' | 'loot' | 'win' | 'lose'

export interface State {
  level: LevelDef
  phase: Phase
  time: number
  units: Unit[]
  gates: Gate[]
  walls: Wall[]
  spawners: Spawner[]
  boss: Boss | null
  fortHp: number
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
  /** Edge-triggered request for the giant scarab. */
  scarab: boolean
}
