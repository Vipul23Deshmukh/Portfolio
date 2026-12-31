import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  SUMMIT_OVERLOOK_ORIGIN,
  SUMMIT_PATH_END,
  SUMMIT_PATH_START,
  type SunsetHudState,
  type SunsetPhase,
} from '../components/sunsetTypes.ts'
import { getTerrainHeight } from './terrainMath.ts'

interface SummitSunsetProps {
  isActive: boolean
  skipSeq: number
  replaySeq: number
  onProgressChange: (progress: number) => void
  onHudChange: (hud: SunsetHudState) => void
}

interface FireworkParticle {
  active: boolean
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  life: number
  size: number
}

const MAX_PARTICLES = 240
const SEQUENCE_DURATION = 34.0
const FIREWORKS_START_T = 10.0

const FIREWORK_PALETTE = ['#ffe4ad', '#f2a7bb', '#7ef2e6', '#eab664', '#c79ef0']

export function SummitSunset({
  isActive,
  skipSeq,
  replaySeq,
  onProgressChange,
  onHudChange,
}: SummitSunsetProps) {
  const { camera } = useThree()
  const particlesRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const particles = useRef<FireworkParticle[]>(
    Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1.5,
      size: 0.35,
    })),
  )

  const elapsedRef = useRef(0)
  const burstCooldownRef = useRef(0.4)
  const burstIndexRef = useRef(0)
  const hudTimerRef = useRef(0)
  const tmpCamPos = useRef(new THREE.Vector3())
  const tmpCamLook = useRef(new THREE.Vector3())

  const pathMeta = useMemo(() => {
    const startY = getTerrainHeight(SUMMIT_PATH_START.x, SUMMIT_PATH_START.z) + 0.1
    const endY = SUMMIT_OVERLOOK_ORIGIN.y
    const length = Math.abs(SUMMIT_PATH_END.z - SUMMIT_PATH_START.z)
    const midZ = (SUMMIT_PATH_START.z + SUMMIT_PATH_END.z) * 0.5
    const midY = (startY + endY) * 0.5
    const slope = Math.atan2(endY - startY, length)
    return { startY, endY, length, midZ, midY, slope }
  }, [])

  // Reset when entering or replaying
  useEffect(() => {
    if (!isActive) {
      elapsedRef.current = 0
      for (const p of particles.current) p.active = false
      onProgressChange(0)
      return
    }
    elapsedRef.current = 0
    burstCooldownRef.current = 0.5
    burstIndexRef.current = 0
    for (const p of particles.current) p.active = false
    onProgressChange(0)
  }, [isActive, replaySeq, onProgressChange])

  // Skip to fireworks
  useEffect(() => {
    if (!isActive || skipSeq === 0) return
    elapsedRef.current = Math.max(elapsedRef.current, FIREWORKS_START_T + 1.5)
    burstCooldownRef.current = 0.05
  }, [isActive, skipSeq])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Update firework particles
    if (particlesRef.current) {
      let anyUpdated = false
      const list = particles.current
      for (let i = 0; i < list.length; i++) {
        const p = list[i]
        if (!p.active) {
          dummy.position.set(0, -100, 0)
          dummy.scale.setScalar(0.001)
          dummy.updateMatrix()
          particlesRef.current.setMatrixAt(i, dummy.matrix)
          continue
        }
        anyUpdated = true
        p.age += dt
        if (p.age >= p.life) {
          p.active = false
          dummy.position.set(0, -100, 0)
          dummy.scale.setScalar(0.001)
          dummy.updateMatrix()
          particlesRef.current.setMatrixAt(i, dummy.matrix)
          continue
        }
        p.vy -= 4.8 * dt
        p.vx *= 1 - 0.8 * dt
        p.vz *= 1 - 0.8 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt

        const fade = Math.sin((1 - p.age / p.life) * Math.PI * 0.5)
        dummy.position.set(p.x, p.y, p.z)
        dummy.scale.setScalar(p.size * fade)
        dummy.updateMatrix()
        particlesRef.current.setMatrixAt(i, dummy.matrix)
      }
      if (anyUpdated || isActive) {
        particlesRef.current.instanceMatrix.needsUpdate = true
      }
    }

    if (!isActive) return

    elapsedRef.current = Math.min(SEQUENCE_DURATION, elapsedRef.current + dt)
    const elapsed = elapsedRef.current
    const progress = elapsed / SEQUENCE_DURATION
    onProgressChange(progress)

    // Spawn firework bursts over the distant northern sea during fireworks/finale
    if (elapsed >= FIREWORKS_START_T && elapsed < SEQUENCE_DURATION - 1.5) {
      burstCooldownRef.current -= dt
      if (burstCooldownRef.current <= 0) {
        burstCooldownRef.current = elapsed > 24 ? 0.95 : 1.35
        const bi = burstIndexRef.current++
        const bx = -22 + ((bi * 17) % 40)
        const by = 22 + ((bi * 7) % 12)
        const bz = -102 - ((bi * 11) % 18)
        const colorHex = FIREWORK_PALETTE[bi % FIREWORK_PALETTE.length]
        const col = new THREE.Color(colorHex)

        let spawned = 0
        const list = particles.current
        for (let i = 0; i < list.length && spawned < 34; i++) {
          const p = list[i]
          if (p.active) continue
          const phi = Math.acos(1 - 2 * ((spawned + 0.5) / 34))
          const theta = Math.PI * (1 + Math.sqrt(5)) * spawned
          const speed = 7.5 + (spawned % 4) * 1.4
          p.active = true
          p.x = bx
          p.y = by
          p.z = bz
          p.vx = Math.sin(phi) * Math.cos(theta) * speed
          p.vy = Math.cos(phi) * speed + 2.2
          p.vz = Math.sin(phi) * Math.sin(theta) * speed
          p.age = 0
          p.life = 1.45 + (spawned % 3) * 0.25
          p.size = 0.42
          particlesRef.current?.setColorAt(i, col)
          spawned++
        }
        if (particlesRef.current?.instanceColor) {
          particlesRef.current.instanceColor.needsUpdate = true
        }
      }
    }

    // Serene overlook camera looking out over the northern sea
    tmpCamPos.current.set(
      SUMMIT_OVERLOOK_ORIGIN.x + 1.2,
      SUMMIT_OVERLOOK_ORIGIN.y + 2.1,
      SUMMIT_OVERLOOK_ORIGIN.z + 3.4,
    )
    tmpCamLook.current.set(
      SUMMIT_OVERLOOK_ORIGIN.x - 4.0,
      SUMMIT_OVERLOOK_ORIGIN.y + 4.5,
      SUMMIT_OVERLOOK_ORIGIN.z - 42.0,
    )
    camera.position.lerp(tmpCamPos.current, 1 - Math.exp(-3.5 * dt))
    camera.lookAt(tmpCamLook.current)

    // Throttled HUD update
    hudTimerRef.current += dt
    if (hudTimerRef.current >= 0.12 || elapsed >= SEQUENCE_DURATION) {
      hudTimerRef.current = 0
      let phase: SunsetPhase = 'sunset'
      let caption = 'Golden light softens across the northern horizon.'
      if (elapsed >= SEQUENCE_DURATION) {
        phase = 'finale'
        caption = 'Starlight settles calmly over the distant sea.'
      } else if (elapsed >= FIREWORKS_START_T) {
        phase = 'fireworks'
        caption = 'Lantern sparks blossom into fireworks above the waves.'
      } else if (elapsed >= 5.0) {
        caption = 'Deepening twilight paints the sky in violet and amber.'
      }
      onHudChange({ phase, progress, caption })
    }
  })

  return (
    <group>
      {/* Stone Pathway from Mountain Training Grounds up to Summit Overlook */}
      <group>
        <mesh
          position={[SUMMIT_PATH_START.x, pathMeta.midY - 0.35, pathMeta.midZ]}
          rotation={[pathMeta.slope, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[3.2, 0.7, pathMeta.length + 1.2]} />
          <meshStandardMaterial color="#4e485f" roughness={0.92} />
        </mesh>
        <mesh
          position={[SUMMIT_PATH_START.x, pathMeta.midY + 0.02, pathMeta.midZ]}
          rotation={[pathMeta.slope, 0, 0]}
          receiveShadow
        >
          <boxGeometry args={[2.7, 0.08, pathMeta.length + 0.8]} />
          <meshStandardMaterial color="#67607b" roughness={0.86} />
        </mesh>
      </group>

      {/* Scenic Stone Summit Overlook Facing the Sea */}
      <group
        position={[
          SUMMIT_OVERLOOK_ORIGIN.x,
          SUMMIT_OVERLOOK_ORIGIN.y,
          SUMMIT_OVERLOOK_ORIGIN.z,
        ]}
      >
        {/* Cliff stone foundation */}
        <mesh position={[0, -5.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.5, 5.8, 11.0, 20]} />
          <meshStandardMaterial color="#433d52" roughness={0.94} />
        </mesh>

        {/* Stone terrace deck */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[4.3, 4.5, 0.22, 24]} />
          <meshStandardMaterial color="#5e5770" roughness={0.86} />
        </mesh>

        {/* Golden compass inlay */}
        <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.3, 1.48, 28]} />
          <meshStandardMaterial color="#eab664" roughness={0.5} />
        </mesh>

        {/* Overlook stone lanterns & wooden railing facing the sea (-Z) */}
        {[-2.4, 2.4].map((lx) => (
          <group key={lx} position={[lx, 0.14, -2.6]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.18, 0.8, 6]} />
              <meshStandardMaterial color="#504963" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.92, 0]}>
              <boxGeometry args={[0.26, 0.26, 0.26]} />
              <meshStandardMaterial
                color="#ffe6a8"
                emissive="#ffb43b"
                emissiveIntensity={2.6}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 1.16, 0]}>
              <coneGeometry args={[0.34, 0.26, 6]} />
              <meshStandardMaterial color="#3d374c" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Wooden overlook rail facing the sea */}
        <mesh position={[0, 0.72, -3.55]} castShadow>
          <boxGeometry args={[4.4, 0.08, 0.1]} />
          <meshStandardMaterial color="#5c3828" roughness={0.82} />
        </mesh>
        {[-2.0, 0, 2.0].map((px) => (
          <mesh key={px} position={[px, 0.4, -3.55]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.72, 6]} />
            <meshStandardMaterial color="#4e2e20" roughness={0.85} />
          </mesh>
        ))}

        {/* Subtle golden interaction ring when idle */}
        {!isActive && (
          <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.85, 1.05, 28]} />
            <meshBasicMaterial
              color="#eab664"
              transparent
              opacity={0.45}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Lightweight Instanced Fireworks */}
      <instancedMesh
        ref={particlesRef}
        args={[undefined, undefined, MAX_PARTICLES]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}
