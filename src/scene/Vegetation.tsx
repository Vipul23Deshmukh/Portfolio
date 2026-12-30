import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  BRIDGE_CROSSINGS,
  getPathFactor,
  getRiverCenterX,
  getTerrainHeight,
  PATH_ROUTES,
  TEMPLE_PLATFORMS,
  WATERFALL_LOCATIONS,
} from './terrainMath.ts'

interface TreePlacement {
  x: number
  y: number
  z: number
  scale: number
  rotY: number
  colorIndex: number
}

interface ModelPlacement {
  x: number
  y: number
  z: number
  scale: number
  rotY: number
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function createFoliageTexture(kind: 'sakura' | 'maple' | 'bamboo'): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, size, size)

  const count = kind === 'bamboo' ? 55 : 75
  for (let i = 0; i < count; i++) {
    const angle = seededRandom(i * 7 + 1) * Math.PI * 2
    const dist = Math.pow(seededRandom(i * 7 + 2), 0.72) * (size * 0.36)
    const cx = size * 0.5 + Math.cos(angle) * dist
    const cy = size * 0.5 + Math.sin(angle) * dist
    const r = (kind === 'bamboo' ? 12 : 15) + seededRandom(i * 7 + 3) * 16
    const shade = 218 + Math.floor(seededRandom(i * 7 + 4) * 37)

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(seededRandom(i * 7 + 5) * Math.PI * 2)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`

    if (kind === 'sakura') {
      // Soft 5-petal blossom cluster
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(Math.cos(pa) * r * 0.34, Math.sin(pa) * r * 0.34, r * 0.44, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (kind === 'maple') {
      // Star-lobed Japanese maple leaf cluster
      ctx.beginPath()
      for (let p = 0; p < 10; p++) {
        const pa = (p / 10) * Math.PI * 2
        const rad = p % 2 === 0 ? r * 0.92 : r * 0.38
        const px = Math.cos(pa) * rad
        const py = Math.sin(pa) * rad
        if (p === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
    } else {
      // Narrow pointed bamboo leaves
      for (let b = -1; b <= 1; b++) {
        ctx.save()
        ctx.rotate(b * 0.42)
        ctx.beginPath()
        ctx.ellipse(r * 0.4, 0, r * 0.72, r * 0.16, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    ctx.restore()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createFoliageClusterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3]

  for (const angle of angles) {
    const plane = new THREE.PlaneGeometry(1.9, 1.5, 2, 2)
    // Gentle dome curvature so cards never look flat
    const pos = plane.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      pos.setZ(i, -(x * x * 0.14 + y * y * 0.12))
    }
    plane.rotateY(angle)
    plane.computeVertexNormals()
    parts.push(plane)
  }

  const cap = new THREE.PlaneGeometry(1.7, 1.7, 2, 2)
  cap.rotateX(-Math.PI / 2)
  cap.translate(0, 0.25, 0)
  cap.computeVertexNormals()
  parts.push(cap)

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  return merged
}

function createCurvedTrunkGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.65, 0.04),
    new THREE.Vector3(-0.06, 1.35, -0.05),
    new THREE.Vector3(0.04, 2.05, 0.02),
  ])
  const geo = new THREE.TubeGeometry(curve, 10, 0.13, 6, false)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const t = Math.max(0, Math.min(1, y / 2.05))
    // Root flare at base, natural taper toward crown
    const taper = 1.45 * (1 - t * 0.58)
    const cx = t < 0.5 ? 0.08 * (t * 2) : -0.06 * ((t - 0.5) * 2)
    pos.setX(i, cx + (pos.getX(i) - cx) * taper)
    pos.setZ(i, pos.getZ(i) * taper)
  }
  geo.computeVertexNormals()
  return geo
}

function createCurvedBranchGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.35, 0.28, 0.05),
    new THREE.Vector3(0.78, 0.45, -0.04),
  ])
  const geo = new THREE.TubeGeometry(curve, 7, 0.055, 5, false)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const t = Math.max(0, Math.min(1, x / 0.78))
    const taper = 1.15 - t * 0.65
    pos.setY(i, pos.getY(i) * (0.85 + 0.15 * taper))
    pos.setZ(i, pos.getZ(i) * taper)
  }
  geo.computeVertexNormals()
  return geo
}

function createGrassTuftGeometry(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = []
  for (let i = 0; i < 3; i++) {
    const b = new THREE.ConeGeometry(0.08, 0.46, 3)
    b.translate(0, 0.23, 0)
    b.rotateZ((i - 1) * 0.24)
    b.rotateY((i * Math.PI * 2) / 3)
    blades.push(b)
  }
  const merged = mergeGeometries(blades, false)
  blades.forEach((b) => b.dispose())
  return merged
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax
  const vz = bz - az
  const lenSq = vx * vx + vz * vz
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq)) : 0
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t))
}

function minDistToPaths(x: number, z: number): number {
  let minD = Infinity
  for (const route of PATH_ROUTES) {
    for (let i = 0; i < route.points.length - 1; i++) {
      const [ax, az] = route.points[i]
      const [bx, bz] = route.points[i + 1]
      const d = distToSegment(x, z, ax, az, bx, bz) - route.width * 0.5
      if (d < minD) minD = d
    }
  }
  return minD
}

const EXPANSION_CLEARINGS: Array<[number, number, number]> = [
  [-32.0, 26.5, 5.4], // Sakura Village square
  [-36.2, 23.5, 3.6], // Sakura Village cottage 1
  [-34.5, 30.3, 3.4], // Sakura Village cottage 2
  [-28.2, 23.9, 3.0], // Sakura Village tea stall
  [30.2, 24.4, 3.0], // Harbor beacon
  [34.4, 28.0, 3.8], // Harbor landing
  [44.0, -2.5, 4.8], // Engineering Zen garden
  [47.4, 0.1, 2.8], // Engineering waterwheel
  [34.0, -28.0, 5.8], // AI Research Sanctuary
  [-45.8, -19.4, 3.4], // Hidden Bamboo shrine
  [-2.5, -47.2, 6.0], // Mountain Training dojo
  [-2.5, -51.4, 3.4], // Mountain lookout
]

function isInsideAnyPlatform(x: number, z: number, marginScale = 1.04): boolean {
  for (const p of TEMPLE_PLATFORMS) {
    const dx = (x - p.x) / (p.rx * marginScale)
    const dz = (z - p.z) / (p.rz * marginScale)
    if (dx * dx + dz * dz < 1.0) return true
  }
  for (const [cx, cz, rad] of EXPANSION_CLEARINGS) {
    if (Math.hypot(x - cx, z - cz) < rad * marginScale) return true
  }
  return false
}

function isNearBridgeOrWaterfall(x: number, z: number, bridgePad = 4.2): boolean {
  for (const b of BRIDGE_CROSSINGS) {
    if (Math.hypot(x - b.x, z - b.z) < b.span * 0.5 + bridgePad * 0.55) return true
  }
  const upper = WATERFALL_LOCATIONS.upperEast
  if (Math.hypot(x - upper.x, z - upper.z) < 2.8) return true
  return false
}

function isBlockingLandmarkView(x: number, z: number): boolean {
  for (const p of TEMPLE_PLATFORMS) {
    const dx = Math.abs(x - p.x)
    const dz = z - p.z
    if (dx < p.rx * 0.72 && dz > 0 && dz < p.rz + 3.8) {
      return true
    }
  }
  return false
}

function isClearForTree(x: number, z: number): boolean {
  const y = getTerrainHeight(x, z)
  if (y < 1.15 || y > 14.8) return false
  if (z > -13.5 && z < 23 && Math.abs(x - getRiverCenterX(z)) < 3.8) return false
  if (isInsideAnyPlatform(x, z, 1.24)) return false
  if (isBlockingLandmarkView(x, z)) return false
  if (minDistToPaths(x, z) < 1.85) return false
  if (getPathFactor(x, z) > 0.2) return false
  if (isNearBridgeOrWaterfall(x, z, 4.2)) return false
  return true
}

function isClearForGroundDetail(x: number, z: number, pathMargin = 0.45): boolean {
  const y = getTerrainHeight(x, z)
  if (y < 0.7) return false
  if (z > -13.5 && z < 23 && Math.abs(x - getRiverCenterX(z)) < 2.8) return false
  if (isInsideAnyPlatform(x, z, 1.02)) return false
  if (minDistToPaths(x, z) < pathMargin) return false
  if (isNearBridgeOrWaterfall(x, z, 2.0)) return false
  return true
}

function getSlope(x: number, z: number): number {
  const y = getTerrainHeight(x, z)
  const dx = Math.abs(getTerrainHeight(x + 0.9, z) - y)
  const dz = Math.abs(getTerrainHeight(x, z + 0.9) - y)
  return Math.max(dx, dz)
}

function NormalizedGLBInstances({
  url,
  items,
  targetSize,
  tintColor,
  castShadow = true,
}: {
  url: string
  items: ModelPlacement[]
  targetSize: number
  tintColor?: string
  castShadow?: boolean
}) {
  const { scene } = useGLTF(url)

  const parts = useMemo(() => {
    const base = scene.clone(true)
    base.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(base)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const normScale = targetSize / maxDim
    const rootOffset = new THREE.Vector3(
      -center.x * normScale,
      -box.min.y * normScale,
      -center.z * normScale,
    )

    const extracted: Array<{
      geometry: THREE.BufferGeometry
      material: THREE.Material
    }> = []

    base.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const geo = obj.geometry.clone()
        // Bake mesh's local-to-root transform and normalization into geometry once
        const normMatrix = new THREE.Matrix4()
          .makeTranslation(rootOffset.x, rootOffset.y, rootOffset.z)
          .multiply(new THREE.Matrix4().makeScale(normScale, normScale, normScale))
          .multiply(obj.matrixWorld)
        geo.applyMatrix4(normMatrix)

        let mat: THREE.Material = obj.material as THREE.Material
        if (tintColor && mat instanceof THREE.MeshStandardMaterial) {
          const clonedMat = mat.clone()
          clonedMat.color.lerp(new THREE.Color(tintColor), 0.35)
          mat = clonedMat
        }
        extracted.push({ geometry: geo, material: mat })
      }
    })

    return extracted
  }, [scene, targetSize, tintColor])

  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    for (const instMesh of meshRefs.current) {
      if (!instMesh) continue
      items.forEach((item, idx) => {
        dummy.position.set(item.x, item.y - 0.08, item.z)
        dummy.rotation.set(0, item.rotY, 0)
        dummy.scale.setScalar(item.scale)
        dummy.updateMatrix()
        instMesh.setMatrixAt(idx, dummy.matrix)
      })
      instMesh.instanceMatrix.needsUpdate = true
    }
  }, [items, parts])

  if (items.length === 0) return null

  return (
    <group>
      {parts.map((part, pIdx) => (
        <instancedMesh
          key={pIdx}
          ref={(el) => {
            meshRefs.current[pIdx] = el
          }}
          args={[part.geometry, part.material, items.length]}
          castShadow={castShadow}
          receiveShadow
        />
      ))}
    </group>
  )
}

export function Vegetation() {
  const sakuraTrunkRef = useRef<THREE.InstancedMesh>(null)
  const sakuraBranchRef = useRef<THREE.InstancedMesh>(null)
  const sakuraCanopyRef = useRef<THREE.InstancedMesh>(null)
  const mapleTrunkRef = useRef<THREE.InstancedMesh>(null)
  const mapleBranchRef = useRef<THREE.InstancedMesh>(null)
  const mapleCanopyRef = useRef<THREE.InstancedMesh>(null)
  const bambooCulmRef = useRef<THREE.InstancedMesh>(null)
  const bambooLeafRef = useRef<THREE.InstancedMesh>(null)
  const grassRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)
  const petalsRef = useRef<THREE.InstancedMesh>(null)

  const {
    sakuraTex,
    mapleTex,
    bambooTex,
    clusterGeo,
    trunkGeo,
    branchGeo,
    grassTuftGeo,
  } = useMemo(
    () => ({
      sakuraTex: createFoliageTexture('sakura'),
      mapleTex: createFoliageTexture('maple'),
      bambooTex: createFoliageTexture('bamboo'),
      clusterGeo: createFoliageClusterGeometry(),
      trunkGeo: createCurvedTrunkGeometry(),
      branchGeo: createCurvedBranchGeometry(),
      grassTuftGeo: createGrassTuftGeometry(),
    }),
    [],
  )

  const {
    sakuras,
    maples,
    pines1,
    pines2,
    bushes,
    rocks1,
    rocks2,
    bamboos,
    grasses,
    flowers,
    petalData,
  } = useMemo(() => {
    const sakuraList: TreePlacement[] = []
    const mapleList: TreePlacement[] = []
    const pine1List: ModelPlacement[] = []
    const pine2List: ModelPlacement[] = []
    const bushList: ModelPlacement[] = []
    const rock1List: ModelPlacement[] = []
    const rock2List: ModelPlacement[] = []
    const bambooList: Array<{
      x: number
      y: number
      z: number
      h: number
      tiltX: number
      tiltZ: number
      rotY: number
    }> = []
    const grassList: Array<{
      x: number
      y: number
      z: number
      s: number
      rotY: number
      colorIdx: number
    }> = []
    const flowerList: Array<{ x: number; y: number; z: number; s: number; colorIdx: number }> = []

    const tryAddTree = (
      list: TreePlacement[],
      x: number,
      z: number,
      seed: number,
      minSpacing: number,
      scaleRange: [number, number],
    ) => {
      if (!isClearForTree(x, z)) return false
      if (getSlope(x, z) > 1.25) return false
      for (const other of list) {
        if (Math.hypot(other.x - x, other.z - z) < minSpacing) return false
      }
      const y = getTerrainHeight(x, z)
      list.push({
        x,
        y,
        z,
        scale: scaleRange[0] + seededRandom(seed) * (scaleRange[1] - scaleRange[0]),
        rotY: seededRandom(seed + 17) * Math.PI * 2,
        colorIndex: Math.floor(seededRandom(seed + 31) * 4),
      })
      return true
    }

    // 1. Pink sakura trees flanking shrine platforms & waterfalls (preserving positions)
    const sakuraFocalZones: Array<[number, number, number, number]> = [
      [-8.5, -16.8, 3.8, 3],
      [6.8, -16.8, 3.8, 3],
      [-1.0, -21.2, 4.0, 3],
      [-24.2, -5.2, 3.8, 3],
      [-18.0, -10.5, 3.6, 2],
      [-8.2, 1.8, 3.6, 2],
      [-10.2, 10.5, 3.8, 3],
      [4.5, 16.8, 3.8, 2],
      [3.6, -12.0, 2.8, 2],
      [10.8, -12.5, 3.2, 2],
      [-16.2, 6.2, 3.5, 2],
      // Phase 18: Sakura Village groves & district focal sakura
      [-38.8, 27.8, 4.4, 4],
      [-39.2, 23.5, 3.8, 3],
      [-30.0, 31.8, 3.8, 3],
      [-27.5, 29.2, 3.8, 3],
      [-32.5, 21.2, 3.6, 3],
      // Engineering Garden, AI Observatory, Harbor & Mountain Dojo sakura accents
      [48.0, -6.5, 3.6, 2],
      [40.0, 2.2, 3.4, 2],
      [29.5, -31.5, 3.8, 2],
      [39.5, -26.5, 3.6, 2],
      [28.5, 20.2, 3.4, 2],
      [-10.5, -48.5, 3.8, 2],
      [5.5, -48.0, 3.8, 2],
      // Open-world central courtyard & garden accents
      [-17.5, 1.5, 3.8, 2],
      [-11.5, 11.5, 3.8, 2],
      [-13.5, -16.5, 4.0, 2],
      [13.5, -12.5, 3.8, 2],
    ]

    let seedCounter = 100
    for (const [cx, cz, rad, target] of sakuraFocalZones) {
      let added = 0
      for (let attempt = 0; attempt < target * 10 && added < target; attempt++) {
        seedCounter += 7
        const a = seededRandom(seedCounter) * Math.PI * 2
        const r = (0.25 + seededRandom(seedCounter + 1) * 0.75) * rad
        const px = cx + Math.cos(a) * r
        const pz = cz + Math.sin(a) * r
        if (tryAddTree(sakuraList, px, pz, seedCounter + 2, 3.2, [0.76, 1.1])) {
          added++
        }
      }
    }

    // 2. Crimson-red maple trees along cliffs and island edges
    for (let i = 0; i < 420 && mapleList.length < 34; i++) {
      const a = seededRandom(i * 5 + 11) * Math.PI * 2
      const rx = Math.cos(a) * (18 + seededRandom(i * 5 + 12) * 26)
      const rz = Math.sin(a) * (14 + seededRandom(i * 5 + 13) * 20)
      const y = getTerrainHeight(rx, rz)
      const slope = getSlope(rx, rz)
      if (y < 1.2 || y > 14.5) continue
      if (slope < 0.25 && Math.hypot(rx / 28, rz / 21) < 0.65) continue
      if (rx > 16 && rz > -12 && rz < 0) continue
      tryAddTree(mapleList, rx, rz, 5000 + i * 3, 3.0, [0.76, 1.1])
    }

    // 3. Tall green bamboo groves behind the eastern pavilion & Hidden Bamboo Trail (NW)
    const eastern = TEMPLE_PLATFORMS.find((p) => p.id === 'eastern')!
    const bambooCenters: Array<[number, number, number]> = [
      [eastern.x + 5.8, eastern.z - 2.2, 28],
      [eastern.x + 4.8, eastern.z + 2.8, 22],
      [eastern.x + 2.2, eastern.z - 5.6, 20],
      // Phase 18: Hidden Bamboo Trail corridor (NW)
      [-36.5, -11.5, 26],
      [-40.5, -15.2, 30],
      [-44.2, -17.8, 28],
      [-39.5, -21.8, 26],
      [-47.5, -15.8, 24],
      [-33.5, -21.5, 22],
      [-43.5, -23.5, 24],
      [-49.0, -19.5, 22],
    ]
    bambooCenters.forEach(([gx, gz, count], gIdx) => {
      for (let s = 0; s < count; s++) {
        const bx = gx + (seededRandom(gIdx * 100 + s * 2) - 0.5) * 4.8
        const bz = gz + (seededRandom(gIdx * 100 + s * 2 + 1) - 0.5) * 4.4
        if (!isClearForGroundDetail(bx, bz, 0.7)) continue
        const by = getTerrainHeight(bx, bz)
        if (by < 1.4) continue
        bambooList.push({
          x: bx,
          y: by,
          z: bz,
          h: 3.8 + seededRandom(gIdx * 60 + s) * 2.8,
          tiltX: (seededRandom(s * 7 + 1) - 0.5) * 0.08,
          tiltZ: (seededRandom(s * 7 + 2) - 0.5) * 0.08,
          rotY: seededRandom(s * 7 + 3) * Math.PI * 2,
        })
      }
    })

    // 4. Dark-green pine trees (GLB models) on mountain slopes and open areas
    for (let i = 0; i < 480 && pine1List.length + pine2List.length < 36; i++) {
      const rx = (seededRandom(8000 + i * 3) - 0.5) * 145
      const rz = -56 + seededRandom(8000 + i * 3 + 1) * 102
      if (!isClearForTree(rx, rz)) continue
      const y = getTerrainHeight(rx, rz)
      if (y < 4.2) continue
      const tooClose = [...sakuraList, ...mapleList, ...pine1List, ...pine2List].some(
        (t) => Math.hypot(t.x - rx, t.z - rz) < 3.2,
      )
      if (tooClose) continue
      const entry: ModelPlacement = {
        x: rx,
        y,
        z: rz,
        scale: 0.78 + seededRandom(8000 + i * 3 + 2) * 0.4,
        rotY: seededRandom(8500 + i) * Math.PI * 2,
      }
      if (i % 2 === 0) pine1List.push(entry)
      else pine2List.push(entry)
    }

    // 5. Smaller bushes (GLB) and rocks (GLB)
    for (let i = 0; i < 400 && bushList.length < 56; i++) {
      const rx = (seededRandom(9100 + i * 3) - 0.5) * 144
      const rz = (seededRandom(9100 + i * 3 + 1) - 0.5) * 116
      if (!isClearForGroundDetail(rx, rz, 0.55)) continue
      if (getSlope(rx, rz) > 1.1) continue
      bushList.push({
        x: rx,
        y: getTerrainHeight(rx, rz),
        z: rz,
        scale: 0.7 + seededRandom(9100 + i * 3 + 2) * 0.55,
        rotY: seededRandom(9200 + i) * Math.PI * 2,
      })
    }

    for (let i = 0; i < 340 && rock1List.length + rock2List.length < 50; i++) {
      const rx = (seededRandom(9500 + i * 3) - 0.5) * 148
      const rz = (seededRandom(9500 + i * 3 + 1) - 0.5) * 120
      const y = getTerrainHeight(rx, rz)
      if (y < 0.35) continue
      if (isInsideAnyPlatform(rx, rz, 1.03)) continue
      if (minDistToPaths(rx, rz) < 0.5) continue
      const entry: ModelPlacement = {
        x: rx,
        y,
        z: rz,
        scale: 0.65 + seededRandom(9500 + i * 3 + 2) * 0.75,
        rotY: seededRandom(9600 + i) * Math.PI * 2,
      }
      if (i % 2 === 0) rock1List.push(entry)
      else rock2List.push(entry)
    }

    // 6. Grass tufts and wildflowers filling open grassy terraces
    for (let i = 0; i < 1400 && grassList.length < 680; i++) {
      const rx = (seededRandom(10000 + i * 3) - 0.5) * 144
      const rz = (seededRandom(10000 + i * 3 + 1) - 0.5) * 116
      if (!isClearForGroundDetail(rx, rz, 0.32)) continue
      if (getSlope(rx, rz) > 0.9) continue
      const y = getTerrainHeight(rx, rz)
      grassList.push({
        x: rx,
        y,
        z: rz,
        s: 0.75 + seededRandom(10000 + i * 3 + 2) * 0.65,
        rotY: seededRandom(10200 + i) * Math.PI * 2,
        colorIdx: i % 3,
      })
      if (i % 3 === 0 && flowerList.length < 240) {
        flowerList.push({
          x: rx + (seededRandom(10400 + i) - 0.5) * 0.7,
          y,
          z: rz + (seededRandom(10400 + i + 1) - 0.5) * 0.7,
          s: 0.78 + seededRandom(10400 + i + 2) * 0.45,
          colorIdx: i % 3,
        })
      }
    }

    // 7. Drifting sakura petals
    const petals = Array.from({ length: 240 }).map((_, i) => ({
      x: (seededRandom(11000 + i * 6) - 0.5) * 130,
      y: 2 + seededRandom(11000 + i * 6 + 1) * 15,
      z: (seededRandom(11000 + i * 6 + 2) - 0.5) * 110,
      speed: 0.34 + seededRandom(11000 + i * 6 + 3) * 0.52,
      phase: seededRandom(11000 + i * 6 + 4) * Math.PI * 2,
      scale: 0.7 + seededRandom(11000 + i * 6 + 5) * 0.65,
    }))

    return {
      sakuras: sakuraList,
      maples: mapleList,
      pines1: pine1List,
      pines2: pine2List,
      bushes: bushList,
      rocks1: rock1List,
      rocks2: rock2List,
      bamboos: bambooList,
      grasses: grassList,
      flowers: flowerList,
      petalData: petals,
    }
  }, [])

  // Populate static InstancedMeshes
  useEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()

    const sakuraColors = ['#ffd3e8', '#f6a2ca', '#e678aa', '#d26fb0']
    const sakuraVariants: Array<Array<[number, number, number, number, number]>> = [
      [
        [0, 2.45, 0, 1.08, 0.92],
        [0.88, 2.15, 0.38, 0.86, 0.76],
        [-0.82, 2.08, -0.4, 0.9, 0.78],
        [0.18, 2.85, -0.32, 0.76, 0.7],
        [-0.32, 2.58, 0.62, 0.74, 0.68],
      ],
      [
        [0.08, 2.4, 0, 1.05, 0.9],
        [-0.9, 2.18, 0.36, 0.88, 0.78],
        [0.78, 2.02, -0.44, 0.82, 0.74],
        [-0.16, 2.82, -0.22, 0.74, 0.68],
        [0.42, 2.55, 0.54, 0.72, 0.66],
      ],
    ]

    if (sakuraTrunkRef.current && sakuraBranchRef.current && sakuraCanopyRef.current) {
      sakuras.forEach((t, i) => {
        dummy.position.set(t.x, t.y - 0.05, t.z)
        dummy.rotation.set(0, t.rotY, 0)
        dummy.scale.set(t.scale, t.scale, t.scale)
        dummy.updateMatrix()
        sakuraTrunkRef.current!.setMatrixAt(i, dummy.matrix)

        // 3 spreading branches per sakura tree
        for (let b = 0; b < 3; b++) {
          const bAngle = t.rotY + (b * Math.PI * 2) / 3 + 0.35
          dummy.position.set(t.x, t.y + (1.42 + b * 0.16) * t.scale, t.z)
          dummy.rotation.set(0, bAngle, 0)
          dummy.scale.set(t.scale, t.scale, t.scale)
          dummy.updateMatrix()
          sakuraBranchRef.current!.setMatrixAt(i * 3 + b, dummy.matrix)
        }

        const offsets = sakuraVariants[i % sakuraVariants.length]
        offsets.forEach(([ox, oy, oz, sx, sy], layer) => {
          const cos = Math.cos(t.rotY)
          const sin = Math.sin(t.rotY)
          const rx = ox * cos - oz * sin
          const rz = ox * sin + oz * cos
          dummy.position.set(t.x + rx * t.scale, t.y + oy * t.scale, t.z + rz * t.scale)
          dummy.rotation.set(0, t.rotY + layer * 0.9, 0)
          dummy.scale.set(sx * t.scale, sy * t.scale, sx * t.scale)
          dummy.updateMatrix()
          const idx = i * 5 + layer
          sakuraCanopyRef.current!.setMatrixAt(idx, dummy.matrix)
          // Lighter warm pink on upper tiers, deeper rose-violet on lower tiers
          const shadeIdx = layer === 0 || layer === 3 ? (t.colorIndex % 2) : 2 + (t.colorIndex % 2)
          color.set(sakuraColors[shadeIdx])
          sakuraCanopyRef.current!.setColorAt(idx, color)
        })
      })
      sakuraTrunkRef.current.instanceMatrix.needsUpdate = true
      sakuraBranchRef.current.instanceMatrix.needsUpdate = true
      sakuraCanopyRef.current.instanceMatrix.needsUpdate = true
      if (sakuraCanopyRef.current.instanceColor) {
        sakuraCanopyRef.current.instanceColor.needsUpdate = true
      }
    }

    const mapleColors = ['#b81d33', '#de3636', '#eb6f34', '#f2953d']
    if (mapleTrunkRef.current && mapleBranchRef.current && mapleCanopyRef.current) {
      maples.forEach((t, i) => {
        dummy.position.set(t.x, t.y - 0.05, t.z)
        dummy.rotation.set(0, t.rotY, 0)
        dummy.scale.set(t.scale * 0.92, t.scale * 0.92, t.scale * 0.92)
        dummy.updateMatrix()
        mapleTrunkRef.current!.setMatrixAt(i, dummy.matrix)

        for (let b = 0; b < 3; b++) {
          const bAngle = t.rotY + (b * Math.PI * 2) / 3 + 0.2
          dummy.position.set(t.x, t.y + (1.35 + b * 0.14) * t.scale, t.z)
          dummy.rotation.set(0, bAngle, 0)
          dummy.scale.set(t.scale * 0.9, t.scale * 0.9, t.scale * 0.9)
          dummy.updateMatrix()
          mapleBranchRef.current!.setMatrixAt(i * 3 + b, dummy.matrix)
        }

        const offsets: Array<[number, number, number, number, number]> = [
          [0, 2.25, 0, 0.98, 0.85],
          [-0.65, 1.95, 0.42, 0.8, 0.72],
          [0.65, 1.98, -0.38, 0.78, 0.7],
          [0.05, 2.6, 0.25, 0.7, 0.64],
        ]
        offsets.forEach(([ox, oy, oz, sx, sy], layer) => {
          dummy.position.set(t.x + ox * t.scale, t.y + oy * t.scale, t.z + oz * t.scale)
          dummy.rotation.set(0, t.rotY + layer * 1.1, 0)
          dummy.scale.set(sx * t.scale, sy * t.scale, sx * t.scale)
          dummy.updateMatrix()
          const idx = i * 4 + layer
          mapleCanopyRef.current!.setMatrixAt(idx, dummy.matrix)
          color.set(mapleColors[(t.colorIndex + layer) % mapleColors.length])
          mapleCanopyRef.current!.setColorAt(idx, color)
        })
      })
      mapleTrunkRef.current.instanceMatrix.needsUpdate = true
      mapleBranchRef.current.instanceMatrix.needsUpdate = true
      mapleCanopyRef.current.instanceMatrix.needsUpdate = true
      if (mapleCanopyRef.current.instanceColor) {
        mapleCanopyRef.current.instanceColor.needsUpdate = true
      }
    }

    const bambooColors = ['#359162', '#42a66d', '#2b7a53']
    if (bambooCulmRef.current && bambooLeafRef.current) {
      bamboos.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h * 0.5, b.z)
        dummy.rotation.set(b.tiltX, b.rotY, b.tiltZ)
        dummy.scale.set(1, b.h, 1)
        dummy.updateMatrix()
        bambooCulmRef.current!.setMatrixAt(i, dummy.matrix)
        color.set(bambooColors[i % bambooColors.length])
        bambooCulmRef.current!.setColorAt(i, color)

        dummy.position.set(
          b.x + Math.sin(b.tiltZ) * b.h * 0.5,
          b.y + b.h * 0.88,
          b.z + Math.sin(b.tiltX) * b.h * 0.5,
        )
        dummy.rotation.set(0, b.rotY, 0)
        dummy.scale.set(0.75, 0.72, 0.75)
        dummy.updateMatrix()
        bambooLeafRef.current!.setMatrixAt(i, dummy.matrix)
        bambooLeafRef.current!.setColorAt(i, color)
      })
      bambooCulmRef.current.instanceMatrix.needsUpdate = true
      bambooLeafRef.current.instanceMatrix.needsUpdate = true
      if (bambooCulmRef.current.instanceColor) bambooCulmRef.current.instanceColor.needsUpdate = true
      if (bambooLeafRef.current.instanceColor) bambooLeafRef.current.instanceColor.needsUpdate = true
    }

    const grassColors = ['#2d7854', '#3b9162', '#4ca66d']
    if (grassRef.current) {
      grasses.forEach((g, i) => {
        dummy.position.set(g.x, g.y - 0.02, g.z)
        dummy.rotation.set(0, g.rotY, 0)
        dummy.scale.set(g.s, g.s, g.s)
        dummy.updateMatrix()
        grassRef.current!.setMatrixAt(i, dummy.matrix)
        color.set(grassColors[g.colorIdx])
        grassRef.current!.setColorAt(i, color)
      })
      grassRef.current.instanceMatrix.needsUpdate = true
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true
    }

    const flowerColors = ['#eef0ff', '#9ec4ff', '#f7b2d4']
    if (flowerRef.current) {
      flowers.forEach((f, i) => {
        dummy.position.set(f.x, f.y + 0.22 * f.s, f.z)
        dummy.rotation.set(0, i * 0.7, 0)
        dummy.scale.set(f.s, f.s, f.s)
        dummy.updateMatrix()
        flowerRef.current!.setMatrixAt(i, dummy.matrix)
        color.set(flowerColors[f.colorIdx])
        flowerRef.current!.setColorAt(i, color)
      })
      flowerRef.current.instanceMatrix.needsUpdate = true
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true
    }

    const petalColors = ['#fbcfe8', '#f9a8d4', '#fde2f0']
    if (petalsRef.current) {
      petalData.forEach((_, i) => {
        color.set(petalColors[i % petalColors.length])
        petalsRef.current!.setColorAt(i, color)
      })
      if (petalsRef.current.instanceColor) petalsRef.current.instanceColor.needsUpdate = true
    }
  }, [sakuras, maples, bamboos, grasses, flowers, petalData])

  // Gentle wind sway on canopies/foliage & natural drifting sakura petals
  const petalDummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (sakuraCanopyRef.current) {
      sakuraCanopyRef.current.position.x = Math.sin(t * 0.72) * 0.045
      sakuraCanopyRef.current.position.z = Math.cos(t * 0.56) * 0.03
    }
    if (mapleCanopyRef.current) {
      mapleCanopyRef.current.position.x = Math.cos(t * 0.8) * 0.045
      mapleCanopyRef.current.position.z = Math.sin(t * 0.6) * 0.03
    }
    if (bambooCulmRef.current) {
      bambooCulmRef.current.position.x = Math.sin(t * 1.05) * 0.025
    }
    if (bambooLeafRef.current) {
      bambooLeafRef.current.position.x = Math.sin(t * 1.05) * 0.045
      bambooLeafRef.current.position.z = Math.cos(t * 0.82) * 0.025
    }
    if (grassRef.current) {
      grassRef.current.position.x = Math.sin(t * 1.4) * 0.02
    }
    if (flowerRef.current) {
      flowerRef.current.position.x = Math.cos(t * 1.3) * 0.018
    }

    if (!petalsRef.current) return
    for (let i = 0; i < petalData.length; i++) {
      const p = petalData[i]
      const y = ((p.y - t * p.speed) % 15 + 15) % 15 + 1.0
      const baseX = ((p.x + t * 0.42 + 36) % 72 + 72) % 72 - 36
      const baseZ = ((p.z + t * 0.24 + 30) % 60 + 60) % 60 - 30
      const x = baseX + Math.sin(t * 0.85 + p.phase) * 1.45
      const z = baseZ + Math.cos(t * 0.65 + p.phase) * 1.15
      petalDummy.position.set(x, y, z)
      petalDummy.rotation.set(
        t * 1.2 + p.phase,
        t * 0.8 + Math.sin(t * 1.8 + p.phase) * 0.6,
        Math.cos(t * 1.4 + p.phase) * 0.8,
      )
      petalDummy.scale.setScalar(p.scale)
      petalDummy.updateMatrix()
      petalsRef.current.setMatrixAt(i, petalDummy.matrix)
    }
    petalsRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {/* Airy Layered Pink Sakura Trees with Curved Trunks & Branches */}
      {sakuras.length > 0 && (
        <>
          <instancedMesh
            ref={sakuraTrunkRef}
            args={[trunkGeo, undefined, sakuras.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#3c2838" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={sakuraBranchRef}
            args={[branchGeo, undefined, sakuras.length * 3]}
            castShadow
          >
            <meshStandardMaterial color="#422c3c" roughness={0.88} />
          </instancedMesh>
          <instancedMesh
            ref={sakuraCanopyRef}
            args={[clusterGeo, undefined, sakuras.length * 5]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={sakuraTex}
              alphaTest={0.42}
              side={THREE.DoubleSide}
              roughness={0.82}
              emissive="#8a2c5f"
              emissiveIntensity={0.14}
            />
          </instancedMesh>
        </>
      )}

      {/* Crimson, Scarlet & Amber Japanese Maple Trees */}
      {maples.length > 0 && (
        <>
          <instancedMesh
            ref={mapleTrunkRef}
            args={[trunkGeo, undefined, maples.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#38252d" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={mapleBranchRef}
            args={[branchGeo, undefined, maples.length * 3]}
            castShadow
          >
            <meshStandardMaterial color="#3e2932" roughness={0.88} />
          </instancedMesh>
          <instancedMesh
            ref={mapleCanopyRef}
            args={[clusterGeo, undefined, maples.length * 4]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={mapleTex}
              alphaTest={0.42}
              side={THREE.DoubleSide}
              roughness={0.8}
              emissive="#6b1a22"
              emissiveIntensity={0.14}
            />
          </instancedMesh>
        </>
      )}

      {/* Tall Green Bamboo Groves behind Eastern Pavilion */}
      {bamboos.length > 0 && (
        <>
          <instancedMesh ref={bambooCulmRef} args={[undefined, undefined, bamboos.length]}>
            <cylinderGeometry args={[0.065, 0.085, 1, 6]} />
            <meshStandardMaterial roughness={0.62} />
          </instancedMesh>
          <instancedMesh
            ref={bambooLeafRef}
            args={[clusterGeo, undefined, bamboos.length]}
          >
            <meshStandardMaterial
              map={bambooTex}
              alphaTest={0.4}
              side={THREE.DoubleSide}
              roughness={0.8}
            />
          </instancedMesh>
        </>
      )}

      {/* Instanced Stylized GLB Pines, Bushes, and Rocks */}
      <NormalizedGLBInstances
        url="/models/quaternius-pine-1.glb"
        items={pines1}
        targetSize={3.5}
        tintColor="#164742"
      />
      <NormalizedGLBInstances
        url="/models/quaternius-pine-2.glb"
        items={pines2}
        targetSize={3.4}
        tintColor="#1b544b"
      />
      <NormalizedGLBInstances
        url="/models/quaternius-bush-1.glb"
        items={bushes}
        targetSize={1.35}
        tintColor="#256b54"
        castShadow={false}
      />
      <NormalizedGLBInstances
        url="/models/quaternius-rock-1.glb"
        items={rocks1}
        targetSize={1.45}
        castShadow={false}
      />
      <NormalizedGLBInstances
        url="/models/quaternius-rock-2.glb"
        items={rocks2}
        targetSize={1.55}
        castShadow={false}
      />

      {/* Multi-blade Grass Tufts & Wildflowers */}
      {grasses.length > 0 && (
        <instancedMesh
          ref={grassRef}
          args={[grassTuftGeo, undefined, grasses.length]}
          receiveShadow
        >
          <meshStandardMaterial roughness={0.86} />
        </instancedMesh>
      )}
      {flowers.length > 0 && (
        <instancedMesh ref={flowerRef} args={[undefined, undefined, flowers.length]}>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial roughness={0.7} emissive="#ffffff" emissiveIntensity={0.08} />
        </instancedMesh>
      )}

      {/* Drifting Sakura Petals */}
      <instancedMesh ref={petalsRef} args={[undefined, undefined, petalData.length]}>
        <planeGeometry args={[0.24, 0.16]} />
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.9} />
      </instancedMesh>
    </group>
  )
}

useGLTF.preload('/models/quaternius-pine-1.glb')
useGLTF.preload('/models/quaternius-pine-2.glb')
useGLTF.preload('/models/quaternius-bush-1.glb')
useGLTF.preload('/models/quaternius-rock-1.glb')
useGLTF.preload('/models/quaternius-rock-2.glb')
