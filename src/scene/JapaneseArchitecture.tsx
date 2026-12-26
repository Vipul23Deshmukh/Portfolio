import { useMemo } from 'react'
import * as THREE from 'three'
import { TEMPLE_PLATFORMS } from './terrainMath.ts'

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function createRoofTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#195450'
  ctx.fillRect(0, 0, 256, 256)

  // Horizontal tile courses & vertical kawara ribs
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(12, 34, 34, 0.36)' : 'rgba(38, 108, 100, 0.2)'
    ctx.fillRect(0, y, 256, 3)
  }
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(10, 28, 30, 0.38)'
    ctx.fillRect(x, 0, 3, 256)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 3)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createIshigakiStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#3b354a'
  ctx.fillRect(0, 0, 256, 256)

  // Interlocking Japanese stone masonry courses
  const rows = 8
  const rowH = 256 / rows
  for (let r = 0; r < rows; r++) {
    const y = r * rowH
    let x = r % 2 === 0 ? 0 : -24
    while (x < 256) {
      const w = 36 + Math.floor(seededRandom(r * 31 + x) * 28)
      const shade = 62 + Math.floor(seededRandom(r * 17 + x) * 32)
      ctx.fillStyle = `rgb(${shade + 4},${shade},${shade + 18})`
      ctx.fillRect(x + 2, y + 2, w - 4, rowH - 4)
      x += w
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

interface CurvedRoofProps {
  width: number
  depth: number
  height: number
  position?: [number, number, number]
  hasSpire?: boolean
  hasChigi?: boolean
  tileTex?: THREE.CanvasTexture
}

function createCurvedRoofGeometry(width: number, depth: number, height: number) {
  const segX = 22
  const segZ = 22
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ)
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

    const slope = Math.pow(1 - edgeDist, 1.52) * height
    const cornerLift = Math.pow(nx * nz, 1.55) * height * 0.5
    pos.setY(i, slope + cornerLift)
  }

  geo.computeVertexNormals()
  return geo
}

