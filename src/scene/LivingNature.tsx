import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WorldLightingState } from '../config/dayNightConfig.ts'
import { getTerrainHeight } from './terrainMath.ts'

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

const BUTTERFLY_COUNT = 16
const BIRD_COUNT = 10
const LEAF_COUNT = 26

export function LivingNature({
  worldStateRef,
}: {
  worldStateRef: React.RefObject<WorldLightingState>
}) {
  const butterflyRef = useRef<THREE.InstancedMesh>(null)
  const birdRef = useRef<THREE.InstancedMesh>(null)
  const leafRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const butterflies = useMemo(() => {
    const spots: Array<[number, number]> = [
      [-30, 25],
      [-17.5, 29.5],
      [-8, 12],
      [42, -2],
      [-18, -2],
    ]
    return Array.from({ length: BUTTERFLY_COUNT }).map((_, i) => {
      const [sx, sz] = spots[i % spots.length]
      const x = sx + (seededRandom(i * 5 + 1) - 0.5) * 8
      const z = sz + (seededRandom(i * 5 + 2) - 0.5) * 8
      const y = Math.max(1.2, getTerrainHeight(x, z)) + 0.8 + seededRandom(i * 5 + 3) * 1.4
      return {
        x,
        y,
        z,
        phase: seededRandom(i * 5 + 4) * Math.PI * 2,
        speed: 0.9 + seededRandom(i * 5 + 5) * 0.7,
      }
    })
  }, [])

  const birds = useMemo(() => {
    return Array.from({ length: BIRD_COUNT }).map((_, i) => ({
      radius: 24 + (i % 4) * 10,
      height: 22 + (i % 3) * 4.5,
      speed: 0.12 + (i % 3) * 0.035,
      phase: (i / BIRD_COUNT) * Math.PI * 2,
    }))
  }, [])

  const leaves = useMemo(() => {
    return Array.from({ length: LEAF_COUNT }).map((_, i) => ({
      x: (seededRandom(900 + i * 4) - 0.5) * 64,
      y: 3 + seededRandom(900 + i * 4 + 1) * 12,
      z: (seededRandom(900 + i * 4 + 2) - 0.5) * 52,
      phase: seededRandom(900 + i * 4 + 3) * Math.PI * 2,
      speed: 0.7 + seededRandom(900 + i * 4 + 4) * 0.5,
    }))
  }, [])

  useEffect(() => {
    if (butterflyRef.current) {
      const palette = ['#ffe4ad', '#f2a7bb', '#98f7ef', '#fde2f0']
      const c = new THREE.Color()
      for (let i = 0; i < BUTTERFLY_COUNT; i++) {
        c.set(palette[i % palette.length])
        butterflyRef.current.setColorAt(i, c)
      }
      if (butterflyRef.current.instanceColor) {
        butterflyRef.current.instanceColor.needsUpdate = true
      }
    }
    if (leafRef.current) {
      const palette = ['#d9534f', '#eab664', '#f2a7bb', '#c92e42']
      const c = new THREE.Color()
      for (let i = 0; i < LEAF_COUNT; i++) {
        c.set(palette[i % palette.length])
        leafRef.current.setColorAt(i, c)
      }
      if (leafRef.current.instanceColor) {
        leafRef.current.instanceColor.needsUpdate = true
      }
    }
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const dayFactor = 1 - Math.min(1, worldStateRef.current.starOpacity * 1.1)

    if (butterflyRef.current) {
      for (let i = 0; i < butterflies.length; i++) {
        const b = butterflies[i]
        const flap = 0.35 + Math.abs(Math.sin(t * 11 + b.phase)) * 0.75
        dummy.position.set(
          b.x + Math.sin(t * b.speed + b.phase) * 1.4,
          b.y + Math.sin(t * 2.2 + b.phase) * 0.32,
          b.z + Math.cos(t * b.speed * 0.8 + b.phase) * 1.4,
        )
        dummy.rotation.set(0.2, t * b.speed + b.phase, 0)
        dummy.scale.set(0.16 * dayFactor, 0.12 * flap * dayFactor, 0.14 * dayFactor)
        dummy.updateMatrix()
        butterflyRef.current.setMatrixAt(i, dummy.matrix)
      }
      butterflyRef.current.instanceMatrix.needsUpdate = true
    }

    if (birdRef.current) {
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i]
        const ang = t * b.speed + b.phase
        const x = Math.cos(ang) * b.radius
        const z = Math.sin(ang) * b.radius
        const y = b.height + Math.sin(t * 1.3 + b.phase) * 0.8
        dummy.position.set(x, y, z)
        dummy.rotation.set(0, -ang, Math.sin(t * 4.5 + b.phase) * 0.12)
        dummy.scale.setScalar(0.35 + 0.65 * dayFactor)
        dummy.updateMatrix()
        birdRef.current.setMatrixAt(i, dummy.matrix)
      }
      birdRef.current.instanceMatrix.needsUpdate = true
    }

    if (leafRef.current) {
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i]
        const y = ((l.y - t * l.speed) % 12 + 12) % 12 + 1.0
        const x = ((l.x + t * 0.55 + 32) % 64 + 64) % 64 - 32 + Math.sin(t * 1.1 + l.phase) * 1.2
        const z = ((l.z + t * 0.25 + 26) % 52 + 52) % 52 - 26 + Math.cos(t * 0.9 + l.phase) * 1.0
        dummy.position.set(x, y, z)
        dummy.rotation.set(t + l.phase, t * 0.8, Math.sin(t * 1.5 + l.phase))
        dummy.scale.setScalar(0.14)
        dummy.updateMatrix()
        leafRef.current.setMatrixAt(i, dummy.matrix)
      }
      leafRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <instancedMesh ref={butterflyRef} args={[undefined, undefined, BUTTERFLY_COUNT]}>
        <planeGeometry args={[1, 0.7]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>

      <instancedMesh ref={birdRef} args={[undefined, undefined, BIRD_COUNT]}>
        <coneGeometry args={[0.24, 0.75, 4]} />
        <meshStandardMaterial color="#f5ede2" roughness={0.7} />
      </instancedMesh>

      <instancedMesh ref={leafRef} args={[undefined, undefined, LEAF_COUNT]}>
        <planeGeometry args={[1, 0.65]} />
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.85} />
      </instancedMesh>
    </group>
  )
}
