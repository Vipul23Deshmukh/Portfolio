import { Color, SRGBColorSpace } from 'three'
import { BUILDING, WORLD } from '@/data/world'
import { PORTFOLIO_DESTINATIONS } from '@/data/destinations'
import {
  fbm,
  heightAt,
  mulberry32,
  pathDistance,
  riverCenterX,
  slopeAt,
  waterSignedDistance,
} from './terrainMath'

/* ------------------------------------------------------------------ */
/* Trees                                                               */
/* ------------------------------------------------------------------ */

export type TreeKind = 'broadleaf' | 'pine'

export interface TreePlacement {
  x: number
  y: number
  z: number
  scale: number
  rotationY: number
  kind: TreeKind
  color: Color
}

const TAU = Math.PI * 2

type TreeDraft = Omit<TreePlacement, 'y' | 'color'> & { hue: number; sat: number; light: number }

const CURATED_TREES: ReadonlyArray<readonly [number, number, number]> = [
  [-2.2, 21.5, 1.5],
  [13.5, 15.5, 1.3],
  [3.4, 7.4, 1.35],
  [1.2, 2.2, 1.22],
  [-10.0, -33.5, 1.48],
  [8.5, 34.5, 1.28],
  [15.0, 27.0, 1.18],
  [-12.5, 6.5, 1.25],
]

function isTreeSpotFree(x: number, z: number, minDist: number, trees: TreeDraft[]): boolean {
  for (const t of trees) {
    const dx = t.x - x
    const dz = t.z - z
    if (dx * dx + dz * dz < minDist * minDist) return false
  }
  return true
}

function destinationClearance(x: number, z: number): number {
  let min = Infinity
  for (const d of PORTFOLIO_DESTINATIONS) {
    const dist = Math.hypot(x - d.x, z - d.z) - d.radius
    if (dist < min) min = dist
  }
  // Keep the original landmark courtyard readable too.
  const building = Math.hypot(x - BUILDING.x, z - BUILDING.z) - 10
  return Math.min(min, building)
}

function makeColor(h: number, s: number, l: number): Color {
  return new Color().setHSL(h, s, l, SRGBColorSpace)
}

