/**
 * Deterministic terrain math shared by the renderer, placements, physics and camera.
 * No Three.js dependency: safe to unit-test or reuse in a worker.
 */
import { BUILDING, WORLD } from '@/data/world'
import { PORTFOLIO_DESTINATIONS } from '@/data/destinations'

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Smoothstep that also supports inverted edges (e.g. smoothstep(10, 0, x)). */
export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/* ------------------------------------------------------------------ */
/* Deterministic value noise                                           */
/* ------------------------------------------------------------------ */

export function hash2(ix: number, iz: number, seed = 0): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

export function valueNoise(x: number, z: number, seed = 0): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
  const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10)
  const a = hash2(ix, iz, seed)
  const b = hash2(ix + 1, iz, seed)
  const c = hash2(ix, iz + 1, seed)
  const d = hash2(ix + 1, iz + 1, seed)
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz)
}

export function fbm(x: number, z: number, octaves = 4, seed = 0): number {
  let amp = 0.5
  let freq = 1
  let sum = 0
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq, seed + i * 17)
    norm += amp
    amp *= 0.5
    freq *= 2.03
  }
  return sum / norm
}

/* ------------------------------------------------------------------ */
/* Ankle-friendly PRNG for layout generation                           */
/* ------------------------------------------------------------------ */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ------------------------------------------------------------------ */
/* River, pool and path geometry                                       */
/* ------------------------------------------------------------------ */

export const RIVER_HALF_WIDTH = 3.0
export const RIVER_BANK_WIDTH = 6.5
export const RIVER_START_Z = -46
export const RIVER_END_Z = 88.5

/** The river meanders north â†’ south along x = riverCenterX(z). */
export function riverCenterX(z: number): number {
  return -22 + 6 * Math.sin(z * 0.045 + 0.3) + 2.5 * Math.sin(z * 0.095 + 0.8)
}

/** The plunge pool below the waterfall, feeding the river. */
export const POOL = {
  x: riverCenterX(-46),
  z: -46,
  radius: 8.5,
} as const

/** Visible water disc radius (includes the shallow sloping shore). */
export const POOL_WATER_RADIUS = 15.5

const riverSlope = (z: number): number => (riverCenterX(z + 0.5) - riverCenterX(z - 0.5)) / 1

/** Signed horizontal distance to the water edge (negative = in the water). */
export function waterSignedDistance(x: number, z: number): number {
  const poolDist = Math.hypot(x - POOL.x, z - POOL.z) - POOL.radius
  if (z < RIVER_START_Z) return poolDist
  const dx = x - riverCenterX(z)
  const slope = riverSlope(z)
  const riverDist = Math.abs(dx) / Math.sqrt(1 + slope * slope) - RIVER_HALF_WIDTH
  return Math.min(poolDist, riverDist)
}

/** Walking path from the spawn meadow to the Wayfarer's Rest. */
export const PATH_POINTS: ReadonlyArray<readonly [number, number]> = [
  [10, 30],
  [8.4, 26.6],
  [5.6, 22.2],
  [2.0, 16.4],
  [-1.6, 10.6],
  [-4.0, 4.6],
  [-4.9, -0.6],
  [-4.2, -4.2],
  [-3.1, -5.8],
]

export function pathDistance(x: number, z: number): number {
  let best = Infinity
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const [ax, az] = PATH_POINTS[i]
    const [bx, bz] = PATH_POINTS[i + 1]
    const abx = bx - ax
    const abz = bz - az
    const t = clamp(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz), 0, 1)
    const dx = x - (ax + abx * t)
    const dz = z - (az + abz * t)
    const d = Math.hypot(dx, dz)
    if (d < best) best = d
  }
  return best
}

/* ------------------------------------------------------------------ */
/* Height field                                                        */
/* ------------------------------------------------------------------ */

