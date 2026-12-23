/**
 * Central world configuration for VIPULVERSE — Phase 01: Dawnvale Hollow.
 * Values here are shared by rendering, physics and UI.
 */
export const WORLD = {
  name: 'Dawnvale Hollow',
  region: 'The Verdant Reach',
  terrainSize: 180,
  terrainSegments: 144,
  playRadius: 62,
  waterLevel: -1.5,
  spawn: { x: 10, z: 30 },
  camera: {
    fov: 55,
    initialYaw: 0.22,
    initialPitch: 0.3,
    distance: 7.4,
    minDistance: 2.8,
    maxDistance: 11.5,
    minPitch: 0.06,
    maxPitch: 1.05,
    sensitivity: 0.0022,
  },
  player: {
    radius: 0.35,
    halfHeight: 0.55,
    walkSpeed: 4.4,
    runSpeed: 7.8,
    jumpVelocity: 8.4,
    gravity: -26,
    maxStamina: 100,
    sprintDrain: 21,
    staminaRegen: 17,
  },
  /** Direction from the world origin toward the sun. */
  sunDirection: [-0.55, 0.62, 0.36] as [number, number, number],
} as const

/** The original fantasy building: "Wayfarer's Rest". */
export const BUILDING = {
  x: -6.5,
  z: -9,
  rotationY: 0.9,
  flatRadius: 13,
} as const
