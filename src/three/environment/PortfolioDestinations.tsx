import { Billboard, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, RingGeometry } from 'three'
import { PORTFOLIO_DESTINATIONS, type PortfolioDestination } from '@/data/destinations'
import { playerRuntime } from '@/store/playerRuntime'
import { useGameStore } from '@/store/useGameStore'
import { heightAt } from './terrainMath'
import { GlowSprite } from './particles'

const RING_INNER = 1.55
const RING_OUTER = 2.05

function DestinationMarker({ destination, active }: { destination: PortfolioDestination; active: boolean }) {
  const groupRef = useRef<Group>(null)
  const ringRef = useRef<Mesh>(null)
  const orbRef = useRef<Mesh>(null)
  const haloRef = useRef<Mesh>(null)
  const baseY = useMemo(() => heightAt(destination.x, destination.z), [destination.x, destination.z])

  const materials = useMemo(() => {
    const accent = new Color(destination.accent)
    return {
      stone: new MeshStandardMaterial({ color: '#8f8a7f', roughness: 0.92, metalness: 0.02 }),
      stoneDark: new MeshStandardMaterial({ color: '#6f6a61', roughness: 0.96, metalness: 0.02 }),
      accent: new MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.9,
        roughness: 0.35,
        metalness: 0.15,
      }),
      halo: new MeshStandardMaterial({
        color: destination.accentSoft,
        emissive: accent,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.28,
        roughness: 0.4,
        metalness: 0,
        side: DoubleSide,
        depthWrite: false,
      }),
    }
  }, [destination.accent, destination.accentSoft])

  const ringGeometry = useMemo(() => new RingGeometry(RING_INNER, RING_OUTER, 48), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const pulse = 1 + Math.sin(t * 1.8 + destination.x * 0.2) * 0.04
    const activeBoost = active ? 1 : 0

    if (groupRef.current) {
      groupRef.current.position.y = baseY
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (0.12 + activeBoost * 0.25)
      const s = pulse + activeBoost * 0.08
      ringRef.current.scale.set(s, s, s)
    }
    if (orbRef.current) {
      orbRef.current.position.y = 1.95 + Math.sin(t * 1.7 + destination.z * 0.3) * 0.12
      const s = 1 + activeBoost * 0.22
      orbRef.current.scale.setScalar(s)
      const mat = orbRef.current.material as MeshStandardMaterial
      mat.emissiveIntensity = 1.1 + activeBoost * 1.4 + (Math.sin(t * 2.4) * 0.08 + 0.08)
    }
    if (haloRef.current) {
      const mat = haloRef.current.material as MeshStandardMaterial
      mat.opacity = 0.16 + activeBoost * 0.18 + (Math.sin(t * 1.6 + destination.x) * 0.02 + 0.02)
      mat.emissiveIntensity = 0.35 + activeBoost * 0.8
      haloRef.current.scale.setScalar(1 + activeBoost * 0.06)
    }
  })

  return (
    <group ref={groupRef} position={[destination.x, baseY, destination.z]} rotation={[0, destination.rotationY, 0]}>
      {/* Ground pad / interaction point */}
      <mesh position={[0, 0.04, 0]} receiveShadow material={materials.stoneDark}>
        <cylinderGeometry args={[2.35, 2.6, 0.18, 24]} />
      </mesh>
      <mesh position={[0, 0.14, 0]} receiveShadow material={materials.stone}>
        <cylinderGeometry args={[1.7, 1.95, 0.16, 24]} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={ringGeometry} material={materials.halo} />

      {/* Small plinth reserved for a future landmark/building */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow material={materials.stone}>
        <boxGeometry args={[0.95, 1.0, 0.95]} />
      </mesh>
      <mesh position={[0, 1.26, 0]} castShadow receiveShadow material={materials.stoneDark}>
        <boxGeometry args={[1.2, 0.16, 1.2]} />
      </mesh>

      {/* Accent inlays */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 1.15, 0.16, Math.sin(a) * 1.15]} material={materials.accent}>
          <boxGeometry args={[0.18, 0.06, 0.52]} />
        </mesh>
      ))}

      {/* Floating beacon orb */}
      <mesh ref={haloRef} position={[0, 1.95, 0]} material={materials.halo}>
        <sphereGeometry args={[0.52, 18, 18]} />
      </mesh>
      <mesh ref={orbRef} position={[0, 1.95, 0]} castShadow material={materials.accent}>
        <icosahedronGeometry args={[0.22, 0]} />
      </mesh>
      <GlowSprite position={[0, 1.95, 0]} color={destination.accent} scale={active ? 3.2 : 2.3} opacity={active ? 0.42 : 0.24} />

      {/* Subtle label (category signpost; no personal portfolio content) */}
      <Billboard position={[0, 3.05, 0]} follow lockX={false} lockY={false} lockZ={false}>
        <Text
          fontSize={0.28}
          color={destination.accentSoft}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#0b1f1a"
          fillOpacity={active ? 1 : 0.82}
        >
          {destination.label}
        </Text>
        <Text
          position={[0, -0.34, 0]}
          fontSize={0.14}
          color="#f4efe3"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.012}
          outlineColor="#0b1f1a"
          fillOpacity={active ? 0.95 : 0.62}
        >
          {active ? `${destination.area} • Future destination` : destination.area}
        </Text>
      </Billboard>
    </group>
  )
}

export function PortfolioDestinations() {
  const [nearbyId, setNearbyId] = useState<string | null>(null)

  useFrame(() => {
    const pos = playerRuntime.position
    let nearest: { id: PortfolioDestination['id']; dist: number } | null = null
    for (const dest of PORTFOLIO_DESTINATIONS) {
      const dist = Math.hypot(pos.x - dest.x, pos.z - dest.z)
      if (dist <= dest.radius + 2.4) {
        if (!nearest || dist < nearest.dist) nearest = { id: dest.id, dist }
      }
    }
    const next = nearest?.id ?? null
    setNearbyId((prev) => (prev === next ? prev : next))

    const store = useGameStore.getState()
    if (store.nearbyDestinationId !== next) {
      store.setNearbyDestinationId(next)
    }
  })

  const activeDestinationId = useGameStore((s) => s.activeDestinationId)

  return (
    <group name="portfolio-destinations">
      {PORTFOLIO_DESTINATIONS.map((destination) => (
        <DestinationMarker
          key={destination.id}
          destination={destination}
          active={nearbyId === destination.id || activeDestinationId === destination.id}
        />
      ))}
    </group>
  )
}