function CurvedRoof({
  width,
  depth,
  height,
  position = [0, 0, 0],
  hasSpire = false,
  hasChigi = false,
  tileTex,
}: CurvedRoofProps) {
  const roofGeo = useMemo(
    () => createCurvedRoofGeometry(width, depth, height),
    [width, depth, height],
  )
  const underRoofGeo = useMemo(
    () => createCurvedRoofGeometry(width * 0.94, depth * 0.94, height * 0.9),
    [width, depth, height],
  )

  const rafterCountX = Math.max(5, Math.floor(width / 0.85))
  const katsuogiCount = hasChigi ? 5 : 0

  return (
    <group position={position}>
      {/* Main dark teal tiled curved roof */}
      <mesh geometry={roofGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#1a5853"
          map={tileTex}
          bumpMap={tileTex}
          bumpScale={0.05}
          roughness={0.56}
          metalness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Dark-wood under-eave soffit layer */}
      <mesh geometry={underRoofGeo} position={[0, -0.07, 0]}>
        <meshStandardMaterial color="#2b1b22" roughness={0.78} side={THREE.DoubleSide} />
      </mesh>

      {/* Visible wooden rafter beams */}
      {Array.from({ length: rafterCountX }).map((_, i) => {
        const t = rafterCountX > 1 ? i / (rafterCountX - 1) - 0.5 : 0
        const rx = t * width * 0.82
        return (
          <mesh key={i} position={[rx, 0.02, 0]} castShadow>
            <boxGeometry args={[0.1, 0.1, depth * 0.88]} />
            <meshStandardMaterial color="#3c262e" roughness={0.72} />
          </mesh>
        )
      })}

      {/* Warm gold trim frame under eaves */}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[width * 0.82, 0.09, depth * 0.82]} />
        <meshStandardMaterial color="#dca552" metalness={0.58} roughness={0.32} />
      </mesh>

      {/* Bold dark ridge beam + gold ridge cap */}
      <mesh position={[0, height + 0.12, 0]} castShadow>
        <boxGeometry args={[width * 0.48, 0.26, 0.34]} />
        <meshStandardMaterial color="#1b1328" roughness={0.68} />
      </mesh>
      <mesh position={[0, height + 0.26, 0]}>
        <boxGeometry args={[width * 0.44, 0.07, 0.18]} />
        <meshStandardMaterial color="#eab664" metalness={0.68} roughness={0.26} />
      </mesh>

      {/* Gold ridge end finials */}
      <mesh position={[-width * 0.25, height + 0.28, 0]} castShadow>
        <boxGeometry args={[0.24, 0.36, 0.24]} />
        <meshStandardMaterial color="#eab664" metalness={0.68} roughness={0.26} />
      </mesh>
      <mesh position={[width * 0.25, height + 0.28, 0]} castShadow>
        <boxGeometry args={[0.24, 0.36, 0.24]} />
        <meshStandardMaterial color="#eab664" metalness={0.68} roughness={0.26} />
      </mesh>

      {/* Crossed gold chigi & katsuogi shrine ornaments */}
      {hasChigi && (
        <>
          {[-width * 0.21, width * 0.21].map((cx, idx) => (
            <group key={idx} position={[cx, height + 0.35, 0]}>
              <mesh rotation={[0.45, 0, 0]} castShadow>
                <boxGeometry args={[0.1, 0.72, 0.12]} />
                <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
              </mesh>
              <mesh rotation={[-0.45, 0, 0]} castShadow>
                <boxGeometry args={[0.1, 0.72, 0.12]} />
                <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
              </mesh>
            </group>
          ))}
          {Array.from({ length: katsuogiCount }).map((_, idx) => {
            const kx = ((idx / (katsuogiCount - 1)) - 0.5) * width * 0.32
            return (
              <mesh
                key={idx}
                position={[kx, height + 0.34, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                castShadow
              >
                <cylinderGeometry args={[0.075, 0.075, 0.42, 8]} />
                <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
              </mesh>
            )
          })}
        </>
      )}

      {hasSpire && (
        <group position={[0, height + 0.26, 0]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.26, 0.32, 8]} />
            <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow>
            <coneGeometry args={[0.11, 0.55, 8]} />
            <meshStandardMaterial color="#eab664" metalness={0.75} roughness={0.22} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function HangingChochin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Suspension cord */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.32, 5]} />
        <meshStandardMaterial color="#231824" roughness={0.8} />
      </mesh>
      {/* Top & bottom caps */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.05, 8]} />
        <meshStandardMaterial color="#1f1526" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.26, 0]}>
        <cylinderGeometry args={[0.1, 0.08, 0.05, 8]} />
        <meshStandardMaterial color="#1f1526" roughness={0.7} />
      </mesh>
      {/* Glowing warm paper lantern body */}
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.24, 10]} />
        <meshStandardMaterial
          color="#ffe9b8"
          emissive="#ffb13d"
          emissiveIntensity={2.1}
          roughness={0.35}
        />
      </mesh>
    </group>
  )
}

function ShojiWindow({
  width,
  height,
  position,
  rotationY = 0,
  cols = 3,
  rows = 2,
}: {
  width: number
  height: number
  position: [number, number, number]
  rotationY?: number
  cols?: number
  rows?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color="#ffe6ad"
          emissive="#ffac38"
          emissiveIntensity={1.95}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, height * 0.5, 0.02]}>
        <boxGeometry args={[width + 0.1, 0.08, 0.06]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>
      <mesh position={[0, -height * 0.5, 0.02]}>
        <boxGeometry args={[width + 0.1, 0.08, 0.06]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>
      {Array.from({ length: cols + 1 }).map((_, i) => {
        const x = (i / cols - 0.5) * width
        return (
          <mesh key={`v-${i}`} position={[x, 0, 0.02]}>
            <boxGeometry args={[0.05, height, 0.05]} />
            <meshStandardMaterial color="#2c1c23" roughness={0.7} />
          </mesh>
        )
      })}
      {Array.from({ length: rows - 1 }).map((_, i) => {
        const y = ((i + 1) / rows - 0.5) * height
        return (
          <mesh key={`h-${i}`} position={[0, y, 0.02]}>
            <boxGeometry args={[width, 0.04, 0.05]} />
            <meshStandardMaterial color="#2c1c23" roughness={0.7} />
          </mesh>
        )
      })}
    </group>
  )
}

