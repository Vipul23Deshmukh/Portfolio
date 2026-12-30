import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  ARCHERY_RANGE_ORIGIN,
  type ArcheryHudState,
  type ArcheryStage,
} from '../components/archeryTypes.ts'
import { getTerrainHeight } from './terrainMath.ts'

interface SeasideArcheryProps {
  isActive: boolean
  restartSeq: number
  onHudChange: (hud: ArcheryHudState) => void
}

interface TargetState {
  id: number
  baseX: number
  baseY: number
  baseZ: number
  x: number
  y: number
  z: number
  ampX: number
  speed: number
  phase: number
  cleared: boolean
  recoil: number
}

interface ArrowState {
  active: boolean
  pos: THREE.Vector3
  vel: THREE.Vector3
  age: number
}

interface HitBurstState {
  active: boolean
  pos: THREE.Vector3
  age: number
  color: string
}

const TARGET_RADIUS = 0.65
const MAX_ARROWS = 8
const MAX_BURSTS = 4

function buildStageTargets(stage: ArcheryStage, baseY: number): TargetState[] {
  const targetY = baseY + 1.38
  const tz = ARCHERY_RANGE_ORIGIN.targetZ
  const bx = ARCHERY_RANGE_ORIGIN.x

  if (stage === 1) {
    return [
      {
        id: 1,
        baseX: bx,
        baseY: targetY,
        baseZ: tz,
        x: bx,
        y: targetY,
        z: tz,
        ampX: 0,
        speed: 0,
        phase: 0,
        cleared: false,
        recoil: 0,
      },
    ]
  }

  if (stage === 2) {
    return [
      {
        id: 1,
        baseX: bx,
        baseY: targetY,
        baseZ: tz,
        x: bx,
        y: targetY,
        z: tz,
        ampX: 2.3,
        speed: 1.05,
        phase: 0,
        cleared: false,
        recoil: 0,
      },
    ]
  }

  if (stage === 3) {
    return [
      {
        id: 1,
        baseX: bx,
        baseY: targetY,
        baseZ: tz,
        x: bx,
        y: targetY,
        z: tz,
        ampX: 2.9,
        speed: 2.05,
        phase: 0.4,
        cleared: false,
        recoil: 0,
      },
    ]
  }

  // Stage 4: Multiple target boards at different positions
  return [
    {
      id: 1,
      baseX: bx - 3.0,
      baseY: targetY + 0.15,
      baseZ: tz - 1.0,
      x: bx - 3.0,
      y: targetY + 0.15,
      z: tz - 1.0,
      ampX: 0.65,
      speed: 1.15,
      phase: 0,
      cleared: false,
      recoil: 0,
    },
    {
      id: 2,
      baseX: bx,
      baseY: targetY + 0.3,
      baseZ: tz + 1.2,
      x: bx,
      y: targetY + 0.3,
      z: tz + 1.2,
      ampX: 0.85,
      speed: 1.45,
      phase: 2.1,
      cleared: false,
      recoil: 0,
    },
    {
      id: 3,
      baseX: bx + 3.0,
      baseY: targetY + 0.1,
      baseZ: tz - 0.5,
      x: bx + 3.0,
      y: targetY + 0.1,
      z: tz - 0.5,
      ampX: 0.65,
      speed: 1.25,
      phase: 4.2,
      cleared: false,
      recoil: 0,
    },
  ]
}

function stageMeta(stage: ArcheryStage): {
  title: string
  instruction: string
  targetHits: number
} {
  if (stage === 1) {
    return {
      title: 'Stage 1 · Stationary Target (10m)',
      instruction: 'Aim at the centre of the wooden target and click or press Space to shoot.',
      targetHits: 1,
    }
  }
  if (stage === 2) {
    return {
      title: 'Stage 2 · Gentle Wind Target',
      instruction: 'The target is drifting slowly—lead your shot and land 2 hits.',
      targetHits: 2,
    }
  }
  if (stage === 3) {
    return {
      title: 'Stage 3 · Swift Tide Target',
      instruction: 'Target speed increased! Track its rhythm and land 2 hits.',
      targetHits: 2,
    }
  }
  return {
    title: 'Stage 4 · Coastal Volley',
    instruction: 'Clear all 3 target boards positioned across the sea range!',
    targetHits: 3,
  }
}

