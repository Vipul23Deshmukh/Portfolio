import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WeatherState } from '../config/weatherConfig.ts'

interface RainDrop {
  ox: number
  oy: number
  oz: number
  speed: number
}

const RAIN_COUNT = 200

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

export function WeatherSystem({
  weatherStateRef,
}: {
  weatherStateRef: React.RefObject<WeatherState>
}) {
  const { camera } = useThree()
  const rainRef = useRef<THREE.InstancedMesh>(null)
  const rainMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const sheenMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const drops = useMemo<RainDrop[]>(() => {
    return Array.from({ length: RAIN_COUNT }).map((_, i) => ({
      ox: (seededRandom(i * 4 + 1) - 0.5) * 34,
      oy: seededRandom(i * 4 + 2) * 18,
      oz: (seededRandom(i * 4 + 3) - 0.5) * 34,
      speed: 17 + seededRandom(i * 4 + 4) * 6,
    }))
  }, [])

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = clock.getElapsedTime()
    const ws = weatherStateRef.current

    if (rainMatRef.current) {
      rainMatRef.current.opacity = ws.rainIntensity * 0.42
    }
    if (sheenMatRef.current) {
      // Subtle wet-surface atmospheric sheen over the island during rain/storm
      sheenMatRef.current.opacity = ws.rainIntensity * 0.09
    }

    if (rainRef.current) {
      if (ws.rainIntensity <= 0.02) {
        rainRef.current.visible = false
        return
      }
      rainRef.current.visible = true
      const cx = camera.position.x
      const cz = camera.position.z
      const baseY = Math.max(2, camera.position.y - 6)

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const y = baseY + (((d.oy - t * d.speed) % 18 + 18) % 18)
        dummy.position.set(cx + d.ox, y, cz + d.oz)
        dummy.rotation.set(0, 0, 0.08)
        dummy.scale.set(1, 0.7 + ws.rainIntensity * 0.5, 1)
        dummy.updateMatrix()
        rainRef.current.setMatrixAt(i, dummy.matrix)
      }
      rainRef.current.instanceMatrix.needsUpdate = true
      void dt
    }
  })

  return (
    <group>
      {/* Lightweight instanced rain streaks following camera */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, RAIN_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.022, 0.72, 0.022]} />
        <meshBasicMaterial
          ref={rainMatRef}
          color="#cce8ff"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Subtle wet-surface sheen plane over coastal water/shore */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[62, 32]} />
        <meshBasicMaterial
          ref={sheenMatRef}
          color="#9ec4ff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
