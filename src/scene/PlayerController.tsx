import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { LandmarkId, TourPhase } from '../components/landmarks.ts'
import { type NpcId, NPCS } from '../components/npcs.ts'
import { ARCHERY_RANGE_ORIGIN } from '../components/archeryTypes.ts'
import { ARENA_ORIGIN, ARENA_PATH_END, ARENA_PATH_START } from '../components/arenaTypes.ts'
import {
  SUMMIT_OVERLOOK_ORIGIN,
  SUMMIT_PATH_END,
  SUMMIT_PATH_START,
} from '../components/sunsetTypes.ts'
import { SCENIC_DISCOVERIES, type ScenicDiscovery } from '../config/discoveryConfig.ts'
import { PlayerAvatar } from './PlayerAvatar.tsx'
import {
  BRIDGE_CROSSINGS,
  getPathFactor,
  getRiverCenterX,
  getTerrainHeight,
  smoothstep,
  TEMPLE_PLATFORMS,
  WATERFALL_LOCATIONS,
} from './terrainMath.ts'

export type CameraMode = 'aerial' | 'third-person'
export type OpeningPhase = 'flying' | 'welcome' | 'done'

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
  onNearbyNpcChange: (id: NpcId | null) => void
  onInteractNpc: (id: NpcId) => void
  isArcheryActive?: boolean
  onNearbyArcheryChange?: (nearby: boolean) => void
  onStartArchery?: () => void
  isArenaActive?: boolean
  onNearbyArenaChange?: (nearby: boolean) => void
  onStartArena?: () => void
  isSunsetActive?: boolean
  onNearbySunsetChange?: (nearby: boolean) => void
  onStartSunset?: () => void
  isPhotoMode?: boolean
  onNearbyDiscoveryChange?: (discovery: ScenicDiscovery | null) => void
  travelRequest: TravelRequest | null
  tourState: { phase: TourPhase; chapterId: LandmarkId; isPaused: boolean }
  openingPhase: OpeningPhase
  onOpeningFlightComplete: () => void
}

const AERIAL_CAM_POS = new THREE.Vector3(0, 68, 108)
const AERIAL_LOOK_AT = new THREE.Vector3(0, 3.5, -5)

const INTRO_WIDE_CAM_POS = new THREE.Vector3(0, 72, 114)
const INTRO_PLAZA_CAM_POS = new THREE.Vector3(1.2, 10.6, 8.2)
const INTRO_PLAZA_LOOK_AT = new THREE.Vector3(-4.5, 8.4, -0.4)

const OPENING_FLIGHT_DURATION = 6.5
const OPENING_CAM_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 74, 124),
  new THREE.Vector3(32, 42, 74),
  new THREE.Vector3(-30, 28, 52),
  new THREE.Vector3(0, 30, 56),
])
const OPENING_LOOK_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 4.0, -8.0),
  new THREE.Vector3(8.0, 6.0, -4.0),
  new THREE.Vector3(-8.0, 7.5, -6.0),
  new THREE.Vector3(-2.0, 6.5, -6.0),
])

const CHAPTER_CAMERA_VIEWS: Record<
  LandmarkId,
  { camPos: [number, number, number]; lookAt: [number, number, number] }
> = {
  summit: { camPos: [1.5, 19.0, -13.5], lookAt: [-3.5, 15.8, -26.2] },
  western: { camPos: [-18.2, 13.8, 2.5], lookAt: [-28.8, 10.8, -4.5] },
  eastern: { camPos: [14.8, 13.0, 3.2], lookAt: [23.0, 9.8, -5.4] },
  central: { camPos: [3.4, 12.2, 8.2], lookAt: [-6.0, 8.8, -1.0] },
  southern: { camPos: [2.4, 9.2, 32.2], lookAt: [-4.4, 5.4, 21.8] },
}

const LANDMARK_SPAWNS: Record<
  LandmarkId,
  { pos: [number, number, number]; rotY: number; camYaw: number }
