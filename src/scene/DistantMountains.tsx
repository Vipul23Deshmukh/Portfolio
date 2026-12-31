import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WorldLightingState } from '../config/dayNightConfig.ts'
import { fbm, smoothstep } from './terrainMath.ts'

interface MountainRingSpec {
  innerRadius: number
  outerRadius: number
  maxHeight: number
  seed: number
  angleOffset: number
  valleyColor: string
  crestColor: string
  baseEmissiveIntensity: number
}

function createMountainRingGeometry(spec: MountainRingSpec): THREE.BufferGeometry {
  const segTheta = 160
  const segR = 14
  const vertCount = (segTheta + 1) * (segR + 1)
  const positions = new Float32Array(vertCount * 3)
  const colors = new Float32Array(vertCount * 3)
  const indices: number[] = []

  const cValley = new THREE.Color(spec.valleyColor)
  const cCrest = new THREE.Color(spec.crestColor)
  const temp = new THREE.Color()

  for (let i = 0; i <= segTheta; i++) {
    const theta = (i / segTheta) * Math.PI * 2 + spec.angleOffset
    const cosT = Math.cos(theta)
    const sinT = Math.sin(theta)

    for (let j = 0; j <= segR; j++) {
      const v = j / segR // 0..1 across ring depth
      const nr = (v - 0.5) * 2 // -1..1
      const r = spec.innerRadius + (spec.outerRadius - spec.innerRadius) * v

      // Cross-ring spine: rises smoothly from inner/outer base to alpine crest
      const spineProfile = Math.exp(-nr * nr * 3.1)

      // Seamless periodic noise using unit-circle coordinates
      const nx = cosT * 2.4 + spec.seed
      const nz = sinT * 2.4 + spec.seed
      const macro = Math.sin(theta * 5.0 + spec.seed) * 0.5 + 0.5
      const ridgeNoise = Math.abs(fbm(nx + nr * 0.35, nz + nr * 0.35, 4))
      const spur = Math.max(0, fbm(cosT * 4.6 - spec.seed, sinT * 4.6 + spec.seed, 3)) * 0.48
      const saddleMask = smoothstep(0.14, 0.86, macro * 0.5 + ridgeNoise * 0.78)

      const h =
        (ridgeNoise * 0.76 + spur + macro * 0.24) *
        spec.maxHeight *
        spineProfile *
        saddleMask

      const idx = i * (segR + 1) + j
      positions[idx * 3] = cosT * r
      positions[idx * 3 + 1] = h - 4.5
      positions[idx * 3 + 2] = sinT * r

      const normH = Math.min(1, h / (spec.maxHeight * 0.82))
      temp.copy(cValley).lerp(cCrest, smoothstep(0.12, 0.92, normH))
      colors[idx * 3] = temp.r
      colors[idx * 3 + 1] = temp.g
      colors[idx * 3 + 2] = temp.b
    }
  }

  for (let i = 0; i < segTheta; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * (segR + 1) + j
      const b = (i + 1) * (segR + 1) + j
      const c = a + 1
      const d = b + 1
      indices.push(a, b, c)
      indices.push(c, b, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const MOUNTAIN_RINGS: MountainRingSpec[] = [
  {
    innerRadius: 120,
    outerRadius: 164,
    maxHeight: 33,
    seed: 1.7,
    angleOffset: 0.0,
    valleyColor: '#2d254d',
    crestColor: '#6d5794',
    baseEmissiveIntensity: 0.22,
  },
  {
    innerRadius: 156,
    outerRadius: 206,
    maxHeight: 46,
    seed: 4.3,
    angleOffset: 0.42,
    valleyColor: '#483b73',
    crestColor: '#967bb8',
    baseEmissiveIntensity: 0.28,
  },
  {
    innerRadius: 194,
    outerRadius: 252,
    maxHeight: 62,
    seed: 8.1,
    angleOffset: 0.85,
    valleyColor: '#6f5f9c',
    crestColor: '#c9a6d4',
    baseEmissiveIntensity: 0.34,
  },
]

export function DistantMountains({
  worldStateRef,
}: {
  worldStateRef?: React.RefObject<WorldLightingState>
}) {
  const geometries = useMemo(
    () => MOUNTAIN_RINGS.map((ring) => createMountainRingGeometry(ring)),
    [],
  )
  const matRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([])

  useFrame(() => {
    const ws = worldStateRef?.current
    if (!ws) return
    for (let i = 0; i < MOUNTAIN_RINGS.length; i++) {
      const mat = matRefs.current[i]
      if (!mat) continue
      const depthMix = 0.35 + i * 0.22
      mat.emissive.copy(ws.fogColor).lerp(ws.skyUpper, depthMix)
      mat.emissiveIntensity = MOUNTAIN_RINGS[i].baseEmissiveIntensity * (0.45 + ws.hemiIntensity * 0.55)
    }
  })

  return (
    <group>
      {MOUNTAIN_RINGS.map((ring, idx) => (
        <mesh key={idx} geometry={geometries[idx]}>
          <meshStandardMaterial
            ref={(el) => {
              matRefs.current[idx] = el
            }}
            vertexColors
            emissive="#4a3870"
            emissiveIntensity={ring.baseEmissiveIntensity}
            roughness={0.94}
            metalness={0.03}
          />
        </mesh>
      ))}
    </group>
  )
}
