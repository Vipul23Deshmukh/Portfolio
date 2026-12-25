// Deterministic map layout for Reference 1:
// 5 elevated temple platforms, winding central river, 2 waterfall cliffs, 3 bridge crossings, and rocky coastlines.

export interface PlatformSpec {
  id: 'summit' | 'western' | 'eastern' | 'central' | 'southern'
  x: number
  z: number
  rx: number
  rz: number
  elevation: number
}

export interface PathSegment {
  ax: number
  az: number
  bx: number
  bz: number
  width: number
  isStaircase: boolean
}

export const TEMPLE_PLATFORMS: PlatformSpec[] = [
  { id: 'summit', x: -1.0, z: -15.5, rx: 6.2, rz: 4.8, elevation: 12.6 },
  { id: 'western', x: -17.5, z: -4.5, rx: 6.0, rz: 4.8, elevation: 8.2 },
  { id: 'eastern', x: 15.5, z: -5.5, rx: 5.8, rz: 4.6, elevation: 7.4 },
  { id: 'central', x: -2.0, z: -1.5, rx: 4.8, rz: 4.4, elevation: 6.2 },
  { id: 'southern', x: -2.5, z: 11.5, rx: 6.6, rz: 5.0, elevation: 3.4 },
]

export const WATERFALL_LOCATIONS = {
  upperEast: { x: 7.2, z: -12.5, topY: 11.2, bottomY: 5.2 },
  lowerWest: { x: -19.5, z: 4.8, topY: 6.8, bottomY: 0.4 },
} as const

export interface BridgeSpec {
  id: 'upper' | 'mid' | 'lower'
  x: number
  z: number
  y: number
  rotationY: number
  span: number
  width: number
  archHeight: number
}

export interface PathRoute {
  id: string
  kind: 'path' | 'staircase'
  width: number
  points: Array<[number, number]>
}

export const BRIDGE_CROSSINGS: BridgeSpec[] = [
  { id: 'upper', x: 5.62, z: -3.2, y: 6.75, rotationY: 0.25, span: 6.4, width: 2.0, archHeight: 0.92 },
  { id: 'mid', x: 8.53, z: 4.5, y: 4.92, rotationY: 0.24, span: 7.6, width: 1.95, archHeight: 1.05 },
  { id: 'lower', x: 10.76, z: 13.5, y: 3.08, rotationY: 0.0, span: 8.8, width: 2.05, archHeight: 1.15 },
]

export const PATH_ROUTES: PathRoute[] = [
  // Grand staircase: Summit -> Central Plaza
  {
    id: 'summit_to_central',
    kind: 'staircase',
    width: 2.35,
    points: [
      [-1.0, -11.3],
      [-1.3, -9.2],
      [-1.7, -7.2],
      [-2.0, -5.2],
    ],
  },
  // Western steps: Western Shrine -> Central Plaza
  {
    id: 'western_to_central',
    kind: 'staircase',
    width: 1.95,
    points: [
      [-12.2, -4.4],
      [-10.2, -3.7],
      [-8.1, -2.7],
      [-6.0, -1.6],
    ],
  },
  // Central steps: Central Plaza -> Southern Waterfront Temple
  {
    id: 'central_to_southern',
    kind: 'staircase',
    width: 2.1,
    points: [
      [-2.0, 2.2],
      [-2.15, 4.7],
      [-2.35, 7.2],
    ],
  },
  // Southern waterfront landing steps
  {
    id: 'southern_landing',
    kind: 'staircase',
    width: 2.0,
    points: [
      [-7.0, 14.2],
      [-8.8, 15.6],
      [-10.8, 17.4],
    ],
  },
  // Central Plaza -> Bridge 1 West Abutment
  {
    id: 'central_to_bridge1',
    kind: 'path',
    width: 1.8,
    points: [
      [2.0, -1.5],
      [2.25, -1.95],
      [2.52, -2.41],
    ],
  },
  // Bridge 1 East Abutment -> Eastern Pavilion (staircase)
  {
    id: 'bridge1_to_eastern',
    kind: 'staircase',
    width: 1.85,
    points: [
      [8.72, -3.99],
      [9.7, -4.65],
      [10.75, -5.35],
    ],
  },
  // Southern Plaza -> Bridge 2 West Abutment
  {
    id: 'southern_to_bridge2',
    kind: 'path',
    width: 1.75,
    points: [
      [2.5, 8.7],
      [3.55, 7.05],
      [4.84, 5.4],
    ],
  },
  // Bridge 2 East Abutment -> Eastern Pavilion South Approach
  {
    id: 'bridge2_to_eastern_approach',
    kind: 'path',
    width: 1.75,
    points: [
      [12.22, 3.6],
      [13.6, 1.9],
      [14.7, 0.1],
      [15.35, -1.55],
    ],
  },
  // Southern Plaza -> Bridge 3 West Abutment
  {
    id: 'southern_to_bridge3',
    kind: 'path',
    width: 1.85,
    points: [
      [2.95, 11.75],
      [4.55, 12.75],
      [6.36, 13.5],
    ],
  },
  // Bridge 3 East Abutment -> SE Headland
  {
    id: 'bridge3_to_se_headland',
    kind: 'path',
    width: 1.85,
    points: [
      [15.16, 13.5],
      [16.9, 13.05],
      [18.8, 11.8],
    ],
  },
]

