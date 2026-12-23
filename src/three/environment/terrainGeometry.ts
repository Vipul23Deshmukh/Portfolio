import {
  BufferAttribute,
  BufferGeometry,
  Color,
  SRGBColorSpace,
} from 'three'
import { BUILDING, WORLD } from '@/data/world'
import {
  clamp,
  fbm,
  heightAt,
  pathDistance,
  smoothstep,
  waterSignedDistance,
} from './terrainMath'

export interface TerrainMeshData {
  geometry: BufferGeometry
  vertices: Float32Array
  indices: Uint32Array
}

let cached: TerrainMeshData | null = null

const C = (hex: string): Color => new Color().setStyle(hex, SRGBColorSpace)

const PALETTE = {
  grassDark: C('#33522f'),
  grassMid: C('#527a3b'),
  grassLight: C('#7f9f4c'),
  grassWarm: C('#93a050'),
  rock: C('#807b6d'),
  rockDark: C('#5b584f'),
  sand: C('#b5a67e'),
  mud: C('#746a50'),
  riverbed: C('#546a5c'),
  dirt: C('#b09266'),
  dirtDark: C('#8b7350'),
  cobble: C('#989488'),
  cobbleDark: C('#77746c'),
}

function buildTerrainMesh(): TerrainMeshData {
  const { terrainSize: size, terrainSegments: seg } = WORLD
  const half = size / 2
  const step = size / seg
  const row = seg + 1
  const count = row * row

  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2)
  const indices = new Uint32Array(seg * seg * 6)

  const col = new Color()
  const grass = new Color()
  const rock = new Color()
  const tmp = new Color()

  for (let iz = 0; iz < row; iz++) {
    for (let ix = 0; ix < row; ix++) {
      const i = iz * row + ix
      const x = -half + ix * step
      const z = -half + iz * step
      const y = heightAt(x, z)

      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      uvs[i * 2] = ix / seg
      uvs[i * 2 + 1] = iz / seg

      // --- slope from the analytic height field ---
      const e = 0.85
      const dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e)
      const dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)
      const ny = 1 / Math.sqrt(dx * dx + 1 + dz * dz)
      const slope = 1 - ny

      const n1 = fbm(x * 0.075 + 1.3, z * 0.075 - 2.1, 2, 77)
      const patch = fbm(x * 0.028 - 5.0, z * 0.028 + 9.0, 2, 91)

      // Grass base — patchy meadow tones
      grass.copy(PALETTE.grassDark).lerp(PALETTE.grassMid, smoothstep(0.22, 0.62, patch))
      tmp.copy(PALETTE.grassLight).lerp(PALETTE.grassWarm, smoothstep(0.55, 0.85, n1))
      grass.lerp(tmp, clamp((n1 - 0.35) * 1.5, 0, 1) * 0.75)
      grass.offsetHSL(0, 0, (n1 - 0.5) * 0.045)

      // Rock on steep slopes
      const rockT = smoothstep(0.26, 0.58, slope + (n1 - 0.5) * 0.14)
      rock.copy(PALETTE.rockDark).lerp(PALETTE.rock, clamp(n1 * 1.2 - 0.1, 0, 1))
      grass.lerp(rock, rockT * 0.92)

      let c = grass

      // River / pool shoreline
      const wd = waterSignedDistance(x, z)
      if (wd < 2.6) {
        const shoreT = 1 - smoothstep(0.15, 2.6, wd + (n1 - 0.5) * 0.5)
        c = col.copy(c).lerp(PALETTE.sand, shoreT * 0.62)
        if (wd < 0.9) {
          const wetT = 1 - smoothstep(-0.4, 0.9, wd)
          c.lerp(PALETTE.mud, wetT * 0.7)
          if (wd < -0.2) c.lerp(PALETTE.riverbed, (1 - smoothstep(-1.8, -0.2, wd)) * 0.9)
        }
      }

      // Walking path
      const pd = pathDistance(x, z) + (n1 - 0.5) * 0.55
      if (pd < 2.1) {
        const pathT = 1 - smoothstep(0.75, 2.1, pd)
        tmp.copy(PALETTE.dirt).lerp(PALETTE.dirtDark, n1)
        c = col.copy(c).lerp(tmp, pathT * 0.88)
      }

      // Stone plaza around the Wayfarer's Rest
      const bd = Math.hypot(x - BUILDING.x, z - BUILDING.z)
      if (bd < 7.6) {
        const plazaT = 1 - smoothstep(5.2, 7.6, bd + (n1 - 0.5) * 0.7)
        tmp.copy(PALETTE.cobbleDark).lerp(PALETTE.cobble, smoothstep(0.25, 0.75, fbm(x * 0.45, z * 0.45, 2, 55)))
        c = col.copy(c).lerp(tmp, plazaT * 0.94)
      }

      // Subtle height tinting: cool shaded hollows, warm ridges
      const shade = clamp((y + 3) / 9, 0, 1)
      c.offsetHSL(0, 0, (shade - 0.5) * 0.03)

      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
  }

  let k = 0
  for (let iz = 0; iz < seg; iz++) {
    for (let ix = 0; ix < seg; ix++) {
      const a = iz * row + ix
      const b = a + 1
      const c = a + row
      const d = c + 1
      // Up-facing winding
      indices[k++] = a
      indices[k++] = c
      indices[k++] = b
      indices[k++] = b
      indices[k++] = c
      indices[k++] = d
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.computeBoundingBox()

  return { geometry, vertices: positions, indices }
}

/** Cached terrain mesh shared by the visual mesh and the Rapier trimesh collider. */
export function getTerrainMesh(): TerrainMeshData {
  if (!cached) cached = buildTerrainMesh()
  return cached
}

/** Downsampled collision mesh (still exact at vertices) for faster trimesh build. */
export function getTerrainColliderMesh(): { vertices: Float32Array; indices: Uint32Array } {
  // Phase 01 uses the visual mesh directly for exact foot placement.
  const { vertices, indices } = getTerrainMesh()
  return { vertices, indices }
}
