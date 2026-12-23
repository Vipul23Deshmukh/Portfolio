import { useCallback, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  CoefficientCombineRule,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import type { Group } from 'three'
import { WORLD } from '@/data/world'
import { cameraRuntime } from '@/store/cameraRuntime'
import { playerRuntime } from '@/store/playerRuntime'
import { useGameStore, type CharacterState } from '@/store/useGameStore'
import { Avatar } from '@/three/avatar/Avatar'
import { heightAt, waterSignedDistance } from '@/three/environment/terrainMath'
import { GROUND_RAY_GROUPS, PLAYER_GROUPS } from '@/three/physics/collisionGroups'
import {
  createMotionState,
  createPlayerTuning,
  PHYSICS_STEP,
  readMoveAxes,
  resetMotionForPause,
  stepPlayerMotion,
  type MotionState,
} from './playerMotion'
import { useKeyboard } from './useKeyboard'

const CAPSULE_HALF = WORLD.player.halfHeight
const CAPSULE_RADIUS = WORLD.player.radius
/** Distance from the capsule centre down to the soles of the feet. */
const FEET_OFFSET = CAPSULE_HALF + CAPSULE_RADIUS

const SPAWN_X = WORLD.spawn.x
const SPAWN_Z = WORLD.spawn.z
const SPAWN_Y = heightAt(SPAWN_X, SPAWN_Z) + FEET_OFFSET + 0.05

const GROUND_SNAP = FEET_OFFSET + 0.16
const MIN_GROUND_NORMAL_Y = 0.55

const TUNING = createPlayerTuning(WORLD.player)

/**
 * Physics-driven third-person character.
 *
 * All gameplay rules live in `stepPlayerMotion` and run once per fixed physics
 * tick via `useBeforePhysicsStep`. The Rapier capsule has zero friction and
 * zero gravity scale so render-frame rate, contact friction and double gravity
 * never fight the authored movement; only collisions (walls, terrain, props)
 * feed back into the velocity. `<Physics paused>` freezes the simulation while
 * the game is paused.
 */
export function PlayerController() {
  const bodyRef = useRef<RapierRigidBody>(null)
  const avatarRootRef = useRef<Group>(null)
  const stateRef = useRef<CharacterState>('idle')
  const motionRef = useRef<MotionState>(createMotionState(TUNING))
  const { world, rapier } = useRapier()
  const { keys, jumpQueued } = useKeyboard()

  // While exploration is inactive (paused / title / overview / interacting), drop any
  // buffered jump/input momentum so it can never fire or lurch on resume.
  useFrame(() => {
    const phase = useGameStore.getState().phase
    const playing = phase === 'playing'

    // Consume teleport requests (used by quick navigation). Safe to apply while paused.
    const teleport = playerRuntime.teleportRequest
    if (teleport) {
      playerRuntime.teleportRequest = null
      const body = bodyRef.current
      if (body) {
        body.setTranslation({ x: teleport.x, y: teleport.y, z: teleport.z }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
      const motion = motionRef.current
      resetMotionForPause(motion)
      motion.vx = 0
      motion.vy = 0
      motion.vz = 0
      playerRuntime.position.set(teleport.x, teleport.y, teleport.z)
      playerRuntime.velocity.set(0, 0, 0)
      playerRuntime.speed = 0
    }

    if (playing) return
    jumpQueued.current = false

    const motion = motionRef.current
    resetMotionForPause(motion)

    const body = bodyRef.current
    if (body) {
      const vel = body.linvel()
      if (Math.abs(vel.x) > 0.001 || Math.abs(vel.y) > 0.001 || Math.abs(vel.z) > 0.001) {
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
    }
    if (stateRef.current !== 'idle') {
      stateRef.current = 'idle'
      useGameStore.getState().setCharacterState('idle')
    }
  })

  useBeforePhysicsStep(
    useCallback(() => {
      const body = bodyRef.current
      if (!body) return
      const store = useGameStore.getState()
      const playing = store.phase === 'playing'
      const motion = motionRef.current

      /* ----------------------------- Input --------------------------- */
      const jumpPressed = playing && jumpQueued.current
      jumpQueued.current = false
      const axes = playing
        ? readMoveAxes(keys.current)
        : { forward: 0, right: 0, sprintHeld: false }

      /* --------------------------- Read state ------------------------ */
      const pos = body.translation()
      const vel = body.linvel()
      const feetY = pos.y - FEET_OFFSET
      const waterDist = waterSignedDistance(pos.x, pos.z)
      const inWater = feetY < WORLD.waterLevel + 0.28 && waterDist < 0.9

      /* -------------------------- Ground probe ----------------------- */
      // Ray from the capsule centre straight down; only terrain + structures count.
      const groundHit = world.castRayAndGetNormal(
        new rapier.Ray({ x: pos.x, y: pos.y, z: pos.z }, { x: 0, y: -1, z: 0 }),
        GROUND_SNAP,
        true,
        undefined,
        GROUND_RAY_GROUPS,
        undefined,
        body,
      )
      const grounded =
        groundHit !== null &&
        groundHit.timeOfImpact <= GROUND_SNAP &&
        groundHit.normal.y >= MIN_GROUND_NORMAL_Y &&
        vel.y <= 1.0

      // Physics responses (e.g. hitting a wall) feed back into the next step.
      motion.vx = vel.x
      motion.vy = vel.y
      motion.vz = vel.z

      stepPlayerMotion(
        motion,
        {
          forward: axes.forward,
          right: axes.right,
          sprintHeld: axes.sprintHeld,
          jumpPressed,
        },
        { grounded, inWater, cameraYaw: cameraRuntime.yaw },
        TUNING,
        PHYSICS_STEP,
      )

      let { vx, vy, vz } = motion

      /* ------------------------ Radial boundary ---------------------- */
      // Keep the player inside the playable valley (the raised rim is the visual wall).
      let px = pos.x
      let pz = pos.z
      const radius = Math.hypot(px, pz)
      if (radius > WORLD.playRadius) {
        const nx = px / radius
        const nz = pz / radius
        px = nx * WORLD.playRadius
        pz = nz * WORLD.playRadius
        body.setTranslation({ x: px, y: pos.y, z: pz }, true)
        const outward = vx * nx + vz * nz
        if (outward > 0) {
          vx -= outward * nx
          vz -= outward * nz
          motion.vx = vx
          motion.vz = vz
        }
      }

      body.setLinvel({ x: vx, y: vy, z: vz }, true)

      /* ------------------------ Avatar facing ------------------------ */
      const root = avatarRootRef.current
      if (root) root.rotation.y = motion.yaw

      /* ----------------------- Animation state ----------------------- */
      if (motion.state !== stateRef.current) {
        stateRef.current = motion.state
        store.setCharacterState(motion.state)
      }
      store.setStamina(motion.stamina)

      /* ----------------------- Publish snapshot ---------------------- */
      const speed = Math.hypot(vx, vz)
      playerRuntime.position.set(px, pos.y, pz)
      playerRuntime.velocity.set(vx, vy, vz)
      playerRuntime.grounded = motion.grounded && !motion.jumped
      playerRuntime.speed = speed
      playerRuntime.inWater = inWater
      playerRuntime.feetY = feetY
    }, [world, rapier, keys, jumpQueued]),
  )

  return (
    <RigidBody
      ref={bodyRef}
      name="player"
      type="dynamic"
      position={[SPAWN_X, SPAWN_Y, SPAWN_Z]}
      colliders={false}
      enabledRotations={[false, false, false]}
      canSleep={false}
      ccd
      linearDamping={0}
      angularDamping={0}
      gravityScale={0}
      collisionGroups={PLAYER_GROUPS}
    >
      <CapsuleCollider
        args={[CAPSULE_HALF, CAPSULE_RADIUS]}
        friction={0}
        frictionCombineRule={CoefficientCombineRule.Min}
        restitution={0}
        mass={62}
      />
      {/* Visual root: feet sit at the capsule bottom */}
      <group ref={avatarRootRef} position={[0, -FEET_OFFSET, 0]}>
        <Avatar stateRef={stateRef} />
      </group>
    </RigidBody>
  )
}

/** Exposed for tests / future systems that need the spawn point. */
export const PLAYER_SPAWN: readonly [number, number, number] = [SPAWN_X, SPAWN_Y, SPAWN_Z]
export { FEET_OFFSET, CAPSULE_HALF, CAPSULE_RADIUS }
