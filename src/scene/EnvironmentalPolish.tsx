import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WorldLightingState } from '../config/dayNightConfig.ts'
import {
  BRIDGE_CROSSINGS,
  getTerrainHeight,
  TEMPLE_PLATFORMS,
  WATERFALL_LOCATIONS,
} from './terrainMath.ts'

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function PathStoneLantern({
  position,
  scale = 1.12,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      {/* Base plinth */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[0.25, 0.32, 0.34, 6]} />
        <meshStandardMaterial color="#4e485f" roughness={0.9} />
      </mesh>
      {/* Stone post */}
      <mesh position={[0, 0.68, 0]}>
        <cylinderGeometry args={[0.13, 0.16, 0.82, 6]} />
        <meshStandardMaterial color="#5d5670" roughness={0.9} />
      </mesh>
      {/* Pagoda cap */}
      <mesh position={[0, 1.52, 0]}>
        <coneGeometry args={[0.45, 0.36, 6]} />
        <meshStandardMaterial color="#403b4f" roughness={0.88} />
      </mesh>
    </group>
  )
}

export function EnvironmentalPolish({
  worldStateRef,
}: {
  worldStateRef?: React.RefObject<WorldLightingState>
}) {
  const fireflyRef = useRef<THREE.InstancedMesh>(null)
  const fireflyMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const sprayRef = useRef<THREE.InstancedMesh>(null)
  const moteRef = useRef<THREE.InstancedMesh>(null)
  const lanternHaloRef = useRef<THREE.InstancedMesh>(null)
  const lanternHaloMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const lanternBoxRef = useRef<THREE.InstancedMesh>(null)
  const lanternBoxMatRef = useRef<THREE.MeshStandardMaterial>(null)

  // Curated stone lanterns along bridges, staircases, and paths
  const lanternCoords = useMemo<Array<[number, number, number]>>(() => {
    const raw: Array<[number, number]> = []

    // Pair of lanterns flanking each end of the 3 bridges
    for (const b of BRIDGE_CROSSINGS) {
      const half = b.span * 0.5 + 0.55
      const cos = Math.cos(b.rotationY)
      const sin = Math.sin(b.rotationY)
      const sideOffset = b.width * 0.5 + 0.45

      for (const end of [-1, 1]) {
        const cx = b.x + end * half * cos
        const cz = b.z - end * half * sin
        for (const side of [-1, 1]) {
          const lx = cx + side * sideOffset * sin
          const lz = cz + side * sideOffset * cos
          raw.push([lx, lz])
        }
      }
    }

    // Along key staircases and paths
    raw.push(
      [-5.6, -15.8],
      [-3.0, -15.8],
      [-18.2, -1.8],
      [-17.8, -4.4],
      [-6.8, 11.2],
      [-3.6, 11.2],
      [-15.5, 24.4],
      [-18.5, 25.2],
      [18.8, 0.8],
      [-26.2, 4.2],
      [-26.0, 18.8],
      // Phase 18: Northern Shrine mountain pass & outer trail lanterns
      [-2.0, -36.5],
      [-1.5, -40.5],
      [-1.8, -44.2],
      [-25.5, 25.4],
      [28.2, 18.0],
      [35.5, -4.6],
      [28.5, -18.8],
      [-39.5, -12.2],
      // Perimeter loop & district approach lanterns
      [-24.5, -36.2],
      [-13.0, -42.5],
      [9.5, -42.0],
      [20.5, -36.2],
      [39.5, 4.5],
      [35.5, 16.5],
      [-22.5, 25.6],
      [-36.5, -7.8],
    )

    return raw.map(([x, z]) => [x, getTerrainHeight(x, z), z])
  }, [])

  // Fireflies near bamboo grove, upper waterfall, and shrine gardens
  const fireflies = useMemo(() => {
    const eastern = TEMPLE_PLATFORMS.find((p) => p.id === 'eastern')!
    const upper = WATERFALL_LOCATIONS.upperEast
    const zones: Array<[number, number, number, number]> = [
      [eastern.x + 4.8, eastern.z - 0.5, 4.5, 14], // bamboo grove
      [upper.x + 0.5, upper.z + 2.0, 3.8, 10], // upper waterfall
      [-18.5, -1.5, 5.5, 10], // western garden
      [-8.5, 11.5, 5.5, 10], // southern garden
      // Phase 18: Living district firefly glades
      [-43.0, -17.5, 6.5, 16], // Hidden Bamboo Trail
      [-37.5, -12.5, 5.0, 10],
      [-32.5, 26.5, 6.0, 10], // Sakura Village
      [44.0, -2.5, 5.0, 10], // Engineering Garden
      [34.0, -28.0, 5.5, 12], // AI Research Sanctuary
      [34.0, 22.0, 5.0, 8], // Adventure Harbor
      [-2.5, -46.5, 5.5, 8], // Mountain Training Grounds
    ]

    const list: Array<{ x: number; y: number; z: number; phase: number; speed: number }> = []
    let seed = 10
    for (const [cx, cz, rad, count] of zones) {
      for (let i = 0; i < count; i++) {
        seed += 5
        const a = seededRandom(seed) * Math.PI * 2
        const r = seededRandom(seed + 1) * rad
        const x = cx + Math.cos(a) * r
        const z = cz + Math.sin(a) * r
        const y = Math.max(0.5, getTerrainHeight(x, z)) + 0.5 + seededRandom(seed + 2) * 1.9
        list.push({
          x,
          y,
          z,
          phase: seededRandom(seed + 3) * Math.PI * 2,
          speed: 0.6 + seededRandom(seed + 4) * 0.8,
        })
      }
    }
    return list
  }, [])

  // Soft waterfall spray particles at upper waterfall base
  const sprayParticles = useMemo(() => {
    const upper = WATERFALL_LOCATIONS.upperEast
    const list: Array<{
      bx: number
      by: number
      bz: number
      vx: number
      vz: number
      phase: number
      scale: number
    }> = []

    const addSpray = (cx: number, by: number, cz: number, count: number, seedBase: number) => {
      for (let i = 0; i < count; i++) {
        const a = seededRandom(seedBase + i * 3) * Math.PI * 2
        const r = seededRandom(seedBase + i * 3 + 1) * 1.6
        list.push({
          bx: cx + Math.cos(a) * r,
          by,
          bz: cz + Math.sin(a) * r * 0.8,
          vx: Math.cos(a) * 0.55,
          vz: Math.sin(a) * 0.55 + 0.35,
          phase: seededRandom(seedBase + i * 3 + 2),
          scale: 0.6 + seededRandom(seedBase + i * 5) * 0.8,
        })
      }
    }

    addSpray(upper.x + 0.1, upper.bottomY + 0.35, upper.z + 0.85, 20, 1000)
    return list
  }, [])

  // Subtle warm atmospheric sunset dust motes
  const dustMotes = useMemo(() => {
    return Array.from({ length: 72 }).map((_, i) => ({
      x: (seededRandom(3000 + i * 4) - 0.5) * 130,
      y: 2.5 + seededRandom(3000 + i * 4 + 1) * 16,
      z: (seededRandom(3000 + i * 4 + 2) - 0.5) * 110,
      phase: seededRandom(3000 + i * 4 + 3) * Math.PI * 2,
    }))
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!lanternHaloRef.current) return
    lanternCoords.forEach(([lx, ly, lz], i) => {
      dummy.position.set(lx, ly + 1.2 * 1.12, lz)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1.12)
      dummy.updateMatrix()
      lanternHaloRef.current!.setMatrixAt(i, dummy.matrix)
      lanternBoxRef.current?.setMatrixAt(i, dummy.matrix)
    })
    lanternHaloRef.current.instanceMatrix.needsUpdate = true
    if (lanternBoxRef.current) {
      lanternBoxRef.current.instanceMatrix.needsUpdate = true
    }
  }, [lanternCoords, dummy])

  useEffect(() => {
    if (!fireflyRef.current) return
    const c1 = new THREE.Color('#ffe985')
    const c2 = new THREE.Color('#d4ff8a')
    fireflies.forEach((_, i) => {
      fireflyRef.current!.setColorAt(i, i % 2 === 0 ? c1 : c2)
    })
    if (fireflyRef.current.instanceColor) {
      fireflyRef.current.instanceColor.needsUpdate = true
    }
  }, [fireflies])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (fireflyRef.current) {
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i]
        const pulse = 0.45 + 0.55 * (Math.sin(t * 2.4 + f.phase) * 0.5 + 0.5)
        dummy.position.set(
          f.x + Math.sin(t * f.speed + f.phase) * 0.45,
          f.y + Math.sin(t * 1.1 + f.phase * 1.3) * 0.35,
          f.z + Math.cos(t * f.speed * 0.8 + f.phase) * 0.45,
        )
        dummy.scale.setScalar(0.11 * pulse)
        dummy.updateMatrix()
        fireflyRef.current.setMatrixAt(i, dummy.matrix)
      }
      fireflyRef.current.instanceMatrix.needsUpdate = true
    }

    if (sprayRef.current) {
      for (let i = 0; i < sprayParticles.length; i++) {
        const s = sprayParticles[i]
        const life = (t * 0.42 + s.phase) % 1.0
        const arcY = Math.sin(life * Math.PI) * 1.15
        const fade = Math.sin(life * Math.PI)
        dummy.position.set(
          s.bx + s.vx * life,
          s.by + arcY,
          s.bz + s.vz * life,
        )
        dummy.scale.setScalar(0.26 * s.scale * fade)
        dummy.updateMatrix()
        sprayRef.current.setMatrixAt(i, dummy.matrix)
      }
      sprayRef.current.instanceMatrix.needsUpdate = true
    }

    if (moteRef.current) {
      for (let i = 0; i < dustMotes.length; i++) {
        const m = dustMotes[i]
        dummy.position.set(
          m.x + Math.sin(t * 0.25 + m.phase) * 0.9,
          m.y + Math.cos(t * 0.32 + m.phase) * 0.5,
          m.z + Math.sin(t * 0.2 + m.phase * 1.4) * 0.8,
        )
        dummy.scale.setScalar(0.075 + Math.sin(t * 1.3 + m.phase) * 0.025)
        dummy.updateMatrix()
        moteRef.current.setMatrixAt(i, dummy.matrix)
      }
      moteRef.current.instanceMatrix.needsUpdate = true
    }

    const lanternFactor = worldStateRef?.current?.lanternFactor ?? 0.85

    if (lanternHaloMatRef.current) {
      lanternHaloMatRef.current.opacity =
        lanternFactor * (0.29 + Math.sin(t * 1.6) * 0.05)
    }
    if (lanternBoxMatRef.current) {
      lanternBoxMatRef.current.emissiveIntensity = 0.25 + lanternFactor * 2.65
    }
    if (fireflyMatRef.current) {
      fireflyMatRef.current.opacity = 0.25 + lanternFactor * 0.72
    }
  })

  return (
    <group>
      {/* Stone lanterns along paths, bridges, and staircases */}
      {lanternCoords.map((pos, idx) => (
        <PathStoneLantern key={idx} position={pos} />
      ))}

      {/* Instanced lantern fireboxes driven by day/night lanternFactor */}
      <instancedMesh ref={lanternBoxRef} args={[undefined, undefined, lanternCoords.length]}>
        <boxGeometry args={[0.37, 0.37, 0.37]} />
        <meshStandardMaterial
          ref={lanternBoxMatRef}
          color="#ffe6a8"
          emissive="#ffb43b"
          emissiveIntensity={2.6}
          roughness={0.22}
        />
      </instancedMesh>

      {/* Instanced soft warm lantern halos */}
      <instancedMesh ref={lanternHaloRef} args={[undefined, undefined, lanternCoords.length]}>
        <sphereGeometry args={[0.52, 10, 10]} />
        <meshBasicMaterial
          ref={lanternHaloMatRef}
          color="#ffc46b"
          transparent
          opacity={0.32}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Subtle glowing fireflies */}
      <instancedMesh ref={fireflyRef} args={[undefined, undefined, fireflies.length]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial
          ref={fireflyMatRef}
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Soft waterfall spray particles */}
      <instancedMesh ref={sprayRef} args={[undefined, undefined, sprayParticles.length]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#e8fcfd" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      {/* Warm sunset atmospheric motes */}
      <instancedMesh ref={moteRef} args={[undefined, undefined, dustMotes.length]}>
        <sphereGeometry args={[1, 5, 5]} />
        <meshBasicMaterial
          color="#ffd7a3"
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}
