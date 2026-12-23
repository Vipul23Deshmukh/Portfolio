import { useEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { LoopOnce, LoopRepeat, type AnimationClip, type Group, type Mesh } from 'three'
import { AVATAR_CLIP_NAMES } from '@/data/assets'
import { useGameStore, type CharacterState } from '@/store/useGameStore'

const FADE_SECONDS = 0.2

/** Lowercase and strip separators so `Armature|Idle_01` matches `idle`. */
const normalizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * Resolve a clip for a gameplay state: exact (normalized) name first, then a
 * substring match. Returns null when the model does not provide that state.
 */
function findClip(clips: AnimationClip[], wanted: string): AnimationClip | null {
  const target = normalizeName(wanted)
  const exact = clips.find((clip) => normalizeName(clip.name) === target)
  if (exact) return exact
  return clips.find((clip) => normalizeName(clip.name).includes(target)) ?? null
}

/**
 * Drop-in GLB avatar loader (inactive until `AVATAR_MODEL_PATH` is set in
 * `src/data/assets.ts`). The model is expected to be Y-up, face +Z, have its
 * feet at the origin, and expose clips named Idle / Walk / Run / Jump.
 *
 * Clip switching cross-fades, and missing clips are tolerated: the previous
 * animation keeps playing (or Idle / the first available clip is used).
 */
export function GltfAvatar({
  url,
  stateRef,
}: {
  url: string
  stateRef: RefObject<CharacterState>
}) {
  const { scene, animations } = useGLTF(url)
  const group = useRef<Group>(null)
  const { actions } = useAnimations(animations, group)
  const currentClip = useRef<string | null>(null)
  const currentOneShot = useRef(false)

  useEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      // Skinned meshes are culled from their bind-pose bounds, which can make
      // the character pop out of view during jump/run clips.
      mesh.frustumCulled = false
    })
  }, [scene])

  useEffect(() => {
    return () => {
      for (const action of Object.values(actions)) action?.stop()
    }
  }, [actions])

  useFrame(() => {
    const paused = useGameStore.getState().phase === 'paused'
    if (currentClip.current) {
      const action = actions[currentClip.current]
      if (action && action.paused !== paused) action.paused = paused
    }
    if (paused) return
    if (animations.length === 0) return

    const state = stateRef.current ?? 'idle'
    const wanted = AVATAR_CLIP_NAMES[state]
    let clip = findClip(animations, wanted)

    if (!clip) {
      // Missing state clip: keep a looping clip going so locomotion never
      // stalls. If the previous clip was the one-shot jump, fall back to Idle
      // (or another clip) instead of freezing on the jump's last frame.
      if (currentClip.current && !currentOneShot.current) return
      clip =
        findClip(animations, AVATAR_CLIP_NAMES.idle) ??
        animations.find((candidate) => candidate.name !== currentClip.current) ??
        animations[0] ??
        null
    }
    if (!clip || currentClip.current === clip.name) return

    const next = actions[clip.name]
    if (!next) return

    const oneShot = state === 'jump'
    next.reset()
    next.setLoop(oneShot ? LoopOnce : LoopRepeat, oneShot ? 1 : Infinity)
    next.clampWhenFinished = oneShot
    next.enabled = true
    next.setEffectiveTimeScale(1)
    next.setEffectiveWeight(1)
    next.fadeIn(FADE_SECONDS).play()

    if (currentClip.current) actions[currentClip.current]?.fadeOut(FADE_SECONDS)
    currentClip.current = clip.name
    currentOneShot.current = oneShot
  })

  return (
    <group ref={group} name="gltf-avatar">
      <primitive object={scene} />
    </group>
  )
}
