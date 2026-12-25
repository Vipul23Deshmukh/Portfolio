import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { TEMPLE_PLATFORMS } from './terrainMath.ts'

export interface PlayerAvatarProps {
  position?: [number, number, number]
  rotationY?: number
  scale?: number
  isMoving?: boolean
  isSprinting?: boolean
  isGrounded?: boolean
}

export function PlayerAvatar({
  position,
  rotationY = -0.28,
  scale = 1.05,
  isMoving = false,
  isSprinting = false,
  isGrounded = true,
}: PlayerAvatarProps) {
  const upperBodyRef = useRef<THREE.Group>(null)
  const capeRef = useRef<THREE.Group>(null)
  const leftLegRef = useRef<THREE.Group>(null)
  const rightLegRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)

  const defaultPos = useMemo<[number, number, number]>(() => {
    const central = TEMPLE_PLATFORMS.find((p) => p.id === 'central')!
    // Grounded on central plaza sandstone surface (p.elevation + 0.17), SE of the pagoda lantern
    return [central.x + 1.85, central.elevation + 0.17, central.z + 1.65]
  }, [])

  const spawnPos = position ?? defaultPos

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const strideFreq = isSprinting ? 11.5 : 7.5
    const strideAmp = isMoving && isGrounded ? (isSprinting ? 0.58 : 0.38) : 0
    const swing = Math.sin(t * strideFreq) * strideAmp

    if (upperBodyRef.current) {
      upperBodyRef.current.position.y = isMoving
        ? Math.abs(Math.sin(t * strideFreq)) * 0.03
        : Math.sin(t * 1.8) * 0.012
    }
    if (capeRef.current) {
      const baseCape = isMoving ? (isSprinting ? 0.48 : 0.3) : 0.14
      capeRef.current.rotation.x = baseCape + Math.sin(t * (isSprinting ? 6.0 : 2.1)) * 0.055
      capeRef.current.rotation.z = Math.cos(t * 1.6) * 0.025
    }
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = !isGrounded ? 0.25 : swing
      rightLegRef.current.rotation.x = !isGrounded ? -0.22 : -swing
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = !isGrounded ? -0.35 : 0.08 - swing * 0.75
      rightArmRef.current.rotation.x = !isGrounded ? -0.35 : 0.08 + swing * 0.75
    }
  })

  return (
    <group position={spawnPos} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Legs & Traveler Boots */}
      {[-0.1, 0.1].map((lx, idx) => (
        <group
          key={idx}
          ref={idx === 0 ? leftLegRef : rightLegRef}
          position={[lx, 0.85, 0]}
        >
          <group position={[0, -0.85, 0]}>
          {/* Boot sole & foot */}
          <mesh position={[0, 0.04, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.11, 0.08, 0.2]} />
            <meshStandardMaterial color="#231f33" roughness={0.75} />
          </mesh>
          {/* Knee-high boot shaft */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.062, 0.052, 0.42, 10]} />
            <meshStandardMaterial color="#2c2740" roughness={0.7} />
          </mesh>
          {/* Gold boot cuff trim */}
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.066, 0.05, 10]} />
            <meshStandardMaterial color="#eab664" metalness={0.68} roughness={0.28} />
          </mesh>
          {/* Cream fitted trousers */}
          <mesh position={[0, 0.68, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.06, 0.4, 10]} />
            <meshStandardMaterial color="#efe8dc" roughness={0.78} />
          </mesh>
          </group>
        </group>
      ))}

      {/* Upper Body (subtle idle breathing) */}
      <group ref={upperBodyRef}>
        {/* Pelvis / Coat skirt */}
        <mesh position={[0, 0.88, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.19, 0.22, 12]} />
          <meshStandardMaterial color="#f5efe6" roughness={0.74} />
        </mesh>

        {/* Gold belt & waist sash */}
        <mesh position={[0, 0.96, 0]} castShadow>
          <cylinderGeometry args={[0.155, 0.155, 0.055, 12]} />
          <meshStandardMaterial color="#eab664" metalness={0.7} roughness={0.28} />
        </mesh>

        {/* Fantasy hip accessory: glowing aqua charm & leather pouch */}
        <mesh position={[0.16, 0.92, 0.05]} castShadow>
          <boxGeometry args={[0.06, 0.09, 0.08]} />
          <meshStandardMaterial color="#4a332b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.16, 0.92, 0.06]}>
          <octahedronGeometry args={[0.045, 0]} />
          <meshStandardMaterial
            color="#7ef2e6"
            emissive="#24c4cc"
            emissiveIntensity={1.4}
            roughness={0.2}
          />
        </mesh>

        {/* White/cream tunic torso */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.14, 0.42, 12]} />
          <meshStandardMaterial color="#f6f0e8" roughness={0.72} />
        </mesh>

        {/* Deep navy inner vest & gold chest trim */}
        <mesh position={[0, 1.2, 0.04]} castShadow>
          <boxGeometry args={[0.16, 0.34, 0.22]} />
          <meshStandardMaterial color="#252238" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.28, 0.155]} castShadow>
          <octahedronGeometry args={[0.042, 0]} />
          <meshStandardMaterial color="#eab664" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* High collar with gold trim */}
        <mesh position={[0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.12, 0.08, 12]} />
          <meshStandardMaterial color="#f5efe6" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.42, 0]}>
          <torusGeometry args={[0.105, 0.014, 8, 16]} />
          <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.26} />
        </mesh>

        {/* Shoulder pauldrons / gold clasps */}
        {[-0.2, 0.2].map((sx, idx) => (
          <mesh key={idx} position={[sx, 1.37, 0]} castShadow>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#eab664" metalness={0.7} roughness={0.28} />
          </mesh>
        ))}

        {/* Arms & Gauntlets */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            ref={side === -1 ? leftArmRef : rightArmRef}
            position={[side * 0.22, 1.34, 0]}
            rotation={[0.08, 0, side * 0.14]}
          >
            {/* Upper sleeve */}
            <mesh position={[0, -0.14, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.046, 0.26, 10]} />
              <meshStandardMaterial color="#f5efe6" roughness={0.74} />
            </mesh>
            {/* Dark bracer with gold band */}
            <mesh position={[0, -0.34, 0]} castShadow>
              <cylinderGeometry args={[0.044, 0.038, 0.18, 10]} />
              <meshStandardMaterial color="#27233a" roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.26, 0]}>
              <cylinderGeometry args={[0.048, 0.048, 0.03, 10]} />
              <meshStandardMaterial color="#eab664" metalness={0.7} roughness={0.28} />
            </mesh>
            {/* Gloved hand */}
            <mesh position={[0, -0.45, 0]} castShadow>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#2c2740" roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* Flowing Cape */}
        <group ref={capeRef} position={[0, 1.38, -0.11]}>
          {/* Outer cream-white cape */}
          <mesh position={[0, -0.48, -0.06]} rotation={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.96, 0.035]} />
            <meshStandardMaterial color="#f4ede2" roughness={0.75} />
          </mesh>
          {/* Gold-trimmed lower cape hem */}
          <mesh position={[0, -0.94, -0.095]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.44, 0.06, 0.04]} />
            <meshStandardMaterial color="#eab664" metalness={0.65} roughness={0.3} />
          </mesh>
          {/* Inner warm gold/amber cape lining */}
          <mesh position={[0, -0.47, -0.04]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.36, 0.9, 0.015]} />
            <meshStandardMaterial color="#c98e46" roughness={0.7} />
          </mesh>
        </group>

        {/* Neck & Head */}
        <mesh position={[0, 1.46, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.06, 0.1, 10]} />
          <meshStandardMaterial color="#fce0cd" roughness={0.75} />
        </mesh>

        <group position={[0, 1.61, 0]}>
          {/* Anime-proportioned head */}
          <mesh castShadow>
            <sphereGeometry args={[0.145, 16, 14]} />
            <meshStandardMaterial color="#fce0cd" roughness={0.72} />
          </mesh>

          {/* Golden Eyes & Catchlights */}
          {[-0.052, 0.052].map((ex, idx) => (
            <group key={idx} position={[ex, -0.01, 0.132]}>
              {/* Golden iris */}
              <mesh>
                <sphereGeometry args={[0.024, 10, 10]} />
                <meshStandardMaterial
                  color="#f2b63d"
                  emissive="#c98316"
                  emissiveIntensity={0.35}
                  roughness={0.3}
                />
              </mesh>
              {/* Eye highlight */}
              <mesh position={[0.008, 0.008, 0.018]}>
                <sphereGeometry args={[0.007, 6, 6]} />
                <meshBasicMaterial color="#fff9e0" />
              </mesh>
            </group>
          ))}

          {/* Layered Blonde Hair */}
          {/* Crown & back hair volume */}
          <mesh position={[0, 0.03, -0.015]} castShadow>
            <sphereGeometry args={[0.158, 14, 12]} />
            <meshStandardMaterial color="#f0cc73" roughness={0.62} />
          </mesh>
          {/* Swept front bangs */}
          {[
            [-0.07, 0.07, 0.11, 0.18, 0.2],
            [0.0, 0.085, 0.115, 0.05, -0.12],
            [0.07, 0.07, 0.11, -0.18, -0.22],
          ].map(([bx, by, bz, rz, rx], idx) => (
            <mesh
              key={`bang-${idx}`}
              position={[bx, by, bz]}
              rotation={[rx + 0.35, 0, rz]}
              castShadow
            >
              <coneGeometry args={[0.052, 0.16, 6]} />
              <meshStandardMaterial color="#f5d584" roughness={0.58} />
            </mesh>
          ))}
          {/* Side locks framing face */}
          {[-0.125, 0.125].map((sx, idx) => (
            <mesh
              key={`side-${idx}`}
              position={[sx, -0.03, 0.05]}
              rotation={[0.15, 0, idx === 0 ? 0.14 : -0.14]}
              castShadow
            >
              <coneGeometry args={[0.045, 0.22, 6]} />
              <meshStandardMaterial color="#ebc465" roughness={0.62} />
            </mesh>
          ))}
          {/* Crown spikes & flowing back braid */}
          <mesh position={[0.03, 0.17, -0.02]} rotation={[-0.25, 0, -0.3]} castShadow>
            <coneGeometry args={[0.048, 0.15, 6]} />
            <meshStandardMaterial color="#f5d584" roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.11, -0.14]} rotation={[0.3, 0, 0]} castShadow>
            <coneGeometry args={[0.055, 0.28, 7]} />
            <meshStandardMaterial color="#e5bc5b" roughness={0.64} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
