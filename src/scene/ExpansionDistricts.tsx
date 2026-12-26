import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight } from './terrainMath.ts'

function createCurvedRoofGeo(width: number, depth: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 14, 14)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const halfW = width * 0.5
  const halfD = depth * 0.5
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const nx = Math.abs(x) / halfW
    const nz = Math.abs(z) / halfD
    const edgeDist = Math.max(nx, nz)
    const slope = Math.pow(Math.max(0, 1 - edgeDist), 1.48) * height
    const cornerLift = Math.pow(nx * nz, 1.5) * height * 0.48
    pos.setY(i, slope + cornerLift)
  }
  geo.computeVertexNormals()
  return geo
}

function DistrictRoof({
  width,
  depth,
  height,
  position = [0, 0, 0],
  ridgeAccent = true,
}: {
  width: number
  depth: number
  height: number
  position?: [number, number, number]
  ridgeAccent?: boolean
}) {
  const geo = useMemo(() => createCurvedRoofGeo(width, depth, height), [width, depth, height])
  return (
    <group position={position}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#1a5853" roughness={0.58} metalness={0.14} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[width * 0.82, 0.07, depth * 0.82]} />
        <meshStandardMaterial color="#dca552" metalness={0.55} roughness={0.34} />
      </mesh>
      {ridgeAccent && (
        <mesh position={[0, height + 0.06, 0]} castShadow>
          <boxGeometry args={[width * 0.44, 0.14, 0.2]} />
          <meshStandardMaterial color="#dca552" metalness={0.62} roughness={0.3} />
        </mesh>
      )}
    </group>
  )
}

function DistrictTorii({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number]
  rotationY?: number
  scale?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {[-1.35, 1.35].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.28, 0.38, 10]} />
            <meshStandardMaterial color="#3c344d" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.15, 2.75, 10]} />
            <meshStandardMaterial color="#c92e42" roughness={0.48} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.42, 0]} castShadow>
        <boxGeometry args={[3.35, 0.16, 0.2]} />
        <meshStandardMaterial color="#c92e42" roughness={0.46} />
      </mesh>
      <mesh position={[0, 2.94, 0]} castShadow>
        <boxGeometry args={[4.05, 0.22, 0.28]} />
        <meshStandardMaterial color="#c92e42" roughness={0.46} />
      </mesh>
      <mesh position={[0, 3.09, 0]} castShadow>
        <boxGeometry args={[4.2, 0.11, 0.32]} />
        <meshStandardMaterial color="#1b4d49" roughness={0.55} />
      </mesh>
    </group>
  )
}

function DistrictLantern({
  position,
  scale = 0.9,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.3, 6]} />
        <meshStandardMaterial color="#4e485f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.11, 0.14, 0.72, 6]} />
        <meshStandardMaterial color="#5d5670" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <boxGeometry args={[0.32, 0.32, 0.32]} />
        <meshStandardMaterial
          color="#ffe6a8"
          emissive="#ffb43b"
          emissiveIntensity={2.4}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 1.38, 0]}>
        <coneGeometry args={[0.4, 0.3, 6]} />
        <meshStandardMaterial color="#403b4f" roughness={0.88} />
      </mesh>
    </group>
  )
}

function MachiyaCottage({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number]
  rotationY?: number
  scale?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Stone foundation */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.5, 3.2]} />
        <meshStandardMaterial color="#4b425c" roughness={0.9} />
      </mesh>
      {/* Timber & shoji walls */}
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 1.75, 2.7]} />
        <meshStandardMaterial color="#efe3d4" roughness={0.78} />
      </mesh>
      {/* Warm glowing shoji door/window */}
      <mesh position={[0, 1.15, 1.36]}>
        <planeGeometry args={[1.5, 1.25]} />
        <meshStandardMaterial
          color="#ffe8b8"
          emissive="#ffb057"
          emissiveIntensity={1.1}
          roughness={0.4}
        />
      </mesh>
      {/* Dark timber corner posts */}
      {[-1.82, 1.82].map((px) =>
        [-1.32, 1.32].map((pz) => (
          <mesh key={`${px}-${pz}`} position={[px, 1.25, pz]} castShadow>
            <boxGeometry args={[0.16, 1.8, 0.16]} />
            <meshStandardMaterial color="#3c262e" roughness={0.74} />
          </mesh>
        )),
      )}
      <DistrictRoof width={5.0} depth={4.0} height={1.25} position={[0, 2.15, 0]} />
    </group>
  )
}