function TargetBoardMesh({
  cleared,
  recoil,
}: {
  cleared: boolean
  recoil: number
}) {
  return (
    <group rotation={[recoil * 0.35, 0, 0]}>
      {/* Wooden A-frame stand */}
      <mesh position={[-0.42, -0.68, -0.14]} rotation={[0.16, 0, -0.12]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 1.48, 8]} />
        <meshStandardMaterial color="#5c3828" roughness={0.85} />
      </mesh>
      <mesh position={[0.42, -0.68, -0.14]} rotation={[0.16, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 1.48, 8]} />
        <meshStandardMaterial color="#5c3828" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.58, 0.22]} rotation={[-0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.05, 1.35, 8]} />
        <meshStandardMaterial color="#4e2e20" roughness={0.85} />
      </mesh>

      {/* Circular target drum */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[TARGET_RADIUS, TARGET_RADIUS, 0.16, 24]} />
        <meshStandardMaterial
          color={cleared ? '#9aa8a6' : '#f2e8da'}
          roughness={0.78}
        />
      </mesh>

      {/* Concentric rings facing the archer (-Z) */}
      <mesh position={[0, 0, -0.084]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[TARGET_RADIUS * 0.92, 24]} />
        <meshStandardMaterial color={cleared ? '#6b7a78' : '#f7efe3'} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0, -0.086]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[TARGET_RADIUS * 0.66, 24]} />
        <meshStandardMaterial color={cleared ? '#2f4b4e' : '#24304a'} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0, -0.088]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[TARGET_RADIUS * 0.42, 24]} />
        <meshStandardMaterial color={cleared ? '#2a8f7a' : '#c92e42'} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, -0.09]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[TARGET_RADIUS * 0.22, 20]} />
        <meshStandardMaterial
          color={cleared ? '#7ef2e6' : '#eab664'}
          emissive={cleared ? '#1eaab5' : '#eab664'}
          emissiveIntensity={cleared ? 0.6 : 0.35}
          roughness={0.35}
        />
      </mesh>
    </group>
  )
}

