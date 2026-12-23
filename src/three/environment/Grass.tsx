import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  type IUniform,
} from 'three'
import { BUILDING } from '@/data/world'
import {
  fbm,
  heightAt,
  mulberry32,
  pathDistance,
  slopeAt,
  waterSignedDistance,
} from './terrainMath'

const GRASS_COUNT = 5200
const TAU = Math.PI * 2

/** A small tuft of 4 curved, tapered blades. */
function buildTuftGeometry(): BufferGeometry {
  const rng = mulberry32(4242)
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  let vertex = 0

  for (let b = 0; b < 4; b++) {
    const faceAngle = (b / 4) * Math.PI + (rng() - 0.5) * 0.6
    const dirX = Math.cos(faceAngle)
    const dirZ = Math.sin(faceAngle)
    const sideX = -dirZ
    const sideZ = dirX
    const baseX = (rng() - 0.5) * 0.2
    const baseZ = (rng() - 0.5) * 0.2
    const height = 0.4 + rng() * 0.24
    const bend = 0.08 + rng() * 0.12

    const rows: Array<{ y: number; shift: number; width: number; shade: number }> = [
      { y: 0, shift: 0, width: 0.062, shade: 0.46 },
      { y: height * 0.56, shift: bend * 0.35, width: 0.04, shade: 0.8 },
      { y: height, shift: bend, width: 0.01, shade: 1.05 },
    ]

    for (const row of rows) {
      for (const side of [-1, 1]) {
        positions.push(baseX + dirX * row.shift + sideX * row.width * 0.5 * side, row.y, baseZ + dirZ * row.shift + sideZ * row.width * 0.5 * side)
        colors.push(row.shade * 1.0, row.shade * 1.02, row.shade * 0.86)
      }
    }

    // two quads per blade
    indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2)
    indices.push(vertex + 2, vertex + 3, vertex + 4, vertex + 3, vertex + 5, vertex + 4)
    vertex += 6
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function makeGrassMaterial(time: IUniform<number>): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    side: DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float gPhase = instanceMatrix[3][0] * 0.42 + instanceMatrix[3][2] * 0.31;
        float gSway = sin(uTime * 1.7 + gPhase) * 0.11 + sin(uTime * 3.4 + gPhase * 1.8) * 0.035;
        float gMask = smoothstep(0.04, 0.58, position.y);
        transformed.x += gSway * gMask;
        transformed.z += gSway * 0.45 * gMask;
      #endif
      `,
    )
  }
  material.customProgramCacheKey = () => 'grass-wind-v1'
  return material
}

const dummy = new Object3D()
const tint = new Color()

export function Grass() {
  const meshRef = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildTuftGeometry, [])
  const time = useMemo<IUniform<number>>(() => ({ value: 0 }), [])
  const material = useMemo(() => makeGrassMaterial(time), [time])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const rng = mulberry32(5150)
    let placed = 0
    let attempts = 0

    while (placed < GRASS_COUNT && attempts < 42000) {
      attempts++
      const angle = rng() * TAU
      const r = Math.sqrt(rng()) * 65
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      if (waterSignedDistance(x, z) < 3.1) continue
      if (pathDistance(x, z) < 1.65) continue
      if (Math.hypot(x - BUILDING.x, z - BUILDING.z) < 6.4) continue
      if (slopeAt(x, z) > 0.55) continue

      const density = fbm(x * 0.09 + 3, z * 0.09 - 6, 2, 101)
      if (rng() > 0.35 + density) continue

      const y = heightAt(x, z)
      dummy.position.set(x, y - 0.02, z)
      dummy.rotation.set(0, rng() * TAU, 0)
      const s = 0.72 + rng() * 0.78
      dummy.scale.set(s, s * (0.86 + rng() * 0.38), s)
      dummy.updateMatrix()
      mesh.setMatrixAt(placed, dummy.matrix)

      const hue = 0.235 + rng() * 0.075
      const sat = 0.46 + rng() * 0.2
      const light = 0.33 + rng() * 0.17
      tint.setHSL(hue, sat, light, SRGBColorSpace)
      mesh.setColorAt(placed, tint)
      placed++
    }

    mesh.count = placed
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])

  useFrame((state) => {
    time.value = state.clock.elapsedTime
  })

  return (
    <instancedMesh
      ref={meshRef}
      name="grass"
      args={[geometry, material, GRASS_COUNT]}
      frustumCulled={false}
      receiveShadow
    />
  )
}