function VermilionPillar({
  position,
  height,
  radius = 0.14,
}: {
  position: [number, number, number]
  height: number
  radius?: number
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 1.25, radius * 1.45, 0.2, 8]} />
        <meshStandardMaterial color="#3c354c" roughness={0.9} />
      </mesh>
      <mesh position={[0, height * 0.5, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.92, radius, height, 10]} />
        <meshStandardMaterial color="#c4283c" roughness={0.52} />
      </mesh>
      <mesh position={[0, height - 0.06, 0]} castShadow>
        <boxGeometry args={[radius * 2.8, 0.14, radius * 2.8]} />
        <meshStandardMaterial color="#2b1b22" roughness={0.68} />
      </mesh>
    </group>
  )
}

function VerandaRailings({
  width,
  depth,
  y,
  gapWidth = 2.4,
}: {
  width: number
  depth: number
  y: number
  gapWidth?: number
}) {
  const hw = width * 0.5
  const hd = depth * 0.5
  const sideRailLen = (width - gapWidth) * 0.5

  return (
    <group position={[0, y, 0]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * hw, 0, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.09, 0.09, depth]} />
            <meshStandardMaterial color="#c4283c" roughness={0.54} />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.07, 0.07, depth]} />
            <meshStandardMaterial color="#2c1c23" roughness={0.7} />
          </mesh>
          {[-hd, 0, hd].map((pz, idx) => (
            <mesh key={idx} position={[0, 0.22, pz]} castShadow>
              <boxGeometry args={[0.13, 0.44, 0.13]} />
              <meshStandardMaterial color="#c4283c" roughness={0.54} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[0, 0, -hd]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[width, 0.09, 0.09]} />
          <meshStandardMaterial color="#c4283c" roughness={0.54} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[width, 0.07, 0.07]} />
          <meshStandardMaterial color="#2c1c23" roughness={0.7} />
        </mesh>
      </group>
      {sideRailLen > 0.3 &&
        [-1, 1].map((side) => (
          <group key={side} position={[side * (hw - sideRailLen * 0.5), 0, hd]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[sideRailLen, 0.09, 0.09]} />
              <meshStandardMaterial color="#c4283c" roughness={0.54} />
            </mesh>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[sideRailLen, 0.07, 0.07]} />
              <meshStandardMaterial color="#2c1c23" roughness={0.7} />
            </mesh>
          </group>
        ))}
    </group>
  )
}

interface ToriiGateProps {
  position: [number, number, number]
  rotationY?: number
  scale?: number
}

function ToriiGate({ position, rotationY = 0, scale = 1 }: ToriiGateProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[-1.45, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.33, 0.56, 8]} />
        <meshStandardMaterial color="#2a213d" roughness={0.9} />
      </mesh>
      <mesh position={[1.45, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.33, 0.56, 8]} />
        <meshStandardMaterial color="#2a213d" roughness={0.9} />
      </mesh>

      <mesh position={[-1.45, 2.0, 0]} rotation={[0, 0, -0.025]} castShadow>
        <cylinderGeometry args={[0.17, 0.22, 3.55, 10]} />
        <meshStandardMaterial color="#c4283c" roughness={0.52} />
      </mesh>
      <mesh position={[1.45, 2.0, 0]} rotation={[0, 0, 0.025]} castShadow>
        <cylinderGeometry args={[0.17, 0.22, 3.55, 10]} />
        <meshStandardMaterial color="#c4283c" roughness={0.52} />
      </mesh>

      <mesh position={[0, 2.95, 0]} castShadow>
        <boxGeometry args={[4.0, 0.22, 0.24]} />
        <meshStandardMaterial color="#c4283c" roughness={0.52} />
      </mesh>

      <mesh position={[0, 3.35, 0]} castShadow>
        <boxGeometry args={[0.4, 0.56, 0.22]} />
        <meshStandardMaterial color="#1f162e" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.35, 0.12]}>
        <boxGeometry args={[0.25, 0.38, 0.03]} />
        <meshStandardMaterial color="#eab664" metalness={0.68} roughness={0.28} />
      </mesh>

      <mesh position={[0, 3.74, 0]} castShadow>
        <boxGeometry args={[4.5, 0.24, 0.38]} />
        <meshStandardMaterial color="#c4283c" roughness={0.52} />
      </mesh>
      <mesh position={[0, 3.92, 0]} castShadow>
        <boxGeometry args={[4.85, 0.16, 0.44]} />
        <meshStandardMaterial color="#1e152c" roughness={0.65} />
      </mesh>
      <mesh position={[-2.5, 4.0, 0]} rotation={[0, 0, 0.28]} castShadow>
        <boxGeometry args={[0.56, 0.16, 0.44]} />
        <meshStandardMaterial color="#1e152c" roughness={0.65} />
      </mesh>
      <mesh position={[2.5, 4.0, 0]} rotation={[0, 0, -0.28]} castShadow>
        <boxGeometry args={[0.56, 0.16, 0.44]} />
        <meshStandardMaterial color="#1e152c" roughness={0.65} />
      </mesh>
    </group>
  )
}