export function SeasideArchery({ isActive, restartSeq, onHudChange }: SeasideArcheryProps) {
  const { camera, gl } = useThree()
  const baseY = ARCHERY_RANGE_ORIGIN.y

  const [renderTargets, setRenderTargets] = useState<TargetState[]>(() =>
    buildStageTargets(1, baseY),
  )
  const resetKey = `${isActive}-${restartSeq}`
  const [prevResetKey, setPrevResetKey] = useState(resetKey)
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey)
    if (isActive) {
      setRenderTargets(buildStageTargets(1, baseY))
    }
  }

  const targetsRef = useRef<TargetState[]>(buildStageTargets(1, baseY))
  const targetGroupRefs = useRef<Array<THREE.Group | null>>([])
  const arrowGroupRefs = useRef<Array<THREE.Group | null>>([])
  const burstGroupRefs = useRef<Array<THREE.Mesh | null>>([])

  const arrowsRef = useRef<ArrowState[]>(
    Array.from({ length: MAX_ARROWS }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      age: 0,
    })),
  )
  const burstsRef = useRef<HitBurstState[]>(
    Array.from({ length: MAX_BURSTS }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      age: 0,
      color: '#eab664',
    })),
  )

  const stageRef = useRef<ArcheryStage>(1)
  const stageHitsRef = useRef(0)
  const scoreRef = useRef(0)
  const hitsRef = useRef(0)
  const shotsRef = useRef(0)
  const completedRef = useRef(false)
  const stageClockRef = useRef(0)

  const aimYawRef = useRef(0)
  const aimPitchRef = useRef(0.06)
  const prevPosRef = useRef(new THREE.Vector3())
  const dirVecRef = useRef(new THREE.Vector3())
  const lookVecRef = useRef(new THREE.Vector3())

  const groundY = useMemo(
    () => getTerrainHeight(ARCHERY_RANGE_ORIGIN.x, ARCHERY_RANGE_ORIGIN.z - 2.2),
    [],
  )

  const publishHud = useCallback(
    (lastHitLabel: string | null, lastHitPoints: number | null) => {
      const meta = stageMeta(stageRef.current)
      onHudChange({
        phase: completedRef.current ? 'completed' : isActive ? 'playing' : 'idle',
        stage: stageRef.current,
        stageTitle: meta.title,
        stageInstruction: meta.instruction,
        score: scoreRef.current,
        hits: hitsRef.current,
        shots: shotsRef.current,
        stageHits: stageHitsRef.current,
        stageTargetHits: meta.targetHits,
        lastHitLabel,
        lastHitPoints,
      })
    },
    [isActive, onHudChange],
  )

  useEffect(() => {
    if (!isActive) return
    stageRef.current = 1
    stageHitsRef.current = 0
    scoreRef.current = 0
    hitsRef.current = 0
    shotsRef.current = 0
    completedRef.current = false
    stageClockRef.current = 0
    aimYawRef.current = 0
    aimPitchRef.current = 0.06
    targetsRef.current = buildStageTargets(1, baseY)
    for (const a of arrowsRef.current) a.active = false
    for (const b of burstsRef.current) b.active = false
  }, [baseY, isActive, restartSeq])

  const shootArrow = useCallback(() => {
    if (!isActive || completedRef.current) return
    const slot = arrowsRef.current.find((a) => !a.active)
    if (!slot) return

    const originX = ARCHERY_RANGE_ORIGIN.x + 0.22
    const originY = baseY + 1.48
    const originZ = ARCHERY_RANGE_ORIGIN.z + 0.35

    const cosP = Math.cos(aimPitchRef.current)
    const dx = Math.sin(aimYawRef.current) * cosP
    const dy = Math.sin(aimPitchRef.current)
    const dz = Math.cos(aimYawRef.current) * cosP

    const speed = 26.0
    slot.active = true
    slot.age = 0
    slot.pos.set(originX, originY, originZ)
    slot.vel.set(dx * speed, dy * speed, dz * speed)

    shotsRef.current += 1
    publishHud(null, null)
  }, [baseY, isActive, publishHud])

  useEffect(() => {
    if (!isActive) return
    const dom = gl.domElement

    const onMouseMove = (e: MouseEvent) => {
      if (completedRef.current) return
      let dx = 0
      let dy = 0
      if (document.pointerLockElement === dom) {
        dx = e.movementX
        dy = e.movementY
      } else if (e.buttons === 1 || Math.abs(e.movementX) < 80) {
        dx = e.movementX
        dy = e.movementY
      }
      aimYawRef.current = Math.max(-0.55, Math.min(0.55, aimYawRef.current - dx * 0.0024))
      aimPitchRef.current = Math.max(-0.18, Math.min(0.42, aimPitchRef.current - dy * 0.0022))
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || completedRef.current) return
      if (document.pointerLockElement !== dom && dom.requestPointerLock) {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {})
          }
        } catch {
          // Pointer lock optional
        }
      }
      shootArrow()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        shootArrow()
      }
    }

    window.addEventListener('mousemove', onMouseMove)
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [gl.domElement, isActive, shootArrow])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Update target motion & recoil
    stageClockRef.current += dt
    const targets = targetsRef.current
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]
      if (!t.cleared && t.ampX > 0) {
        t.x = t.baseX + Math.sin(stageClockRef.current * t.speed + t.phase) * t.ampX
      } else {
        t.x = t.baseX
      }
      t.y = t.baseY
      t.z = t.baseZ
      t.recoil = Math.max(0, t.recoil - dt * 3.5)

      const grp = targetGroupRefs.current[i]
      if (grp) {
        grp.position.set(t.x, t.y, t.z)
        grp.rotation.x = t.recoil * 0.32
      }
    }

    // Update hit bursts
    for (let i = 0; i < burstsRef.current.length; i++) {
      const b = burstsRef.current[i]
      const mesh = burstGroupRefs.current[i]
      if (!mesh) continue
      if (!b.active) {
        mesh.visible = false
        continue
      }
      b.age += dt
      if (b.age >= 0.45) {
        b.active = false
        mesh.visible = false
        continue
      }
      mesh.visible = true
      mesh.position.copy(b.pos)
      const s = 0.4 + b.age * 3.2
      mesh.scale.setScalar(s)
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = 1 - b.age / 0.45
    }

    // Update flying arrows & collision
    for (let i = 0; i < arrowsRef.current.length; i++) {
      const a = arrowsRef.current[i]
      const grp = arrowGroupRefs.current[i]
      if (!grp) continue
      if (!a.active) {
        grp.visible = false
        continue
      }

      prevPosRef.current.copy(a.pos)
      a.vel.y -= 4.2 * dt
      a.pos.addScaledVector(a.vel, dt)
      a.age += dt

      // Check intersection against each active target plane
      let hitAny = false
      for (let ti = 0; ti < targets.length; ti++) {
        const tgt = targets[ti]
        if (tgt.cleared) continue
        const prevZ = prevPosRef.current.z
        const curZ = a.pos.z
        if (prevZ <= tgt.z && curZ >= tgt.z && curZ > prevZ) {
          const frac = (tgt.z - prevZ) / (curZ - prevZ)
          const hx = prevPosRef.current.x + (a.pos.x - prevPosRef.current.x) * frac
          const hy = prevPosRef.current.y + (a.pos.y - prevPosRef.current.y) * frac
          const dist = Math.hypot(hx - tgt.x, hy - tgt.y)

          if (dist <= TARGET_RADIUS + 0.06) {
            hitAny = true
            a.active = false
            tgt.recoil = 1.0

            let pts = 50
            let label = 'Outer Ring'
            let burstColor = '#f2a7bb'
            if (dist <= TARGET_RADIUS * 0.25) {
              pts = 100
              label = 'Bullseye!'
              burstColor = '#eab664'
            } else if (dist <= TARGET_RADIUS * 0.55) {
              pts = 75
              label = 'Inner Ring'
              burstColor = '#7ef2e6'
            }

            // Spawn burst
            const burst = burstsRef.current.find((b) => !b.active)
            if (burst) {
              burst.active = true
              burst.age = 0
              burst.pos.set(hx, hy, tgt.z - 0.14)
              burst.color = burstColor
              const idx = burstsRef.current.indexOf(burst)
              const bMesh = burstGroupRefs.current[idx]
              if (bMesh) {
                ;(bMesh.material as THREE.MeshBasicMaterial).color.set(burstColor)
              }
            }

            scoreRef.current += pts
            hitsRef.current += 1
            stageHitsRef.current += 1

            if (stageRef.current === 4) {
              tgt.cleared = true
              setRenderTargets([...targets])
            }

            const meta = stageMeta(stageRef.current)
            if (stageHitsRef.current >= meta.targetHits) {
              if (stageRef.current < 4) {
                const nextStage = (stageRef.current + 1) as ArcheryStage
                stageRef.current = nextStage
                stageHitsRef.current = 0
                stageClockRef.current = 0
                const nextTargets = buildStageTargets(nextStage, baseY)
                targetsRef.current = nextTargets
                setRenderTargets(nextTargets)
              } else {
                completedRef.current = true
              }
            }

            publishHud(label, pts)
            break
          }
        }
      }

      if (!hitAny && (a.age > 2.2 || a.pos.y < -1.5)) {
        a.active = false
      }

      if (!a.active) {
        grp.visible = false
        continue
      }

      grp.visible = true
      grp.position.copy(a.pos)
      dirVecRef.current.copy(a.vel).normalize()
      lookVecRef.current.copy(a.pos).add(dirVecRef.current)
      grp.lookAt(lookVecRef.current)
    }

    // Third-person over-the-shoulder aiming camera when archery is active
    if (isActive) {
      const camTargetX = ARCHERY_RANGE_ORIGIN.x + 0.52 - Math.sin(aimYawRef.current) * 0.65
      const camTargetY = baseY + 1.82 - Math.sin(aimPitchRef.current) * 0.25
      const camTargetZ = ARCHERY_RANGE_ORIGIN.z - 2.15

      prevPosRef.current.set(camTargetX, camTargetY, camTargetZ)
      camera.position.lerp(prevPosRef.current, 1 - Math.exp(-14 * dt))

      const cosP = Math.cos(aimPitchRef.current)
      lookVecRef.current.set(
        ARCHERY_RANGE_ORIGIN.x + Math.sin(aimYawRef.current) * cosP * 11.0,
        baseY + 1.48 + Math.sin(aimPitchRef.current) * 11.0,
        ARCHERY_RANGE_ORIGIN.z + Math.cos(aimYawRef.current) * cosP * 11.0,
      )
      camera.lookAt(lookVecRef.current)
    }
  })

  return (
    <group>
      {/* Stone Coastal Archery Practice Terrace (at x=20, z=26) */}
      <group position={[ARCHERY_RANGE_ORIGIN.x, baseY, ARCHERY_RANGE_ORIGIN.z]}>
        {/* Main stone shooting platform */}
        <mesh position={[0, -0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.7, 4.2]} />
          <meshStandardMaterial color="#4e485f" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[4.5, 0.08, 3.9]} />
          <meshStandardMaterial color="#67607b" roughness={0.85} />
        </mesh>

        {/* Stone approach step from coastal grass */}
        <mesh
          position={[0, (groundY - baseY) * 0.5 - 0.1, -2.55]}
          rotation={[-0.25, 0, 0]}
          receiveShadow
        >
          <boxGeometry args={[2.6, 0.35, 1.5]} />
          <meshStandardMaterial color="#58516b" roughness={0.9} />
        </mesh>

        {/* Shooting line stone inlay */}
        <mesh position={[0, 0.07, 0.15]} receiveShadow>
          <boxGeometry args={[3.4, 0.02, 0.16]} />
          <meshStandardMaterial color="#eab664" roughness={0.5} />
        </mesh>

        {/* Coastal stone range walkway extending 10m+ over the shoreline */}
        <mesh position={[0, -0.45, 7.0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 0.65, 11.6]} />
          <meshStandardMaterial color="#474157" roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.1, 7.0]} receiveShadow>
          <boxGeometry args={[7.4, 0.08, 11.2]} />
          <meshStandardMaterial color="#5b546e" roughness={0.88} />
        </mesh>

        {/* Stone pilings anchoring the coastal range */}
        {[-3.4, 3.4].map((px) =>
          [3.0, 7.0, 11.5].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, -1.7, pz]} castShadow>
              <cylinderGeometry args={[0.28, 0.34, 2.4, 8]} />
              <meshStandardMaterial color="#3c364a" roughness={0.92} />
            </mesh>
          )),
        )}

        {/* Decorative coastal stone lanterns flanking shooting line */}
        {[-2.05, 2.05].map((lx) => (
          <group key={lx} position={[lx, 0.06, -1.3]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.2, 0.7, 6]} />
              <meshStandardMaterial color="#564f69" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <boxGeometry args={[0.28, 0.28, 0.28]} />
              <meshStandardMaterial
                color="#ffe6a8"
                emissive="#ffb43b"
                emissiveIntensity={2.4}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 1.08, 0]}>
              <coneGeometry args={[0.36, 0.28, 6]} />
              <meshStandardMaterial color="#403b4f" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Wooden bow rack on the left */}
        <group position={[-1.75, 0.06, 0.4]} rotation={[0, 0.35, 0]}>
          <mesh position={[-0.25, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.035, 0.84, 6]} />
            <meshStandardMaterial color="#5c3828" roughness={0.82} />
          </mesh>
          <mesh position={[0.25, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.035, 0.84, 6]} />
            <meshStandardMaterial color="#5c3828" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.62, 6]} />
            <meshStandardMaterial color="#754c3a" roughness={0.8} />
          </mesh>
        </group>

        {/* Subtle golden interaction ring when idle */}
        {!isActive && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.68, 0.84, 28]} />
            <meshBasicMaterial
              color="#eab664"
              transparent
              opacity={0.42}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Active Target Boards */}
      {renderTargets.map((tgt, idx) => (
        <group
          key={`${tgt.id}-${idx}`}
          ref={(el) => {
            targetGroupRefs.current[idx] = el
          }}
          position={[tgt.x, tgt.y, tgt.z]}
        >
          <TargetBoardMesh cleared={tgt.cleared} recoil={tgt.recoil} />
        </group>
      ))}

      {/* Flying Arrows */}
      {Array.from({ length: MAX_ARROWS }).map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            arrowGroupRefs.current[idx] = el
          }}
          visible={false}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.72, 6]} />
            <meshStandardMaterial color="#d9b27c" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.032, 0.1, 6]} />
            <meshStandardMaterial color="#ffe4ad" emissive="#eab664" emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[0, 0, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.08, 0.12, 0.01]} />
            <meshStandardMaterial color="#c92e42" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Target Hit Burst Rings */}
      {Array.from({ length: MAX_BURSTS }).map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            burstGroupRefs.current[idx] = el
          }}
          visible={false}
        >
          <ringGeometry args={[0.28, 0.42, 20]} />
          <meshBasicMaterial
            color="#eab664"
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}