function buildTrees(): TreePlacement[] {
  const rng = mulberry32(202601)
  const drafts: TreeDraft[] = []

  const pushTree = (x: number, z: number, scale: number, kind: TreeKind, hueBase: number) => {
    const hue = kind === 'broadleaf' ? hueBase + (rng() - 0.5) * 0.07 : 0.39 + (rng() - 0.5) * 0.06
    const sat = kind === 'broadleaf' ? 0.44 + rng() * 0.2 : 0.38 + rng() * 0.16
    const light = kind === 'broadleaf' ? 0.3 + rng() * 0.14 : 0.2 + rng() * 0.12
    drafts.push({ x, z, scale, rotationY: rng() * TAU, kind, hue, sat, light })
  }

  // Curated feature trees near the main route
  for (const [x, z, scale] of CURATED_TREES) {
    if (waterSignedDistance(x, z) < 5 || pathDistance(x, z) < 2.4) continue
    if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 12) continue
    if (destinationClearance(x, z) < 2.4) continue
    pushTree(x, z, scale, 'broadleaf', 0.29)
  }

  // Forest patches across the valley
  const target = 168
  let attempts = 0
  while (drafts.length < target && attempts < 14000) {
    attempts++
    const angle = rng() * TAU
    const r = 9 + Math.sqrt(rng()) * 64
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r

    const mask = fbm(x * 0.032 + 7, z * 0.032 - 3, 3, 41)
    let prob = (mask - 0.34) * 2.1
    if (r > 56) prob += 0.35 // denser rim vegetation
    if (rng() > Math.max(0.05, Math.min(0.95, prob))) continue

    if (waterSignedDistance(x, z) < 6.8) continue
    if (pathDistance(x, z) < 3.6) continue
    if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 15) continue
    if (Math.hypot(x - WORLD.spawn.x, z - WORLD.spawn.z) < 10) continue
    if (destinationClearance(x, z) < 2.2) continue
    if (slopeAt(x, z) > 0.52) continue
    if (!isTreeSpotFree(x, z, 2.7, drafts)) continue

    const h = heightAt(x, z)
    const wantPine = h > 3.2 || z < -22
    const kind: TreeKind = rng() < (wantPine ? 0.62 : 0.22) ? 'pine' : 'broadleaf'
    const scale = kind === 'pine' ? 0.9 + rng() * 0.6 : 0.86 + rng() * 0.62
    pushTree(x, z, scale, kind, 0.285)
  }

  // A dense tree belt just beyond the playable radius frames the valley
  let belt = 0
  attempts = 0
  while (belt < 46 && attempts < 4000) {
    attempts++
    const angle = rng() * TAU
    const r = 64 + rng() * 11
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (waterSignedDistance(x, z) < 4.5) continue
    if (destinationClearance(x, z) < 1.5) continue
    if (!isTreeSpotFree(x, z, 2.2, drafts)) continue
    const kind: TreeKind = rng() < 0.55 ? 'pine' : 'broadleaf'
    pushTree(x, z, kind === 'pine' ? 1.15 + rng() * 0.6 : 1.15 + rng() * 0.55, kind, 0.3)
    belt++
  }

  // Light framing trees behind each destination so future landmarks read clearly.
  for (const dest of PORTFOLIO_DESTINATIONS) {
    const count = 5
    for (let i = 0; i < count; i++) {
      const a = dest.rotationY + Math.PI + (i - (count - 1) / 2) * 0.34
      const r = dest.radius + 3.2 + (i % 2) * 0.9
      const x = dest.x + Math.cos(a) * r
      const z = dest.z + Math.sin(a) * r
      if (waterSignedDistance(x, z) < 5.5 || pathDistance(x, z) < 2.6) continue
      if (slopeAt(x, z) > 0.55 || !isTreeSpotFree(x, z, 2.2, drafts)) continue
      pushTree(x, z, 0.95 + (i % 2) * 0.16, i % 2 === 0 ? 'broadleaf' : 'pine', 0.3)
    }
  }

  return drafts.map((d) => ({
    x: d.x,
    y: heightAt(d.x, d.z),
    z: d.z,
    scale: d.scale,
    rotationY: d.rotationY,
    kind: d.kind,
    color: makeColor(d.hue, d.sat, d.light),
  }))
}

/* ------------------------------------------------------------------ */
/* Rocks                                                               */
/* ------------------------------------------------------------------ */

export interface RockPlacement {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  rx: number
  ry: number
  rz: number
  color: Color
}

function buildRocks(): RockPlacement[] {
  const rng = mulberry32(7741)
  const rocks: RockPlacement[] = []

  const addRock = (x: number, z: number, size: number, inWater = false) => {
    const sy = size * (0.55 + rng() * 0.45)
    const y = inWater
      ? WORLD.waterLevel - sy * 0.25 + rng() * 0.35
      : heightAt(x, z) + sy * 0.28
    const grey = 0.42 + rng() * 0.16
    const warm = rng() * 0.06
    rocks.push({
      x,
      y,
      z,
      sx: size * (0.85 + rng() * 0.35),
      sy,
      sz: size * (0.8 + rng() * 0.35),
      rx: (rng() - 0.5) * 0.5,
      ry: rng() * TAU,
      rz: (rng() - 0.5) * 0.5,
      color: new Color(grey + warm, grey + warm * 0.5, grey - 0.04 + rng() * 0.04),
    })
  }

  // Scattered boulders on land
  let attempts = 0
  while (rocks.length < 46 && attempts < 3000) {
    attempts++
    const angle = rng() * TAU
    const r = 8 + Math.sqrt(rng()) * 58
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (waterSignedDistance(x, z) < 2.4) continue
    if (pathDistance(x, z) < 2.3) continue
    if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 8.8) continue
    if (Math.hypot(x - WORLD.spawn.x, z - WORLD.spawn.z) < 4.5) continue
    if (slopeAt(x, z) > 0.6) continue
    const size = rng() < 0.2 ? 1.1 + rng() * 0.8 : 0.3 + rng() * 0.65
    addRock(x, z, size)
  }

  // Riverbank stones
  attempts = 0
  let bankRocks = 0
  while (bankRocks < 16 && attempts < 600) {
    attempts++
    const z = -40 + rng() * 118
    if (z > 84) continue
    const side = rng() < 0.5 ? -1 : 1
    const x = riverCenterX(z) + side * (3.6 + rng() * 5.5)
    const d = waterSignedDistance(x, z)
    if (d < -0.4 || d > 3.2) continue
    if (pathDistance(x, z) < 2.2) continue
    if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 9) continue
    addRock(x, z, 0.35 + rng() * 0.55, d < 0.5)
    bankRocks++
  }

  return rocks
}

