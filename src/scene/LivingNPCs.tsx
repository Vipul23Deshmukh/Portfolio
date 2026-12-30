import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { type NpcId, NPCS, type NpcSpec } from '../components/npcs.ts'
import { getTerrainHeight } from './terrainMath.ts'

interface AnimeNpcProps {
  spec: NpcSpec
  index: number
  isNearby: boolean
}

function AnimeNpc({ spec, index, isNearby }: AnimeNpcProps) {
  const upperRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const propRef = useRef<THREE.Group>(null)
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const y = useMemo(
    () => spec.fixedY ?? getTerrainHeight(spec.x, spec.z),
    [spec.fixedY, spec.x, spec.z],
  )

  const seed = Math.abs(spec.x * 0.37 + spec.z * 0.23) + index * 1.7
  const tempo = 0.86 + (index % 4) * 0.07

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + seed
    const nearbyBoost = isNearby ? 1.25 : 1.0

    // Gentle breathing and natural torso sway
    if (upperRef.current) {
      upperRef.current.position.y = Math.sin(t * 1.85 * tempo) * 0.013
      upperRef.current.rotation.x = Math.sin(t * 1.85 * tempo - 0.5) * 0.018
      upperRef.current.rotation.y =
        Math.sin(t * 0.65 * tempo) * 0.055 + Math.sin(t * 0.31) * 0.025
    }

    // Occasional head turns, gentle tilts, and looking around
    if (headRef.current) {
      const lookYaw = Math.sin(t * 0.42) * 0.14 + Math.sin(t * 0.19 + 1.2) * 0.12
      const lookPitch = Math.sin(t * 0.55 + 0.6) * 0.045
      const tiltRoll =
        spec.accessory === 'kitsune'
          ? Math.sin(t * 0.75) * 0.085
          : Math.sin(t * 0.38 + 2.0) * 0.035

      headRef.current.rotation.y = isNearby ? lookYaw * 0.45 : lookYaw
      headRef.current.rotation.x =
        spec.accessory === 'spyglass'
          ? lookPitch - Math.max(0, Math.sin(t * 0.45 + 0.8)) * 0.08
          : lookPitch
      headRef.current.rotation.z = tiltRoll
    }

    // Subtle left-arm counter-balance
    if (leftArmRef.current) {
      const leftSwing =
        spec.accessory === 'kitsune'
          ? Math.sin(t * 1.7) * 0.06
          : Math.sin(t * 1.2 * tempo + 1.0) * 0.035
      leftArmRef.current.rotation.x = 0.08 + leftSwing
      leftArmRef.current.rotation.z =
        spec.accessory === 'orb'
          ? -0.14 - Math.sin(t * 1.3) * 0.04
          : -0.14 + Math.sin(t * 0.9 * tempo) * 0.02
    }

    // Character-specific right-arm and accessory gestures
    if (rightArmRef.current) {
      if (spec.accessory === 'fan') {
        rightArmRef.current.rotation.x = -0.26 + Math.sin(t * 2.1) * (isNearby ? 0.14 : 0.07)
      } else if (spec.accessory === 'spyglass') {
        const scan = Math.max(0, Math.sin(t * 0.45 + 0.8))
        rightArmRef.current.rotation.x = -0.22 - scan * 0.35 + Math.sin(t * 1.4) * 0.03
      } else if (spec.accessory === 'scroll') {
        rightArmRef.current.rotation.x = -0.28 + Math.sin(t * 1.1) * 0.04 * nearbyBoost
      } else if (spec.accessory === 'orb') {
        rightArmRef.current.rotation.x = -0.32 + Math.sin(t * 1.5) * 0.06 * nearbyBoost
      } else if (spec.accessory === 'staff') {
        rightArmRef.current.rotation.x = -0.18 + Math.sin(t * 1.0) * 0.025
      } else {
        rightArmRef.current.rotation.x = -0.22 + Math.sin(t * 1.6) * (isNearby ? 0.1 : 0.045)
      }
    }

    if (propRef.current) {
      if (spec.accessory === 'orb') {
        propRef.current.rotation.y = t * 1.4
        propRef.current.position.y = -0.34 + Math.sin(t * 2.2) * 0.03
      } else if (spec.accessory === 'fan') {
        propRef.current.rotation.z = Math.sin(t * 2.6) * 0.16
      }
    }

    if (ringMatRef.current) {
      ringMatRef.current.opacity = isNearby
        ? 0.55 + Math.sin(t * 3.5) * 0.12
        : 0.2 + Math.sin(t * 2.0) * 0.06
    }
  })

  return (
    <group position={[spec.x, y, spec.z]} rotation={[0, spec.rotationY, 0]} scale={1.04}>
      {/* Subtle Interaction Aura Ring */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.56, 0.7, 28]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={spec.accentColor}
          transparent
          opacity={0.22}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Legs / Hakama / Boots */}
      {[-0.09, 0.09].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          <mesh position={[0, 0.04, 0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.08, 0.18]} />
            <meshStandardMaterial color="#231f33" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.72, 10]} />
            <meshStandardMaterial color={spec.outfitSecondary} roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Upper Body with gentle idle breathing */}
      <group ref={upperRef}>
        {/* Lower robe / coat skirt */}
        <mesh position={[0, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.21, 0.26, 12]} />
          <meshStandardMaterial color={spec.outfitPrimary} roughness={0.74} />
        </mesh>

        {/* Obi / Waist Sash */}
        <mesh position={[0, 0.96, 0]} castShadow>
          <cylinderGeometry args={[0.155, 0.155, 0.07, 12]} />
          <meshStandardMaterial color={spec.accentColor} metalness={0.5} roughness={0.35} />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.165, 0.14, 0.4, 12]} />
          <meshStandardMaterial color={spec.outfitPrimary} roughness={0.72} />
        </mesh>

        {/* Inner collar / lapel */}
        <mesh position={[0, 1.24, 0.06]} castShadow>
          <boxGeometry args={[0.12, 0.28, 0.18]} />
          <meshStandardMaterial color={spec.outfitSecondary} roughness={0.72} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.21, 1.33, 0]} rotation={[0.08, 0, -0.14]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 0.34, 10]} />
            <meshStandardMaterial color={spec.outfitPrimary} roughness={0.74} />
          </mesh>
          <mesh position={[0, -0.38, 0]} castShadow>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial color="#fce0cd" roughness={0.74} />
          </mesh>
        </group>

        {/* Right Arm + Character Accessory */}
        <group ref={rightArmRef} position={[0.21, 1.33, 0]} rotation={[-0.22, 0, 0.12]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 0.34, 10]} />
            <meshStandardMaterial color={spec.outfitPrimary} roughness={0.74} />
          </mesh>
          <mesh position={[0, -0.38, 0]} castShadow>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial color="#fce0cd" roughness={0.74} />
          </mesh>

          <group ref={propRef} position={[0, -0.38, 0.12]}>
            {spec.accessory === 'fan' && (
              <mesh rotation={[0.5, 0, 0.2]} castShadow>
                <cylinderGeometry args={[0.18, 0.02, 0.02, 8, 1, false, 0, Math.PI * 0.85]} />
                <meshStandardMaterial color="#f7c8d6" roughness={0.6} side={THREE.DoubleSide} />
              </mesh>
            )}
            {spec.accessory === 'spyglass' && (
              <mesh rotation={[1.1, 0, 0]} castShadow>
                <cylinderGeometry args={[0.032, 0.022, 0.26, 8]} />
                <meshStandardMaterial color="#dca552" metalness={0.7} roughness={0.3} />
              </mesh>
            )}
            {spec.accessory === 'scroll' && (
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 0.28, 8]} />
                <meshStandardMaterial color="#e8dfd2" roughness={0.78} />
              </mesh>
            )}
            {spec.accessory === 'orb' && (
              <mesh>
                <octahedronGeometry args={[0.085, 0]} />
                <meshStandardMaterial
                  color="#7ef9f0"
                  emissive="#1ecad3"
                  emissiveIntensity={2.0}
                  roughness={0.2}
                />
              </mesh>
            )}
            {spec.accessory === 'staff' && (
              <mesh position={[0, 0.25, 0.05]} castShadow>
                <cylinderGeometry args={[0.024, 0.026, 1.55, 8]} />
                <meshStandardMaterial color="#5c3828" roughness={0.78} />
              </mesh>
            )}
          </group>
        </group>

        {/* Neck & Anime Head */}
        <mesh position={[0, 1.44, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.058, 0.1, 10]} />
          <meshStandardMaterial color="#fce0cd" roughness={0.74} />
        </mesh>

        <group ref={headRef} position={[0, 1.59, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 16, 14]} />
            <meshStandardMaterial color="#fce0cd" roughness={0.72} />
          </mesh>

          {/* Expressive Eyes */}
          {[-0.05, 0.05].map((ex, idx) => (
            <group key={idx} position={[ex, -0.01, 0.128]}>
              <mesh>
                <sphereGeometry args={[0.022, 10, 10]} />
                <meshStandardMaterial color={spec.accentColor} roughness={0.35} />
              </mesh>
              <mesh position={[0.006, 0.006, 0.016]}>
                <sphereGeometry args={[0.006, 6, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}

          {/* Hair */}
          <mesh position={[0, 0.03, -0.015]} castShadow>
            <sphereGeometry args={[0.154, 14, 12]} />
            <meshStandardMaterial color={spec.hairColor} roughness={0.62} />
          </mesh>
          {[-0.065, 0, 0.065].map((bx, idx) => (
            <mesh
              key={idx}
              position={[bx, 0.075, 0.108]}
              rotation={[0.35, 0, (idx - 1) * -0.18]}
              castShadow
            >
              <coneGeometry args={[0.048, 0.14, 6]} />
              <meshStandardMaterial color={spec.hairColor} roughness={0.6} />
            </mesh>
          ))}

          {/* Kitsune Mask / Ears for Sora */}
          {spec.accessory === 'kitsune' && (
            <group position={[0.11, 0.11, 0.06]} rotation={[0, 0.4, -0.35]}>
              <mesh>
                <boxGeometry args={[0.11, 0.11, 0.05]} />
                <meshStandardMaterial color="#f5ede2" roughness={0.65} />
              </mesh>
              {[-0.03, 0.03].map((ex) => (
                <mesh key={ex} position={[ex, 0.07, 0]}>
                  <coneGeometry args={[0.025, 0.07, 4]} />
                  <meshStandardMaterial color="#c92e42" roughness={0.6} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      </group>

      {/* Nearby Name Label */}
      {isNearby && (
        <Html position={[0, 2.12, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-2xl border border-[#eab664]/65 bg-[#140e24]/90 px-3 py-1.5 text-center shadow-lg backdrop-blur-md">
            <p className="text-[11px] font-bold tracking-wide text-[#ffe4ad]">{spec.name}</p>
            <p className="text-[9px] font-medium text-[#cfc3dc]">{spec.role}</p>
            <p className="mt-0.5 text-[9px] font-semibold tracking-wider text-[#7ef2e6] uppercase">
              Press E to talk
            </p>
          </div>
        </Html>
      )}
    </group>
  )
}

export function LivingNPCs({ nearbyNpc }: { nearbyNpc: NpcId | null }) {
  return (
    <group>
      {NPCS.map((npc, index) => (
        <AnimeNpc key={npc.id} spec={npc} index={index} isNearby={nearbyNpc === npc.id} />
      ))}
    </group>
  )
}
