import { Vector3 } from 'three'

export interface TeleportRequest {
  x: number
  y: number
  z: number
}

/**
 * Mutable per-frame player snapshot, written by the physics controller and
 * read by the camera rig (and future gameplay systems) without re-rendering
 * React. `position` is the centre of the capsule collider.
 */
export const playerRuntime = {
  position: new Vector3(0, 0, 0),
  velocity: new Vector3(),
  grounded: false,
  speed: 0,
  inWater: false,
  /** Feet height above the global water plane (negative = submerged). */
  feetY: 0,
  /** One-shot teleport request consumed by the physics controller. */
  teleportRequest: null as TeleportRequest | null,
}

export function requestPlayerTeleport(x: number, y: number, z: number): void {
  playerRuntime.teleportRequest = { x, y, z }
}
