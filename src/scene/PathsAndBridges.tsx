import { useMemo } from 'react'
import * as THREE from 'three'
import {
  BRIDGE_CROSSINGS,
  type BridgeSpec,
  getTerrainHeight,
  PATH_ROUTES,
  type PathRoute,
} from './terrainMath.ts'

function createStoneGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#c8c8c8'
  ctx.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 360; i++) {
    const x = Math.floor(((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 128)
    const y = Math.floor(((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1 * 128)
    const v = 160 + (i % 65)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(x, y, 3, 2)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  return tex
}

const STAIR_ELEVATIONS: Record<string, { startY: number; endY: number }> = {
  summit_to_central: { startY: 13.5, endY: 6.3 },
  western_to_central: { startY: 8.7, endY: 6.3 },
  central_to_southern: { startY: 6.3, endY: 3.5 },
  southern_landing: { startY: 3.5, endY: getTerrainHeight(-18.5, 26.2) + 0.08 },
  bridge1_to_eastern: { startY: 6.92, endY: 7.7 },
  western_to_bridge3: { startY: 8.7, endY: 3.25 },
}

function buildRibbonGeometry(
  samples: Array<{ x: number; y: number; z: number; nx: number; nz: number }>,
  halfWidth: number,
  skirtDepth: number,
  crownLift: number,
  colorA: THREE.Color,
  colorB: THREE.Color,
  jointPeriod: number,
): THREE.BufferGeometry {
  // 5 vertices across each cross-section:
  // 0: left skirt bottom, 1: left top, 2: center crown, 3: right top, 4: right skirt bottom
  const cols = 5
  const rows = samples.length
  const positions = new Float32Array(rows * cols * 3)
  const colors = new Float32Array(rows * cols * 3)
  const indices: number[] = []
  const temp = new THREE.Color()

  let accumDist = 0
  for (let i = 0; i < rows; i++) {
    const s = samples[i]
    if (i > 0) {
      const prev = samples[i - 1]
      accumDist += Math.hypot(s.x - prev.x, s.z - prev.z)
    }

    const jointWave = Math.abs(Math.sin((accumDist / jointPeriod) * Math.PI))
    const shade = jointWave < 0.16 ? 0.88 : 1.0
    temp.copy(colorA).lerp(colorB, (i % 2) * 0.35 + (1 - jointWave) * 0.25)
    temp.multiplyScalar(shade)

    const lx = s.x + s.nx * halfWidth
    const lz = s.z + s.nz * halfWidth
    const rx = s.x - s.nx * halfWidth
    const rz = s.z - s.nz * halfWidth

    const rowVerts: Array<[number, number, number]> = [
      [lx, s.y - skirtDepth, lz],
      [lx, s.y, lz],
      [s.x, s.y + crownLift, s.z],
      [rx, s.y, rz],
      [rx, s.y - skirtDepth, rz],
    ]

    for (let c = 0; c < cols; c++) {
      const idx = (i * cols + c) * 3
      positions[idx] = rowVerts[c][0]
      positions[idx + 1] = rowVerts[c][1]
      positions[idx + 2] = rowVerts[c][2]

      const edgeDarken = c === 0 || c === 4 ? 0.72 : 1.0
      colors[idx] = temp.r * edgeDarken
      colors[idx + 1] = temp.g * edgeDarken
      colors[idx + 2] = temp.b * edgeDarken
    }

    if (i < rows - 1) {
      const rowA = i * cols
      const rowB = (i + 1) * cols
      for (let c = 0; c < cols - 1; c++) {
        indices.push(rowA + c, rowB + c, rowA + c + 1)
        indices.push(rowA + c + 1, rowB + c, rowB + c + 1)
      }
    }
  }

  // Cap start and end
  indices.push(0, 1, 2, 0, 2, 3, 0, 3, 4)
  const last = (rows - 1) * cols
  indices.push(last, last + 2, last + 1, last, last + 3, last + 2, last, last + 4, last + 3)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function ContinuousSandstonePath({
  route,
  stoneBump,
}: {
  route: PathRoute
  stoneBump: THREE.CanvasTexture
}) {
  const { deckGeo, leftCurbGeo, rightCurbGeo } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      route.points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    )
    const totalLen = curve.getLength()
    const count = Math.max(16, Math.ceil(totalLen / 0.34))
    const halfW = route.width * 0.5

    const rawSamples: Array<{ x: number; y: number; z: number; nx: number; nz: number }> = []
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const pt = curve.getPointAt(t)
      const tan = curve.getTangentAt(t).normalize()
      const nx = -tan.z
      const nz = tan.x

      const hC = getTerrainHeight(pt.x, pt.z)
      const hL = getTerrainHeight(pt.x + nx * halfW, pt.z + nz * halfW)
      const hR = getTerrainHeight(pt.x - nx * halfW, pt.z - nz * halfW)
      const y = Math.max(hC, (hL + hR) * 0.5) + 0.08

      rawSamples.push({ x: pt.x, y, z: pt.z, nx, nz })
    }

    // Smooth height profile while keeping endpoints pinned and never dipping under terrain
    const smoothed = rawSamples.map((s, i) => {
      if (i === 0 || i === rawSamples.length - 1) return s
      const avg = (rawSamples[i - 1].y + s.y * 2 + rawSamples[i + 1].y) * 0.25
      return { ...s, y: Math.max(s.y - 0.02, avg) }
    })

    const deck = buildRibbonGeometry(
      smoothed,
      halfW,
      0.32,
      0.025,
      new THREE.Color('#e5d6c3'),
      new THREE.Color('#d8c6b0'),
      0.85,
    )

    const curbOffset = halfW + 0.1
    const leftSamples = smoothed.map((s) => ({
      ...s,
      x: s.x + s.nx * curbOffset,
      z: s.z + s.nz * curbOffset,
      y: s.y + 0.045,
    }))
    const rightSamples = smoothed.map((s) => ({
      ...s,
      x: s.x - s.nx * curbOffset,
      z: s.z - s.nz * curbOffset,
      y: s.y + 0.045,
    }))

    const curbColorA = new THREE.Color('#8d817c')
    const curbColorB = new THREE.Color('#7a6f6b')

    return {
      deckGeo: deck,
      leftCurbGeo: buildRibbonGeometry(leftSamples, 0.12, 0.42, 0.01, curbColorA, curbColorB, 1.1),
      rightCurbGeo: buildRibbonGeometry(rightSamples, 0.12, 0.42, 0.01, curbColorA, curbColorB, 1.1),
    }
  }, [route])

  return (
    <group>
      <mesh geometry={deckGeo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={stoneBump}
          bumpScale={0.05}
          roughness={0.84}
          metalness={0.03}
        />
      </mesh>
      <mesh geometry={leftCurbGeo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={stoneBump}
          bumpScale={0.06}
          roughness={0.9}
          metalness={0.04}
        />
      </mesh>
      <mesh geometry={rightCurbGeo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={stoneBump}
          bumpScale={0.06}
          roughness={0.9}
          metalness={0.04}
        />
      </mesh>
    </group>
  )
}

interface StairStepItem {
  x: number
  y: number
  z: number
  rotY: number
  stepLen: number
  color: string
}

function StoneStaircase({
  route,
  stoneBump,
}: {
  route: PathRoute
  stoneBump: THREE.CanvasTexture
}) {
  const isRetainingWallRoute =
    route.id === 'summit_to_central' ||
    route.id === 'summit_to_mountain_grounds' ||
    route.id === 'eastern_to_ai_sanctuary' ||
    route.id === 'engineering_to_harbor_loop'

  const steps = useMemo<StairStepItem[]>(() => {
    const curve = new THREE.CatmullRomCurve3(
      route.points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    )
    const fixedElev = STAIR_ELEVATIONS[route.id]
    const totalLen = curve.getLength()
    const rise = fixedElev
      ? Math.abs(fixedElev.endY - fixedElev.startY)
      : Math.abs(
          getTerrainHeight(route.points[0][0], route.points[0][1]) -
            getTerrainHeight(
              route.points[route.points.length - 1][0],
              route.points[route.points.length - 1][1],
            ),
        )

    const numSteps = Math.max(6, Math.ceil(totalLen / 0.72), Math.round(rise / 0.25))
    const stepLen = totalLen / numSteps
    const palette = ['#e4d5c2', '#dccab5', '#d5c2ac']

    const rawHeights: number[] = []
    const pts: Array<{ pt: THREE.Vector3; rotY: number }> = []
    for (let i = 0; i < numSteps; i++) {
      const t = (i + 0.5) / numSteps
      const pt = curve.getPointAt(t)
      const tan = curve.getTangentAt(t).normalize()
      const rotY = Math.atan2(tan.x, tan.z)
      const groundY = getTerrainHeight(pt.x, pt.z)
      if (fixedElev) {
        const linearY = fixedElev.startY + (fixedElev.endY - fixedElev.startY) * t
        rawHeights.push(Math.max(linearY, groundY + 0.06))
      } else {
        rawHeights.push(groundY + 0.08)
      }
      pts.push({ pt, rotY })
    }

    // Smooth non-fixed terrain staircases so steps transition evenly without jagged bumps
    let heights = rawHeights
    if (!fixedElev) {
      for (let pass = 0; pass < 3; pass++) {
        heights = heights.map((h, i) => {
          if (i === 0 || i === heights.length - 1) return h
          const avg = (heights[i - 1] + h * 2 + heights[i + 1]) * 0.25
          return Math.max(rawHeights[i] - 0.02, avg)
        })
      }
    }

    return pts.map(({ pt, rotY }, i) => ({
      x: pt.x,
      y: heights[i],
      z: pt.z,
      rotY,
      stepLen,
      color: palette[i % palette.length],
    }))
  }, [route])

  const treadHeight = 0.78
  const curbHeight = 0.96
  const curbOffset = route.width * 0.5 + 0.14
  const wallOffset = curbOffset + 0.24

  return (
    <group>
      {steps.map((s, idx) => (
        <group key={idx} position={[s.x, s.y, s.z]} rotation={[0, s.rotY, 0]}>
          {/* Sandstone stair tread deeply anchored into slope */}
          <mesh position={[0, -treadHeight * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[route.width, treadHeight, s.stepLen * 1.08]} />
            <meshStandardMaterial
              color={s.color}
              bumpMap={stoneBump}
              bumpScale={0.045}
              roughness={0.84}
              metalness={0.03}
            />
          </mesh>
          {/* Left & right stone cheek curbs */}
          <mesh position={[curbOffset, -curbHeight * 0.5 + 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, curbHeight, s.stepLen * 1.12]} />
            <meshStandardMaterial color="#7b7076" roughness={0.9} />
          </mesh>
          <mesh position={[-curbOffset, -curbHeight * 0.5 + 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, curbHeight, s.stepLen * 1.12]} />
            <meshStandardMaterial color="#7b7076" roughness={0.9} />
          </mesh>
          {/* Inazuma-inspired slate-stone retaining walls on steep mountain stairs */}
          {isRetainingWallRoute && (
            <>
              <mesh position={[wallOffset, -0.58, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.22, 1.32, s.stepLen * 1.14]} />
                <meshStandardMaterial color="#4a405c" roughness={0.92} />
              </mesh>
              <mesh position={[-wallOffset, -0.58, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.22, 1.32, s.stepLen * 1.14]} />
                <meshStandardMaterial color="#4a405c" roughness={0.92} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  )
}

function VermilionBridge({ bridge }: { bridge: BridgeSpec }) {
  const segments = 18
  const { span, width, archHeight } = bridge
  const postStations = [-0.47, -0.31, -0.15, 0, 0.15, 0.31, 0.47]
  const pierStations = [-0.26, 0.26]

  const archY = (t: number) => Math.cos(t * Math.PI) * archHeight
  const archTilt = (t: number) =>
    Math.atan2((-Math.PI * archHeight * Math.sin(t * Math.PI)) / span, 1)

  return (
    <group position={[bridge.x, bridge.y, bridge.z]} rotation={[0, bridge.rotationY, 0]}>
      {/* Stone abutments anchoring both ends into the riverbanks */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (span * 0.5 + 0.15), 0, 0]}>
          <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.95, 1.0, width + 0.56]} />
            <meshStandardMaterial color="#837774" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[0.85, 0.14, width + 0.22]} />
            <meshStandardMaterial color="#dfd0be" roughness={0.84} />
          </mesh>
        </group>
      ))}

      {/* Curved bridge deck, vermilion side beams, and dark wooden railings */}
      {Array.from({ length: segments }).map((_, i) => {
        const t = (i + 0.5) / segments - 0.5
        const x = t * span
        const y = archY(t)
        const tilt = archTilt(t)
        const segLen = span / segments + 0.06
        const plankColor = i % 2 === 0 ? '#782630' : '#682029'

        return (
          <group key={i} position={[x, y, 0]} rotation={[0, 0, tilt]}>
            {/* Dark-red wooden deck plank */}
            <mesh position={[0, -0.04, 0]} castShadow receiveShadow>
              <boxGeometry args={[segLen, 0.18, width]} />
              <meshStandardMaterial color={plankColor} roughness={0.72} />
            </mesh>

            {/* Vermilion-red side fascia beams */}
            <mesh position={[0, 0.04, width * 0.5]} castShadow>
              <boxGeometry args={[segLen, 0.28, 0.14]} />
              <meshStandardMaterial color="#c92e42" roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.04, -width * 0.5]} castShadow>
              <boxGeometry args={[segLen, 0.28, 0.14]} />
              <meshStandardMaterial color="#c92e42" roughness={0.52} />
            </mesh>

            {/* Dark wooden top & mid railings */}
            <mesh position={[0, 0.74, width * 0.5]} castShadow>
              <boxGeometry args={[segLen + 0.02, 0.1, 0.12]} />
              <meshStandardMaterial color="#2b1b22" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.74, -width * 0.5]} castShadow>
              <boxGeometry args={[segLen + 0.02, 0.1, 0.12]} />
              <meshStandardMaterial color="#2b1b22" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.42, width * 0.5]} castShadow>
              <boxGeometry args={[segLen + 0.02, 0.07, 0.08]} />
              <meshStandardMaterial color="#38232b" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.42, -width * 0.5]} castShadow>
              <boxGeometry args={[segLen + 0.02, 0.07, 0.08]} />
              <meshStandardMaterial color="#38232b" roughness={0.65} />
            </mesh>
          </group>
        )
      })}

      {/* Vermilion railing posts with gold giboshi finials */}
      {postStations.map((t, idx) => {
        const x = t * span
        const y = archY(t)
        const isEnd = idx === 0 || idx === postStations.length - 1
        const postH = isEnd ? 0.96 : 0.84

        return (
          <group key={idx} position={[x, y, 0]}>
            {[1, -1].map((side) => (
              <group key={side} position={[0, 0, side * width * 0.5]}>
                <mesh position={[0, postH * 0.5, 0]} castShadow>
                  <boxGeometry args={[0.14, postH, 0.14]} />
                  <meshStandardMaterial color="#c92e42" roughness={0.5} />
                </mesh>
                <mesh position={[0, postH + 0.08, 0]}>
                  <sphereGeometry args={[isEnd ? 0.11 : 0.09, 10, 10]} />
                  <meshStandardMaterial color="#eab664" metalness={0.65} roughness={0.28} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}

      {/* Red support piers & cross-bracing extending into the riverbed */}
      {pierStations.map((t, idx) => {
        const x = t * span
        const deckY = archY(t)
        const pierHeight = deckY + 4.2
        const centerY = deckY - pierHeight * 0.5 - 0.08

        return (
          <group key={idx} position={[x, 0, 0]}>
            {[1, -1].map((side) => (
              <mesh key={side} position={[0, centerY, side * (width * 0.42)]} castShadow receiveShadow>
                <cylinderGeometry args={[0.13, 0.16, pierHeight, 10]} />
                <meshStandardMaterial color="#b32436" roughness={0.58} />
              </mesh>
            ))}
            {/* Horizontal red cross-beam under deck */}
            <mesh position={[0, deckY - 0.45, 0]} castShadow>
              <boxGeometry args={[0.18, 0.2, width * 0.96]} />
              <meshStandardMaterial color="#b32436" roughness={0.58} />
            </mesh>
            {/* Lower structural tie beam */}
            <mesh position={[0, deckY - 1.75, 0]} castShadow>
              <boxGeometry args={[0.14, 0.16, width * 0.92]} />
              <meshStandardMaterial color="#2b1b22" roughness={0.68} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function PathsAndBridges() {
  const stoneBump = useMemo(() => createStoneGrainTexture(), [])

  return (
    <group>
      {PATH_ROUTES.map((route) =>
        route.kind === 'staircase' ? (
          <StoneStaircase key={route.id} route={route} stoneBump={stoneBump} />
        ) : (
          <ContinuousSandstonePath key={route.id} route={route} stoneBump={stoneBump} />
        ),
      )}

      {BRIDGE_CROSSINGS.map((bridge) => (
        <VermilionBridge key={bridge.id} bridge={bridge} />
      ))}
    </group>
  )
}
