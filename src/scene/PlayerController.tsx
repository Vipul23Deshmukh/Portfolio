import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { LandmarkId, TourPhase } from '../components/landmarks.ts'
import { PlayerAvatar } from './PlayerAvatar.tsx'
import {
  BRIDGE_CROSSINGS,
  getPathFactor,
  getTerrainHeight,
  TEMPLE_PLATFORMS,
} from './terrainMath.ts'

export type CameraMode = 'aerial' | 'third-person'

export interface TravelRequest {
  id: LandmarkId
  seq: number
}

interface PlayerControllerProps {
  cameraMode: CameraMode
  onCameraModeChange: (mode: CameraMode) => void
  isInteractionOpen: boolean
  onNearbyLandmarkChange: (id: LandmarkId | null) => void
  onInteract: (id: LandmarkId) => void
  travelRequest: TravelRequest | null
  tourState: { phase: TourPhase; chapterId: LandmarkId; isPaused: boolean }
}

const AERIAL_CAM_POS = new THREE.Vector3(0, 34, 53)
const AERIAL_LOOK_AT = new THREE.Vector3(0, 3.2, -2)

const INTRO_WIDE_CAM_POS = new THREE.Vector3(0, 38, 60)
const INTRO_PLAZA_CAM_POS = new THREE.Vector3(4.2, 9.8, 6.0)
const INTRO_PLAZA_LOOK_AT = new THREE.Vector3(-0.35, 7.6, -0.1)

const CHAPTER_CAMERA_VIEWS: Record<
  LandmarkId,
  { camPos: [number, number, number]; lookAt: [number, number, number] }
> = {
  summit: { camPos: [2.8, 17.5, -4.5], lookAt: [-1.0, 15.0, -15.2] },
  western: { camPos: [-8.2, 12.6, 1.4], lookAt: [-17.4, 10.2, -4.5] },
  eastern: { camPos: [8.4, 12.2, 2.2], lookAt: [15.5, 9.5, -5.4] },
  central: { camPos: [4.4, 10.4, 4.8], lookAt: [-1.8, 8.0, -1.4] },
  southern: { camPos: [3.2, 8.6, 20.8], lookAt: [-2.4, 5.4, 11.4] },
}

const LANDMARK_SPAWNS: Record<
  LandmarkId,
  { pos: [number, number, number]; rotY: number; camYaw: number }
> = {
  summit: { pos: [-1.0, 12.77, -11.4], rotY: Math.PI, camYaw: 0.0 },
  western: { pos: [-13.4, 8.37, -3.5], rotY: -Math.PI * 0.58, camYaw: Math.PI * 0.42 },
  eastern: { pos: [12.3, 7.57, -2.5], rotY: Math.PI * 0.74, camYaw: -Math.PI * 0.26 },
  central: { pos: [-0.15, 6.37, 0.15], rotY: -2.35, camYaw: 0.45 },
  southern: { pos: [-2.2, 3.57, 15.4], rotY: Math.PI + 0.12, camYaw: 0.12 },
}

function isOnBridge(x: number, z: number): { onBridge: boolean; y: number } {
  for (const b of BRIDGE_CROSSINGS) {
    const dx = x - b.x
    const dz = z - b.z
    const cos = Math.cos(-b.rotationY)
    const sin = Math.sin(-b.rotationY)
    const lx = dx * cos + dz * sin
    const lz = -dx * sin + dz * cos

    if (Math.abs(lx) <= b.span * 0.5 + 0.45 && Math.abs(lz) <= b.width * 0.5 + 0.2) {
      const t = Math.max(-0.5, Math.min(0.5, lx / b.span))
      const y = b.y + Math.cos(t * Math.PI) * b.archHeight
      return { onBridge: true, y }
    }
  }
  return { onBridge: false, y: 0 }
}

function getWalkableHeight(x: number, z: number): number {
  const bridge = isOnBridge(x, z)
  if (bridge.onBridge) return bridge.y

  for (const p of TEMPLE_PLATFORMS) {
    const dx = (x - p.x) / p.rx
    const dz = (z - p.z) / p.rz
    if (dx * dx + dz * dz <= 0.88 * 0.88) {
      return p.elevation + 0.17
    }
  }

  const h = getTerrainHeight(x, z)
  const pathBoost = getPathFactor(x, z) > 0.35 ? 0.08 : 0
  return h + pathBoost
}

