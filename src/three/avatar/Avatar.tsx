import { Suspense, type RefObject } from 'react'
import { AVATAR_MODEL_PATH } from '@/data/assets'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import type { CharacterState } from '@/store/useGameStore'
import { ProceduralAvatar } from './ProceduralAvatar'
import { GltfAvatar } from './GltfAvatar'

/**
 * Stable avatar boundary for the rest of the game. The Phase 02 procedural
 * adventurer is the built-in avatar; if an original rigged GLB is registered
 * in `data/assets.ts` it takes over automatically and the procedural character
 * stays as the loading / error fallback.
 */
export function Avatar({ stateRef }: { stateRef: RefObject<CharacterState> }) {
  const procedural = <ProceduralAvatar stateRef={stateRef} />

  if (!AVATAR_MODEL_PATH) return procedural

  return (
    <ErrorBoundary label="Avatar" fallback={procedural}>
      <Suspense fallback={procedural}>
        <GltfAvatar url={AVATAR_MODEL_PATH} stateRef={stateRef} />
      </Suspense>
    </ErrorBoundary>
  )
}