> = {
  summit: { pos: [-3.5, 13.57, -20.5], rotY: Math.PI, camYaw: 0.0 },
  western: { pos: [-22.8, 8.77, -3.5], rotY: -Math.PI * 0.58, camYaw: Math.PI * 0.42 },
  eastern: { pos: [18.2, 7.77, -2.2], rotY: Math.PI * 0.74, camYaw: -Math.PI * 0.26 },
  central: { pos: [-2.4, 6.37, 2.6], rotY: -2.35, camYaw: 0.45 },
  southern: { pos: [-4.2, 3.57, 26.8], rotY: Math.PI + 0.12, camYaw: 0.12 },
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

function isOnHarborPier(x: number, z: number): { onPier: boolean; y: number } {
  if (x >= 34.0 && x <= 37.2 && z >= 31.4 && z <= 40.8) {
    if (z <= 34.1) {
      const t = (z - 31.4) / (34.1 - 31.4)
      return { onPier: true, y: 2.7 * (1 - t) + 0.76 * t }
    }
    return { onPier: true, y: 0.76 }
  }
  return { onPier: false, y: 0 }
}

function isOnWarriorArenaOrPath(x: number, z: number): { onArena: boolean; y: number } {
  if (Math.hypot(x - ARENA_ORIGIN.x, z - ARENA_ORIGIN.z) <= ARENA_ORIGIN.radius - 0.65) {
    return { onArena: true, y: ARENA_ORIGIN.y + 0.14 }
  }
  const vx = ARENA_PATH_END.x - ARENA_PATH_START.x
  const vz = ARENA_PATH_END.z - ARENA_PATH_START.z
  const lenSq = vx * vx + vz * vz
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - ARENA_PATH_START.x) * vx + (z - ARENA_PATH_START.z) * vz) / lenSq)) : 0
  const px = ARENA_PATH_START.x + vx * t
  const pz = ARENA_PATH_START.z + vz * t
  if (Math.hypot(x - px, z - pz) <= 1.85) {
    const startY = getTerrainHeight(ARENA_PATH_START.x, ARENA_PATH_START.z) + 0.12
    const endY = ARENA_ORIGIN.y + 0.14
    return { onArena: true, y: startY * (1 - t) + endY * t }
  }
  return { onArena: false, y: 0 }
}

function isOnSummitOverlookOrPath(x: number, z: number): { onOverlook: boolean; y: number } {
  if (Math.hypot(x - SUMMIT_OVERLOOK_ORIGIN.x, z - SUMMIT_OVERLOOK_ORIGIN.z) <= SUMMIT_OVERLOOK_ORIGIN.radius - 0.35) {
    return { onOverlook: true, y: SUMMIT_OVERLOOK_ORIGIN.y + 0.14 }
  }
  if (Math.abs(x - SUMMIT_PATH_START.x) <= 1.4 && z <= SUMMIT_PATH_START.z && z >= SUMMIT_PATH_END.z) {
    const t = (SUMMIT_PATH_START.z - z) / (SUMMIT_PATH_START.z - SUMMIT_PATH_END.z)
    const startY = getTerrainHeight(SUMMIT_PATH_START.x, SUMMIT_PATH_START.z) + 0.12
    const endY = SUMMIT_OVERLOOK_ORIGIN.y + 0.14
    return { onOverlook: true, y: startY * (1 - t) + endY * t }
  }
  return { onOverlook: false, y: 0 }
}