export const PATH_SEGMENTS: PathSegment[] = PATH_ROUTES.flatMap((route) =>
  route.points.slice(0, -1).map((pt, idx) => ({
    ax: pt[0],
    az: pt[1],
    bx: route.points[idx + 1][0],
    bz: route.points[idx + 1][1],
    width: route.width,
    isStaircase: route.kind === 'staircase',
  })),
)

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)

  const a = hash2D(ix, iz)
  const b = hash2D(ix + 1, iz)
  const c = hash2D(ix, iz + 1)
  const d = hash2D(ix + 1, iz + 1)

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

export function fbm(x: number, z: number, octaves = 4): number {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise(x * freq, z * freq) * 2 - 1)
    freq *= 2.05
    amp *= 0.5
  }
  return value
}

// Winding central-east river from upper waterfall basin (z = -12) to south bay (z = 22)
export function getRiverCenterX(z: number): number {
  return 6.8 + Math.sin(z * 0.16) * 2.4 + smoothstep(2, 20, z) * 2.8
}

function ellipseMask(x: number, z: number, cx: number, cz: number, rx: number, rz: number, warp = 0.16): number {
  const dx = (x - cx) / rx
  const dz = (z - cz) / rz
  const dist = Math.sqrt(dx * dx + dz * dz)
  const noise = fbm(x * 0.12, z * 0.12, 3) * warp + fbm(x * 0.34, z * 0.34, 2) * (warp * 0.35)
  return 1 - smoothstep(0.6, 1.03, dist + noise)
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): { dist: number; t: number } {
  const vx = bx - ax
  const vz = bz - az
  const wx = px - ax
  const wz = pz - az
  const lenSq = vx * vx + vz * vz
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0
  return {
    dist: Math.hypot(px - (ax + vx * t), pz - (az + vz * t)),
    t,
  }
}

// Reserved stone path & staircase corridors connecting the 5 platforms
export function getPathFactor(x: number, z: number): number {
  let best = 0
  for (const seg of PATH_SEGMENTS) {
    const { dist } = distToSegment(x, z, seg.ax, seg.az, seg.bx, seg.bz)
    best = Math.max(best, 1 - smoothstep(seg.width * 0.55, seg.width * 1.15, dist))
  }
  return best
}

export function getPlatformBlend(x: number, z: number): { factor: number; elevation: number } {
  let maxFactor = 0
  let targetElevation = 0

  for (const p of TEMPLE_PLATFORMS) {
    const dx = (x - p.x) / p.rx
    const dz = (z - p.z) / p.rz
    const dist = Math.sqrt(dx * dx + dz * dz)
    const factor = 1 - smoothstep(0.72, 1.08, dist)
    if (factor > maxFactor) {
      maxFactor = factor
      targetElevation = p.elevation
    }
  }

  return { factor: maxFactor, elevation: targetElevation }
}

function terraceQuantize(h: number, stepSize: number, sharpness: number): number {
  const scaled = h / stepSize
  const base = Math.floor(scaled)
  const frac = scaled - base
  const smoothFrac = smoothstep(0.5 - sharpness, 0.5 + sharpness, frac)
  return (base + smoothFrac) * stepSize
}