function StoneLantern({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.33, 0.4, 6]} />
        <meshStandardMaterial color="#514b62" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.17, 0.85, 6]} />
        <meshStandardMaterial color="#605973" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.28, 0]}>
        <boxGeometry args={[0.32, 0.32, 0.32]} />
        <meshStandardMaterial
          color="#ffd488"
          emissive="#ffaa38"
          emissiveIntensity={2.3}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <coneGeometry args={[0.45, 0.36, 6]} />
        <meshStandardMaterial color="#423d52" roughness={0.88} />
      </mesh>
    </group>
  )
}

function EntranceSteps({
  position,
  width = 2.2,
  height = 0.85,
  depth = 1.2,
}: {
  position: [number, number, number]
  width?: number
  height?: number
  depth?: number
}) {
  const count = 5
  return (
    <group position={position}>
      {Array.from({ length: count }).map((_, i) => {
        const stepH = height * (1 - i / count)
        const stepZ = (i / count) * depth
        return (
          <mesh key={i} position={[0, stepH * 0.5, stepZ]} castShadow receiveShadow>
            <boxGeometry args={[width, stepH, depth / count + 0.08]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#dfd0be' : '#d2c2af'} roughness={0.85} />
          </mesh>
        )
      })}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (width * 0.5 + 0.13), height * 0.42, depth * 0.35]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.24, height * 0.85, depth * 1.05]} />
          <meshStandardMaterial color="#5b546b" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/** 1. North Summit: Dominant Grand Two-Tier Japanese Shrine */
