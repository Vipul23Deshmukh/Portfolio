import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PathsAndBridges } from './PathsAndBridges.tsx'
import {
  fbm,
  getPlatformBlend,
  getRiverCenterX,
  getTerrainHeight,
  smoothstep,
  TEMPLE_PLATFORMS,
} from './terrainMath.ts'

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function createStrataBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)

  for (let y = 0; y < 256; y += 6) {
    const shade = 105 + Math.floor((Math.sin(y * 0.14) * 0.5 + 0.5) * 55)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    ctx.fillRect(0, y, 256, 4)
  }
  for (let i = 0; i < 650; i++) {
    const rx = Math.floor(seededRandom(i * 3 + 1) * 256)
    const ry = Math.floor(seededRandom(i * 3 + 2) * 256)
    const g = 95 + Math.floor(seededRandom(i * 3 + 3) * 75)
    ctx.fillStyle = `rgb(${g},${g},${g})`
    ctx.fillRect(rx, ry, 5, 2)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(24, 24)
  return tex
}

function createSandstoneTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#dcd0c0'
  ctx.fillRect(0, 0, 256, 256)

  // Subtle flagstone grid & warm stone grain
  ctx.strokeStyle = '#b5a594'
  ctx.lineWidth = 3
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(256, y)
    ctx.stroke()
    const offset = (y / 64) % 2 === 0 ? 0 : 32
    for (let x = offset; x <= 256; x += 64) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + 64)
      ctx.stroke()
    }
  }
  for (let i = 0; i < 420; i++) {
    const rx = Math.floor(seededRandom(i * 5 + 11) * 256)
    const ry = Math.floor(seededRandom(i * 5 + 12) * 256)
    const v = 195 + Math.floor(seededRandom(i * 5 + 13) * 35)
    ctx.fillStyle = `rgba(${v},${v - 8},${v - 18},0.35)`
    ctx.fillRect(rx, ry, 4, 4)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

interface ShoreRockSpec {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  rotY: number
  rotZ: number
  color: string
}

export function IslandTerrain() {
  const shoreRocksRef = useRef<THREE.InstancedMesh>(null)

  const { strataBump, sandstoneTex } = useMemo(
    () => ({
      strataBump: createStrataBumpTexture(),
      sandstoneTex: createSandstoneTileTexture(),
    }),
    [],
  )

  const geometry = useMemo(() => {
    const width = 210
    const depth = 176
    const segW = 310
    const segD = 260

    const geo = new THREE.PlaneGeometry(width, depth, segW, segD)
    geo.rotateX(-Math.PI / 2)

    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      pos.setY(i, getTerrainHeight(x, z))
    }

    geo.computeVertexNormals()
    const normals = geo.attributes.normal as THREE.BufferAttribute
    const colors = new Float32Array(pos.count * 3)

    // Inazuma-inspired palette: dark teal-green terraces, layered slate-purple cliffs, warm cream sandstone
    const wetRock = new THREE.Color('#23293b')
    const darkTealGrass = new THREE.Color('#143e42')
    const midTealMoss = new THREE.Color('#1f5a55')
    const sunlitMoss = new THREE.Color('#347362')
    const cliffDark = new THREE.Color('#28203d')
    const cliffMid = new THREE.Color('#4a3d68')
    const cliffStrata = new THREE.Color('#705f8f')
    const cliffHighlight = new THREE.Color('#8c749e')
    const sandstoneSub = new THREE.Color('#cbbba8')
    const riverBed = new THREE.Color('#114856')
    const temp = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const ny = normals.getY(i)

      const micro = fbm(x * 0.42, z * 0.42, 2)
      const inRiver = z > -14.5 && z < 23 && Math.abs(x - getRiverCenterX(z)) < 3.3
      const plat = getPlatformBlend(x, z)

      if (y < 0.35) {
        temp.copy(wetRock).lerp(riverBed, inRiver ? 0.8 : 0.28)
      } else if (ny < 0.74) {
        // Layered slate-purple cliff strata with crisp horizontal bands
        const strataWave = Math.sin(y * 3.2 + micro * 2.0) * 0.5 + 0.5
        const bandStep = smoothstep(0.35, 0.7, strataWave)
        const heightTint = smoothstep(1.5, 13.5, y)
        temp.copy(cliffDark).lerp(cliffMid, bandStep * 0.8)
        temp.lerp(cliffStrata, heightTint * 0.42 + bandStep * 0.25)
        temp.lerp(cliffHighlight, Math.max(0, bandStep - 0.55) * heightTint * 0.5)
      } else {
        // Organic dark teal-green grassy terraces
        const elev = smoothstep(1.0, 12.5, y)
        temp.copy(darkTealGrass).lerp(midTealMoss, elev * 0.72 + 0.14)
        temp.lerp(sunlitMoss, Math.max(0, micro * 0.3 + 0.16))

        if (inRiver) {
          temp.lerp(riverBed, 0.72)
        } else if (plat.factor > 0.45) {
          temp.lerp(sandstoneSub, smoothstep(0.45, 0.85, plat.factor) * 0.65)
        }
      }

      colors[i * 3] = temp.r
      colors[i * 3 + 1] = temp.g
      colors[i * 3 + 2] = temp.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return geo
  }, [])

  // Natural shoreline rock clusters hugging coastal cliffs & riverbanks
  const shoreRocks = useMemo<ShoreRockSpec[]>(() => {
    const items: ShoreRockSpec[] = []
    const rockPalette = ['#39324d', '#49415e', '#2f2a40', '#584e6e']

    for (let i = 0; i < 1100 && items.length < 150; i++) {
      const rx = (seededRandom(i * 4 + 1) - 0.5) * 190
      const rz = (seededRandom(i * 4 + 2) - 0.5) * 156
      const y = getTerrainHeight(rx, rz)
      if (y < -0.55 || y > 1.05) continue
      // Keep river mouth & SW landing clear
      if (rz > 8 && Math.abs(rx - getRiverCenterX(rz)) < 3.6) continue
      if (rx < -7 && rx > -14 && rz > 14 && rz < 20) continue

      const s = 0.65 + seededRandom(i * 4 + 3) * 1.15
      items.push({
        x: rx,
        y: Math.max(-0.35, y) + 0.05,
        z: rz,
        sx: s * (0.9 + seededRandom(i * 7 + 1) * 0.5),
        sy: s * (0.55 + seededRandom(i * 7 + 2) * 0.45),
        sz: s * (0.85 + seededRandom(i * 7 + 3) * 0.5),
        rotY: seededRandom(i * 7 + 4) * Math.PI * 2,
        rotZ: (seededRandom(i * 7 + 5) - 0.5) * 0.45,
        color: rockPalette[i % rockPalette.length],
      })
    }
    return items
  }, [])

  useEffect(() => {
    if (!shoreRocksRef.current) return
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()

    shoreRocks.forEach((r, idx) => {
      dummy.position.set(r.x, r.y, r.z)
      dummy.rotation.set(0, r.rotY, r.rotZ)
      dummy.scale.set(r.sx, r.sy, r.sz)
      dummy.updateMatrix()
      shoreRocksRef.current!.setMatrixAt(idx, dummy.matrix)
      color.set(r.color)
      shoreRocksRef.current!.setColorAt(idx, color)
    })

    shoreRocksRef.current.instanceMatrix.needsUpdate = true
    if (shoreRocksRef.current.instanceColor) {
      shoreRocksRef.current.instanceColor.needsUpdate = true
    }
  }, [shoreRocks])

  return (
    <group>
      {/* Sculpted archipelago terrain with cliff strata bump */}
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={strataBump}
          bumpScale={0.22}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>

      {/* Shoreline coastal rock clusters */}
      {shoreRocks.length > 0 && (
        <instancedMesh
          ref={shoreRocksRef}
          args={[undefined, undefined, shoreRocks.length]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.85, 0]} />
          <meshStandardMaterial roughness={0.92} metalness={0.04} flatShading />
        </instancedMesh>
      )}

      {/* Defined cream sandstone temple plaza terraces */}
      {TEMPLE_PLATFORMS.map((p) => {
        const radius = (p.rx + p.rz) * 0.44
        const scaleX = p.rx / ((p.rx + p.rz) * 0.5)
        const scaleZ = p.rz / ((p.rx + p.rz) * 0.5)
        const segments = p.id === 'central' ? 24 : 8

        return (
          <group
            key={p.id}
            position={[p.x, p.elevation + 0.06, p.z]}
            scale={[scaleX, 1, scaleZ]}
          >
            {/* Deep stone retaining skirt so platform edges never float on slopes */}
            <mesh position={[0, -0.78, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[radius + 0.36, radius + 0.68, 1.45, segments]} />
              <meshStandardMaterial color="#4a405c" roughness={0.92} />
            </mesh>
            {/* Outer stone curb */}
            <mesh position={[0, -0.08, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[radius + 0.25, radius + 0.42, 0.34, segments]} />
              <meshStandardMaterial color="#877a76" roughness={0.9} />
            </mesh>
            {/* Inner cream sandstone plaza surface with flagstone tile detail */}
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <cylinderGeometry args={[radius - 0.15, radius - 0.05, 0.18, segments]} />
              <meshStandardMaterial
                color="#e5d7c6"
                map={sandstoneTex}
                bumpMap={sandstoneTex}
                bumpScale={0.04}
                roughness={0.82}
              />
            </mesh>
          </group>
        )
      })}

      {/* Continuous cream sandstone paths, natural stone staircases & 3 curved vermilion bridges */}
      <PathsAndBridges />
    </group>
  )
}
