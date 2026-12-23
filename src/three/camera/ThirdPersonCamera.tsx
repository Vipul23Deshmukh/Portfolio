import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { MathUtils, Vector3 } from 'three'
import { WORLD } from '@/data/world'
import { cameraRuntime } from '@/store/cameraRuntime'
import { playerRuntime } from '@/store/playerRuntime'
import { useGameStore } from '@/store/useGameStore'
import { CAMERA_RAY_GROUPS } from '@/three/physics/collisionGroups'
import { heightAt } from '@/three/environment/terrainMath'

const FOCUS_HEIGHT = 0.55 // above the capsule centre → upper chest / head
const FOCUS_LEAD = 0.15
/** Gap kept between the camera and an obstructing collider. */
const COLLISION_MARGIN = 0.3
/** Closest the camera may pull toward the focus when squeezed. */
const MIN_COLLISION_DISTANCE = 0.35
const CAMERA_FLOOR_CLEARANCE = 0.45
const WATER_CLEARANCE = 0.4

const _dir = new Vector3()
const _desiredFocus = new Vector3()
const _desiredPos = new Vector3()
const _offset = new Vector3()

/**
 * Third-person follow camera.
 *  - Spherical orbit driven by `cameraRuntime.yaw / pitch / distance`
 *  - Critically damped focus + position smoothing for a weighty follow
 *  - Sphere-cast-free Rapier ray between the avatar and the camera so terrain
 *    and buildings never clip through the view
 *  - Distance eases back out after an obstruction clears; zoom via mouse wheel
 */
export function ThirdPersonCamera() {
  const camera = useThree((state) => state.camera)
  const { world, rapier } = useRapier()

  const focusRef = useRef(new Vector3(WORLD.spawn.x, heightAt(WORLD.spawn.x, WORLD.spawn.z) + 3, WORLD.spawn.z))
  const positionRef = useRef(new Vector3())
  const currentDistanceRef = useRef<number>(WORLD.camera.distance)
  const initializedRef = useRef(false)

  useFrame((state, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05)
    const store = useGameStore.getState()
    const phase = store.phase

    // Gentle establishing drift while the loading / start screen is up
    if (phase === 'loading' || phase === 'ready') {
      cameraRuntime.yaw += dt * 0.055
      const driftPitch = WORLD.camera.initialPitch + 0.06 + Math.sin(state.clock.elapsedTime * 0.25) * 0.03
      cameraRuntime.pitch = MathUtils.damp(cameraRuntime.pitch, driftPitch, 2, dt)
    }

    /* ----------------------------- Focus ----------------------------- */
    const p = playerRuntime.position
    _desiredFocus.set(p.x, p.y + FOCUS_HEIGHT, p.z)

    const focus = focusRef.current
    if (!initializedRef.current) {
      focus.copy(_desiredFocus)
    } else {
      const focusLambda = 15
      focus.x = MathUtils.damp(focus.x, _desiredFocus.x, focusLambda, dt)
      focus.y = MathUtils.damp(focus.y, _desiredFocus.y, focusLambda * 0.85, dt)
      focus.z = MathUtils.damp(focus.z, _desiredFocus.z, focusLambda, dt)
    }
    cameraRuntime.focus.copy(focus)

    /* --------------------------- Orbit offset ------------------------ */
    const yaw = cameraRuntime.yaw
    const pitch = cameraRuntime.pitch
    const cosPitch = Math.cos(pitch)
    _dir.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch)
    if (_dir.lengthSq() < 1e-6) _dir.set(0, 0.2, 1)
    _dir.normalize()

    const desiredDistance = cameraRuntime.distance

    /* ------------------------- Collision probe ----------------------- */
    let allowedDistance = desiredDistance
    const ray = new rapier.Ray(focus, _dir)
    const hit = world.castRay(ray, desiredDistance + 0.2, true, undefined, CAMERA_RAY_GROUPS, undefined, undefined)
    if (hit) {
      allowedDistance = Math.min(allowedDistance, Math.max(MIN_COLLISION_DISTANCE, hit.timeOfImpact - COLLISION_MARGIN))
    }
    // Keep the camera clear of terrain even when the ray originates in a hollow
    const probeX = focus.x + _dir.x * allowedDistance
    const probeZ = focus.z + _dir.z * allowedDistance
    const groundY = heightAt(probeX, probeZ) + CAMERA_FLOOR_CLEARANCE
    if (probeX * probeX + probeZ * probeZ > 1) {
      const lowestY = focus.y + _dir.y * allowedDistance
      if (lowestY < groundY && _dir.y < -0.01) {
        const t = (groundY - focus.y) / _dir.y
        if (t > 0) {
          allowedDistance = Math.min(
            allowedDistance,
            Math.max(MIN_COLLISION_DISTANCE, t - COLLISION_MARGIN),
          )
        }
      }
    }

    // Snap inward immediately, ease back outward once the obstruction clears
    const current = currentDistanceRef.current
    const next = allowedDistance < current ? allowedDistance : MathUtils.damp(current, allowedDistance, 3.5, dt)
    currentDistanceRef.current = next

    /* -------------------------- Camera position ---------------------- */
    _desiredPos.copy(focus).addScaledVector(_dir, next)
    // Never let the camera dip beneath the water surface or terrain skin
    const terrainFloor = heightAt(_desiredPos.x, _desiredPos.z) + CAMERA_FLOOR_CLEARANCE
    const floorY = Math.max(terrainFloor, WORLD.waterLevel + WATER_CLEARANCE)
    if (_desiredPos.y < floorY) _desiredPos.y = floorY

    const camPos = positionRef.current
    if (!initializedRef.current) {
      camPos.copy(_desiredPos)
      initializedRef.current = true
    } else {
      const posLambda = 11
      camPos.x = MathUtils.damp(camPos.x, _desiredPos.x, posLambda, dt)
      camPos.y = MathUtils.damp(camPos.y, _desiredPos.y, posLambda, dt)
      camPos.z = MathUtils.damp(camPos.z, _desiredPos.z, posLambda, dt)

      // The smoothed position must not lag behind a collision clamp (or a
      // zoom-in), otherwise the camera can linger inside walls or terrain.
      _offset.copy(camPos).sub(focus)
      const actualDistance = _offset.length()
      if (actualDistance > next + 1e-4) {
        _offset.multiplyScalar(next / actualDistance)
        camPos.copy(focus).add(_offset)
      }
    }

    // Re-check the terrain/water floor at the camera's actual position so
    // walking uphill or smoothing never pushes the lens underground.
    const actualFloor = Math.max(
      heightAt(camPos.x, camPos.z) + CAMERA_FLOOR_CLEARANCE,
      WORLD.waterLevel + WATER_CLEARANCE,
    )
    if (camPos.y < actualFloor) camPos.y = actualFloor

    camera.position.copy(camPos)
    camera.lookAt(focus.x, focus.y + FOCUS_LEAD, focus.z)

    // Subtle breathing FOV when sprinting (cheap sense of speed, no post FX)
    const perspective = camera as typeof camera & { fov?: number; updateProjectionMatrix?: () => void }
    if (typeof perspective.fov === 'number' && typeof perspective.updateProjectionMatrix === 'function') {
      const running =
        phase === 'playing' && store.characterState === 'run' && playerRuntime.grounded
      const baseFov = WORLD.camera.fov
      const targetFov = baseFov + (running ? 4.5 : 0)
      if (Math.abs(perspective.fov - targetFov) > 0.01) {
        perspective.fov = MathUtils.damp(perspective.fov, targetFov, 5, dt)
        perspective.updateProjectionMatrix()
      }
    }
  })

  return null
}