function SummitGrandShrine({
  position,
  tileTex,
  stoneTex,
}: {
  position: [number, number, number]
  tileTex: THREE.CanvasTexture
  stoneTex: THREE.CanvasTexture
}) {
  return (
    <group position={position}>
      {/* Textured ishigaki stone foundation */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.8, 0.92, 6.0]} />
        <meshStandardMaterial map={stoneTex} bumpMap={stoneTex} bumpScale={0.08} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.16, 5.6]} />
        <meshStandardMaterial color="#38232b" roughness={0.74} />
      </mesh>
      <VerandaRailings width={8.2} depth={5.4} y={0.96} gapWidth={2.7} />
      <EntranceSteps position={[0, 0, 3.0]} width={2.6} height={0.9} depth={1.25} />
      {/* Rear shrine steps facing Mountain Training Grounds pass */}
      <group position={[0, 0, -3.0]} rotation={[0, Math.PI, 0]}>
        <EntranceSteps position={[0, 0, 0]} width={2.4} height={0.9} depth={1.15} />
      </group>

      <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 2.6, 4.3]} />
        <meshStandardMaterial color="#ebe2d7" roughness={0.76} />
      </mesh>
      <mesh position={[0, 3.1, 0]}>
        <boxGeometry args={[7.12, 0.14, 4.42]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>

      <ShojiWindow width={2.5} height={1.9} position={[0, 2.0, 2.17]} cols={4} rows={3} />
      <ShojiWindow width={1.05} height={1.35} position={[-2.25, 2.05, 2.17]} cols={2} rows={2} />
      <ShojiWindow width={1.05} height={1.35} position={[2.25, 2.05, 2.17]} cols={2} rows={2} />
      {/* Rear shoji windows & architectural detail */}
      <ShojiWindow
        width={2.5}
        height={1.9}
        position={[0, 2.0, -2.17]}
        rotationY={Math.PI}
        cols={4}
        rows={3}
      />
      <ShojiWindow
        width={1.05}
        height={1.35}
        position={[-2.25, 2.05, -2.17]}
        rotationY={Math.PI}
        cols={2}
        rows={2}
      />
      <ShojiWindow
        width={1.05}
        height={1.35}
        position={[2.25, 2.05, -2.17]}
        rotationY={Math.PI}
        cols={2}
        rows={2}
      />
      <ShojiWindow
        width={2.1}
        height={1.35}
        position={[3.52, 2.05, 0]}
        rotationY={Math.PI / 2}
        cols={3}
        rows={2}
      />
      <ShojiWindow
        width={2.1}
        height={1.35}
        position={[-3.52, 2.05, 0]}
        rotationY={-Math.PI / 2}
        cols={3}
        rows={2}
      />

      {[-3.6, -1.55, 1.55, 3.6].map((px) => (
        <group key={px}>
          <VermilionPillar position={[px, 0.96, 2.35]} height={2.6} radius={0.16} />
          <VermilionPillar position={[px, 0.96, -2.35]} height={2.6} radius={0.16} />
        </group>
      ))}

      {/* Hanging chochin lanterns flanking front & rear entrances */}
      <HangingChochin position={[-1.25, 3.22, 2.48]} />
      <HangingChochin position={[1.25, 3.22, 2.48]} />
      <HangingChochin position={[-1.25, 3.22, -2.48]} />
      <HangingChochin position={[1.25, 3.22, -2.48]} />

      {/* Gold shrine crests (front & rear) */}
      <mesh position={[0, 3.35, 2.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.1, 14]} />
        <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
      </mesh>
      <mesh position={[0, 3.35, -2.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.1, 14]} />
        <meshStandardMaterial color="#eab664" metalness={0.72} roughness={0.24} />
      </mesh>

      {/* Lower sweeping curved roof */}
      <CurvedRoof width={10.4} depth={7.4} height={1.75} position={[0, 3.52, 0]} tileTex={tileTex} />

      {/* Upper shrine tier */}
      <mesh position={[0, 4.75, 0]} castShadow>
        <boxGeometry args={[4.6, 1.65, 3.0]} />
        <meshStandardMaterial color="#ebe2d7" roughness={0.76} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[4.7, 0.12, 3.1]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>
      <ShojiWindow width={1.8} height={1.0} position={[0, 4.7, 1.52]} cols={3} rows={2} />
      <ShojiWindow
        width={1.8}
        height={1.0}
        position={[0, 4.7, -1.52]}
        rotationY={Math.PI}
        cols={3}
        rows={2}
      />
      {[-2.35, 2.35].map((px) => (
        <group key={px}>
          <VermilionPillar position={[px, 3.92, 1.55]} height={1.68} radius={0.12} />
          <VermilionPillar position={[px, 3.92, -1.55]} height={1.68} radius={0.12} />
        </group>
      ))}

      {/* Upper sweeping curved roof with gold chigi, katsuogi & spire */}
      <CurvedRoof
        width={7.2}
        depth={5.2}
        height={1.65}
        position={[0, 5.55, 0]}
        hasSpire
        hasChigi
        tileTex={tileTex}
      />

      <pointLight position={[0, 2.6, 3.4]} color="#ffb96e" intensity={6.5} distance={16} decay={2} />
      <pointLight position={[0, 2.6, -3.2]} color="#ffb96e" intensity={4.8} distance={14} decay={2} />
    </group>
  )
}

