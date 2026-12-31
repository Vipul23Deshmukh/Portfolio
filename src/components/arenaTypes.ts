export type ArenaPhase = 'idle' | 'fighting' | 'victory' | 'defeat'

export interface ArenaHudState {
  phase: ArenaPhase
  playerHp: number
  playerMaxHp: number
  bossHp: number
  bossMaxHp: number
  bossName: string
  statusText: string
  isBossTelegraphing: boolean
  isPlayerBlocking: boolean
  elapsedSeconds: number
}

export const ARENA_ORIGIN = {
  x: -49.0,
  y: 7.2,
  z: 3.0,
  radius: 10.5,
  combatRadius: 8.6,
} as const

export const ARENA_PATH_START = { x: -35.2, z: -0.8 } as const
export const ARENA_PATH_END = { x: -39.6, z: 3.0 } as const

export const INITIAL_ARENA_HUD: ArenaHudState = {
  phase: 'idle',
  playerHp: 100,
  playerMaxHp: 100,
  bossHp: 180,
  bossMaxHp: 180,
  bossName: 'Kurogane · Crimson Ronin',
  statusText: 'Enter the ring and face the Crimson Ronin.',
  isBossTelegraphing: false,
  isPlayerBlocking: false,
  elapsedSeconds: 0,
}
