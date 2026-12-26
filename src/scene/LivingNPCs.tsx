import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { type NpcId, NPCS, type NpcSpec } from '../components/npcs.ts'
import { getTerrainHeight } from './terrainMath.ts'

interface AnimeNpcProps {
  spec: NpcSpec
  isNearby: boolean
}

function AnimeNpc({ spec, isNearby }: AnimeNpcProps) {
  const upperRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const propRef = useRef<THREE.Group>(null)

  const y = useMemo(
    () => spec.fixedY ?? getTerrainHeight(spec.x, spec.z),
    [spec.fixedY, spec.x, spec.z],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + spec.x * 0.17
    if (upperRef.current) {
      upperRef.current.position.y = Math.sin(t * 1.9) * 0.014
      upperRef.current.rotation.y = Math.sin(t * 0.7) * 0.06
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.22 + Math.sin(t * 1.6) * (isNearby ? 0.12 : 0.04)
    }
    if (propRef.current && spec.accessory === 'orb') {
      propRef.current.rotation.y = t * 1.4
      propRef.current.position.y = -0.34 + Math.sin(t * 2.2) * 0.03
    }
  })

  return (
    <group position={[spec.x, y, spec.z]} rotation={[0, spec.rotationY, 0]} scale={1.04}>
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
        <group position={[-0.21, 1.33, 0]} rotation={[0.08, 0, -0.14]}>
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

        <group position={[0, 1.59, 0]}>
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
        <Html position={[0, 2.08, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-full border border-[#eab664]/60 bg-[#140e24]/88 px-3 py-1 text-center shadow-lg backdrop-blur-md">
            <p className="text-[11px] font-bold tracking-wide text-[#ffe4ad]">{spec.name}</p>
            <p className="text-[9px] font-medium text-[#cfc3dc]">{spec.role}</p>
          </div>
        </Html>
      )}
    </group>
  )
}

export function LivingNPCs({ nearbyNpc }: { nearbyNpc: NpcId | null }) {
  return (
    <group>
      {NPCS.map((npc) => (
        <AnimeNpc key={npc.id} spec={npc} isNearby={nearbyNpc === npc.id} />
      ))}
    </group>
  )
}