/** 2. Western Platform: Traditional Japanese Shrine Hall */
function WesternShrineHall({
  position,
  rotationY = 0,
  tileTex,
  stoneTex,
}: {
  position: [number, number, number]
  rotationY?: number
  tileTex: THREE.CanvasTexture
  stoneTex: THREE.CanvasTexture
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 0.78, 5.0]} />
        <meshStandardMaterial map={stoneTex} bumpMap={stoneTex} bumpScale={0.08} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.6, 0.15, 4.6]} />
        <meshStandardMaterial color="#38232b" roughness={0.74} />
      </mesh>
      <VerandaRailings width={6.4} depth={4.4} y={0.84} gapWidth={2.2} />
      <EntranceSteps position={[0, 0, 2.5]} width={2.1} height={0.78} depth={1.1} />

      <mesh position={[0, 1.98, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 2.3, 3.5]} />
        <meshStandardMaterial color="#ebe2d7" roughness={0.76} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <boxGeometry args={[5.5, 0.12, 3.6]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>

      <ShojiWindow width={2.0} height={1.65} position={[0, 1.78, 1.77]} cols={3} rows={3} />
      <ShojiWindow width={0.9} height={1.15} position={[-1.75, 1.82, 1.77]} cols={2} rows={2} />
      <ShojiWindow width={0.9} height={1.15} position={[1.75, 1.82, 1.77]} cols={2} rows={2} />
      <ShojiWindow
        width={1.7}
        height={1.15}
        position={[2.72, 1.82, 0]}
        rotationY={Math.PI / 2}
        cols={3}
        rows={2}
      />
      <ShojiWindow
        width={1.7}
        height={1.15}
        position={[-2.72, 1.82, 0]}
        rotationY={-Math.PI / 2}
        cols={3}
        rows={2}
      />

      {[-2.8, -1.15, 1.15, 2.8].map((px) => (
        <group key={px}>
          <VermilionPillar position={[px, 0.84, 1.92]} height={2.32} radius={0.14} />
          <VermilionPillar position={[px, 0.84, -1.92]} height={2.32} radius={0.14} />
        </group>
      ))}

      <HangingChochin position={[-1.0, 2.85, 2.02]} />
      <HangingChochin position={[1.0, 2.85, 2.02]} />

      <CurvedRoof width={8.4} depth={6.2} height={1.68} position={[0, 3.12, 0]} tileTex={tileTex} />
      <pointLight position={[0, 2.2, 2.7]} color="#ffb96e" intensity={4.8} distance={13} decay={2} />
    </group>
  )
}

/** 3. Eastern Platform: Japanese Pavilion with Curved Roofs */
function EasternPavilion({
  position,
  rotationY = 0,
  tileTex,
  stoneTex,
}: {
  position: [number, number, number]
  rotationY?: number
  tileTex: THREE.CanvasTexture
  stoneTex: THREE.CanvasTexture
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.35, 3.6, 0.74, 8]} />
        <meshStandardMaterial map={stoneTex} bumpMap={stoneTex} bumpScale={0.08} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.15, 3.2, 0.14, 8]} />
        <meshStandardMaterial color="#38232b" roughness={0.74} />
      </mesh>
      <EntranceSteps position={[0, 0, 3.2]} width={1.95} height={0.72} depth={1.05} />

      <mesh position={[0, 1.88, 0]} castShadow>
        <cylinderGeometry args={[1.6, 1.6, 2.15, 8]} />
        <meshStandardMaterial
          color="#ffe6ad"
          emissive="#ffac38"
          emissiveIntensity={1.65}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[2.7, 2.7, 0.16, 8]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>

      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8
        const px = Math.cos(angle) * 2.55
        const pz = Math.sin(angle) * 2.55
        return <VermilionPillar key={i} position={[px, 0.78, pz]} height={2.35} radius={0.13} />
      })}

      <HangingChochin position={[-0.95, 2.82, 2.48]} />
      <HangingChochin position={[0.95, 2.82, 2.48]} />

      <CurvedRoof width={7.4} depth={7.4} height={1.48} position={[0, 3.1, 0]} tileTex={tileTex} />
      <CurvedRoof
        width={4.6}
        depth={4.6}
        height={1.35}
        position={[0, 4.3, 0]}
        hasSpire
        tileTex={tileTex}
      />
      <pointLight position={[0, 2.2, 0]} color="#ffc178" intensity={5} distance={13} decay={2} />
    </group>
  )
}

