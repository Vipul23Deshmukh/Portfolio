import { create } from 'zustand'
import { WORLD } from '@/data/world'
import type { PortfolioDestinationId } from '@/data/destinations'

export type GamePhase = 'loading' | 'ready' | 'playing' | 'paused' | 'overview' | 'interacting'
export type CharacterState = 'idle' | 'walk' | 'run' | 'jump'

interface GameStore {
  phase: GamePhase
  sceneReady: boolean
  loadProgress: number
  pointerLocked: boolean
  cameraDistance: number
  characterState: CharacterState
  stamina: number
  nearbyDestinationId: PortfolioDestinationId | null
  activeDestinationId: PortfolioDestinationId | null
  quickNavOpen: boolean

  setPhase: (phase: GamePhase) => void
  setSceneReady: (ready: boolean) => void
  setLoadProgress: (progress: number) => void
  setPointerLocked: (locked: boolean) => void
  setCameraDistance: (distance: number) => void
  setCharacterState: (state: CharacterState) => void
  setStamina: (value: number) => void
  setNearbyDestinationId: (id: PortfolioDestinationId | null) => void
  setActiveDestinationId: (id: PortfolioDestinationId | null) => void
  setQuickNavOpen: (open: boolean) => void
}

/**
 * Reactive UI state only. High-frequency, per-frame values (player position,
 * look angles, physics velocities) live in refs / cameraRuntime to avoid
 * re-rendering React on every frame.
 */
export const useGameStore = create<GameStore>()((set, get) => ({
  phase: 'loading',
  sceneReady: false,
  loadProgress: 0,
  pointerLocked: false,
  cameraDistance: WORLD.camera.distance,
  characterState: 'idle',
  stamina: WORLD.player.maxStamina,
  nearbyDestinationId: null,
  activeDestinationId: null,
  quickNavOpen: false,

  setPhase: (phase) => {
    if (get().phase === phase) return
    set({ phase })
  },
  setSceneReady: (sceneReady) => {
    if (get().sceneReady !== sceneReady) set({ sceneReady })
  },
  setLoadProgress: (loadProgress) => {
    if (get().loadProgress !== loadProgress) set({ loadProgress })
  },
  setPointerLocked: (pointerLocked) => {
    if (get().pointerLocked !== pointerLocked) set({ pointerLocked })
  },
  setCameraDistance: (cameraDistance) => {
    if (Math.abs(get().cameraDistance - cameraDistance) > 0.01) set({ cameraDistance })
  },
  setCharacterState: (characterState) => {
    if (get().characterState !== characterState) set({ characterState })
  },
  setStamina: (value) => {
    const stamina = Math.max(0, Math.min(WORLD.player.maxStamina, value))
    if (Math.abs(get().stamina - stamina) > 0.2) set({ stamina })
  },
  setNearbyDestinationId: (nearbyDestinationId) => {
    if (get().nearbyDestinationId !== nearbyDestinationId) set({ nearbyDestinationId })
  },
  setActiveDestinationId: (activeDestinationId) => {
    if (get().activeDestinationId !== activeDestinationId) set({ activeDestinationId })
  },
  setQuickNavOpen: (quickNavOpen) => {
    if (get().quickNavOpen !== quickNavOpen) set({ quickNavOpen })
  },
}))