function SakuraVillage() {
  const cY = getTerrainHeight(-32.0, 26.5)
  const cot1Y = getTerrainHeight(-36.2, 23.5)
  const cot2Y = getTerrainHeight(-34.5, 30.3)
  const stallY = getTerrainHeight(-28.2, 23.9)

  return (
    <group>
      {/* Lantern Square paving */}
      <mesh position={[-32.0, cY + 0.04, 26.5]} receiveShadow>
        <cylinderGeometry args={[3.5, 3.8, 0.16, 8]} />
        <meshStandardMaterial color="#e5d7c6" roughness={0.85} />
      </mesh>

      {/* Square corner lanterns */}
      {[
        [-34.4, 24.3],
        [-29.6, 24.3],
        [-34.4, 28.7],
        [-29.6, 28.7],
      ].map(([lx, lz], i) => (
        <DistrictLantern key={i} position={[lx, getTerrainHeight(lx, lz), lz]} scale={0.95} />
      ))}

      {/* Traditional Machiya cottages */}
      <MachiyaCottage position={[-36.2, cot1Y, 23.5]} rotationY={0.52} scale={0.95} />
      <MachiyaCottage position={[-34.5, cot2Y, 30.3]} rotationY={2.55} scale={0.88} />

      {/* Open-air Tea Stall */}
      <group position={[-28.2, stallY, 23.9]} rotation={[0, -0.55, 0]}>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[3.0, 0.25, 2.2]} />
          <meshStandardMaterial color="#594640" roughness={0.85} />
        </mesh>
        {[-1.25, 1.25].map((px) =>
          [-0.85, 0.85].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 1.05, pz]} castShadow>
              <cylinderGeometry args={[0.08, 0.09, 1.85, 8]} />
              <meshStandardMaterial color="#c92e42" roughness={0.55} />
            </mesh>
          )),
        )}
        {/* Tea counter */}
        <mesh position={[0, 0.65, 0.45]} castShadow>
          <boxGeometry args={[2.1, 0.75, 0.55]} />
          <meshStandardMaterial color="#734838" roughness={0.78} />
        </mesh>
        {/* Noren banner */}
        <mesh position={[0, 1.65, 0.88]}>
          <boxGeometry args={[2.2, 0.35, 0.05]} />
          <meshStandardMaterial color="#d96b78" roughness={0.75} />
        </mesh>
        <DistrictRoof width={3.6} depth={2.8} height={0.9} position={[0, 1.98, 0]} />
      </group>
    </group>
  )
}

