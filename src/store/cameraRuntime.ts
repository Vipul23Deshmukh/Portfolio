import { Vector3 } from 'three'
import { WORLD } from '../data/world.ts'

/**
 * Mutable camera/input runtime shared between the camera rig and the player
 * controller. Kept outside React state because it changes every frame.
 */
export interface CameraRuntime {
  yaw: number
  pitch: number
  distance: number
  /** The canvas element that receives pointer-lock / look events. */
  canvas: HTMLCanvasElement | null
  /** Smoothed camera target, exposed for debugging / future gameplay hooks. */
  focus: Vector3
}

export const cameraRuntime: CameraRuntime = {
  yaw: WORLD.camera.initialYaw,
  pitch: WORLD.camera.initialPitch,
  distance: WORLD.camera.distance,
  canvas: null,
  focus: new Vector3(WORLD.spawn.x, 4, WORLD.spawn.z),
}

export function clampCameraPitch(pitch: number): number {
  return Math.min(WORLD.camera.maxPitch, Math.max(WORLD.camera.minPitch, pitch))
}

export function clampCameraDistance(distance: number): number {
  return Math.min(WORLD.camera.maxDistance, Math.max(WORLD.camera.minDistance, distance))
}

export function applyCameraLookDelta(
  dx: number,
  dy: number,
  sensitivity = WORLD.camera.sensitivity,
): { yaw: number; pitch: number } {
  cameraRuntime.yaw -= dx * sensitivity
  cameraRuntime.pitch = clampCameraPitch(cameraRuntime.pitch + dy * sensitivity * 0.82)
  return { yaw: cameraRuntime.yaw, pitch: cameraRuntime.pitch }
}

export function applyCameraZoomDelta(
  deltaY: number,
  factor = 0.0032,
): number {
  cameraRuntime.distance = clampCameraDistance(cameraRuntime.distance + deltaY * factor)
  return cameraRuntime.distance
}

/** Request pointer lock on the game canvas. Safe to call from a click handler. */
export function requestGamePointerLock(): void {
  const canvas = cameraRuntime.canvas
  if (!canvas || typeof canvas.requestPointerLock !== 'function') return
  try {
    const result = canvas.requestPointerLock() as unknown
    if (result instanceof Promise) result.catch(() => undefined)
  } catch {
    /* Pointer lock is a progressive enhancement — drag-look still works. */
  }
}

export function exitGamePointerLock(): void {
  if (typeof document !== 'undefined' && document.pointerLockElement) {
    document.exitPointerLock()
  }
}

export function resetCameraRuntime(): void {
  cameraRuntime.yaw = WORLD.camera.initialYaw
  cameraRuntime.pitch = WORLD.camera.initialPitch
  cameraRuntime.distance = WORLD.camera.distance
}
