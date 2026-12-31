import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  ARENA_ORIGIN,
  ARENA_PATH_END,
  ARENA_PATH_START,
  type ArenaHudState,
  type ArenaPhase,
} from '../components/arenaTypes.ts'
import { getTerrainHeight } from './terrainMath.ts'

interface WarriorArenaProps {
  isActive: boolean
  restartSeq: number
  onHudChange: (hud: ArenaHudState) => void
}

type BossAiState = 'stalk' | 'telegraph' | 'strike' | 'recover' | 'defeated'

interface SpectatorSpec {
  x: number
  z: number
  rotY: number
  primary: string
  secondary: string
  phase: number
  hasBannerHat: boolean
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  return diff
}

export function WarriorArena({ isActive, restartSeq, onHudChange }: WarriorArenaProps) {
  const { camera, gl } = useThree()

  const bannerRefs = useRef<Array<THREE.Mesh | null>>([])
  const spectatorRefs = useRef<Array<THREE.Group | null>>([])
  const spectatorLeftArmRefs = useRef<Array<THREE.Mesh | null>>([])
  const spectatorRightArmRefs = useRef<Array<THREE.Mesh | null>>([])

  const playerDuelGroupRef = useRef<THREE.Group>(null)
  const playerSwordGroupRef = useRef<THREE.Group>(null)
  const playerSlashArcRef = useRef<THREE.Mesh>(null)
  const playerBlockShieldRef = useRef<THREE.Mesh>(null)

  const bossGroupRef = useRef<THREE.Group>(null)
  const bossArmRef = useRef<THREE.Group>(null)
  const bossTelegraphRingRef = useRef<THREE.Mesh>(null)
  const bossSlashArcRef = useRef<THREE.Mesh>(null)
  const sparkBurstRef = useRef<THREE.Mesh>(null)

  // Combat runtime refs
  const phaseRef = useRef<ArenaPhase>('idle')
  const elapsedRef = useRef(0)
  const keysRef = useRef<Record<string, boolean>>({})
  const camYawRef = useRef(Math.PI * 0.5)
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })

  const playerPosRef = useRef(new THREE.Vector3(ARENA_ORIGIN.x + 4.4, ARENA_ORIGIN.y + 0.14, ARENA_ORIGIN.z))
  const playerRotYRef = useRef(-Math.PI * 0.5)
  const playerHpRef = useRef(100)
  const attackTimerRef = useRef(0)
  const attackCooldownRef = useRef(0)
  const attackHitAppliedRef = useRef(false)
  const isBlockingRef = useRef(false)
  const dodgeTimerRef = useRef(0)
  const dodgeCooldownRef = useRef(0)
  const dodgeDirRef = useRef(new THREE.Vector2(0, 0))

  const bossPosRef = useRef(new THREE.Vector3(ARENA_ORIGIN.x - 4.2, ARENA_ORIGIN.y + 0.14, ARENA_ORIGIN.z))
  const bossRotYRef = useRef(Math.PI * 0.5)
  const bossHpRef = useRef(180)
  const bossAiRef = useRef<BossAiState>('stalk')
  const bossStateTimerRef = useRef(0)
  const bossStrikeHitRef = useRef(false)
  const bossIsSpinRef = useRef(false)
  const bossHurtFlashRef = useRef(0)

  const sparkAgeRef = useRef(99)
  const sparkPosRef = useRef(new THREE.Vector3())
  const hudSyncTimerRef = useRef(0)
  const statusTextRef = useRef('Face the Crimson Ronin! Slash, Block, or Dodge.')

  const tmpCamPos = useRef(new THREE.Vector3())
  const tmpCamLook = useRef(new THREE.Vector3())

  // Pathway geometry math
  const pathMeta = useMemo(() => {
    const dx = ARENA_PATH_END.x - ARENA_PATH_START.x
    const dz = ARENA_PATH_END.z - ARENA_PATH_START.z
    const length = Math.hypot(dx, dz)
    const rotY = Math.atan2(dx, dz)
    const startY = getTerrainHeight(ARENA_PATH_START.x, ARENA_PATH_START.z) + 0.08
    const endY = ARENA_ORIGIN.y + 0.12
    const midX = (ARENA_PATH_START.x + ARENA_PATH_END.x) * 0.5
    const midZ = (ARENA_PATH_START.z + ARENA_PATH_END.z) * 0.5
    const midY = (startY + endY) * 0.5
    const slope = Math.atan2(endY - startY, length)
    return { length, rotY, midX, midY, midZ, slope, startY, endY }
  }, [])

  // 8 perimeter banner & lantern angles (leaving entrance gap around angle ~ 0.15 rad / east side)
  const perimeterAngles = useMemo(() => {
    const angles: number[] = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.38
      angles.push(a)
    }
    return angles
  }, [])

  // 16 gathered cheering spectators & warriors
  const spectators = useMemo<SpectatorSpec[]>(() => {
    const palette = [
      ['#c92e42', '#f5ede2'],
      ['#1f4e5f', '#e8dfd2'],
      ['#413269', '#d8d0e8'],
      ['#2a5c55', '#f0e7db'],
      ['#7d2230', '#2a2438'],
    ]
    const list: SpectatorSpec[] = []
    for (let i = 0; i < 16; i++) {
      // Leave open gap at the eastern entrance (-0.28..0.28 rad)
      const t = i / 15
      const angle = 0.36 + t * (Math.PI * 2 - 0.72)
      const r = ARENA_ORIGIN.radius - 0.85 + (i % 2) * 0.35
      const x = ARENA_ORIGIN.x + Math.cos(angle) * r
      const z = ARENA_ORIGIN.z + Math.sin(angle) * r
      const rotY = Math.atan2(ARENA_ORIGIN.x - x, ARENA_ORIGIN.z - z)
      const [primary, secondary] = palette[i % palette.length]
      list.push({
        x,
        z,
        rotY,
        primary,
        secondary,
        phase: seededRandom(i * 11 + 3) * Math.PI * 2,
        hasBannerHat: i % 3 === 0,
      })
    }
    return list
  }, [])

  // Natural flanking boulders along the stone pathway
  const pathBoulders = useMemo(() => {
    const list: Array<{ x: number; y: number; z: number; s: number }> = []
    for (let i = 0; i < 10; i++) {
      const t = (i % 5) / 4
      const side = i < 5 ? -1 : 1
      const bx = ARENA_PATH_START.x + (ARENA_PATH_END.x - ARENA_PATH_START.x) * t
      const bz = ARENA_PATH_START.z + (ARENA_PATH_END.z - ARENA_PATH_START.z) * t
      const nx = -(ARENA_PATH_END.z - ARENA_PATH_START.z)
      const nz = ARENA_PATH_END.x - ARENA_PATH_START.x
      const nLen = Math.hypot(nx, nz) || 1
      const offset = side * (2.25 + seededRandom(i * 7 + 1) * 0.45)
      const x = bx + (nx / nLen) * offset
      const z = bz + (nz / nLen) * offset
      const y = pathMeta.startY + (pathMeta.endY - pathMeta.startY) * t - 0.15
      list.push({ x, y, z, s: 0.45 + seededRandom(i * 7 + 2) * 0.4 })
    }
    return list
  }, [pathMeta])

  // Reset combat refs when entering or restarting
  useEffect(() => {
    if (!isActive) {
      phaseRef.current = 'idle'
      isBlockingRef.current = false
      keysRef.current = {}
      return
    }
    phaseRef.current = 'fighting'
    elapsedRef.current = 0
    playerPosRef.current.set(ARENA_ORIGIN.x + 4.4, ARENA_ORIGIN.y + 0.14, ARENA_ORIGIN.z)
    playerRotYRef.current = -Math.PI * 0.5
    camYawRef.current = Math.PI * 0.5
    playerHpRef.current = 100
    attackTimerRef.current = 0
    attackCooldownRef.current = 0
    attackHitAppliedRef.current = false
    isBlockingRef.current = false
    dodgeTimerRef.current = 0
    dodgeCooldownRef.current = 0

    bossPosRef.current.set(ARENA_ORIGIN.x - 4.2, ARENA_ORIGIN.y + 0.14, ARENA_ORIGIN.z)
    bossRotYRef.current = Math.PI * 0.5
    bossHpRef.current = 180
    bossAiRef.current = 'stalk'
    bossStateTimerRef.current = 1.1
    bossStrikeHitRef.current = false
    bossIsSpinRef.current = false
    bossHurtFlashRef.current = 0
    statusTextRef.current = 'Face the Crimson Ronin! Slash, Block, or Dodge.'
  }, [isActive, restartSeq])

  // Combat input listeners
  useEffect(() => {
    if (!isActive) return
    const dom = gl.domElement

    const triggerSlash = () => {
      if (phaseRef.current !== 'fighting') return
      if (attackCooldownRef.current > 0 || dodgeTimerRef.current > 0) return
      attackTimerRef.current = 0.28
      attackCooldownRef.current = 0.42
      attackHitAppliedRef.current = false
      isBlockingRef.current = false
    }

    const triggerDodge = () => {
      if (phaseRef.current !== 'fighting') return
      if (dodgeCooldownRef.current > 0) return
      const keys = keysRef.current
      const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)
      const right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
      const sinY = Math.sin(camYawRef.current)
      const cosY = Math.cos(camYawRef.current)
      let dx = -sinY * fwd + cosY * right
      let dz = -cosY * fwd - sinY * right
      if (Math.hypot(dx, dz) < 0.01) {
        dx = -Math.sin(playerRotYRef.current)
        dz = -Math.cos(playerRotYRef.current)
      } else {
        const len = Math.hypot(dx, dz)
        dx /= len
        dz /= len
      }
      dodgeDirRef.current.set(dx, dz)
      dodgeTimerRef.current = 0.28
      dodgeCooldownRef.current = 0.72
      isBlockingRef.current = false
      statusTextRef.current = 'Quick step dodge!'
    }

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true
      if (e.code === 'KeyJ' && !e.repeat) {
        triggerSlash()
      } else if ((e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && phaseRef.current === 'fighting') {
        isBlockingRef.current = true
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        triggerDodge()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
      if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        isBlockingRef.current = false
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'fighting') return
      if (e.button === 0) {
        isDraggingRef.current = true
        lastPointerRef.current = { x: e.clientX, y: e.clientY }
        if (document.pointerLockElement !== dom && dom.requestPointerLock) {
          try {
            const p = dom.requestPointerLock() as unknown as Promise<void> | undefined
            if (p && typeof p.catch === 'function') p.catch(() => {})
          } catch {
            // Optional pointer lock
          }
        }
        triggerSlash()
      } else if (e.button === 2) {
        isBlockingRef.current = true
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) isDraggingRef.current = false
      if (e.button === 2) isBlockingRef.current = false
    }

    const onMouseMove = (e: MouseEvent) => {
      if (phaseRef.current !== 'fighting') return
      if (document.pointerLockElement === dom) {
        camYawRef.current -= e.movementX * 0.0038
      } else if (isDraggingRef.current) {
        const dx = e.clientX - lastPointerRef.current.x
        lastPointerRef.current = { x: e.clientX, y: e.clientY }
        camYawRef.current -= dx * 0.004
      }
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('mousemove', onMouseMove)
    dom.addEventListener('contextmenu', onContextMenu)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('mousemove', onMouseMove)
      dom.removeEventListener('contextmenu', onContextMenu)
    }
  }, [gl.domElement, isActive])

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = clock.getElapsedTime()

    // Gentle banner wind sway
    for (let i = 0; i < bannerRefs.current.length; i++) {
      const b = bannerRefs.current[i]
      if (b) {
        b.rotation.z = Math.sin(t * 1.9 + i * 0.8) * 0.08
      }
    }

    // Crowd idle & victory cheering animation
    const isVictory = isActive && phaseRef.current === 'victory'
    for (let i = 0; i < spectators.length; i++) {
      const spec = spectators[i]
      const grp = spectatorRefs.current[i]
      if (grp) {
        const jump = isVictory
          ? Math.abs(Math.sin(t * 5.2 + spec.phase)) * 0.34
          : Math.abs(Math.sin(t * 2.1 + spec.phase)) * (isActive ? 0.09 : 0.03)
        grp.position.set(spec.x, ARENA_ORIGIN.y + 0.14 + jump, spec.z)
      }
      const lArm = spectatorLeftArmRefs.current[i]
      const rArm = spectatorRightArmRefs.current[i]
      if (lArm && rArm) {
        const raise = isVictory
          ? -2.4 + Math.sin(t * 7.0 + spec.phase) * 0.35
          : isActive
            ? -0.6 + Math.sin(t * 3.5 + spec.phase) * 0.25
            : 0.08
        lArm.rotation.x = raise
        rArm.rotation.x = raise
      }
    }

    // Spark burst animation
    if (sparkBurstRef.current) {
      if (sparkAgeRef.current < 0.32) {
        sparkAgeRef.current += dt
        sparkBurstRef.current.visible = true
        sparkBurstRef.current.position.copy(sparkPosRef.current)
        sparkBurstRef.current.scale.setScalar(0.45 + sparkAgeRef.current * 4.5)
        ;(sparkBurstRef.current.material as THREE.MeshBasicMaterial).opacity =
          1 - sparkAgeRef.current / 0.32
      } else {
        sparkBurstRef.current.visible = false
      }
    }

    if (!isActive) return

    const spawnSpark = (x: number, y: number, z: number, color: string) => {
      sparkPosRef.current.set(x, y, z)
      sparkAgeRef.current = 0
      if (sparkBurstRef.current) {
        ;(sparkBurstRef.current.material as THREE.MeshBasicMaterial).color.set(color)
      }
    }

    if (phaseRef.current === 'fighting') {
      elapsedRef.current += dt
      attackCooldownRef.current = Math.max(0, attackCooldownRef.current - dt)
      dodgeCooldownRef.current = Math.max(0, dodgeCooldownRef.current - dt)
      bossHurtFlashRef.current = Math.max(0, bossHurtFlashRef.current - dt)

      // 1. Player movement / dodge
      if (dodgeTimerRef.current > 0) {
        dodgeTimerRef.current = Math.max(0, dodgeTimerRef.current - dt)
        playerPosRef.current.x += dodgeDirRef.current.x * 12.0 * dt
        playerPosRef.current.z += dodgeDirRef.current.y * 12.0 * dt
      } else {
        const keys = keysRef.current
        const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)
        const right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
        if (fwd !== 0 || right !== 0) {
          const sinY = Math.sin(camYawRef.current)
          const cosY = Math.cos(camYawRef.current)
          let mx = -sinY * fwd + cosY * right
          let mz = -cosY * fwd - sinY * right
          const len = Math.hypot(mx, mz) || 1
          mx /= len
          mz /= len
          const speed = isBlockingRef.current ? 3.0 : 5.8
          playerPosRef.current.x += mx * speed * dt
          playerPosRef.current.z += mz * speed * dt
          const targetRot = Math.atan2(mx, mz)
          playerRotYRef.current +=
            shortestAngleDiff(playerRotYRef.current, targetRot) * (1 - Math.exp(-14 * dt))
        } else {
          // Face opponent when idle
          const toBoss = Math.atan2(
            bossPosRef.current.x - playerPosRef.current.x,
            bossPosRef.current.z - playerPosRef.current.z,
          )
          playerRotYRef.current +=
            shortestAngleDiff(playerRotYRef.current, toBoss) * (1 - Math.exp(-8 * dt))
        }
      }

      // Clamp player inside circular arena ring
      const pDx = playerPosRef.current.x - ARENA_ORIGIN.x
      const pDz = playerPosRef.current.z - ARENA_ORIGIN.z
      const pDist = Math.hypot(pDx, pDz)
      if (pDist > ARENA_ORIGIN.combatRadius) {
        const s = ARENA_ORIGIN.combatRadius / pDist
        playerPosRef.current.x = ARENA_ORIGIN.x + pDx * s
        playerPosRef.current.z = ARENA_ORIGIN.z + pDz * s
      }

      // 2. Player slash attack & hit check
      if (attackTimerRef.current > 0) {
        attackTimerRef.current = Math.max(0, attackTimerRef.current - dt)
        if (!attackHitAppliedRef.current && attackTimerRef.current < 0.2) {
          const distToBoss = playerPosRef.current.distanceTo(bossPosRef.current)
          if (distToBoss <= 2.95) {
            attackHitAppliedRef.current = true
            const dmg = bossAiRef.current === 'recover' ? 28 : 22
            bossHpRef.current = Math.max(0, bossHpRef.current - dmg)
            bossHurtFlashRef.current = 0.2
            spawnSpark(
              bossPosRef.current.x,
              bossPosRef.current.y + 1.2,
              bossPosRef.current.z,
              '#eab664',
            )
            statusTextRef.current =
              bossAiRef.current === 'recover'
                ? `Counter-slash! (-${dmg} HP)`
                : `Clean strike! (-${dmg} HP)`

            if (bossHpRef.current <= 0) {
              bossAiRef.current = 'defeated'
              phaseRef.current = 'victory'
              statusTextRef.current = 'Victory! The Crimson Ronin yields!'
            }
          }
        }
      }

      // 3. Boss AI state machine
      if (phaseRef.current === 'fighting') {
        const toPlayerX = playerPosRef.current.x - bossPosRef.current.x
        const toPlayerZ = playerPosRef.current.z - bossPosRef.current.z
        const distToPlayer = Math.hypot(toPlayerX, toPlayerZ) || 0.001
        const targetBossRot = Math.atan2(toPlayerX, toPlayerZ)
        bossRotYRef.current +=
          shortestAngleDiff(bossRotYRef.current, targetBossRot) * (1 - Math.exp(-8 * dt))

        bossStateTimerRef.current -= dt

        if (bossAiRef.current === 'stalk') {
          if (distToPlayer > 2.2) {
            const chaseSpeed = bossHpRef.current < 90 ? 3.9 : 3.2
            bossPosRef.current.x += (toPlayerX / distToPlayer) * chaseSpeed * dt
            bossPosRef.current.z += (toPlayerZ / distToPlayer) * chaseSpeed * dt
          }
          if (distToPlayer <= 2.75 && bossStateTimerRef.current <= 0) {
            bossAiRef.current = 'telegraph'
            bossIsSpinRef.current = bossHpRef.current <= 90 && Math.sin(t * 7.3) > 0
            bossStateTimerRef.current = bossIsSpinRef.current ? 0.85 : 0.65
            bossStrikeHitRef.current = false
            statusTextRef.current = bossIsSpinRef.current
              ? 'Ronin charges a Tempest Spin — Dodge!'
              : 'Ronin winds up — Block or Dodge!'
          }
        } else if (bossAiRef.current === 'telegraph') {
          if (bossStateTimerRef.current <= 0) {
            bossAiRef.current = 'strike'
            bossStateTimerRef.current = 0.26
            // Small forward lunge
            bossPosRef.current.x += (toPlayerX / distToPlayer) * 1.15
            bossPosRef.current.z += (toPlayerZ / distToPlayer) * 1.15
          }
        } else if (bossAiRef.current === 'strike') {
          if (!bossStrikeHitRef.current && bossStateTimerRef.current <= 0.18) {
            const hitRange = bossIsSpinRef.current ? 3.2 : 2.75
            if (distToPlayer <= hitRange) {
              bossStrikeHitRef.current = true
              if (dodgeTimerRef.current > 0) {
                statusTextRef.current = 'Evaded cleanly!'
              } else if (isBlockingRef.current) {
                const blockedDmg = bossIsSpinRef.current ? 8 : 5
                playerHpRef.current = Math.max(0, playerHpRef.current - blockedDmg)
                spawnSpark(
                  playerPosRef.current.x,
                  playerPosRef.current.y + 1.2,
                  playerPosRef.current.z,
                  '#7ef2e6',
                )
                statusTextRef.current = `Blocked! (-${blockedDmg} HP)`
              } else {
                const dmg = bossIsSpinRef.current ? 26 : 19
                playerHpRef.current = Math.max(0, playerHpRef.current - dmg)
                spawnSpark(
                  playerPosRef.current.x,
                  playerPosRef.current.y + 1.2,
                  playerPosRef.current.z,
                  '#ff5a5f',
                )
                statusTextRef.current = `Hit by Ronin! (-${dmg} HP)`
              }
              if (playerHpRef.current <= 0) {
                phaseRef.current = 'defeat'
                statusTextRef.current = 'You were bested in the stone ring.'
              }
            }
          }
          if (bossStateTimerRef.current <= 0 && phaseRef.current === 'fighting') {
            bossAiRef.current = 'recover'
            bossStateTimerRef.current = 1.05
            statusTextRef.current = 'Ronin is open — Strike now!'
          }
        } else if (bossAiRef.current === 'recover') {
          if (bossStateTimerRef.current <= 0) {
            bossAiRef.current = 'stalk'
            bossStateTimerRef.current = 0.75
          }
        }

        // Clamp boss inside arena ring
        const bDx = bossPosRef.current.x - ARENA_ORIGIN.x
        const bDz = bossPosRef.current.z - ARENA_ORIGIN.z
        const bDist = Math.hypot(bDx, bDz)
        if (bDist > ARENA_ORIGIN.combatRadius) {
          const s = ARENA_ORIGIN.combatRadius / bDist
          bossPosRef.current.x = ARENA_ORIGIN.x + bDx * s
          bossPosRef.current.z = ARENA_ORIGIN.z + bDz * s
        }
      }
    }

    // Update player duel avatar visuals
    if (playerDuelGroupRef.current) {
      playerDuelGroupRef.current.position.copy(playerPosRef.current)
      playerDuelGroupRef.current.rotation.y = playerRotYRef.current
    }
    if (playerSwordGroupRef.current) {
      if (attackTimerRef.current > 0) {
        const p = 1 - attackTimerRef.current / 0.28
        playerSwordGroupRef.current.rotation.y = -1.2 + p * 2.5
        playerSwordGroupRef.current.rotation.x = 0.35
      } else if (isBlockingRef.current) {
        playerSwordGroupRef.current.rotation.set(-0.35, 0.85, 0.65)
      } else {
        playerSwordGroupRef.current.rotation.set(0.15, 0, 0)
      }
    }
    if (playerSlashArcRef.current) {
      playerSlashArcRef.current.visible = attackTimerRef.current > 0.04
    }
    if (playerBlockShieldRef.current) {
      playerBlockShieldRef.current.visible = isBlockingRef.current && phaseRef.current === 'fighting'
    }

    // Update boss visuals
    if (bossGroupRef.current) {
      bossGroupRef.current.position.copy(bossPosRef.current)
      bossGroupRef.current.rotation.y = bossRotYRef.current
      bossGroupRef.current.position.y =
        bossAiRef.current === 'defeated'
          ? ARENA_ORIGIN.y - 0.18
          : ARENA_ORIGIN.y + 0.14
    }
    if (bossArmRef.current) {
      if (bossAiRef.current === 'telegraph') {
        bossArmRef.current.rotation.set(-2.1, 0, 0)
      } else if (bossAiRef.current === 'strike') {
        bossArmRef.current.rotation.set(0.75, 0, 0)
      } else if (bossAiRef.current === 'defeated') {
        bossArmRef.current.rotation.set(0.45, 0, 0)
      } else {
        bossArmRef.current.rotation.set(-0.2 + Math.sin(t * 2.2) * 0.08, 0, 0)
      }
    }
    if (bossTelegraphRingRef.current) {
      bossTelegraphRingRef.current.visible = bossAiRef.current === 'telegraph'
      bossTelegraphRingRef.current.scale.setScalar(1 + Math.sin(t * 14) * 0.08)
    }
    if (bossSlashArcRef.current) {
      bossSlashArcRef.current.visible = bossAiRef.current === 'strike'
    }

    // Smooth third-person combat camera
    const camDist = 7.4
    const camX = playerPosRef.current.x + Math.sin(camYawRef.current) * camDist
    const camZ = playerPosRef.current.z + Math.cos(camYawRef.current) * camDist
    const camY = ARENA_ORIGIN.y + 3.6
    tmpCamPos.current.set(camX, camY, camZ)
    tmpCamLook.current.set(
      (playerPosRef.current.x * 0.65 + bossPosRef.current.x * 0.35),
      ARENA_ORIGIN.y + 1.4,
      (playerPosRef.current.z * 0.65 + bossPosRef.current.z * 0.35),
    )
    camera.position.lerp(tmpCamPos.current, 1 - Math.exp(-10 * dt))
    camera.lookAt(tmpCamLook.current)

    // Throttled HUD sync
    hudSyncTimerRef.current += dt
    if (hudSyncTimerRef.current >= 0.08 || phaseRef.current !== 'fighting') {
      hudSyncTimerRef.current = 0
      onHudChange({
        phase: phaseRef.current,
        playerHp: playerHpRef.current,
        playerMaxHp: 100,
        bossHp: bossHpRef.current,
        bossMaxHp: 180,
        bossName: 'Kurogane · Crimson Ronin',
        statusText: statusTextRef.current,
        isBossTelegraphing: bossAiRef.current === 'telegraph',
        isPlayerBlocking: isBlockingRef.current,
        elapsedSeconds: elapsedRef.current,
      })
    }
  })

  return (
    <group>
      {/* Wide Natural Rock-Stone Pathway from Western Headland to Arena */}
      <group>
        <mesh
          position={[pathMeta.midX, pathMeta.midY - 0.35, pathMeta.midZ]}
          rotation={[-pathMeta.slope, pathMeta.rotY, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[3.9, 0.7, pathMeta.length + 1.4]} />
          <meshStandardMaterial color="#4e485f" roughness={0.92} />
        </mesh>
        <mesh
          position={[pathMeta.midX, pathMeta.midY + 0.02, pathMeta.midZ]}
          rotation={[-pathMeta.slope, pathMeta.rotY, 0]}
          receiveShadow
        >
          <boxGeometry args={[3.4, 0.08, pathMeta.length + 1.0]} />
          <meshStandardMaterial color="#67607b" roughness={0.86} />
        </mesh>
        {pathBoulders.map((b, i) => (
          <mesh key={i} position={[b.x, b.y, b.z]} scale={b.s} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#453f54" roughness={0.94} />
          </mesh>
        ))}
      </group>

      {/* Large Circular Stone-Ground Arena */}
      <group position={[ARENA_ORIGIN.x, ARENA_ORIGIN.y, ARENA_ORIGIN.z]}>
        {/* Deep stone cliff foundation */}
        <mesh position={[0, -5.0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[ARENA_ORIGIN.radius + 0.6, ARENA_ORIGIN.radius + 2.2, 10.0, 32]} />
          <meshStandardMaterial color="#433d52" roughness={0.94} />
        </mesh>

        {/* Main circular stone floor */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[ARENA_ORIGIN.radius, ARENA_ORIGIN.radius + 0.25, 0.24, 36]} />
          <meshStandardMaterial color="#5c556e" roughness={0.86} />
        </mesh>

        {/* Inner combat ring inlay */}
        <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[ARENA_ORIGIN.combatRadius - 0.18, ARENA_ORIGIN.combatRadius, 40]} />
          <meshStandardMaterial color="#eab664" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[2.2, 2.38, 32]} />
          <meshStandardMaterial color="#c92e42" roughness={0.55} />
        </mesh>

        {/* Entrance stone torii-style gate posts on the east side */}
        {[-2.1, 2.1].map((ez) => (
          <group key={ez} position={[ARENA_ORIGIN.radius - 0.4, 0.14, ez]}>
            <mesh position={[0, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.26, 2.7, 8]} />
              <meshStandardMaterial color="#3c2620" roughness={0.85} />
            </mesh>
            <mesh position={[0, 2.8, 0]}>
              <boxGeometry args={[0.55, 0.24, 0.55]} />
              <meshStandardMaterial color="#c92e42" roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* Perimeter Banners & Stone Lanterns */}
        {perimeterAngles.map((ang, i) => {
          const rx = Math.cos(ang) * (ARENA_ORIGIN.radius - 0.35)
          const rz = Math.sin(ang) * (ARENA_ORIGIN.radius - 0.35)
          const inwardRot = Math.atan2(-rx, -rz)
          return (
            <group key={i} position={[rx, 0.14, rz]} rotation={[0, inwardRot, 0]}>
              {/* Stone lantern */}
              <mesh position={[-0.65, 0.45, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.2, 0.9, 6]} />
                <meshStandardMaterial color="#504963" roughness={0.9} />
              </mesh>
              <mesh position={[-0.65, 1.02, 0]}>
                <boxGeometry args={[0.28, 0.28, 0.28]} />
                <meshStandardMaterial
                  color="#ffe6a8"
                  emissive="#ffb43b"
                  emissiveIntensity={2.5}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[-0.65, 1.28, 0]}>
                <coneGeometry args={[0.36, 0.26, 6]} />
                <meshStandardMaterial color="#3d374c" roughness={0.88} />
              </mesh>

              {/* Fantasy Japanese War Banner (Nobori) */}
              <mesh position={[0.45, 1.55, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.045, 3.1, 6]} />
                <meshStandardMaterial color="#4e2e20" roughness={0.82} />
              </mesh>
              <mesh
                ref={(el) => {
                  bannerRefs.current[i] = el
                }}
                position={[0.45, 2.15, 0.26]}
                castShadow
              >
                <boxGeometry args={[0.03, 1.45, 0.52]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#c92e42' : '#eab664'}
                  roughness={0.68}
                />
              </mesh>
            </group>
          )
        })}

        {/* Ceremonial Taiko Drum & Weapon Rack */}
        <group position={[-4.5, 0.14, -8.2]} rotation={[0, 0.5, 0]}>
          <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.46, 0.46, 0.78, 12]} />
            <meshStandardMaterial color="#7d2230" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[0.6, 0.55, 0.5]} />
            <meshStandardMaterial color="#4e2e20" roughness={0.85} />
          </mesh>
        </group>

        {/* Subtle golden interaction ring when idle */}
        {!isActive && (
          <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.15, 1.4, 32]} />
            <meshBasicMaterial
              color="#eab664"
              transparent
              opacity={0.48}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Gathered Cheering Crowd */}
      {spectators.map((spec, idx) => (
        <group
          key={idx}
          ref={(el) => {
            spectatorRefs.current[idx] = el
          }}
          position={[spec.x, ARENA_ORIGIN.y + 0.14, spec.z]}
          rotation={[0, spec.rotY, 0]}
        >
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.9, 8]} />
            <meshStandardMaterial color={spec.primary} roughness={0.76} />
          </mesh>
          <mesh position={[0, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.16, 0.28, 8]} />
            <meshStandardMaterial color={spec.secondary} roughness={0.74} />
          </mesh>
          <mesh
            ref={(el) => {
              spectatorLeftArmRefs.current[idx] = el
            }}
            position={[-0.22, 1.0, 0]}
          >
            <cylinderGeometry args={[0.045, 0.05, 0.36, 6]} />
            <meshStandardMaterial color={spec.primary} roughness={0.75} />
          </mesh>
          <mesh
            ref={(el) => {
              spectatorRightArmRefs.current[idx] = el
            }}
            position={[0.22, 1.0, 0]}
          >
            <cylinderGeometry args={[0.045, 0.05, 0.36, 6]} />
            <meshStandardMaterial color={spec.primary} roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.32, 0]} castShadow>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color="#fce0cd" roughness={0.72} />
          </mesh>
          {spec.hasBannerHat && (
            <mesh position={[0, 1.44, 0]}>
              <coneGeometry args={[0.26, 0.13, 8]} />
              <meshStandardMaterial color="#d8b57c" roughness={0.82} />
            </mesh>
          )}
        </group>
      ))}

      {/* Crimson Ronin Opponent (always visible in arena) */}
      <group
        ref={bossGroupRef}
        position={[ARENA_ORIGIN.x - 4.2, ARENA_ORIGIN.y + 0.14, ARENA_ORIGIN.z]}
        rotation={[0, Math.PI * 0.5, 0]}
        scale={1.18}
      >
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, 0.85, 10]} />
          <meshStandardMaterial color="#2a2438" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.18, 0.52, 10]} />
          <meshStandardMaterial color="#9e1f30" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.46, 0]} castShadow>
          <sphereGeometry args={[0.145, 12, 12]} />
          <meshStandardMaterial color="#f2d5c4" roughness={0.7} />
        </mesh>
        {/* Samurai Kabuto Helmet & Crest */}
        <mesh position={[0, 1.54, 0]} castShadow>
          <coneGeometry args={[0.24, 0.22, 8]} />
          <meshStandardMaterial color="#262133" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.66, 0.12]} rotation={[0.3, 0, 0]}>
          <boxGeometry args={[0.28, 0.06, 0.03]} />
          <meshStandardMaterial color="#eab664" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Sword Arm */}
        <group ref={bossArmRef} position={[0.26, 1.24, 0]}>
          <mesh position={[0, -0.18, 0.1]}>
            <cylinderGeometry args={[0.055, 0.06, 0.36, 8]} />
            <meshStandardMaterial color="#9e1f30" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.3, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.035, 1.12, 0.06]} />
            <meshStandardMaterial
              color="#ffe4ad"
              emissive="#c92e42"
              emissiveIntensity={0.65}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Telegraph Warning Ring */}
        <mesh
          ref={bossTelegraphRingRef}
          position={[0, 0.06, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.95, 1.22, 24]} />
          <meshBasicMaterial color="#ff5a5f" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>

        {/* Boss Slash Arc */}
        <mesh
          ref={bossSlashArcRef}
          position={[0, 1.0, 0.65]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.9, 1.6, 16, 1, -1.1, 2.2]} />
          <meshBasicMaterial color="#ff5a5f" transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Player Duel Avatar (active during arena combat) */}
      <group ref={playerDuelGroupRef} visible={isActive}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.2, 0.85, 10]} />
          <meshStandardMaterial color="#1f4e5f" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.15, 0.48, 10]} />
          <meshStandardMaterial color="#2a5c55" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.44, 0]} castShadow>
          <sphereGeometry args={[0.135, 12, 12]} />
          <meshStandardMaterial color="#fce0cd" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.48, -0.02]}>
          <sphereGeometry args={[0.145, 12, 10]} />
          <meshStandardMaterial color="#231c32" roughness={0.6} />
        </mesh>
        {/* Player Sword Arm */}
        <group ref={playerSwordGroupRef} position={[0.22, 1.18, 0]}>
          <mesh position={[0, -0.1, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.03, 1.02, 0.05]} />
            <meshStandardMaterial
              color="#eefcff"
              emissive="#1eaab5"
              emissiveIntensity={0.65}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
        {/* Player Slash Arc */}
        <mesh
          ref={playerSlashArcRef}
          position={[0, 1.0, 0.55]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.85, 1.45, 16, 1, -1.0, 2.0]} />
          <meshBasicMaterial color="#7ef2e6" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
        {/* Player Block Guard Aura */}
        <mesh ref={playerBlockShieldRef} position={[0, 1.05, 0.45]} visible={false}>
          <sphereGeometry args={[0.62, 14, 12]} />
          <meshBasicMaterial color="#7ef2e6" transparent opacity={0.26} wireframe />
        </mesh>
      </group>

      {/* Combat Spark Burst */}
      <mesh ref={sparkBurstRef} visible={false}>
        <octahedronGeometry args={[0.35, 0]} />
        <meshBasicMaterial color="#eab664" transparent opacity={0.9} />
      </mesh>
    </group>
  )
}