/** 4. Central Plaza: Grand 3-Tier Inazuma Pagoda Focal Point */
function CentralPagodaLantern({
  position,
  tileTex,
  stoneTex,
}: {
  position: [number, number, number]
  tileTex: THREE.CanvasTexture
  stoneTex: THREE.CanvasTexture
}) {
  return (
    <group position={position}>
      {/* Wide octagonal stone base terrace */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.35, 2.65, 0.56, 8]} />
        <meshStandardMaterial map={stoneTex} bumpMap={stoneTex} bumpScale={0.07} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.05, 2.2, 0.22, 8]} />
        <meshStandardMaterial color="#38232b" roughness={0.76} />
      </mesh>

      {/* 8 Vermilion outer columns */}
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8
        return (
          <VermilionPillar
            key={i}
            position={[Math.cos(angle) * 1.68, 0.7, Math.sin(angle) * 1.68]}
            height={2.15}
            radius={0.11}
          />
        )
      })}

      {/* Glowing first-tier sanctuary core */}
      <mesh position={[0, 1.72, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.2, 1.95, 8]} />
        <meshStandardMaterial
          color="#ffe6ad"
          emissive="#ffac38"
          emissiveIntensity={1.65}
          roughness={0.32}
        />
      </mesh>
      <CurvedRoof width={4.9} depth={4.9} height={1.18} position={[0, 2.85, 0]} tileTex={tileTex} />

      {/* Second tier */}
      <mesh position={[0, 4.1, 0]} castShadow>
        <boxGeometry args={[1.65, 1.25, 1.65]} />
        <meshStandardMaterial color="#c4283c" roughness={0.54} />
      </mesh>
      <mesh position={[0, 4.1, 0]}>
        <boxGeometry args={[1.22, 0.85, 1.7]} />
        <meshStandardMaterial
          color="#ffe6ad"
          emissive="#ffac38"
          emissiveIntensity={1.9}
          roughness={0.28}
        />
      </mesh>
      <CurvedRoof width={3.65} depth={3.65} height={0.98} position={[0, 4.72, 0]} tileTex={tileTex} />

      {/* Third tier + tall golden sorin spire */}
      <mesh position={[0, 5.75, 0]} castShadow>
        <boxGeometry args={[1.05, 0.9, 1.05]} />
        <meshStandardMaterial color="#c4283c" roughness={0.54} />
      </mesh>
      <CurvedRoof
        width={2.55}
        depth={2.55}
        height={0.88}
        position={[0, 6.2, 0]}
        hasSpire
        tileTex={tileTex}
      />

      <pointLight position={[0, 2.6, 0]} color="#ffc170" intensity={7.5} distance={18} decay={2} />
    </group>
  )
}

/** 5. Southern Platform: Large Waterfront Japanese Temple Hall */
function SouthernTempleHall({
  position,
  rotationY = 0,
  tileTex,
  stoneTex,
}: {
  position: [number, number, number]
  rotationY?: number
  tileTex: THREE.CanvasTexture
  stoneTex: THREE.CanvasTexture
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.86, 5.6]} />
        <meshStandardMaterial map={stoneTex} bumpMap={stoneTex} bumpScale={0.08} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.15, 5.2]} />
        <meshStandardMaterial color="#38232b" roughness={0.74} />
      </mesh>
      <VerandaRailings width={7.8} depth={5.0} y={0.92} gapWidth={2.6} />
      <EntranceSteps position={[0, 0, 2.8]} width={2.5} height={0.86} depth={1.2} />

      <mesh position={[0, 2.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.6, 2.35, 3.9]} />
        <meshStandardMaterial color="#ebe2d7" roughness={0.76} />
      </mesh>
      <mesh position={[0, 2.9, 0]}>
        <boxGeometry args={[6.72, 0.13, 4.02]} />
        <meshStandardMaterial color="#2c1c23" roughness={0.7} />
      </mesh>

      <ShojiWindow width={2.4} height={1.75} position={[0, 1.9, 1.97]} cols={4} rows={3} />
      <ShojiWindow width={1.0} height={1.2} position={[-2.15, 1.92, 1.97]} cols={2} rows={2} />
      <ShojiWindow width={1.0} height={1.2} position={[2.15, 1.92, 1.97]} cols={2} rows={2} />
      <ShojiWindow
        width={1.9}
        height={1.2}
        position={[3.32, 1.92, 0]}
        rotationY={Math.PI / 2}
        cols={3}
        rows={2}
      />
      <ShojiWindow
        width={1.9}
        height={1.2}
        position={[-3.32, 1.92, 0]}
        rotationY={-Math.PI / 2}
        cols={3}
        rows={2}
      />

      {[-3.4, -1.4, 1.4, 3.4].map((px) => (
        <group key={px}>
          <VermilionPillar position={[px, 0.92, 2.14]} height={2.38} radius={0.15} />
          <VermilionPillar position={[px, 0.92, -2.14]} height={2.38} radius={0.15} />
        </group>
      ))}

      <HangingChochin position={[-1.15, 3.0, 2.25]} />
      <HangingChochin position={[1.15, 3.0, 2.25]} />

      <CurvedRoof width={9.6} depth={6.6} height={1.68} position={[0, 3.28, 0]} tileTex={tileTex} />
      <mesh position={[0, 4.3, 0]} castShadow>
        <boxGeometry args={[4.2, 1.05, 2.6]} />
        <meshStandardMaterial color="#ebe2d7" roughness={0.76} />
      </mesh>
      <CurvedRoof width={6.2} depth={4.2} height={1.32} position={[0, 4.82, 0]} tileTex={tileTex} />

      <pointLight position={[0, 2.4, 3.1]} color="#ffb96e" intensity={5.5} distance={15} decay={2} />
    </group>
  )
}