const SUN_FREE_HEIGHT = (x: number, z: number): number => {
  // Rolling meadow hills
  let y = (fbm(x * 0.016 + 11.3, z * 0.016 - 4.1, 4, 7) - 0.47) * 10.5
  y += (fbm(x * 0.055 - 2.0, z * 0.055 + 8.0, 3, 19) - 0.5) * 2.1

  // Raised valley rim (natural boundary)
  const r = Math.hypot(x - 2, z + 2)
  y += smoothstep(58, 86, r) * (17 + (fbm(x * 0.03 + 5, z * 0.03 - 9, 3, 31) - 0.3) * 12)

  // Northern waterfall cliff behind the pool
  const cx = smoothstep(-42, -34, x) * (1 - smoothstep(-20, -12, x))
  const cz = smoothstep(-55, -64, z)
  y += cx * cz * (14 + fbm(x * 0.12 + 3, z * 0.12, 2, 61) * 4)

  return y
}

const PLATEAU_Y = SUN_FREE_HEIGHT(BUILDING.x, BUILDING.z)
const SPAWN_Y = SUN_FREE_HEIGHT(WORLD.spawn.x, WORLD.spawn.z)

export const buildingPlateauY = PLATEAU_Y
export const spawnGroundY = SPAWN_Y

const DESTINATION_PAD_RADIUS = 5.2

export function heightAt(x: number, z: number): number {
  let y = SUN_FREE_HEIGHT(x, z)

  // Flatten the building plateau
  const bd = Math.hypot(x - BUILDING.x, z - BUILDING.z)
  if (bd < BUILDING.flatRadius) {
    const t = 1 - smoothstep(5.5, BUILDING.flatRadius, bd)
    y = lerp(y, PLATEAU_Y, t * 0.97)
  }

  // Flatten the spawn clearing
  const sd = Math.hypot(x - WORLD.spawn.x, z - WORLD.spawn.z)
  if (sd < 9) {
    const t = 1 - smoothstep(2.5, 9, sd)
    y = lerp(y, SPAWN_Y, t * 0.92)
  }

  // Flatten reserved destination pads so future portfolio landmarks sit cleanly.
  for (const dest of PORTFOLIO_DESTINATIONS) {
    const dx = x - dest.x
    const dz = z - dest.z
    const dd = Math.hypot(dx, dz)
    if (dd < DESTINATION_PAD_RADIUS) {
      const base = SUN_FREE_HEIGHT(dest.x, dest.z)
      const t = 1 - smoothstep(1.8, DESTINATION_PAD_RADIUS, dd)
      y = lerp(y, base, t * 0.9)
    }
  }

  // Carve river + pool channel
  const d = waterSignedDistance(x, z)
  if (d < RIVER_BANK_WIDTH) {
    // Knee-to-chest-deep channel so wading is readable and the avatar stays visible
    const bed = WORLD.waterLevel - 1.05 + (valueNoise(x * 0.35, z * 0.35, 5) - 0.5) * 0.14
    if (d <= 0) return bed
    const t = clamp(d / RIVER_BANK_WIDTH, 0, 1)
    const bankY = Math.max(y, WORLD.waterLevel + 1.0 + t * 0.8)
    return lerp(bed, bankY, Math.pow(t, 0.62))
  }

  return y
}

/** Terrain slope (0 = flat, 1 = vertical). */
export function slopeAt(x: number, z: number, eps = 0.75): number {
  const hx = heightAt(x + eps, z) - heightAt(x - eps, z)
  const hz = heightAt(x, z + eps) - heightAt(x, z - eps)
  const nx = -hx / (2 * eps)
  const nz = -hz / (2 * eps)
  return 1 - 1 / Math.sqrt(nx * nx + 1 + nz * nz)
}

/** Approximate unit surface normal via finite differences. */
export function normalAt(x: number, z: number, eps = 0.75): [number, number, number] {
  const hx = heightAt(x + eps, z) - heightAt(x - eps, z)
  const hz = heightAt(x, z + eps) - heightAt(x, z - eps)
  const nx = -hx / (2 * eps)
  const nz = -hz / (2 * eps)
  const len = Math.hypot(nx, 1, nz)
  return [nx / len, 1 / len, nz / len]
}

/** True where it is sensible to grow dense ground cover / trees. */
export function isOpenGround(x: number, z: number, margin = 3.4): boolean {
  if (Math.hypot(x, z) > WORLD.playRadius + 10) return false
  if (waterSignedDistance(x, z) < margin) return false
  if (slopeAt(x, z) > 0.55) return false
  for (const dest of PORTFOLIO_DESTINATIONS) {
    if (Math.hypot(x - dest.x, z - dest.z) < dest.radius + 1.8) return false
  }
  return true
}