function getWalkableHeight(x: number, z: number): number {
  const bridge = isOnBridge(x, z)
  if (bridge.onBridge) return bridge.y

  const pier = isOnHarborPier(x, z)
  if (pier.onPier) return pier.y

  const arena = isOnWarriorArenaOrPath(x, z)
  if (arena.onArena) return arena.y

  const overlook = isOnSummitOverlookOrPath(x, z)
  if (overlook.onOverlook) return overlook.y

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

function isOnPlatform(x: number, z: number): boolean {
  for (const p of TEMPLE_PLATFORMS) {
    const dx = (x - p.x) / p.rx
    const dz = (z - p.z) / p.rz
    if (dx * dx + dz * dz <= 0.92 * 0.92) return true
  }
  return false
}

function canStandAt(x: number, z: number, currentY?: number): boolean {
  if (isOnBridge(x, z).onBridge) return true
  if (isOnHarborPier(x, z).onPier) return true
  if (isOnWarriorArenaOrPath(x, z).onArena) return true
  if (isOnSummitOverlookOrPath(x, z).onOverlook) return true
  if (Math.abs(x) > 96 || Math.abs(z) > 80) return false

  const h = getTerrainHeight(x, z)
  if (h < 0.45) return false

  // Prevent walking into the winding central river channel off-bridge
  if (z > -14.0 && z < 22.5) {
    const riverHalfW = 1.85 + smoothstep(-8, 18, z) * 1.25
    if (Math.abs(x - getRiverCenterX(z)) < riverHalfW) return false
  }

  // Keep player out of upper waterfall plunge zone
  const upper = WATERFALL_LOCATIONS.upperEast
  if (Math.hypot(x - upper.x, z - upper.z) < 2.1) return false

  // Keep character outside all 5 building footprints so 360-degree promenades stay clean
  for (const p of TEMPLE_PLATFORMS) {
    const clearRadius =
      p.id === 'central'
        ? 2.45
        : p.id === 'eastern'
          ? 2.25
          : p.id === 'western'
            ? 2.35
            : p.id === 'summit'
              ? 2.45
              : 2.5
    const oz = p.id === 'summit' ? -0.55 : p.id === 'eastern' || p.id === 'southern' ? -0.15 : 0
    const ox = p.id === 'western' ? -0.35 : p.id === 'eastern' ? 0.2 : p.id === 'southern' ? -0.2 : 0
    if (Math.hypot(x - (p.x + ox), z - (p.z + oz)) < clearRadius) return false
  }

  // Prevent climbing sheer off-path cliff walls while keeping paths, stairs & platforms smooth
  if (currentY !== undefined && getPathFactor(x, z) < 0.25 && !isOnPlatform(x, z)) {
    const nextH = getWalkableHeight(x, z)
    if (nextH - currentY > 1.25) return false
  }

  return true
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return diff
}

function isInsideBuildingVolume(x: number, y: number, z: number): boolean {
  for (const p of TEMPLE_PLATFORMS) {
    if (y > p.elevation + 3.6) continue
    const clearRadius =
      (p.id === 'central'
        ? 2.45
        : p.id === 'eastern'
          ? 2.25
          : p.id === 'western'
            ? 2.35
            : p.id === 'summit'
              ? 2.45
              : 2.5) + 0.35
    const oz = p.id === 'summit' ? -0.55 : p.id === 'eastern' || p.id === 'southern' ? -0.15 : 0
    const ox = p.id === 'western' ? -0.35 : p.id === 'eastern' ? 0.2 : p.id === 'southern' ? -0.2 : 0
    if (Math.hypot(x - (p.x + ox), z - (p.z + oz)) < clearRadius) {
      return true
    }
  }
  return false
}

function computeClearCameraDistance(
  originX: number,
  originY: number,
  originZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  desiredDist: number,
): number {
  const steps = 6
  const minDist = 2.4
  let clearDist = desiredDist

  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const d = desiredDist * t
    if (d < minDist) continue
    const sx = originX + dirX * d
    const sy = originY + dirY * d
    const sz = originZ + dirZ * d

    const minGround = Math.max(0.45, getWalkableHeight(sx, sz) + 0.72)
    if (sy < minGround || isInsideBuildingVolume(sx, sy, sz)) {
      clearDist = Math.max(minDist, desiredDist * ((i - 1) / steps))
      break
    }
  }

  return clearDist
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

function findNearbyNpc(x: number, z: number): NpcId | null {
  let closestId: NpcId | null = null
  let bestDist = 4.6
  for (const npc of NPCS) {
    const d = Math.hypot(x - npc.x, z - npc.z)
    if (d <= bestDist) {
      bestDist = d
      closestId = npc.id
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
  onNearbyNpcChange,
  onInteractNpc,
  isArcheryActive = false,
  onNearbyArcheryChange,
  onStartArchery,
  isArenaActive = false,
  onNearbyArenaChange,
  onStartArena,
  isSunsetActive = false,
  onNearbySunsetChange,
  onStartSunset,
  isPhotoMode = false,
  onNearbyDiscoveryChange,
  travelRequest,
  tourState,
  openingPhase,
  onOpeningFlightComplete,
}: PlayerControllerProps) {
  const { camera, gl } = useThree()
  const avatarGroupRef = useRef<THREE.Group>(null)
  const introElapsedRef = useRef(0)
  const openingElapsedRef = useRef(0)
  const openingCompletedRef = useRef(false)

  const central = TEMPLE_PLATFORMS.find((p) => p.id === 'central')!
  const posRef = useRef(
    new THREE.Vector3(central.x + 1.85, central.elevation + 0.17, central.z + 1.65),
  )
  const velXRef = useRef(0)
  const velZRef = useRef(0)
  const velYRef = useRef(0)
  const groundedRef = useRef(true)
  const rotYRef = useRef(-0.28)

  const camYawRef = useRef(0.18)
  const camPitchRef = useRef(0.36)
  const camDistRef = useRef(8.2)
  const targetCamYawRef = useRef(0.18)
  const targetCamPitchRef = useRef(0.36)
  const targetCamDistRef = useRef(8.2)
  const effectiveCamDistRef = useRef(8.2)
  const camTargetYRef = useRef(central.elevation + 0.17)
  const lookTargetRef = useRef(new THREE.Vector3().copy(AERIAL_LOOK_AT))
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const tmpVecA = useRef(new THREE.Vector3())
  const tmpVecB = useRef(new THREE.Vector3())
  const tmpTourPos = useRef(new THREE.Vector3())
  const tmpTourLook = useRef(new THREE.Vector3())

  const keysRef = useRef<Record<string, boolean>>({})
  const nearbyRef = useRef<LandmarkId | null>(null)
  const nearbyNpcRef = useRef<NpcId | null>(null)
  const nearbyArcheryRef = useRef(false)
  const nearbyArenaRef = useRef(false)
  const nearbySunsetRef = useRef(false)
  const nearbyDiscoveryRef = useRef<string | null>(null)
  const photoYawRef = useRef(0)
  const photoPitchRef = useRef(-0.15)
  const photoPosRef = useRef(new THREE.Vector3(0, 14, 22))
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
    if (isInteractionOpen || tourState.phase !== 'idle' || openingPhase !== 'done') {
      keysRef.current = {}
      isDraggingRef.current = false
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock()
      }
    }
  }, [isInteractionOpen, tourState.phase, openingPhase, gl.domElement])

  useEffect(() => {
    if (isPhotoMode) {
      photoPosRef.current.copy(camera.position)
      photoYawRef.current = camYawRef.current
      photoPitchRef.current = -camPitchRef.current * 0.5
    }
  }, [isPhotoMode, camera])

  useEffect(() => {
    if (!travelRequest) return
    const spawn = LANDMARK_SPAWNS[travelRequest.id]
    posRef.current.set(spawn.pos[0], spawn.pos[1], spawn.pos[2])
    velXRef.current = 0
    velZRef.current = 0
    velYRef.current = 0
    groundedRef.current = true
    rotYRef.current = spawn.rotY
    camYawRef.current = spawn.camYaw
    targetCamYawRef.current = spawn.camYaw
    camPitchRef.current = 0.34
    targetCamPitchRef.current = 0.34
    camTargetYRef.current = spawn.pos[1]
    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.copy(posRef.current)
      avatarGroupRef.current.rotation.y = rotYRef.current
    }
    nearbyRef.current = travelRequest.id
    onNearbyLandmarkChange(travelRequest.id)
  }, [travelRequest, onNearbyLandmarkChange])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'KeyE' &&
        !e.repeat &&
        !isInteractionOpen &&
        tourState.phase === 'idle' &&
        openingPhase === 'done'
      ) {
        if (nearbyRef.current) {
          onInteract(nearbyRef.current)
          return
        }
        if (nearbyNpcRef.current) {
          onInteractNpc(nearbyNpcRef.current)
          return
        }
        if (nearbyArcheryRef.current) {
          onStartArchery?.()
          return
        }
        if (nearbyArenaRef.current) {
          onStartArena?.()
          return
        }
        if (nearbySunsetRef.current) {
          onStartSunset?.()
          return
        }
      }
      if (
        (isInteractionOpen && !isPhotoMode) ||
        tourState.phase !== 'idle' ||
        openingPhase !== 'done'
      ) {
        return
      }

      if (!isPhotoMode && e.code === 'KeyV') {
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
      if (isPhotoMode) {
        photoYawRef.current -= dx * 0.0038
        photoPitchRef.current = Math.max(-1.25, Math.min(1.25, photoPitchRef.current - dy * 0.0034))
        return
      }
      targetCamYawRef.current -= dx * 0.0042
      targetCamPitchRef.current = Math.max(
        -0.12,
        Math.min(1.12, targetCamPitchRef.current + dy * 0.0036),
      )
    }

    const onPointerDown = (e: PointerEvent) => {
      if (
        e.button !== 0 ||
        (!isPhotoMode && isInteractionOpen) ||
        tourState.phase !== 'idle' ||
        openingPhase !== 'done'
      ) {
        return
      }
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }

      if (!isPhotoMode && cameraMode === 'aerial') {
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
      if ((!isPhotoMode && isInteractionOpen) || tourState.phase !== 'idle' || openingPhase !== 'done') {
        return
      }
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
      if ((!isPhotoMode && isInteractionOpen) || tourState.phase !== 'idle' || openingPhase !== 'done') {
        return
      }
      if (isPhotoMode) {
        const cosP = Math.cos(photoPitchRef.current)
        const step = -e.deltaY * 0.015
        photoPosRef.current.x += -Math.sin(photoYawRef.current) * cosP * step
        photoPosRef.current.y = Math.max(
          1.2,
          Math.min(72, photoPosRef.current.y + Math.sin(photoPitchRef.current) * step),
        )
        photoPosRef.current.z += -Math.cos(photoYawRef.current) * cosP * step
        return
      }
      if (cameraMode !== 'third-person') return
      targetCamDistRef.current = Math.max(
        4.0,
        Math.min(15.5, targetCamDistRef.current + e.deltaY * 0.006),
      )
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
  }, [
    cameraMode,
    gl.domElement,
    isInteractionOpen,
    isPhotoMode,
    onCameraModeChange,
    onInteract,
    onInteractNpc,
    onStartArchery,
    onStartArena,
    onStartSunset,
    openingPhase,
    tourState.phase,
  ])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const keys = keysRef.current
    const inputLocked = isInteractionOpen || tourState.phase !== 'idle' || openingPhase !== 'done'

    const forwardInput = inputLocked ? 0 : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)
    const rightInput = inputLocked ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
    const isMoving = forwardInput !== 0 || rightInput !== 0
    const isSprinting = !inputLocked && Boolean(keys.ShiftLeft || keys.ShiftRight) && isMoving

    // Smooth character acceleration, deceleration, and turning relative to camera yaw
    let targetVx = 0
    let targetVz = 0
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
      targetVx = moveX * speed
      targetVz = moveZ * speed

      const targetRot = Math.atan2(moveX, moveZ)
      rotYRef.current += shortestAngleDiff(rotYRef.current, targetRot) * (1 - Math.exp(-14 * dt))
    }

    const velSmooth = 1 - Math.exp(-(isMoving ? 15 : 13) * dt)
    velXRef.current += (targetVx - velXRef.current) * velSmooth
    velZRef.current += (targetVz - velZRef.current) * velSmooth

    if (Math.abs(velXRef.current) > 0.01 || Math.abs(velZRef.current) > 0.01) {
      const nextX = posRef.current.x + velXRef.current * dt
      const nextZ = posRef.current.z + velZRef.current * dt
      const curY = posRef.current.y

      if (canStandAt(nextX, nextZ, curY)) {
        posRef.current.x = nextX
        posRef.current.z = nextZ
      } else {
        if (canStandAt(nextX, posRef.current.z, curY)) {
          posRef.current.x = nextX
        } else {
          velXRef.current = 0
        }
        if (canStandAt(posRef.current.x, nextZ, curY)) {
          posRef.current.z = nextZ
        } else {
          velZRef.current = 0
        }
      }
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
      if (isArcheryActive) {
        avatarGroupRef.current.position.set(
          ARCHERY_RANGE_ORIGIN.x,
          ARCHERY_RANGE_ORIGIN.y + 0.06,
          ARCHERY_RANGE_ORIGIN.z,
        )
        avatarGroupRef.current.rotation.y = 0
      } else if (isSunsetActive) {
        avatarGroupRef.current.position.set(
          SUMMIT_OVERLOOK_ORIGIN.x,
          SUMMIT_OVERLOOK_ORIGIN.y + 0.14,
          SUMMIT_OVERLOOK_ORIGIN.z - 1.4,
        )
        avatarGroupRef.current.rotation.y = Math.PI
      } else {
        avatarGroupRef.current.position.copy(posRef.current)
        avatarGroupRef.current.rotation.y = rotYRef.current
      }
    }

    const nearby = findNearbyLandmark(posRef.current.x, posRef.current.z)
    if (nearby !== nearbyRef.current) {
      nearbyRef.current = nearby
      onNearbyLandmarkChange(nearby)
    }

    const nearbyNpc = findNearbyNpc(posRef.current.x, posRef.current.z)
    if (nearbyNpc !== nearbyNpcRef.current) {
      nearbyNpcRef.current = nearbyNpc
      onNearbyNpcChange(nearbyNpc)
    }

    const nearArchery =
      Math.hypot(
        posRef.current.x - ARCHERY_RANGE_ORIGIN.x,
        posRef.current.z - ARCHERY_RANGE_ORIGIN.z,
      ) <= 4.4
    if (nearArchery !== nearbyArcheryRef.current) {
      nearbyArcheryRef.current = nearArchery
      onNearbyArcheryChange?.(nearArchery)
    }

    const nearArena =
      Math.hypot(
        posRef.current.x - ARENA_ORIGIN.x,
        posRef.current.z - ARENA_ORIGIN.z,
      ) <= 8.5
    if (nearArena !== nearbyArenaRef.current) {
      nearbyArenaRef.current = nearArena
      onNearbyArenaChange?.(nearArena)
    }

    const nearSunset =
      Math.hypot(
        posRef.current.x - SUMMIT_OVERLOOK_ORIGIN.x,
        posRef.current.z - SUMMIT_OVERLOOK_ORIGIN.z,
      ) <= 4.3
    if (nearSunset !== nearbySunsetRef.current) {
      nearbySunsetRef.current = nearSunset
      onNearbySunsetChange?.(nearSunset)
    }

    let foundDiscovery: ScenicDiscovery | null = null
    for (const d of SCENIC_DISCOVERIES) {
      if (Math.hypot(posRef.current.x - d.x, posRef.current.z - d.z) <= 3.8) {
        foundDiscovery = d
        break
      }
    }
    const foundId = foundDiscovery?.id ?? null
    if (foundId !== nearbyDiscoveryRef.current) {
      nearbyDiscoveryRef.current = foundId
      onNearbyDiscoveryChange?.(foundDiscovery)
    }

    const animMoving = isMoving || Math.hypot(velXRef.current, velZRef.current) > 0.35
    if (
      prevAnimRef.current.isMoving !== animMoving ||
      prevAnimRef.current.isSprinting !== isSprinting ||
      prevAnimRef.current.isGrounded !== groundedRef.current
    ) {
      const next = { isMoving: animMoving, isSprinting, isGrounded: groundedRef.current }
      prevAnimRef.current = next
      setAnimState(next)
    }

    // Smooth camera update (opening flight vs cinematic tour vs aerial vs third-person) without per-frame allocations
    if (openingPhase === 'flying') {
      openingElapsedRef.current = Math.min(OPENING_FLIGHT_DURATION, openingElapsedRef.current + dt)
      const p = openingElapsedRef.current / OPENING_FLIGHT_DURATION
      const eased = p * p * (3 - 2 * p)
      OPENING_CAM_CURVE.getPointAt(eased, tmpTourPos.current)
      OPENING_LOOK_CURVE.getPointAt(eased, tmpTourLook.current)
      camera.position.lerp(tmpTourPos.current, Math.min(1, dt * 4.5))
      lookTargetRef.current.lerp(tmpTourLook.current, Math.min(1, dt * 4.5))
      camera.lookAt(lookTargetRef.current)

      if (openingElapsedRef.current >= OPENING_FLIGHT_DURATION && !openingCompletedRef.current) {
        openingCompletedRef.current = true
        onOpeningFlightComplete()
      }
    } else if (openingPhase === 'welcome') {
      const t = state.clock.getElapsedTime()
      tmpTourPos.current.set(Math.sin(t * 0.22) * 3.8, 26 + Math.cos(t * 0.18) * 0.8, 48)
      tmpTourLook.current.set(0, 6.5, -6.0)
      camera.position.lerp(tmpTourPos.current, Math.min(1, dt * 2.2))
      lookTargetRef.current.lerp(tmpTourLook.current, Math.min(1, dt * 2.5))
      camera.lookAt(lookTargetRef.current)
    } else if (tourState.phase === 'intro') {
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
    } else if (isPhotoMode) {
      const cosP = Math.cos(photoPitchRef.current)
      const fwdX = -Math.sin(photoYawRef.current) * cosP
      const fwdY = Math.sin(photoPitchRef.current)
      const fwdZ = -Math.cos(photoYawRef.current) * cosP
      const rightX = Math.cos(photoYawRef.current)
      const rightZ = -Math.sin(photoYawRef.current)

      const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)
      const right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
      const up = (keys.Space || keys.KeyE ? 1 : 0) - (keys.KeyQ || keys.KeyC ? 1 : 0)
      const speed = keys.ShiftLeft || keys.ShiftRight ? 22.0 : 10.5

      photoPosRef.current.x += (fwdX * fwd + rightX * right) * speed * dt
      photoPosRef.current.y = Math.max(
        1.2,
        Math.min(72, photoPosRef.current.y + (fwdY * fwd + up) * speed * dt),
      )
      photoPosRef.current.z += (fwdZ * fwd + rightZ * right) * speed * dt

      camera.position.lerp(photoPosRef.current, 1 - Math.exp(-14 * dt))
      tmpVecB.current.set(
        photoPosRef.current.x + fwdX * 12,
        photoPosRef.current.y + fwdY * 12,
        photoPosRef.current.z + fwdZ * 12,
      )
      lookTargetRef.current.lerp(tmpVecB.current, 1 - Math.exp(-16 * dt))
      camera.lookAt(lookTargetRef.current)
    } else if (!isArcheryActive && !isArenaActive && !isSunsetActive) {
      const lookSmooth = 1 - Math.exp(-24 * dt)
      camYawRef.current += (targetCamYawRef.current - camYawRef.current) * lookSmooth
      camPitchRef.current += (targetCamPitchRef.current - camPitchRef.current) * lookSmooth
      camDistRef.current += (targetCamDistRef.current - camDistRef.current) * (1 - Math.exp(-12 * dt))

      if (cameraMode === 'aerial') {
        const aerialSmooth = 1 - Math.exp(-6.5 * dt)
        camera.position.lerp(AERIAL_CAM_POS, aerialSmooth)
        lookTargetRef.current.lerp(AERIAL_LOOK_AT, aerialSmooth)
        camera.lookAt(lookTargetRef.current)
      } else {
        camTargetYRef.current += (posRef.current.y - camTargetYRef.current) * (1 - Math.exp(-14 * dt))

        const originX = posRef.current.x
        const originY = camTargetYRef.current + 1.5
        const originZ = posRef.current.z

        const cosPitch = Math.cos(camPitchRef.current)
        const dirX = Math.sin(camYawRef.current) * cosPitch
        const dirY = Math.sin(camPitchRef.current)
        const dirZ = Math.cos(camYawRef.current) * cosPitch

        const clearDist = computeClearCameraDistance(
          originX,
          originY,
          originZ,
          dirX,
          dirY,
          dirZ,
          camDistRef.current,
        )
        const distAlpha =
          clearDist < effectiveCamDistRef.current
            ? 1 - Math.exp(-16 * dt)
            : 1 - Math.exp(-8 * dt)
        effectiveCamDistRef.current += (clearDist - effectiveCamDistRef.current) * distAlpha

        const desiredX = originX + dirX * effectiveCamDistRef.current
        const desiredZ = originZ + dirZ * effectiveCamDistRef.current
        const minCamGround = Math.max(0.5, getWalkableHeight(desiredX, desiredZ) + 0.85)
        const desiredY = Math.max(minCamGround, originY + dirY * effectiveCamDistRef.current)

        tmpVecA.current.set(desiredX, desiredY, desiredZ)
        tmpVecB.current.set(originX, camTargetYRef.current + 1.45, originZ)
        camera.position.lerp(tmpVecA.current, 1 - Math.exp(-11 * dt))
        lookTargetRef.current.lerp(tmpVecB.current, 1 - Math.exp(-14 * dt))
        camera.lookAt(lookTargetRef.current)
      }
    }
  })

  return (
    <group ref={avatarGroupRef} visible={!isArenaActive}>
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
