import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { PATH_POINTS, heightAt, mulberry32 } from './terrainMath'
import { dirtTexture } from './textures'

const SAMPLES = 120

interface PathGeometryData {
  geometry: BufferGeometry
  curve: CatmullRomCurve3
}

function buildPathGeometry(): PathGeometryData {
  const curve = new CatmullRomCurve3(
    PATH_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.35,
  )

  const positions = new Float32Array((SAMPLES + 1) * 2 * 3)
  const uvs = new Float32Array((SAMPLES + 1) * 2 * 2)
  const indices: number[] = []
  const p = new Vector3()
  const tan = new Vector3()
  let distance = 0
  let prevX = 0
  let prevZ = 0

  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES
    curve.getPoint(t, p)
    curve.getTangent(t, tan)
    const len = Math.hypot(tan.x, tan.z) || 1
    const tx = tan.x / len
    const tz = tan.z / len
    const nx = -tz
    const nz = tx
    // Taper the ends a little and wobble the edges organically
    const endTaper = Math.min(1, t / 0.035, (1 - t) / 0.045)
    const halfWidth = (1.18 + 0.14 * Math.sin(t * 23.0) + 0.07 * Math.sin(t * 57.0)) * (0.55 + 0.45 * endTaper)

    if (i > 0) distance += Math.hypot(p.x - prevX, p.z - prevZ)
    prevX = p.x
    prevZ = p.z

    const lx = p.x - nx * halfWidth
    const lz = p.z - nz * halfWidth
    const rx = p.x + nx * halfWidth
    const rz = p.z + nz * halfWidth
    const ly = heightAt(lx, lz) + 0.06
    const ry = heightAt(rx, rz) + 0.06

    const li = i * 2
    const ri = li + 1
    positions[li * 3] = lx
    positions[li * 3 + 1] = ly
    positions[li * 3 + 2] = lz
    positions[ri * 3] = rx
    positions[ri * 3 + 1] = ry
    positions[ri * 3 + 2] = rz

    uvs[li * 2] = 0
    uvs[li * 2 + 1] = distance * 0.34
    uvs[ri * 2] = 1
    uvs[ri * 2 + 1] = distance * 0.34

    if (i < SAMPLES) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, b, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return { geometry, curve }
}

interface StonePlacement {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  ry: number
  color: Color
}

function buildStones(curve: CatmullRomCurve3): StonePlacement[] {
  const rng = mulberry32(613)
  const stones: StonePlacement[] = []
  const p = new Vector3()
  const tan = new Vector3()
  const total = 58
  for (let i = 0; i < total; i++) {
    const t = 0.02 + (i / total) * 0.96 + (rng() - 0.5) * 0.008
    if (t <= 0.01 || t >= 0.99) continue
    curve.getPoint(t, p)
    curve.getTangent(t, tan)
    const len = Math.hypot(tan.x, tan.z) || 1
    const nx = -tan.z / len
    const nz = tan.x / len
    const side = i % 2 === 0 ? -1 : 1
    const offset = 1.32 + rng() * 0.5
    const x = p.x + nx * offset * side
    const z = p.z + nz * offset * side
    const s = 0.55 + rng() * 0.75
    const grey = 0.54 + rng() * 0.16
    stones.push({
      x,
      y: heightAt(x, z) + 0.02,
      z,
      sx: s,
      sy: 0.42 + rng() * 0.35,
      sz: s * (0.7 + rng() * 0.5),
      ry: rng() * Math.PI,
      color: new Color().setHSL(0.09 + rng() * 0.06, 0.1 + rng() * 0.08, grey, SRGBColorSpace),
    })
  }
  return stones
}

const stoneDummy = new Object3D()

export function Path() {
  const { geometry, curve } = useMemo(buildPathGeometry, [])
  const stones = useMemo(() => buildStones(curve), [curve])
  const stoneMeshRef = useRef<InstancedMesh>(null)

  const pathMaterial = useMemo(() => {
    const map = dirtTexture(1, 1)
    return new MeshStandardMaterial({
      map,
      color: '#fff4e2',
      roughness: 1,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  }, [])

  const stoneGeometry = useMemo(() => new CylinderGeometry(0.3, 0.38, 0.32, 7, 1), [])
  const stoneMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#c9c4b8', roughness: 0.95, metalness: 0 }),
    [],
  )

  useLayoutEffect(() => {
    const mesh = stoneMeshRef.current
    if (!mesh) return
    stones.forEach((s, i) => {
      stoneDummy.position.set(s.x, s.y, s.z)
      stoneDummy.rotation.set(0, s.ry, 0)
      stoneDummy.scale.set(s.sx, s.sy, s.sz)
      stoneDummy.updateMatrix()
      mesh.setMatrixAt(i, stoneDummy.matrix)
      mesh.setColorAt(i, s.color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [stones])

  return (
    <group name="path">
      <mesh geometry={geometry} material={pathMaterial} receiveShadow frustumCulled={false} />
      <instancedMesh
        ref={stoneMeshRef}
        args={[stoneGeometry, stoneMaterial, stones.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
    </group>
  )
}
