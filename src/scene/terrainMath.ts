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
  { id: 'summit', x: -3.5, z: -26.5, rx: 9.0, rz: 7.4, elevation: 13.4 },
  { id: 'western', x: -29.0, z: -4.5, rx: 8.8, rz: 7.2, elevation: 8.6 },
  { id: 'eastern', x: 23.0, z: -5.5, rx: 8.6, rz: 7.0, elevation: 7.6 },
  { id: 'central', x: -6.2, z: -1.0, rx: 9.2, rz: 8.6, elevation: 6.2 },
  { id: 'southern', x: -4.5, z: 22.0, rx: 9.2, rz: 7.2, elevation: 3.4 },
]

export const WATERFALL_LOCATIONS = {
  upperEast: { x: 7.2, z: -12.5, topY: 11.2, bottomY: 5.2 },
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
  { id: 'lower', x: -24.5, z: 11.5, y: 3.15, rotationY: Math.PI * 0.52, span: 10.2, width: 2.1, archHeight: 1.15 },
]

export const PATH_ROUTES: PathRoute[] = [
  // Grand staircase: Summit -> Central Plaza
  {
    id: 'summit_to_central',
    kind: 'staircase',
    width: 2.5,
    points: [
      [-3.5, -19.8],
      [-4.4, -15.8],
      [-5.3, -12.2],
      [-6.2, -9.2],
    ],
  },
  // Secondary scenic path: Summit East Overlook -> Central Plaza (skirting upper waterfall)
  {
    id: 'summit_east_overlook',
    kind: 'path',
    width: 1.85,
    points: [
      [3.5, -22.5],
      [4.5, -16.8],
      [2.8, -11.2],
      [0.8, -6.5],
    ],
  },
  // Western steps: Western Shrine -> Central Plaza
  {
    id: 'western_to_central',
    kind: 'staircase',
    width: 2.1,
    points: [
      [-20.8, -3.8],
      [-18.2, -3.0],
      [-16.2, -2.0],
      [-14.6, -1.2],
    ],
  },
  // Secondary scenic path: Western South Cove Overlook -> Central Plaza
  {
    id: 'western_south_cove_path',
    kind: 'path',
    width: 1.8,
    points: [
      [-24.2, 2.0],
      [-19.5, 4.2],
      [-15.5, 3.6],
      [-12.5, 2.6],
    ],
  },
  // Central steps: Central Plaza -> Southern Waterfront Temple
  {
    id: 'central_to_southern',
    kind: 'staircase',
    width: 2.25,
    points: [
      [-6.2, 7.2],
      [-5.6, 11.2],
      [-4.8, 15.2],
    ],
  },
  // Secondary scenic path: Central East Riverside Promenade -> Southern Temple
  {
    id: 'central_east_promenade',
    kind: 'path',
    width: 1.85,
    points: [
      [1.2, 4.2],
      [3.0, 9.2],
      [2.8, 14.5],
      [1.5, 19.2],
    ],
  },
  // Southern Temple -> Sakura Village waterfront approach
  {
    id: 'southern_landing',
    kind: 'staircase',
    width: 2.1,
    points: [
      [-12.5, 24.5],
      [-15.5, 25.5],
      [-18.5, 26.2],
    ],
  },
  // Central Plaza -> Bridge 1 West Abutment
  {
    id: 'central_to_bridge1',
    kind: 'path',
    width: 1.9,
    points: [
      [1.5, -1.4],
      [2.0, -1.9],
      [2.52, -2.41],
    ],
  },
  // Bridge 1 East Abutment -> Eastern Pavilion (staircase)
  {
    id: 'bridge1_to_eastern',
    kind: 'staircase',
    width: 1.95,
    points: [
      [8.72, -3.99],
      [11.8, -4.6],
      [15.2, -5.2],
    ],
  },
  // Southern Plaza -> Bridge 2 West Abutment
  {
    id: 'southern_to_bridge2',
    kind: 'path',
    width: 1.85,
    points: [
      [1.8, 17.8],
      [3.4, 11.6],
      [4.84, 5.4],
    ],
  },
  // Bridge 2 East Abutment -> Eastern Pavilion South Approach
  {
    id: 'bridge2_to_eastern_approach',
    kind: 'path',
    width: 1.85,
    points: [
      [12.22, 3.6],
      [16.2, 1.8],
      [19.5, -0.5],
      [21.5, -2.0],
    ],
  },
  // Western Shrine -> Bridge 3 North Abutment (across Western Cove)
  {
    id: 'western_to_bridge3',
    kind: 'staircase',
    width: 2.0,
    points: [
      [-26.5, 1.8],
      [-25.6, 4.2],
      [-24.8, 6.4],
    ],
  },
  // Bridge 3 South Abutment -> Sakura Village Plaza
  {
    id: 'bridge3_to_sakura_village',
    kind: 'path',
    width: 2.0,
    points: [
      [-24.2, 16.6],
      [-26.8, 20.5],
      [-29.5, 24.0],
      [-32.0, 26.5],
    ],
  },
  // Southern Landing -> Sakura Village (SW Coastal Trail)
  {
    id: 'southern_to_sakura_village',
    kind: 'path',
    width: 1.9,
    points: [
      [-18.5, 26.2],
      [-23.0, 26.5],
      [-27.5, 26.5],
      [-32.0, 26.5],
    ],
  },
  // Bridge 2 East Abutment -> Adventure Harbor (SE Coastal Trail)
  {
    id: 'bridge2_to_harbor',
    kind: 'path',
    width: 1.9,
    points: [
      [12.22, 3.6],
      [17.5, 8.8],
      [23.5, 14.2],
      [29.0, 18.8],
      [34.0, 22.0],
    ],
  },
  // Eastern Pavilion -> Engineering Garden (E)
  {
    id: 'eastern_to_engineering_garden',
    kind: 'path',
    width: 1.9,
    points: [
      [30.5, -5.0],
      [35.0, -4.0],
      [39.5, -3.2],
      [44.0, -2.5],
    ],
  },
  // Eastern Pavilion -> AI Research Sanctuary (NE)
  {
    id: 'eastern_to_ai_sanctuary',
    kind: 'staircase',
    width: 1.9,
    points: [
      [25.5, -11.5],
      [28.5, -16.8],
      [31.2, -22.2],
      [34.0, -28.0],
    ],
  },
  // Western Shrine -> Hidden Bamboo Trail (NW)
  {
    id: 'western_to_bamboo_trail',
    kind: 'path',
    width: 1.9,
    points: [
      [-36.5, -6.5],
      [-39.2, -10.5],
      [-41.8, -14.5],
      [-44.0, -18.0],
    ],
  },
  // Northern Summit -> Mountain Training Grounds (Wide Open Mountain Pass)
  {
    id: 'summit_to_mountain_grounds',
    kind: 'staircase',
    width: 2.15,
    points: [
      [-3.5, -33.2],
      [-3.2, -36.5],
      [-2.8, -39.8],
      [-2.5, -43.0],
      [-2.5, -46.0],
    ],
  },
  // Perimeter Loop: Hidden Bamboo Trail -> Mountain Training Grounds
  {
    id: 'bamboo_to_mountain_loop',
    kind: 'path',
    width: 1.8,
    points: [
      [-44.0, -18.0],
      [-36.0, -27.5],
      [-24.5, -37.0],
      [-13.0, -43.5],
      [-2.5, -46.0],
    ],
  },
  // Perimeter Loop: Mountain Training Grounds -> AI Research Sanctuary
  {
    id: 'mountain_to_ai_loop',
    kind: 'path',
    width: 1.8,
    points: [
      [-2.5, -46.0],
      [9.5, -43.0],
      [20.5, -37.0],
      [28.5, -32.0],
      [34.0, -28.0],
    ],
  },
  // Perimeter Loop: Engineering Garden -> Adventure Harbor
  {
    id: 'engineering_to_harbor_loop',
    kind: 'staircase',
    width: 1.8,
    points: [
      [44.0, -2.5],
      [39.5, 4.5],
      [36.5, 11.5],
      [35.2, 17.0],
      [34.0, 22.0],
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

function capsuleMask(
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  radius: number,
  warp = 0.15,
): number {
  const { dist } = distToSegment(x, z, ax, az, bx, bz)
  const normDist = dist / radius
  const noise = fbm(x * 0.12, z * 0.12, 3) * warp + fbm(x * 0.34, z * 0.34, 2) * (warp * 0.35)
  return 1 - smoothstep(0.55, 1.02, normDist + noise)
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
    const factor = 1 - smoothstep(0.86, 1.24, dist)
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
  // Spacious central open-world archipelago footprint
  const mainBody = ellipseMask(x, z, -3, 0, 42, 33, 0.19)
  const northRidge = ellipseMask(x, z, -3, -22, 32, 18, 0.18)
  const westHeadland = ellipseMask(x, z, -30, -3, 18, 15, 0.2)
  const eastHeadland = ellipseMask(x, z, 24, 1, 18, 16, 0.2)
  const southShore = ellipseMask(x, z, -2, 22, 28, 14, 0.2)

  // Organic outer-ring peninsulas & ridges for the 6 living-world districts
  const swPeninsula = ellipseMask(x, z, -33, 26, 17, 12, 0.18)
  const seBayHeadland = ellipseMask(x, z, 34, 22, 16, 12, 0.18)
  const eastPeninsula = ellipseMask(x, z, 44, -2, 16, 13, 0.15)
  const neCliffTerrace = ellipseMask(x, z, 34, -28, 15, 12, 0.15)
  const nwRavine = ellipseMask(x, z, -44, -18, 16, 13, 0.17)
  const northHighRidge = ellipseMask(x, z, -2, -46, 24, 13, 0.17)

  // Natural land necks / isthmuses connecting all districts seamlessly
  const swNeck = capsuleMask(x, z, -12, 24, -31, 26, 7.5, 0.12)
  const seNeck = capsuleMask(x, z, 15, 6, 32, 20, 7.8, 0.12)
  const eastNeck = capsuleMask(x, z, 24, -4, 41, -2, 8.2, 0.12)
  const neNeck = capsuleMask(x, z, 23, -8, 32, -26, 7.4, 0.12)
  const neNorthNeck = capsuleMask(x, z, 28, -30, 12, -43, 6.8, 0.12)
  const nwNeck = capsuleMask(x, z, -30, -5, -42, -17, 7.8, 0.12)
  const nwNorthNeck = capsuleMask(x, z, -38, -22, -16, -43, 7.0, 0.12)
  const northNeck = capsuleMask(x, z, -3, -27, -2, -45, 9.5, 0.12)

  let landMask = Math.max(
    mainBody,
    northRidge,
    westHeadland,
    eastHeadland,
    southShore,
    swPeninsula,
    seBayHeadland,
    eastPeninsula,
    neCliffTerrace,
    nwRavine,
    northHighRidge,
    swNeck,
    seNeck,
    eastNeck,
    neNeck,
    neNorthNeck,
    nwNeck,
    nwNorthNeck,
    northNeck,
  )

  // Carve western waterfall cove between Western Shrine & Sakura Village (spanned by Bridge 3)
  const westCoveDist = Math.hypot((x + 23.0) / 8.5, (z - 11.0) / 6.2)
  const westCove = 1 - smoothstep(0.45, 1.05, westCoveDist)
  landMask = Math.max(0, landMask - westCove * 0.92)

  if (landMask <= 0.002) {
    return -2.6
  }

  // Steep rocky coastal cliff rise + terraced inland elevation
  const coastalLift = smoothstep(0.02, 0.36, landMask) * 3.4
  const inlandLift = Math.pow(landMask, 0.85) * 2.4
  let h = -2.4 + coastalLift + inlandLift

  // Broad stepped elevation gradient from south bay up to northern summit
  const northSlope = smoothstep(24, -26, z)
  h += northSlope * 6.8 * smoothstep(0.18, 0.68, landMask)

  // Extra northern ridge lift for the outer Mountain Training Grounds
  const outerNorthLift = smoothstep(-32, -48, z) * 3.6 * smoothstep(0.25, 0.75, northHighRidge)
  h += outerNorthLift

  // Terraced separation between elevation levels
  if (h > 1.2) {
    const terraced = terraceQuantize(h, 2.35, 0.22)
    h = h * 0.58 + terraced * 0.42
  }

  // Flanking alpine crags behind Northern Shrine (leaving center mountain pass open & flat)
  const westCrag = Math.exp(-((z + 34.0) ** 2) / 30) * Math.exp(-((x + 17) ** 2) / 55)
  const eastCrag = Math.exp(-((z + 34.0) ** 2) / 30) * Math.exp(-((x - 13) ** 2) / 55)
  h += (westCrag + eastCrag) * (4.8 + Math.abs(fbm(x * 0.22, z * 0.22, 3)) * 2.6)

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
    h = h * (1 - pathFactor * 0.65) + avgNeighbors * (pathFactor * 0.65)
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
  const northSlope = smoothstep(24, -26, z)
  return 2.4 + northSlope * 8.2
}

export function getSurfaceHeight(x: number, z: number): number {
  return Math.max(0.2, getTerrainHeight(x, z))
}