function canStandAt(x: number, z: number): boolean {
  if (isOnBridge(x, z).onBridge) return true
  const h = getTerrainHeight(x, z)
  if (h < 0.45) return false

  // Keep character outside central pagoda pedestal & shrine interiors
  const central = TEMPLE_PLATFORMS.find((p) => p.id === 'central')!
  if (Math.hypot(x - central.x, z - central.z) < 1.55) return false

  return true
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return diff
}

function findNearbyLandmark(x: number, z: number): LandmarkId | null {
  let closestId: LandmarkId | null = null
  let bestScore = Infinity

  for (const p of TEMPLE_PLATFORMS) {
    const dx = (x - p.x) / (p.rx * 0.96)
    const dz = (z - p.z) / (p.rz * 0.96)
    const normDist = dx * dx + dz * dz
    if (normDist <= 1.0 && normDist < bestScore) {
      bestScore = normDist
      closestId = p.id
    }
  }
  return closestId
}

export function PlayerController({
  cameraMode,
  onCameraModeChange,
  isInteractionOpen,
  onNearbyLandmarkChange,
  onInteract,
  travelRequest,
  tourState,
}: PlayerControllerProps) {
  const { camera, gl } = useThree()
  const avatarGroupRef = useRef<THREE.Group>(null)
  const introElapsedRef = useRef(0)

  const central = TEMPLE_PLATFORMS.find((p) => p.id === 'central')!
  const posRef = useRef(
    new THREE.Vector3(central.x + 1.85, central.elevation + 0.17, central.z + 1.65),
  )
  const velYRef = useRef(0)
  const groundedRef = useRef(true)
  const rotYRef = useRef(-0.28)

  const camYawRef = useRef(0.18)
  const camPitchRef = useRef(0.36)
  const camDistRef = useRef(8.2)
  const lookTargetRef = useRef(new THREE.Vector3().copy(AERIAL_LOOK_AT))
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const tmpVecA = useRef(new THREE.Vector3())
  const tmpVecB = useRef(new THREE.Vector3())
  const tmpTourPos = useRef(new THREE.Vector3())
  const tmpTourLook = useRef(new THREE.Vector3())

  const keysRef = useRef<Record<string, boolean>>({})
  const nearbyRef = useRef<LandmarkId | null>(null)
  const [animState, setAnimState] = useState({
    isMoving: false,
    isSprinting: false,
    isGrounded: true,
  })
  const prevAnimRef = useRef(animState)

  useEffect(() => {
    if (tourState.phase === 'intro') {
      introElapsedRef.current = 0
      camera.position.copy(INTRO_WIDE_CAM_POS)
      lookTargetRef.current.copy(AERIAL_LOOK_AT)
      camera.lookAt(lookTargetRef.current)
    }
  }, [tourState.phase, camera])

  useEffect(() => {
    if (isInteractionOpen || tourState.phase !== 'idle') {
      keysRef.current = {}
      isDraggingRef.current = false
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock()
      }
    }
  }, [isInteractionOpen, tourState.phase, gl.domElement])

  useEffect(() => {
    if (!travelRequest) return
    const spawn = LANDMARK_SPAWNS[travelRequest.id]
    posRef.current.set(spawn.pos[0], spawn.pos[1], spawn.pos[2])
    velYRef.current = 0
    groundedRef.current = true
    rotYRef.current = spawn.rotY
    camYawRef.current = spawn.camYaw
    camPitchRef.current = 0.34
    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.copy(posRef.current)
      avatarGroupRef.current.rotation.y = rotYRef.current
    }
    nearbyRef.current = travelRequest.id
    onNearbyLandmarkChange(travelRequest.id)
  }, [travelRequest, onNearbyLandmarkChange])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !isInteractionOpen && tourState.phase === 'idle' && nearbyRef.current) {
        onInteract(nearbyRef.current)
        return
      }
      if (isInteractionOpen || tourState.phase !== 'idle') return

      if (e.code === 'KeyV') {
        if (cameraMode === 'third-person' && document.pointerLockElement === gl.domElement) {
          document.exitPointerLock()
        }
        onCameraModeChange(cameraMode === 'aerial' ? 'third-person' : 'aerial')
        return
      }
      keysRef.current[e.code] = true
      if (
        cameraMode === 'aerial' &&
        (e.code === 'KeyW' ||
          e.code === 'KeyA' ||
          e.code === 'KeyS' ||
          e.code === 'KeyD' ||
          e.code === 'Space')
      ) {
        onCameraModeChange('third-person')
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
    }

    const dom = gl.domElement
    const applyLookDelta = (dx: number, dy: number) => {
      camYawRef.current -= dx * 0.0042
      camPitchRef.current = Math.max(-0.12, Math.min(1.12, camPitchRef.current + dy * 0.0036))
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || isInteractionOpen || tourState.phase !== 'idle') return
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }

      if (cameraMode === 'aerial') {
        onCameraModeChange('third-person')
      }
      if (document.pointerLockElement !== dom && dom.requestPointerLock) {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {})
          }
        } catch {
          // Fallback to drag-orbit
        }
      }
    }

    const onMouseMove = (e: MouseEvent) => {
      if (isInteractionOpen || tourState.phase !== 'idle') return
      if (document.pointerLockElement === dom) {
        applyLookDelta(e.movementX, e.movementY)
      } else if (isDraggingRef.current) {
        const dx = e.clientX - lastPointerRef.current.x
        const dy = e.clientY - lastPointerRef.current.y
        lastPointerRef.current = { x: e.clientX, y: e.clientY }
        applyLookDelta(dx, dy)
      }
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onWheel = (e: WheelEvent) => {
      if (isInteractionOpen || tourState.phase !== 'idle') return
      if (cameraMode !== 'third-person') return
      camDistRef.current = Math.max(4.0, Math.min(15.5, camDistRef.current + e.deltaY * 0.006))
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('pointerup', onPointerUp)
    dom.addEventListener('wheel', onWheel, { passive: true })

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('pointerup', onPointerUp)
      dom.removeEventListener('wheel', onWheel)
    }
  }, [cameraMode, gl.domElement, isInteractionOpen, onCameraModeChange, onInteract, tourState.phase])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const keys = keysRef.current
    const inputLocked = isInteractionOpen || tourState.phase !== 'idle'

    const forwardInput = inputLocked ? 0 : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)
    const rightInput = inputLocked ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
    const isMoving = forwardInput !== 0 || rightInput !== 0
    const isSprinting = !inputLocked && Boolean(keys.ShiftLeft || keys.ShiftRight) && isMoving

    // Movement relative to camera yaw
    if (isMoving) {
      const sinY = Math.sin(camYawRef.current)
      const cosY = Math.cos(camYawRef.current)
      // Camera looks toward (-sinY, -cosY)
      const fwdX = -sinY
      const fwdZ = -cosY
      const rightX = cosY
      const rightZ = -sinY

      let moveX = fwdX * forwardInput + rightX * rightInput
      let moveZ = fwdZ * forwardInput + rightZ * rightInput
      const len = Math.hypot(moveX, moveZ)
      if (len > 0) {
        moveX /= len
        moveZ /= len
      }

      const speed = isSprinting ? 9.0 : 5.2
      const nextX = posRef.current.x + moveX * speed * dt
      const nextZ = posRef.current.z + moveZ * speed * dt

      if (canStandAt(nextX, nextZ)) {
        posRef.current.x = nextX
        posRef.current.z = nextZ
      } else if (canStandAt(nextX, posRef.current.z)) {
        posRef.current.x = nextX
      } else if (canStandAt(posRef.current.x, nextZ)) {
        posRef.current.z = nextZ
      }

      const targetRot = Math.atan2(moveX, moveZ)
      rotYRef.current += shortestAngleDiff(rotYRef.current, targetRot) * Math.min(1, dt * 12)
    }

    // Jump & gravity
    if (!inputLocked && keys.Space && groundedRef.current) {
      velYRef.current = 6.8
      groundedRef.current = false
    }

    velYRef.current -= 18.5 * dt
    posRef.current.y += velYRef.current * dt

    const groundY = getWalkableHeight(posRef.current.x, posRef.current.z)
    if (posRef.current.y <= groundY) {
      posRef.current.y = groundY
      velYRef.current = 0
      groundedRef.current = true
    } else if (posRef.current.y - groundY > 0.18) {
      groundedRef.current = false
    }

    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.copy(posRef.current)
      avatarGroupRef.current.rotation.y = rotYRef.current
    }

    const nearby = findNearbyLandmark(posRef.current.x, posRef.current.z)
    if (nearby !== nearbyRef.current) {
      nearbyRef.current = nearby
      onNearbyLandmarkChange(nearby)
    }

    if (
      prevAnimRef.current.isMoving !== isMoving ||
      prevAnimRef.current.isSprinting !== isSprinting ||
      prevAnimRef.current.isGrounded !== groundedRef.current
    ) {
      const next = { isMoving, isSprinting, isGrounded: groundedRef.current }
      prevAnimRef.current = next
      setAnimState(next)
    }

    // Smooth camera update (cinematic tour vs aerial vs third-person) without per-frame allocations
    if (tourState.phase === 'intro') {
      if (!tourState.isPaused) {
        introElapsedRef.current = Math.min(6.0, introElapsedRef.current + dt)
      }
      const p = introElapsedRef.current / 6.0
      const eased = p * p * (3 - 2 * p)
      tmpTourPos.current.lerpVectors(INTRO_WIDE_CAM_POS, INTRO_PLAZA_CAM_POS, eased)
      tmpTourLook.current.lerpVectors(AERIAL_LOOK_AT, INTRO_PLAZA_LOOK_AT, eased)
      camera.position.lerp(tmpTourPos.current, Math.min(1, dt * 3.5))
      lookTargetRef.current.lerp(tmpTourLook.current, Math.min(1, dt * 3.5))
      camera.lookAt(lookTargetRef.current)
    } else if (tourState.phase === 'chapter-travel' || tourState.phase === 'chapter-reading') {
      const view = CHAPTER_CAMERA_VIEWS[tourState.chapterId]
      tmpTourPos.current.set(view.camPos[0], view.camPos[1], view.camPos[2])
      tmpTourLook.current.set(view.lookAt[0], view.lookAt[1], view.lookAt[2])
      camera.position.lerp(tmpTourPos.current, Math.min(1, dt * 2.4))
      lookTargetRef.current.lerp(tmpTourLook.current, Math.min(1, dt * 2.8))
      camera.lookAt(lookTargetRef.current)
    } else {
      const lerpFactor = Math.min(1, dt * 6.5)
      if (cameraMode === 'aerial') {
        camera.position.lerp(AERIAL_CAM_POS, lerpFactor)
        lookTargetRef.current.lerp(AERIAL_LOOK_AT, lerpFactor)
        camera.lookAt(lookTargetRef.current)
      } else {
        const dist = camDistRef.current
        const horiz = Math.cos(camPitchRef.current) * dist
        const vert = Math.sin(camPitchRef.current) * dist
        const desiredX = posRef.current.x + Math.sin(camYawRef.current) * horiz
        const desiredZ = posRef.current.z + Math.cos(camYawRef.current) * horiz
        const minCamGround = Math.max(0.5, getWalkableHeight(desiredX, desiredZ) + 0.95)
        const desiredY = Math.max(minCamGround, posRef.current.y + 1.6 + vert)

        tmpVecA.current.set(desiredX, desiredY, desiredZ)
        tmpVecB.current.set(posRef.current.x, posRef.current.y + 1.45, posRef.current.z)
        camera.position.lerp(tmpVecA.current, Math.min(1, dt * 10))
        lookTargetRef.current.lerp(tmpVecB.current, Math.min(1, dt * 12))
        camera.lookAt(lookTargetRef.current)
      }
    }
  })

  return (
    <group ref={avatarGroupRef}>
      <PlayerAvatar
        position={[0, 0, 0]}
        rotationY={0}
        isMoving={animState.isMoving}
        isSprinting={animState.isSprinting}
        isGrounded={animState.isGrounded}
      />
    </group>
  )
}
