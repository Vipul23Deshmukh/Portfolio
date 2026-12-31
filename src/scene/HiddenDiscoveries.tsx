import { useMemo } from 'react'
import * as THREE from 'three'
import { SCENIC_DISCOVERIES } from '../config/discoveryConfig.ts'
import { getTerrainHeight } from './terrainMath.ts'

export function HiddenDiscoveries() {
  const spots = useMemo(
    () =>
      SCENIC_DISCOVERIES.map((d) => ({
        ...d,
        y: Math.max(0.5, getTerrainHeight(d.x, d.z)),
      })),
    [],
  )

  return (
    <group>
      {spots.map((s) => (
        <group key={s.id} position={[s.x, s.y, s.z]}>
          {/* Mossy stone garden pad */}
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[1.55, 1.75, 0.14, 14]} />
            <meshStandardMaterial color="#4b5c54" roughness={0.9} />
          </mesh>
          {/* Small stone viewing bench */}
          <mesh position={[0, 0.28, 0.45]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.26, 0.42]} />
            <meshStandardMaterial color="#67607b" roughness={0.88} />
          </mesh>
          {/* Quiet spirit lantern */}
          <group position={[-0.72, 0.12, -0.45]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.14, 0.56, 6]} />
              <meshStandardMaterial color="#504963" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.66, 0]}>
              <boxGeometry args={[0.22, 0.22, 0.22]} />
              <meshStandardMaterial
                color="#d4fff9"
                emissive="#1eaab5"
                emissiveIntensity={1.9}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 0.88, 0]}>
              <coneGeometry args={[0.28, 0.2, 6]} />
              <meshStandardMaterial color="#3d374c" roughness={0.88} />
            </mesh>
          </group>
          {/* Subtle discovery shimmer ring */}
          <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 1.44, 24]} />
            <meshBasicMaterial
              color="#7ef2e6"
              transparent
              opacity={0.32}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
