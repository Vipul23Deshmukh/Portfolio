export type SunsetPhase = 'idle' | 'sunset' | 'fireworks' | 'finale'

export interface SunsetHudState {
  phase: SunsetPhase
  progress: number // 0..1
  caption: string
}

export const SUMMIT_OVERLOOK_ORIGIN = {
  x: -2.5,
  y: 15.2,
  z: -55.5,
  radius: 4.4,
} as const

export const SUMMIT_PATH_START = { x: -2.5, z: -47.2 } as const
export const SUMMIT_PATH_END = { x: -2.5, z: -52.2 } as const

export const INITIAL_SUNSET_HUD: SunsetHudState = {
  phase: 'idle',
  progress: 0,
  caption: 'Golden light settles over the northern sea.',
}
