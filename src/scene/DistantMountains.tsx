import { useMemo } from 'react'
import * as THREE from 'three'
import { fbm, smoothstep } from './terrainMath.ts'

interface RidgeArcSpec {
  zOffset: number
  width: number
  depth: number
  maxHeight: number
  seed: number
  valleyColor: string
  crestColor: string
  emissive: string
  emissiveIntensity: number
}

function createAlpineRidgeGeometry(spec: RidgeArcSpec): THREE.BufferGeometry {
  const segX = 110
  const segZ = 18
  const geo = new THREE.PlaneGeometry(spec.width, spec.depth, segX, segZ)
  geo.rotateX(-Math.PI / 2)

  const pos = geo.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const cValley = new THREE.Color(spec.valleyColor)
  const cCrest = new THREE.Color(spec.crestColor)
  const temp = new THREE.Color()

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const nx = x / (spec.width * 0.5) // -1..1
    const nz = z / (spec.depth * 0.5) // -1..1

    // Cross-ridge profile: rises smoothly from front & back bases to a central alpine spine
    const spineProfile = Math.exp(-nz * nz * 3.4)
    const edgeFade = 1 - Math.pow(Math.abs(nx), 2.8)

    // Multi-frequency organic alpine ridgeline with natural saddles & valleys
    const macro = Math.sin(nx * 5.2 + spec.seed) * 0.5 + 0.5
    const ridgeNoise = Math.abs(fbm(x * 0.024 + spec.seed, z * 0.03 + spec.seed, 4))
    const spur = Math.max(0, fbm(x * 0.045 - spec.seed, z * 0.045, 3)) * 0.45
    const saddleMask = smoothstep(0.18, 0.85, macro * 0.55 + ridgeNoise * 0.75)

    const h =
      (ridgeNoise * 0.75 + spur + macro * 0.25) *
      spec.maxHeight *
      spineProfile *
      Math.max(0.05, edgeFade) *
      saddleMask

    // Gentle forward curve on flanks to cradle the horizon
    const arcZ = z + Math.pow(Math.abs(nx), 1.8) * 18
    pos.setXYZ(i, x, h - 4.5, arcZ)

    const normH = Math.min(1, h / (spec.maxHeight * 0.85))
    temp.copy(cValley).lerp(cCrest, smoothstep(0.15, 0.92, normH))
    colors[i * 3] = temp.r
    colors[i * 3 + 1] = temp.g
    colors[i * 3 + 2] = temp.b
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

const RIDGE_ARCS: RidgeArcSpec[] = [
  // Layer 0: Mid-distant flanking & rear ridge
  {
    zOffset: -124,
    width: 280,
    depth: 46,
    maxHeight: 34,
    seed: 1.7,
    valleyColor: '#2d2247',
    crestColor: '#69518c',
    emissive: '#281c40',
    emissiveIntensity: 0.2,
  },
  // Layer 1: Twilight purple alpine range
  {
    zOffset: -158,
    width: 335,
    depth: 52,
    maxHeight: 45,
    seed: 4.3,
    valleyColor: '#48376b',
    crestColor: '#9174b3',
    emissive: '#3e2b61',
    emissiveIntensity: 0.25,
  },
  // Layer 2: Lighter misty lavender distant range
  {
    zOffset: -196,
    width: 395,
    depth: 60,
    maxHeight: 58,
    seed: 7.9,
    valleyColor: '#6f5994',
    crestColor: '#c29fcd',
    emissive: '#644a85',
    emissiveIntensity: 0.32,
  },
  // Layer 3: Pale rose-lavender far horizon silhouette
  {
    zOffset: -236,
    width: 450,
    depth: 68,
    maxHeight: 72,
    seed: 11.4,
    valleyColor: '#947bb3',
    crestColor: '#e0badb',
    emissive: '#896ba3',
    emissiveIntensity: 0.38,
  },
]

export function DistantMountains() {
  const geometries = useMemo(() => RIDGE_ARCS.map((arc) => createAlpineRidgeGeometry(arc)), [])

  return (
    <group>
      {RIDGE_ARCS.map((arc, idx) => (
        <mesh key={idx} geometry={geometries[idx]} position={[0, 0, arc.zOffset]} receiveShadow>
          <meshStandardMaterial
            vertexColors
            emissive={arc.emissive}
            emissiveIntensity={arc.emissiveIntensity}
            roughness={0.94}
            metalness={0.03}
          />
        </mesh>
      ))}
    </group>
  )
}