function AdventureHarbor() {
  const boatRef = useRef<THREE.Group>(null)
  const beaconY = getTerrainHeight(30.2, 24.4)
  const cargoY = getTerrainHeight(34.2, 27.6)
  const rampStartY = getTerrainHeight(34.8, 31.4)

  useFrame(({ clock }) => {
    if (boatRef.current) {
      const t = clock.getElapsedTime()
      boatRef.current.position.y = -0.18 + Math.sin(t * 1.4) * 0.07
      boatRef.current.rotation.z = Math.sin(t * 1.1) * 0.035
    }
  })

  return (
    <group>
      {/* Harbor Beacon / Lighthouse */}
      <group position={[30.2, beaconY, 24.4]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.15, 1.45, 1.1, 8]} />
          <meshStandardMaterial color="#4a405c" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.1, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.98, 2.3, 8]} />
          <meshStandardMaterial color="#efe3d4" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.65, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.85, 8]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#ffb43b"
            emissiveIntensity={2.6}
            roughness={0.25}
          />
        </mesh>
        <DistrictRoof width={2.3} depth={2.3} height={0.95} position={[0, 4.1, 0]} />
      </group>

      {/* Stepped boardwalk ramp from shore down to pier */}
      <mesh
        position={[35.1, (rampStartY + 0.65) * 0.5, 32.8]}
        rotation={[0.55, 0.14, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[2.5, 0.22, 3.6]} />
        <meshStandardMaterial color="#6e4736" roughness={0.82} />
      </mesh>

      {/* Wooden Pier extending over the bay */}
      <group position={[35.6, 0.65, 37.4]} rotation={[0, 0.12, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.22, 6.8]} />
          <meshStandardMaterial color="#754c3a" roughness={0.82} />
        </mesh>
        {/* Pier support pilings into seabed */}
        {[-1.05, 1.05].map((px) =>
          [-2.8, -0.9, 1.0, 2.9].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, -1.5, pz]} castShadow>
              <cylinderGeometry args={[0.13, 0.15, 3.4, 8]} />
              <meshStandardMaterial color="#3c2620" roughness={0.88} />
            </mesh>
          )),
        )}
        <DistrictLantern position={[-1.0, 0.11, 2.9]} scale={0.78} />
      </group>

      {/* Moored Japanese Wasen Boat */}
      <group ref={boatRef} position={[38.8, -0.18, 38.2]} rotation={[0, -0.35, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.55, 4.4]} />
          <meshStandardMaterial color="#6e4230" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.25, 2.35]} rotation={[0.45, 0, 0]} castShadow>
          <boxGeometry args={[1.15, 0.42, 0.95]} />
          <meshStandardMaterial color="#5c3526" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.72, -0.4]} castShadow>
          <boxGeometry args={[1.35, 0.85, 1.8]} />
          <meshStandardMaterial color="#e8dac8" roughness={0.75} />
        </mesh>
        <DistrictRoof width={1.85} depth={2.2} height={0.55} position={[0, 1.15, -0.4]} ridgeAccent={false} />
      </group>

      {/* Cargo crates & barrels near landing */}
      <group position={[34.2, cargoY, 27.6]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.75, 0.7, 0.75]} />
          <meshStandardMaterial color="#875a3e" roughness={0.82} />
        </mesh>
        <mesh position={[0.85, 0.28, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 0.56, 0.6]} />
          <meshStandardMaterial color="#734a32" roughness={0.84} />
        </mesh>
        <mesh position={[-0.7, 0.35, 0.3]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.7, 10]} />
          <meshStandardMaterial color="#5d3b28" roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}

function EngineeringGarden() {
  const wheelRef = useRef<THREE.Group>(null)
  const shishiRef = useRef<THREE.Mesh>(null)
  const zenY = getTerrainHeight(44.0, -2.5)
  const wheelY = getTerrainHeight(47.4, 0.1)
  const shishiY = getTerrainHeight(41.5, -5.0)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (wheelRef.current) {
      wheelRef.current.rotation.z = -t * 0.65
    }
    if (shishiRef.current) {
      shishiRef.current.rotation.x = Math.sin(t * 1.3) * 0.24
    }
  })

  return (
    <group>
      {/* Zen Karesansui raked gravel courtyard */}
      <group position={[44.0, zenY, -2.5]}>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[5.4, 0.22, 4.4]} />
          <meshStandardMaterial color="#4a405c" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <boxGeometry args={[4.9, 0.12, 3.9]} />
          <meshStandardMaterial color="#e8dfd2" roughness={0.92} />
        </mesh>
        {/* Sculpted Zen stones */}
        <mesh position={[-1.1, 0.45, -0.5]} castShadow>
          <dodecahedronGeometry args={[0.52, 0]} />
          <meshStandardMaterial color="#423952" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[1.2, 0.36, 0.6]} castShadow>
          <dodecahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color="#524766" roughness={0.9} flatShading />
        </mesh>
      </group>

      {/* Wooden Waterwheel & stone trough */}
      <group position={[47.4, wheelY, 0.1]} rotation={[0, -0.4, 0]}>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <boxGeometry args={[1.6, 0.42, 2.2]} />
          <meshStandardMaterial color="#3c344d" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[1.25, 0.08, 1.85]} />
          <meshStandardMaterial color="#24c4cc" roughness={0.2} />
        </mesh>
        <group ref={wheelRef} position={[0, 1.35, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[1.05, 0.09, 8, 18]} />
            <meshStandardMaterial color="#6e4230" roughness={0.78} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} castShadow>
              <boxGeometry args={[2.1, 0.08, 0.22]} />
              <meshStandardMaterial color="#593526" roughness={0.8} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Bamboo Shishi-odoshi (water rocker) */}
      <group position={[41.5, shishiY, -5.0]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[0.62, 0.7, 0.3, 12]} />
          <meshStandardMaterial color="#463e57" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.7, 8]} />
          <meshStandardMaterial color="#5a8f49" roughness={0.65} />
        </mesh>
        <mesh ref={shishiRef} position={[0, 0.75, 0]} rotation={[0.2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 1.1, 8]} />
          <meshStandardMaterial color="#6ea855" roughness={0.62} />
        </mesh>
      </group>
    </group>
  )
}

