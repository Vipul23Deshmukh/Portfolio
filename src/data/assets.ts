/**
 * Asset registry.
 *
 * Phase 02 ships with NO external avatar model: the original procedural
 * adventurer in `src/three/avatar/ProceduralAvatar.tsx` is the active avatar
 * and the production-quality fallback. No third-party or unlicensed model is
 * downloaded or referenced.
 *
 * To swap in an original / licensed rigged GLB:
 *   1. Place it at public/models/avatar.glb
 *   2. Set AVATAR_MODEL_PATH = '/models/avatar.glb'
 * Expected animation clip names (case-insensitive, substrings allowed):
 *   Idle, Walk, Run, Jump.
 * If the file is missing, fails to load, or exposes no animations, the
 * procedural avatar remains visible (Suspense / ErrorBoundary fallback).
 */
export const AVATAR_MODEL_PATH: string | null = null

export const AVATAR_CLIP_NAMES = {
  idle: 'idle',
  walk: 'walk',
  run: 'run',
  jump: 'jump',
} as const

/** Checklist for the external GLB that will eventually replace the procedural avatar. */
export const AVATAR_MODEL_SPEC = {
  heightMeters: 1.8,
  upAxis: 'Y',
  forwardAxis: '+Z',
  origin: 'Between the feet, soles at y = 0',
  clips: ['Idle', 'Walk', 'Run', 'Jump'],
  triangleBudget: 35000,
  textureBudget: '2K',
  license: 'Original work or explicitly licensed for VIPULVERSE',
} as const
