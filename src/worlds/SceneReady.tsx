import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/store/useGameStore'

/**
 * Signals the loading screen once the WebGL scene has actually rendered a few
 * frames. Kept as a tiny leaf component so readiness logic never re-renders
 * the world tree.
 */
export function SceneReady() {
  const frames = useRef(0)
  const setSceneReady = useGameStore((state) => state.setSceneReady)

  useFrame(() => {
    if (useGameStore.getState().sceneReady) return
    frames.current += 1
    if (frames.current >= 4) setSceneReady(true)
  })

  return null
}