function AIResearchSanctuary() {
  const ringRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const baseY = getTerrainHeight(34.0, -28.0)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (ringRef.current) {
      ringRef.current.rotation.y = t * 0.45
      ringRef.current.rotation.x = Math.sin(t * 0.7) * 0.22
    }
    if (coreRef.current) {
      coreRef.current.rotation.y = -t * 0.6
      coreRef.current.position.y = 2.6 + Math.sin(t * 1.5) * 0.14
    }
  })

  return (
    <group position={[34.0, baseY, -28.0]}>
      {/* Elevated octagonal stone dais */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.2, 4.7, 0.75, 8]} />
        <meshStandardMaterial color="#433a57" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.66, 0]} receiveShadow>
        <cylinderGeometry args={[3.9, 4.0, 0.14, 8]} />
        <meshStandardMaterial color="#e5d7c6" roughness={0.82} />
      </mesh>

      {/* 8 Observatory pillars */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8
        return (
          <mesh key={i} position={[Math.cos(a) * 3.1, 1.9, Math.sin(a) * 3.1]} castShadow>
            <cylinderGeometry args={[0.11, 0.13, 2.45, 8]} />
            <meshStandardMaterial color="#c92e42" roughness={0.5} />
          </mesh>
        )
      })}

      {/* Glowing AI Rune Core & Ring */}
      <mesh ref={coreRef} position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial
          color="#7ef9f0"
          emissive="#1ecad3"
          emissiveIntensity={2.4}
          roughness={0.2}
          metalness={0.2}
        />
      </mesh>
      <mesh ref={ringRef} position={[0, 2.6, 0]}>
        <torusGeometry args={[1.45, 0.05, 8, 28]} />
        <meshStandardMaterial
          color="#ffe09e"
          emissive="#eab664"
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </mesh>

      {/* Two-tier observatory roof */}
      <DistrictRoof width={7.6} depth={7.6} height={1.45} position={[0, 3.15, 0]} />
      <DistrictRoof width={4.4} depth={4.4} height={1.25} position={[0, 4.45, 0]} />

      {/* 4 Perimeter glowing rune monoliths */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        const rx = Math.cos(a) * 5.2
        const rz = Math.sin(a) * 5.2
        const ry = getTerrainHeight(34.0 + rx, -28.0 + rz) - baseY
        return (
          <group key={i} position={[rx, ry, rz]}>
            <mesh position={[0, 0.75, 0]} castShadow>
              <boxGeometry args={[0.42, 1.6, 0.42]} />
              <meshStandardMaterial color="#3c344d" roughness={0.88} />
            </mesh>
            <mesh position={[0, 1.05, 0]}>
              <boxGeometry args={[0.46, 0.25, 0.46]} />
              <meshStandardMaterial
                color="#7ef9f0"
                emissive="#1ecad3"
                emissiveIntensity={1.8}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function StoneFoxStatue({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.45, 0.7]} />
        <meshStandardMaterial color="#4a405c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.65, -0.05]} castShadow>
        <coneGeometry args={[0.24, 0.58, 6]} />
        <meshStandardMaterial color="#6e6582" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.98, 0.08]} castShadow>
        <dodecahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial color="#7a708f" roughness={0.86} />
      </mesh>
      {/* Red Kitsune bib accent */}
      <mesh position={[0, 0.76, 0.14]}>
        <boxGeometry args={[0.22, 0.14, 0.12]} />
        <meshStandardMaterial color="#c92e42" roughness={0.6} />
      </mesh>
      {/* Fox ears */}
      {[-0.08, 0.08].map((ex) => (
        <mesh key={ex} position={[ex, 1.18, 0.06]} castShadow>
          <coneGeometry args={[0.05, 0.18, 4]} />
          <meshStandardMaterial color="#7a708f" roughness={0.86} />
        </mesh>
      ))}
    </group>
  )
}