export function getTerrainHeight(x: number, z: number): number {
  // Large connected irregular archipelago footprint
  const mainBody = ellipseMask(x, z, 0, 0, 31, 23, 0.21)
  const northRidge = ellipseMask(x, z, -1, -13, 22, 13, 0.19)
  const westHeadland = ellipseMask(x, z, -19, -3, 12, 11, 0.23)
  const eastHeadland = ellipseMask(x, z, 18, 2, 13, 13, 0.23)
  const southShore = ellipseMask(x, z, 2, 13, 21, 10, 0.23)

  let landMask = Math.max(mainBody, northRidge, westHeadland, eastHeadland, southShore)

  // Carve western waterfall cove into the SW coastline
  const westCoveDist = Math.hypot((x + 21.5) / 8.5, (z - 10.5) / 7.5)
  const westCove = 1 - smoothstep(0.45, 1.05, westCoveDist)
  landMask = Math.max(0, landMask - westCove * 0.88)

  if (landMask <= 0.002) {
    return -2.6
  }

  // Steep rocky coastal cliff rise + terraced inland elevation
  const coastalLift = smoothstep(0.02, 0.36, landMask) * 3.4
  const inlandLift = Math.pow(landMask, 0.85) * 2.4
  let h = -2.4 + coastalLift + inlandLift

  // Broad stepped elevation gradient from south bay up to northern summit
  const northSlope = smoothstep(18, -19, z)
  h += northSlope * 6.5 * smoothstep(0.18, 0.68, landMask)

  // Terraced separation between elevation levels
  if (h > 1.2) {
    const terraced = terraceQuantize(h, 2.35, 0.22)
    h = h * 0.58 + terraced * 0.42
  }

  // Rugged cliff ridges behind northern summit
  const backPeak = Math.exp(-((z + 22.5) ** 2) / 28) * Math.exp(-((x + 2) ** 2) / 240)
  h += backPeak * (5.6 + Math.abs(fbm(x * 0.22, z * 0.22, 3)) * 3.4)

  // Craggy rock relief (stronger on slopes/coastlines, softer on inner plateaus)
  const crag = fbm(x * 0.22, z * 0.22, 4) * 1.1 + Math.abs(fbm(x * 0.48, z * 0.48, 2)) * 0.45
  h += crag * smoothstep(0.0, 0.5, landMask)

  // Blend in the 5 flat elevated temple platforms with crisp edges
  const plat = getPlatformBlend(x, z)
  if (plat.factor > 0.001) {
    h = h * (1 - plat.factor) + plat.elevation * plat.factor
  }

  // Gently grade staircase & path corridors so steps climb smoothly
  const pathFactor = getPathFactor(x, z)
  if (pathFactor > 0.01 && plat.factor < 0.85) {
    const avgNeighbors =
      (getRawPathGuide(x + 1.2, z) +
        getRawPathGuide(x - 1.2, z) +
        getRawPathGuide(x, z + 1.2) +
        getRawPathGuide(x, z - 1.2)) *
      0.25
    h = h * (1 - pathFactor * 0.55) + avgNeighbors * (pathFactor * 0.55)
  }

  // Carve winding central river channel
  if (z > -14.5 && z < 23) {
    const rx = getRiverCenterX(z)
    const dist = Math.abs(x - rx)
    const riverHalfW = 2.1 + smoothstep(-8, 18, z) * 1.4
    const carve = 1 - smoothstep(riverHalfW * 0.45, riverHalfW * 1.35, dist)

    if (carve > 0.01) {
      const upper = 5.0
      const mid = 2.4
      const mouth = -0.6
      let bed: number
      if (z < -9.5) {
        bed = upper
      } else if (z < 3.5) {
        const t = smoothstep(-9.5, -6.5, z)
        bed = upper * (1 - t) + mid * t
      } else {
        const t = smoothstep(3.5, 8.5, z)
        bed = mid * (1 - t) + mouth * t
      }
      h = h * (1 - carve) + Math.min(h, bed) * carve
    }
  }

  return h
}

function getRawPathGuide(x: number, z: number): number {
  const plat = getPlatformBlend(x, z)
  if (plat.factor > 0.5) return plat.elevation
  const northSlope = smoothstep(18, -19, z)
  return 2.2 + northSlope * 7.8
}

export function getSurfaceHeight(x: number, z: number): number {
  return Math.max(0.2, getTerrainHeight(x, z))
}
