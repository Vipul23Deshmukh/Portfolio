import { useMemo } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three'
import { clamp, lerp, smoothstep } from './terrainMath'

interface RidgeLayer {
  radius: number
  depth: number
  height: number
  seed: number
  low: string
  high: string
  snowLine: number | null
  segments: number
  yBase: number
}

const LAYERS: RidgeLayer[] = [
  {
    radius: 116,
    depth: 36,
    height: 52,
    seed: 1.3,
    low: '#3f6076',
    high: '#6b8ea4',
    snowLine: null,
    segments: 128,
    yBase: -10,
  },
  {
    radius: 146,
    depth: 46,
    height: 78,
    seed: 4.7,
    low: '#5c7f99',
    high: '#8fb0c4',
    snowLine: 0.74,
    segments: 128,
    yBase: -10,
  },
  {
    radius: 180,
    depth: 56,
    height: 106,
    seed: 8.1,
    low: '#7f9fba',
    high: '#b6cede',
    snowLine: 0.68,
    segments: 128,
    yBase: -10,
  },
]

const PEAK_ROWS = [0, 0.42, 0.78, 1] as const

/** Periodic ridgeline height (0.16 .. 1) around the horizon. */
function ridgeProfile(theta: number, seed: number): number {
  const s = (f: number, p: number) => Math.sin(theta * f + p + seed * (0.7 + f * 0.11))
  let h =
    0.5 +
    0.21 * s(3, 0.4) +
    0.16 * s(5, 1.7) +
    0.11 * s(8, 0.2) +
    0.075 * s(13, 2.5) +
    0.05 * s(21, 4.2) +
    0.028 * s(34, 1.1)
  h = clamp(h, 0.14, 1)
  // Slightly sharpen the summits
  return Math.pow(h, 1.22)
}

function radialProfile(t: number): number {
  // 0 = inner foot, 0.42 = shoulder, 0.78 = peak, 1 = outer foot
  if (t <= 0.42) return lerp(0, 0.5, smoothstep(0, 0.42, t))
  if (t <= 0.78) return lerp(0.5, 1, smoothstep(0, 1, (t - 0.42) / 0.36))
  return lerp(1, 0.15, smoothstep(0, 1, (t - 0.78) / 0.22))
}

function buildRidge(layer: RidgeLayer): { geometry: BufferGeometry; material: MeshStandardMaterial } {
  const { radius, depth, height, seed, segments, yBase } = layer
  const rows = PEAK_ROWS.length
  const vertexCount = segments * rows
  const positions = new Float32Array(vertexCount * 3)
  const colors = new Float32Array(vertexCount * 3)

  const low = new Color().setStyle(layer.low, SRGBColorSpace)
  const high = new Color().setStyle(layer.high, SRGBColorSpace)
  const snow = new Color().setStyle('#eef5fb', SRGBColorSpace)
  const tmp = new Color()

  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2
    const peak = ridgeProfile(theta, seed)
    // Secondary variation for spurs / gullies
    const spur = Math.sin(theta * 17 + seed * 2.1) * 0.5 + Math.sin(theta * 29 + seed) * 0.5
    for (let j = 0; j < rows; j++) {
      const t = PEAK_ROWS[j]
      const idx = i * rows + j
      // row radius: inner foot → shoulder → peak → outer foot
      const rowT = t
      const r = radius - depth * 0.58 + depth * 1.18 * rowT
      const hNorm = radialProfile(rowT)
      const profile = 1 + spur * 0.045 * (rowT > 0.3 && rowT < 0.9 ? 1 : 0.3)
      const y = yBase + height * peak * hNorm * profile
      // Slight angular offset at the peak to break perfectly radial ridges
      const ang = theta + Math.sin(theta * 6 + seed) * 0.015 * (rowT > 0.5 ? 1 : 0)
      positions[idx * 3] = Math.cos(ang) * r
      positions[idx * 3 + 1] = y
      positions[idx * 3 + 2] = Math.sin(ang) * r

      const heightFrac = clamp((y - yBase) / height, 0, 1)
      tmp.copy(low).lerp(high, smoothstep(0.05, 0.72, heightFrac))

      // Rock streak variation
      const streak = 0.94 + 0.06 * Math.sin(theta * 41 + seed * 3.3 + rowT * 6)
      tmp.multiplyScalar(streak)

      if (layer.snowLine !== null && heightFrac > 0) {
        const snowAmt = smoothstep(layer.snowLine - 0.06, layer.snowLine + 0.09, heightFrac + (spur * 0.02))
        tmp.lerp(snow, snowAmt * 0.9)
      }

      colors[idx * 3] = tmp.r
      colors[idx * 3 + 1] = tmp.g
      colors[idx * 3 + 2] = tmp.b
    }
  }

  const indices: number[] = []
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j
      const b = next * rows + j
      const c = i * rows + j + 1
      const d = next * rows + j + 1
      indices.push(a, b, c, b, d, c)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    side: DoubleSide,
    fog: true,
  })

  return { geometry, material }
}

/** Three concentric ranges receding into atmospheric haze. */
export function DistantMountains() {
  const ridges = useMemo(() => LAYERS.map(buildRidge), [])

  return (
    <group name="distant-mountains">
      {ridges.map(({ geometry, material }, i) => (
        <mesh key={i} geometry={geometry} material={material} frustumCulled={false} receiveShadow={false} />
      ))}
    </group>
  )
}