/* ------------------------------------------------------------------ */
/* Flower clusters                                                     */
/* ------------------------------------------------------------------ */

export interface FlowerPlacement {
  x: number
  y: number
  z: number
  scale: number
  rotationY: number
  color: Color
}

const FLOWER_COLORS = ['#fff6e4', '#ffb4c8', '#ffe07a', '#c7b6ff', '#9fd8ff', '#ff9d8a']

function buildFlowers(): FlowerPlacement[] {
  const rng = mulberry32(99117)
  const flowers: FlowerPlacement[] = []

  const addCluster = (cx: number, cz: number, count: number) => {
    const baseColor = FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)]
    for (let i = 0; i < count; i++) {
      const a = rng() * TAU
      const r = Math.sqrt(rng()) * 1.9
      const x = cx + Math.cos(a) * r
      const z = cz + Math.sin(a) * r
      if (waterSignedDistance(x, z) < 3.6) continue
      if (pathDistance(x, z) < 1.9) continue
      if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 8) continue
      if (slopeAt(x, z) > 0.45) continue
      const c = new Color().setStyle(rng() < 0.72 ? baseColor : FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)], SRGBColorSpace)
      flowers.push({
        x,
        y: heightAt(x, z),
        z,
        scale: 0.7 + rng() * 0.8,
        rotationY: rng() * TAU,
        color: c,
      })
    }
  }

  // Guaranteed clusters near the spawn and route
  const fixed: ReadonlyArray<readonly [number, number, number]> = [
    [12.2, 28.4, 12],
    [7.4, 24.2, 10],
    [3.2, 19.6, 9],
    [-1.8, 12.6, 9],
    [-5.8, 6.4, 8],
    [-2.2, -0.4, 9],
    [-9.4, -5.2, 8],
    [9.2, 22.8, 8],
  ]
  for (const [x, z, n] of fixed) addCluster(x, z, n)

  let clusters = 0
  let attempts = 0
  while (clusters < 26 && attempts < 1200) {
    attempts++
    const angle = rng() * TAU
    const r = 8 + Math.sqrt(rng()) * 54
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (waterSignedDistance(x, z) < 5) continue
    if (pathDistance(x, z) < 3) continue
    if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 10) continue
    if (slopeAt(x, z) > 0.42) continue
    if (fbm(x * 0.09, z * 0.09, 2, 13) < 0.42) continue
    addCluster(x, z, 6 + Math.floor(rng() * 6))
    clusters++
  }

  return flowers
}

/* ------------------------------------------------------------------ */
/* Cached accessors                                                    */
/* ------------------------------------------------------------------ */

let treeCache: TreePlacement[] | null = null
let rockCache: RockPlacement[] | null = null
let flowerCache: FlowerPlacement[] | null = null

export function getTreeLayout(): TreePlacement[] {
  if (!treeCache) treeCache = buildTrees()
  return treeCache
}

export function getRockLayout(): RockPlacement[] {
  if (!rockCache) rockCache = buildRocks()
  return rockCache
}

export function getFlowerLayout(): FlowerPlacement[] {
  if (!flowerCache) flowerCache = buildFlowers()
  return flowerCache
}





