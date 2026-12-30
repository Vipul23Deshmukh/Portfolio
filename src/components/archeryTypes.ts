export type ArcheryPhase = 'idle' | 'playing' | 'completed'

export type ArcheryStage = 1 | 2 | 3 | 4

export interface ArcheryHudState {
  phase: ArcheryPhase
  stage: ArcheryStage
  stageTitle: string
  stageInstruction: string
  score: number
  hits: number
  shots: number
  stageHits: number
  stageTargetHits: number
  lastHitLabel: string | null
  lastHitPoints: number | null
}

export const ARCHERY_RANGE_ORIGIN = {
  x: 20.0,
  y: 1.95,
  z: 26.0,
  targetZ: 36.0, // Exact 10.0m from shooting position
} as const

export const INITIAL_ARCHERY_HUD: ArcheryHudState = {
  phase: 'idle',
  stage: 1,
  stageTitle: 'Stage 1 · Stationary Target (10m)',
  stageInstruction: 'Aim at the centre of the wooden target and click or press Space to shoot.',
  score: 0,
  hits: 0,
  shots: 0,
  stageHits: 0,
  stageTargetHits: 1,
  lastHitLabel: null,
  lastHitPoints: null,
}
