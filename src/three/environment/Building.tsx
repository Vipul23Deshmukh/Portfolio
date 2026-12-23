import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  DoubleSide,
  LatheGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
  type Group,
} from 'three'
import { BUILDING } from '@/data/world'
import { buildingPlateauY } from './terrainMath'
import {
  bannerTexture,
  plasterTexture,
  roofTexture,
  stoneTexture,
  woodTexture,
} from './textures'
import { GlowSprite, Puffs } from './particles'

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

function buildMaterials() {
  return {
    stone: new MeshStandardMaterial({
      map: stoneTexture(3, 1.7),
      color: '#d9d3c6',
      roughness: 0.93,
      metalness: 0,
    }),
    stoneDark: new MeshStandardMaterial({
      map: stoneTexture(2, 1.1),
      color: '#b3aea2',
      roughness: 0.95,
      metalness: 0,
    }),
    foundation: new MeshStandardMaterial({
      map: stoneTexture(5, 1),
      color: '#a7a296',
      roughness: 0.96,
      metalness: 0,
    }),
    plaster: new MeshStandardMaterial({
      map: plasterTexture(2, 1),
      color: '#fff7e8',
      roughness: 0.88,
      metalness: 0,
    }),
    plasterWall: new MeshStandardMaterial({
      map: plasterTexture(2.4, 1.1),
      color: '#f8ecd8',
      roughness: 0.9,
      metalness: 0,
    }),
    roof: new MeshStandardMaterial({
      map: roofTexture(6, 2),
      color: '#d3e9e7',
      roughness: 0.58,
      metalness: 0.08,
    }),
    roofFlat: new MeshStandardMaterial({
      map: roofTexture(4, 2),
      color: '#c3dcdd',
      roughness: 0.6,
      metalness: 0.08,
    }),
    wood: new MeshStandardMaterial({
      map: woodTexture(2, 1),
      color: '#d2b18d',
      roughness: 0.9,
      metalness: 0,
    }),
    woodDark: new MeshStandardMaterial({
      map: woodTexture(1, 2),
      color: '#94765a',
      roughness: 0.9,
      metalness: 0,
    }),
    door: new MeshStandardMaterial({
      map: woodTexture(1, 1),
      color: '#b4875c',
      roughness: 0.85,
      metalness: 0,
    }),
    gold: new MeshStandardMaterial({ color: '#d9b264', roughness: 0.32, metalness: 0.7 }),
    iron: new MeshStandardMaterial({ color: '#2c3037', roughness: 0.45, metalness: 0.65 }),
    window: new MeshStandardMaterial({
      color: '#4a3018',
      emissive: '#ffb75c',
      emissiveIntensity: 2.1,
      roughness: 0.35,
      metalness: 0,
    }),
    lantern: new MeshStandardMaterial({
      color: '#ffd993',
      emissive: '#ffae42',
      emissiveIntensity: 2.8,
      roughness: 0.4,
      metalness: 0,
    }),
    banner: new MeshStandardMaterial({
      map: bannerTexture(),
      roughness: 0.92,
      metalness: 0,
      side: DoubleSide,
    }),
    leaf: new MeshStandardMaterial({ color: '#56843f', roughness: 0.9 }),
    flowerPink: new MeshStandardMaterial({ color: '#ffb3c4', roughness: 0.8 }),
    flowerCream: new MeshStandardMaterial({ color: '#fff3d6', roughness: 0.8 }),
    gable: new MeshStandardMaterial({
      map: plasterTexture(1.6, 1),
      color: '#f6ead5',
      roughness: 0.9,
      side: DoubleSide,
    }),
  }
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

function buildTowerRoof(): LatheGeometry {
  const points: Vector2[] = [
    new Vector2(0.001, 5.97),
    new Vector2(4.22, 5.97),
    new Vector2(4.36, 6.1),
    new Vector2(4.02, 6.38),
    new Vector2(3.4, 6.94),
    new Vector2(2.66, 7.66),
    new Vector2(1.86, 8.42),
    new Vector2(1.12, 9.18),
    new Vector2(0.55, 9.82),
    new Vector2(0.18, 10.24),
    new Vector2(0.0, 10.42),
  ]
  return new LatheGeometry(points, 36)
}

function buildGableShape(): ShapeGeometry {
  const shape = new Shape()
  shape.moveTo(-2.0, 0)
  shape.lineTo(2.0, 0)
  shape.lineTo(0, 1.66)
  shape.closePath()
  return new ShapeGeometry(shape)
}

function buildBannerGeometry(): PlaneGeometry {
  const g = new PlaneGeometry(0.86, 2.05, 1, 6)
  g.translate(0, -1.025, 0)
  return g
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const WING_POS: [number, number, number] = [3.0, 0, 0.55]
const BANNER_ANGLES = [0.5, -0.5] as const
const TOWER_WINDOWS: Array<[angle: number, y: number]> = [
  [0, 4.82],
  [1.28, 4.82],
  [-1.28, 4.82],
  [2.5, 4.62],
  [-2.5, 4.62],
]
const WING_WINDOWS: Array<[x: number, y: number]> = [
  [-1.25, 2.12],
  [1.25, 2.12],
]

export function Building() {
  const mats = useMemo(buildMaterials, [])
  const roofGeometry = useMemo(buildTowerRoof, [])
  const gableGeometry = useMemo(buildGableShape, [])
  const bannerGeometry = useMemo(buildBannerGeometry, [])
  const bannerRefs = useRef<Array<Group | null>>([])
  const wingFrontZ = 2.02
  const roofSlope = 0.635

  useFrame((state) => {
    const t = state.clock.elapsedTime
    bannerRefs.current.forEach((b, i) => {
      if (!b) return
      const phase = i * 1.7
      b.rotation.z = Math.sin(t * 1.5 + phase) * 0.06
      b.rotation.x = Math.sin(t * 1.1 + phase * 0.7) * 0.04
    })
  })

  const renderTowerWindow = (angle: number, y: number, key: number) => (
    <group key={key} position={[0, y, 0]} rotation={[0, angle, 0]}>
      <mesh position={[0, 0, 2.88]} material={mats.window}>
        <boxGeometry args={[0.62, 0.94, 0.06]} />
      </mesh>
      {/* wood frame */}
      <mesh position={[-0.38, 0, 2.9]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.09, 1.12, 0.13]} />
      </mesh>
      <mesh position={[0.38, 0, 2.9]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.09, 1.12, 0.13]} />
      </mesh>
      <mesh position={[0, 0.51, 2.9]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.85, 0.09, 0.13]} />
      </mesh>
      <mesh position={[0, -0.51, 2.9]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.9, 0.1, 0.18]} />
      </mesh>
      <mesh position={[0, 0, 2.93]} material={mats.woodDark}>
        <boxGeometry args={[0.05, 0.94, 0.06]} />
      </mesh>
      <mesh position={[0, 0, 2.93]} material={mats.woodDark}>
        <boxGeometry args={[0.62, 0.05, 0.06]} />
      </mesh>
    </group>
  )

  const renderWingWindow = (x: number, y: number, key: number) => (
    <group key={key} position={[x, y, wingFrontZ]}>
      <mesh position={[0, 0, 0.04]} material={mats.window}>
        <boxGeometry args={[0.78, 0.96, 0.06]} />
      </mesh>
      <mesh position={[-0.46, 0, 0.07]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.1, 1.14, 0.14]} />
      </mesh>
      <mesh position={[0.46, 0, 0.07]} material={mats.woodDark} castShadow>
        <boxGeometry args={[0.1, 1.14, 0.14]} />
      </mesh>
      <mesh position={[0, 0.52, 0.07]} material={mats.woodDark} castShadow>
        <boxGeometry args={[1.02, 0.1, 0.14]} />
      </mesh>
      <mesh position={[0, -0.52, 0.08]} material={mats.woodDark} castShadow>
        <boxGeometry args={[1.08, 0.11, 0.2]} />
      </mesh>
      <mesh position={[0, 0, 0.09]} material={mats.woodDark}>
        <boxGeometry args={[0.055, 0.96, 0.07]} />
      </mesh>
      <mesh position={[0, 0.02, 0.09]} material={mats.woodDark}>
        <boxGeometry args={[0.78, 0.055, 0.07]} />
      </mesh>
      {/* Flower box */}
      <mesh position={[0, -0.72, 0.19]} material={mats.woodDark} castShadow>
        <boxGeometry args={[1.06, 0.26, 0.3]} />
      </mesh>
      {[-0.36, -0.12, 0.12, 0.34].map((fx, i) => (
        <mesh key={i} position={[fx, -0.57 + (i % 2) * 0.04, 0.24]} material={i % 2 ? mats.flowerPink : mats.flowerCream}>
          <sphereGeometry args={[0.09, 6, 5]} />
        </mesh>
      ))}
      {[-0.28, -0.02, 0.24].map((fx, i) => (
        <mesh key={`l${i}`} position={[fx, -0.62, 0.2]} material={mats.leaf}>
          <sphereGeometry args={[0.13, 6, 5]} />
        </mesh>
      ))}
    </group>
  )

  return (
    <group name="wayfarers-rest" position={[BUILDING.x, buildingPlateauY, BUILDING.z]} rotation={[0, BUILDING.rotationY, 0]}>
      {/* ---------------- Foundation ---------------- */}
      <mesh position={[0.9, -0.85, 0.25]} material={mats.foundation} castShadow receiveShadow>
        <cylinderGeometry args={[5.4, 5.9, 2.1, 24]} />
      </mesh>
      <mesh position={[0.9, 0.08, 0.25]} material={mats.foundation} receiveShadow>
        <cylinderGeometry args={[5.55, 5.6, 0.28, 24]} />
      </mesh>

      {/* ---------------- Round tower ---------------- */}
      <mesh position={[0, 0.55, 0]} material={mats.stoneDark} castShadow receiveShadow>
        <cylinderGeometry args={[3.12, 3.3, 1.1, 24]} />
      </mesh>
      <mesh position={[0, 1.95, 0]} material={mats.stone} castShadow receiveShadow>
        <cylinderGeometry args={[2.96, 3.04, 2.6, 24]} />
      </mesh>
      <mesh position={[0, 4.55, 0]} material={mats.plaster} castShadow receiveShadow>
        <cylinderGeometry args={[2.84, 2.94, 2.8, 24]} />
      </mesh>

      {/* Timber bands */}
      <mesh position={[0, 3.14, 0]} material={mats.woodDark} castShadow>
        <cylinderGeometry args={[3.0, 3.02, 0.24, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 5.86, 0]} material={mats.woodDark} castShadow>
        <cylinderGeometry args={[2.9, 2.9, 0.26, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 0.86, 0]} material={mats.woodDark} castShadow>
        <cylinderGeometry args={[3.15, 3.16, 0.18, 24, 1, true]} />
      </mesh>

      {/* Eave underside + tiled conical roof */}
      <mesh position={[0, 5.94, 0]} material={mats.woodDark} castShadow>
        <cylinderGeometry args={[4.24, 4.24, 0.14, 36]} />
      </mesh>
      <mesh geometry={roofGeometry} material={mats.roof} castShadow receiveShadow />
      {/* Eave trim rings */}
      <mesh position={[0, 6.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
        <torusGeometry args={[4.38, 0.06, 8, 48]} />
      </mesh>
      <mesh position={[0, 6.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
        <torusGeometry args={[4.0, 0.045, 8, 48]} />
      </mesh>
      {/* Finial */}
      <mesh position={[0, 10.5, 0]} material={mats.gold} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
      </mesh>
      <mesh position={[0, 10.95, 0]} material={mats.gold} castShadow>
        <cylinderGeometry args={[0.015, 0.07, 0.85, 8]} />
      </mesh>
      <mesh position={[0, 11.15, 0]} material={mats.gold}>
        <sphereGeometry args={[0.1, 10, 8]} />
      </mesh>

      {/* Tower windows */}
      {TOWER_WINDOWS.map(([angle, y], i) => renderTowerWindow(angle, y, i))}

      {/* ---------------- Arched entrance ---------------- */}
      <group>
        {/* doorway recess */}
        <mesh position={[0, 1.53, 3.03]} material={mats.iron}>
          <boxGeometry args={[1.58, 2.3, 0.12]} />
        </mesh>
        <mesh position={[0, 1.53, 3.09]} material={mats.door} castShadow>
          <boxGeometry args={[1.42, 2.2, 0.14]} />
        </mesh>
        <mesh position={[0, 2.63, 3.09]} rotation={[Math.PI / 2, 0, 0]} material={mats.door} castShadow>
          <cylinderGeometry args={[0.71, 0.71, 0.14, 18]} />
        </mesh>
        {/* door planks + iron straps */}
        {[-0.46, -0.15, 0.15, 0.46].map((x, i) => (
          <mesh key={i} position={[x, 1.55, 3.17]} material={mats.woodDark}>
            <boxGeometry args={[0.035, 2.2, 0.02]} />
          </mesh>
        ))}
        <mesh position={[0, 1.05, 3.18]} material={mats.iron}>
          <boxGeometry args={[1.42, 0.09, 0.04]} />
        </mesh>
        <mesh position={[0, 2.05, 3.18]} material={mats.iron}>
          <boxGeometry args={[1.42, 0.09, 0.04]} />
        </mesh>
        <mesh position={[0.42, 1.6, 3.2]} rotation={[0, 0, 0]} material={mats.gold}>
          <torusGeometry args={[0.1, 0.026, 8, 18]} />
        </mesh>
        {/* Stone surround */}
        <mesh position={[-0.98, 1.6, 3.04]} material={mats.stoneDark} castShadow>
          <boxGeometry args={[0.34, 2.5, 0.42]} />
        </mesh>
        <mesh position={[0.98, 1.6, 3.04]} material={mats.stoneDark} castShadow>
          <boxGeometry args={[0.34, 2.5, 0.42]} />
        </mesh>
        <mesh position={[0, 2.84, 3.03]} rotation={[0, 0, 0]} material={mats.stoneDark} castShadow>
          <torusGeometry args={[0.98, 0.17, 8, 22, Math.PI]} />
        </mesh>
        {/* Keystone */}
        <mesh position={[0, 3.94, 3.12]} material={mats.gold}>
          <boxGeometry args={[0.3, 0.34, 0.3]} />
        </mesh>
        {/* Steps */}
        <mesh position={[0, 0.21, 3.95]} material={mats.stone} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.42, 1.3]} />
        </mesh>
        <mesh position={[0, 0.11, 4.82]} material={mats.stoneDark} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.22, 1.2]} />
        </mesh>

        {/* Door lanterns */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 1.55, 2.42, 3.18]}>
            <mesh position={[0, 0.28, -0.1]} material={mats.iron}>
              <boxGeometry args={[0.07, 0.07, 0.5]} />
            </mesh>
            <mesh position={[0, 0.24, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={mats.iron}>
              <torusGeometry args={[0.12, 0.025, 6, 12]} />
            </mesh>
            <mesh position={[0, 0, 0.16]} material={mats.lantern}>
              <boxGeometry args={[0.24, 0.34, 0.24]} />
            </mesh>
            <mesh position={[0, 0.2, 0.16]} material={mats.iron}>
              <boxGeometry args={[0.32, 0.06, 0.32]} />
            </mesh>
            <mesh position={[0, -0.2, 0.16]} material={mats.iron}>
              <boxGeometry args={[0.3, 0.05, 0.3]} />
            </mesh>
            <GlowSprite position={[0, 0, 0.2]} scale={1.6} opacity={0.65} />
          </group>
        ))}
      </group>

      {/* ---------------- Hanging banners ---------------- */}
      {BANNER_ANGLES.map((angle, i) => {
        const r = i === 0 ? 3.02 : 2.98
        return (
          <group
            key={i}
            position={[Math.sin(angle) * r, 5.58, Math.cos(angle) * r + 0.14]}
            rotation={[0, angle, 0]}
          >
            <mesh position={[0, 0.02, 0.03]} material={mats.woodDark} castShadow>
              <boxGeometry args={[1.12, 0.08, 0.08]} />
            </mesh>
            <group
              ref={(g) => {
                bannerRefs.current[i] = g
              }}
            >
              <mesh geometry={bannerGeometry} material={mats.banner} position={[0, -0.02, 0.05]} castShadow />
            </group>
            <mesh position={[-0.53, 0.02, 0.03]} material={mats.gold}>
              <sphereGeometry args={[0.075, 8, 6]} />
            </mesh>
            <mesh position={[0.53, 0.02, 0.03]} material={mats.gold}>
              <sphereGeometry args={[0.075, 8, 6]} />
            </mesh>
            <GlowSprite position={[0, -1.0, 0.25]} scale={0.9} color="#ffd489" opacity={0.25} />
          </group>
        )
      })}

      {/* ---------------- Attached cottage wing ---------------- */}
      <group position={WING_POS}>
        {/* Stone foundation skirt */}
        <mesh position={[0, 0.38, 0]} material={mats.stoneDark} castShadow receiveShadow>
          <boxGeometry args={[5.7, 0.76, 4.5]} />
        </mesh>
        {/* Plaster walls */}
        <mesh position={[0, 2.06, 0]} material={mats.plasterWall} castShadow receiveShadow>
          <boxGeometry args={[5.2, 2.7, 4.0]} />
        </mesh>

        {/* Timber frame: corner posts */}
        {[-2.52, 2.52].map((x) =>
          [-1.93, 1.93].map((z) => (
            <mesh key={`${x}:${z}`} position={[x, 2.06, z]} material={mats.woodDark} castShadow>
              <boxGeometry args={[0.24, 2.74, 0.24]} />
            </mesh>
          )),
        )}
        {/* Horizontal beams front/back */}
        {[1.94, -1.94].map((z) => (
          <group key={z}>
            <mesh position={[0, 3.32, z]} material={mats.woodDark} castShadow>
              <boxGeometry args={[5.36, 0.22, 0.2]} />
            </mesh>
            <mesh position={[0, 0.84, z]} material={mats.woodDark} castShadow>
              <boxGeometry args={[5.36, 0.2, 0.2]} />
            </mesh>
          </group>
        ))}
        {[-2.53, 2.53].map((x) => (
          <mesh key={x} position={[x, 2.06, 0]} material={mats.woodDark} castShadow>
            <boxGeometry args={[0.2, 2.74, 4.06]} />
          </mesh>
        ))}
        {/* Diagonal braces on the front face */}
        {[-2.0, 2.0].map((x, i) => (
          <mesh key={i} position={[x, 1.72, 2.05]} rotation={[0, 0, i === 0 ? 0.82 : -0.82]} material={mats.woodDark} castShadow>
            <boxGeometry args={[0.17, 1.62, 0.14]} />
          </mesh>
        ))}
        {/* Mid-facade posts */}
        {[-0.02].map((x) => (
          <mesh key={x} position={[x, 2.06, 2.04]} material={mats.woodDark} castShadow>
            <boxGeometry args={[0.16, 2.76, 0.14]} />
          </mesh>
        ))}

        {/* Gable infill + tiled roof slopes */}
        <mesh geometry={gableGeometry} material={mats.gable} position={[2.6, 3.4, 0]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={gableGeometry} material={mats.gable} position={[-2.6, 3.4, 0]} rotation={[0, Math.PI / 2, 0]} />
        <mesh position={[0, 4.15, 1.225]} rotation={[roofSlope, 0, 0]} material={mats.roofFlat} castShadow receiveShadow>
          <boxGeometry args={[6.05, 0.17, 3.12]} />
        </mesh>
        <mesh position={[0, 4.15, -1.225]} rotation={[-roofSlope, 0, 0]} material={mats.roofFlat} castShadow receiveShadow>
          <boxGeometry args={[6.05, 0.17, 3.12]} />
        </mesh>
        <mesh position={[0, 5.1, 0]} material={mats.gold} castShadow>
          <boxGeometry args={[6.14, 0.16, 0.22]} />
        </mesh>
        {/* Eave fascia boards */}
        <mesh position={[0, 3.24, 2.47]} material={mats.woodDark} castShadow>
          <boxGeometry args={[6.0, 0.18, 0.14]} />
        </mesh>
        <mesh position={[0, 3.24, -2.47]} material={mats.woodDark} castShadow>
          <boxGeometry args={[6.0, 0.18, 0.14]} />
        </mesh>

        {/* Chimney */}
        <mesh position={[1.55, 5.55, -0.55]} material={mats.stoneDark} castShadow>
          <boxGeometry args={[0.74, 2.7, 0.74]} />
        </mesh>
        <mesh position={[1.55, 6.94, -0.55]} material={mats.stone} castShadow>
          <boxGeometry args={[0.96, 0.2, 0.96]} />
        </mesh>
        <mesh position={[1.55, 7.05, -0.55]} material={mats.iron}>
          <boxGeometry args={[0.52, 0.05, 0.52]} />
        </mesh>

        {/* Wing windows */}
        {WING_WINDOWS.map(([x, y], i) => renderWingWindow(x, y, i))}

        {/* Warm chimney smoke */}
        <Puffs
          origin={[1.55, 7.15, -0.55]}
          count={18}
          radius={0.28}
          rise={3.4}
          spread={0.9}
          speed={0.16}
          size={1.05}
          color="#d8d2c8"
          opacity={0.36}
        />
      </group>

      {/* Warm lantern light spilling onto the plaza */}
      <pointLight position={[0.6, 2.9, 5.2]} color="#ffb866" intensity={16} distance={12} decay={2} />
    </group>
  )
}