export function JapaneseArchitecture() {
  const { tileTex, stoneTex } = useMemo(
    () => ({
      tileTex: createRoofTileTexture(),
      stoneTex: createIshigakiStoneTexture(),
    }),
    [],
  )

  const byId = useMemo(
    () => Object.fromEntries(TEMPLE_PLATFORMS.map((p) => [p.id, p])),
    [],
  )

  const summit = byId.summit
  const western = byId.western
  const eastern = byId.eastern
  const central = byId.central
  const southern = byId.southern

  const summitY = summit.elevation + 0.17
  const westernY = western.elevation + 0.17
  const easternY = eastern.elevation + 0.17
  const centralY = central.elevation + 0.17
  const southernY = southern.elevation + 0.17

  return (
    <group>
      {/* 1. North Summit: Dominant two-tier shrine + twin torii gates */}
      <SummitGrandShrine
        position={[summit.x, summitY, summit.z - 0.55]}
        tileTex={tileTex}
        stoneTex={stoneTex}
      />
      <ToriiGate position={[summit.x, summitY, summit.z + 3.8]} rotationY={0} scale={1.18} />
      <ToriiGate position={[central.x, centralY, central.z - 3.65]} rotationY={0.14} scale={1.08} />

      {/* 2. Western Platform: Traditional Japanese shrine hall */}
      <WesternShrineHall
        position={[western.x - 0.35, westernY, western.z]}
        rotationY={Math.PI * 0.42}
        tileTex={tileTex}
        stoneTex={stoneTex}
      />

      {/* 3. Eastern Platform: Japanese pavilion with curved roofs */}
      <EasternPavilion
        position={[eastern.x + 0.2, easternY, eastern.z - 0.15]}
        rotationY={-Math.PI * 0.26}
        tileTex={tileTex}
        stoneTex={stoneTex}
      />

      {/* 4. Central Plaza: Pagoda-style lantern focal point */}
      <CentralPagodaLantern
        position={[central.x, centralY, central.z]}
        tileTex={tileTex}
        stoneTex={stoneTex}
      />

      {/* 5. Southern Platform: Large waterfront Japanese temple hall */}
      <SouthernTempleHall
        position={[southern.x - 0.2, southernY, southern.z - 0.15]}
        rotationY={0.12}
        tileTex={tileTex}
        stoneTex={stoneTex}
      />

      {/* Accent stone lanterns framing platform approaches & 360-degree rear promenades */}
      <StoneLantern position={[summit.x - 2.6, summitY, summit.z + 3.6]} scale={1.05} />
      <StoneLantern position={[summit.x + 2.6, summitY, summit.z + 3.6]} scale={1.05} />
      <StoneLantern position={[summit.x - 3.0, summitY, summit.z - 4.2]} scale={0.95} />
      <StoneLantern position={[summit.x + 3.0, summitY, summit.z - 4.2]} scale={0.95} />
      <StoneLantern position={[western.x + 3.2, westernY, western.z + 1.6]} scale={1.0} />
      <StoneLantern position={[western.x - 4.2, westernY, western.z - 1.8]} scale={0.95} />
      <StoneLantern position={[eastern.x - 3.2, easternY, eastern.z + 1.6]} scale={1.0} />
      <StoneLantern position={[eastern.x + 3.8, easternY, eastern.z - 1.8]} scale={0.95} />
      <StoneLantern position={[central.x - 4.8, centralY, central.z - 4.4]} scale={0.95} />
      <StoneLantern position={[central.x + 4.6, centralY, central.z + 4.2]} scale={0.95} />
      <StoneLantern position={[southern.x - 4.0, southernY, southern.z + 2.3]} scale={1.05} />
      <StoneLantern position={[southern.x + 3.8, southernY, southern.z + 2.3]} scale={1.05} />
      <StoneLantern position={[southern.x - 3.8, southernY, southern.z - 3.4]} scale={0.95} />
      <StoneLantern position={[southern.x + 3.8, southernY, southern.z - 3.4]} scale={0.95} />
    </group>
  )
}