function HiddenBambooTrail() {
  const shrineY = getTerrainHeight(-45.8, -19.4)
  const toriiY = getTerrainHeight(-42.2, -16.6)
  const fox1Y = getTerrainHeight(-43.4, -17.0)
  const fox2Y = getTerrainHeight(-41.6, -18.6)

  return (
    <group>
      {/* Entrance Torii */}
      <DistrictTorii position={[-42.2, toriiY, -16.6]} rotationY={-0.72} scale={0.88} />

      {/* Twin Stone Fox Guardian Statues */}
      <StoneFoxStatue position={[-43.4, fox1Y, -17.0]} rotationY={0.85} />
      <StoneFoxStatue position={[-41.6, fox2Y, -18.6]} rotationY={0.85} />

      {/* Hidden Mossy Forest Shrine */}
      <group position={[-45.8, shrineY, -19.4]} rotation={[0, 0.78, 0]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.55, 2.4]} />
          <meshStandardMaterial color="#443c54" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[1.9, 1.25, 1.6]} />
          <meshStandardMaterial color="#59352c" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.05, 0.82]}>
          <planeGeometry args={[0.75, 0.85]} />
          <meshStandardMaterial color="#ffe5a3" emissive="#ffb43b" emissiveIntensity={1.2} />
        </mesh>
        <DistrictRoof width={3.2} depth={2.8} height={0.95} position={[0, 1.75, 0]} />
      </group>
    </group>
  )
}

function MountainTrainingGrounds() {
  const dojoY = getTerrainHeight(-2.5, -47.2)
  const torii1Y = getTerrainHeight(-2.5, -44.2)
  const torii2Y = getTerrainHeight(-9.0, -45.2)
  const lookoutY = getTerrainHeight(-2.5, -51.4)

  return (
    <group>
      {/* Crest Torii Gates */}
      <DistrictTorii position={[-2.5, torii1Y, -44.2]} rotationY={0} scale={1.0} />
      <DistrictTorii position={[-9.0, torii2Y, -45.2]} rotationY={1.1} scale={0.85} />

      {/* Wooden Dojo Platform & Open-Air Pavilion */}
      <group position={[-2.5, dojoY, -47.2]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.65, 5.6]} />
          <meshStandardMaterial color="#4a405c" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.58, 0]} receiveShadow>
          <boxGeometry args={[6.9, 0.14, 5.1]} />
          <meshStandardMaterial color="#784a36" roughness={0.76} />
        </mesh>
        {[-2.9, 2.9].map((px) =>
          [-2.0, 2.0].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 1.8, pz]} castShadow>
              <cylinderGeometry args={[0.14, 0.16, 2.4, 8]} />
              <meshStandardMaterial color="#c92e42" roughness={0.5} />
            </mesh>
          )),
        )}
        <DistrictRoof width={8.2} depth={6.4} height={1.45} position={[0, 3.0, 0]} />

        {/* Ceremonial Wooden Balance / Agility Posts (non-combat) */}
        {[
          [-4.6, 1.4, 0.65],
          [-4.6, -1.2, 0.9],
          [4.6, 1.4, 0.65],
          [4.6, -1.2, 0.9],
        ].map(([tx, tz, th], i) => (
          <mesh key={i} position={[tx, th * 0.5 + 0.2, tz]} castShadow>
            <cylinderGeometry args={[0.18, 0.2, th, 10]} />
            <meshStandardMaterial color="#6e4230" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Northern Alpine Lookout Deck */}
      <group position={[-2.5, lookoutY, -51.4]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.3, 2.8]} />
          <meshStandardMaterial color="#6e4230" roughness={0.8} />
        </mesh>
        <DistrictLantern position={[-1.8, 0.32, -1.1]} scale={0.85} />
        <DistrictLantern position={[1.8, 0.32, -1.1]} scale={0.85} />
      </group>
    </group>
  )
}

export function ExpansionDistricts() {
  return (
    <group>
      <SakuraVillage />
      <AdventureHarbor />
      <EngineeringGarden />
      <AIResearchSanctuary />
      <HiddenBambooTrail />
      <MountainTrainingGrounds />
    </group>
  )
}
