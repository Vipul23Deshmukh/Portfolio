import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  ExtrudeGeometry,
  LatheGeometry,
  MathUtils,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector2,
  type Group,
} from 'three'
import { playerRuntime } from '@/store/playerRuntime'
import { useGameStore, type CharacterState } from '@/store/useGameStore'

/* ------------------------------------------------------------------ */
/* Rig constants                                                       */
/* ------------------------------------------------------------------ */

/** Uniform scale for the whole visual avatar (matches the Phase 01 root). */
const AVATAR_SCALE = 0.94
/** Hip joint height while the feet are pinned to the ground. */
const HIP_HEIGHT = 0.94
const THIGH_LEN = 0.42
const SHIN_LEN = 0.42
/** Distance from the ankle pivot down to the bottom of the boot sole. */
const SOLE_OFFSET = 0.09
/** Front / rear extents of the boot sole from the ankle, for pitch clearance. */
const BOOT_TOE = 0.22
const BOOT_HEEL = 0.1
const GROUND_MARGIN = 0.004
/** Duration of the landing compression animation. */
const LAND_TIME = 0.34

type Vec3 = [number, number, number]

const DEFAULT_STRAND_SCALE: Vec3 = [1, 1, 0.62]

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

function buildMaterials() {
  const m = (params: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(params)
  return {
    skin: m({ color: '#f1c6a2', roughness: 0.68 }),
    skinShade: m({ color: '#dfa982', roughness: 0.72 }),
    hair: m({ color: '#1a2230', roughness: 0.42 }),
    hairHi: m({ color: '#32505f', roughness: 0.4 }),
    jacket: m({ color: '#2b6a76', roughness: 0.66 }),
    jacketDark: m({ color: '#1b4651', roughness: 0.72 }),
    jacketLight: m({ color: '#3a8791', roughness: 0.62 }),
    trim: m({ color: '#e6b45c', roughness: 0.34, metalness: 0.45 }),
    trimDeep: m({ color: '#b9843a', roughness: 0.4, metalness: 0.4 }),
    shirt: m({ color: '#efe2c8', roughness: 0.82 }),
    scarf: m({ color: '#cbae82', roughness: 0.9 }),
    pants: m({ color: '#27323e', roughness: 0.86 }),
    pantsDark: m({ color: '#1f2833', roughness: 0.88 }),
    leather: m({ color: '#6b4a31', roughness: 0.78 }),
    leatherDark: m({ color: '#46301f', roughness: 0.82 }),
    boots: m({ color: '#3a291d', roughness: 0.75 }),
    sole: m({ color: '#201710', roughness: 0.9 }),
    eyeWhite: m({ color: '#f8f4ea', roughness: 0.35 }),
    iris: m({ color: '#35a596', roughness: 0.25, emissive: '#1c7f73', emissiveIntensity: 0.15 }),
    pupil: m({ color: '#0d151d', roughness: 0.2 }),
    mouth: m({ color: '#b06a60', roughness: 0.7 }),
    glow: m({ color: '#8df0df', emissive: '#3fd7c2', emissiveIntensity: 1.8, roughness: 0.25 }),
  }
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

/** Head sphere tapered below the equator so the jaw reads as anime-styled. */
function createHeadGeometry() {
  const geometry = new SphereGeometry(0.155, 24, 20)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y >= 0) continue
    const t = y / 0.155
    position.setX(i, position.getX(i) * (1 + t * 0.24))
    position.setZ(i, position.getZ(i) * (1 + t * 0.1))
  }
  geometry.computeVertexNormals()
  return geometry
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/**
 * Lowest point of a boot sole relative to the hip pivot, for a given hip lean
 * and leg / knee / ankle pitch angles. Used to pin the lower foot to ground.
 */
function footBottom(lean: number, legX: number, kneeX: number, ankleX: number) {
  const thighPitch = lean + legX
  const shinPitch = thighPitch + kneeX
  const ankleY = -THIGH_LEN * Math.cos(thighPitch) - SHIN_LEN * Math.cos(shinPitch)
  const bootPitch = shinPitch + ankleX
  const bootSin = Math.sin(bootPitch)
  const soleDrop =
    SOLE_OFFSET * Math.cos(bootPitch) +
    BOOT_TOE * Math.max(0, bootSin) +
    BOOT_HEEL * Math.max(0, -bootSin)
  return ankleY - soleDrop
}

/** Flattened cone used for layered hair strands. */
function HairStrand({
  position,
  rotation,
  radius,
  height,
  material,
  scale = DEFAULT_STRAND_SCALE,
}: {
  position: Vec3
  rotation: Vec3
  radius: number
  height: number
  material: MeshStandardMaterial
  scale?: Vec3
}) {
  return (
    <mesh position={position} rotation={rotation} scale={scale} material={material} castShadow>
      <coneGeometry args={[radius, height, 6]} />
    </mesh>
  )
}

/**
 * Original anime-inspired male adventurer / developer avatar.
 *
 * Built from lightweight primitives and a small set of procedural animations:
 * idle breathing and glancing, a walk/run cycle blended by continuous weights,
 * an airborne tuck, and a landing compression. The lower foot is pinned to the
 * avatar root every frame so the character never floats or sinks.
 */
export function ProceduralAvatar({ stateRef }: { stateRef: RefObject<CharacterState> }) {
  const mats = useMemo(buildMaterials, [])
  const headGeometry = useMemo(createHeadGeometry, [])

  const torsoGeometry = useMemo(() => {
    const profile = [
      new Vector2(0.148, -0.08),
      new Vector2(0.166, 0.0),
      new Vector2(0.178, 0.14),
      new Vector2(0.198, 0.3),
      new Vector2(0.205, 0.43),
      new Vector2(0.196, 0.51),
      new Vector2(0.15, 0.575),
      new Vector2(0.095, 0.615),
    ]
    return new LatheGeometry(profile, 26)
  }, [])

  // Tapered coat tail: narrow at the waist, flaring toward a gold-trimmed hem.
  const coatTailGeometry = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-0.06, 0)
    shape.lineTo(0.06, 0)
    shape.lineTo(0.1, -0.36)
    shape.lineTo(-0.1, -0.36)
    shape.closePath()
    const geometry = new ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false, curveSegments: 1 })
    geometry.translate(0, 0, -0.016)
    return geometry
  }, [])

  /* ------------------------------ Refs ----------------------------- */
  const hipsRef = useRef<Group>(null)
  const chestRef = useRef<Group>(null)
  const jacketRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)

  const armLRef = useRef<Group>(null)
  const armRRef = useRef<Group>(null)
  const elbowLRef = useRef<Group>(null)
  const elbowRRef = useRef<Group>(null)

  const legLRef = useRef<Group>(null)
  const legRRef = useRef<Group>(null)
  const kneeLRef = useRef<Group>(null)
  const kneeRRef = useRef<Group>(null)
  const ankleLRef = useRef<Group>(null)
  const ankleRRef = useRef<Group>(null)

  const coatLRef = useRef<Group>(null)
  const coatRRef = useRef<Group>(null)
  const scarfBackRef = useRef<Group>(null)
  const scarfFrontRef = useRef<Group>(null)
  const satchelRef = useRef<Group>(null)
  const charmRef = useRef<Group>(null)

  /* ----------------------- Animation runtime ----------------------- */
  const phaseRef = useRef(0)
  const cadenceRef = useRef(6)
  const moveWRef = useRef(0)
  const runWRef = useRef(0)
  const airWRef = useRef(0)
  const prevModeRef = useRef<CharacterState>('idle')
  const landTimerRef = useRef(0)

  useFrame((state, delta) => {
    // Pausing freezes the simulation, so hold the current pose too.
    if (useGameStore.getState().phase === 'paused') return
    const hips = hipsRef.current
    if (!hips) return
    const dt = Math.min(delta, 0.05)
    if (dt <= 0) return

    const t = state.clock.elapsedTime
    const mode = stateRef.current ?? 'idle'

    /* ----------------------- Blend weights ----------------------- */
    const move = (moveWRef.current = MathUtils.damp(moveWRef.current, mode === 'idle' ? 0 : 1, 7, dt))
    const run = (runWRef.current = MathUtils.damp(runWRef.current, mode === 'run' ? 1 : 0, 5, dt))
    const air = (airWRef.current = MathUtils.damp(airWRef.current, mode === 'jump' ? 1 : 0, 11, dt))

    // Landing compression fires on the frame the controller leaves `jump`.
    if (prevModeRef.current === 'jump' && mode !== 'jump') landTimerRef.current = LAND_TIME
    prevModeRef.current = mode
    let land = 0
    if (landTimerRef.current > 0) {
      landTimerRef.current = Math.max(0, landTimerRef.current - dt)
      const u = 1 - landTimerRef.current / LAND_TIME
      land = Math.sin(Math.min(1, u * 2.6) * Math.PI * 0.5) * Math.pow(1 - u, 1.25)
    }

    /* ------------------------- Gait clock ------------------------ */
    const cadenceTarget = mode === 'run' ? 12.6 : mode === 'walk' ? 8.6 : 6.0
    cadenceRef.current = MathUtils.damp(cadenceRef.current, cadenceTarget, 6, dt)
    phaseRef.current += dt * cadenceRef.current
    const p = phaseRef.current
    const s = Math.sin(p)
    const c = Math.cos(p)
    const breath = Math.sin(t * 1.65)
    const idle = 1 - move
    const wind = Math.min(1, playerRuntime.speed / 7)
    const grounded = playerRuntime.grounded && mode !== 'jump'

    /* --------------------------- Legs ---------------------------- */
    const amp = (0.42 + 0.34 * run) * move
    let legL = -s * amp
    let legR = s * amp
    const kneeBase = 0.045 + 0.16 * run
    const kneeSwing = 0.55 + 0.65 * run
    let kneeL = kneeBase + kneeSwing * Math.max(0, -c) * move
    let kneeR = kneeBase + kneeSwing * Math.max(0, c) * move

    // Airborne tuck blended over the gait
    legL = MathUtils.lerp(legL, -0.58, air)
    legR = MathUtils.lerp(legR, 0.34, air)
    kneeL = MathUtils.lerp(kneeL, 1.05, air)
    kneeR = MathUtils.lerp(kneeR, 0.55, air)

    // Landing compression
    legL -= 0.1 * land
    legR += 0.1 * land
    kneeL += 0.62 * land
    kneeR += 0.62 * land

    /* ----------------------- Torso / chest ----------------------- */
    const lean = 0.02 + move * (0.055 + 0.2 * run) + air * 0.14 + land * 0.2 + idle * breath * 0.006
    const hipYaw = s * (0.055 + 0.07 * run) * move
    const hipRoll = c * (0.018 + 0.022 * run) * move

    hips.rotation.x = MathUtils.damp(hips.rotation.x, lean, 12, dt)
    hips.rotation.y = MathUtils.damp(hips.rotation.y, hipYaw, 10, dt)
    hips.rotation.z = MathUtils.damp(hips.rotation.z, hipRoll, 10, dt)

    if (chestRef.current) {
      chestRef.current.rotation.y = MathUtils.damp(chestRef.current.rotation.y, -hips.rotation.y * 0.5, 10, dt)
      chestRef.current.rotation.z = MathUtils.damp(chestRef.current.rotation.z, -hips.rotation.z * 0.35, 10, dt)
    }
    if (jacketRef.current) {
      const breathe = 1 + idle * breath * 0.006
      jacketRef.current.scale.set(breathe, 1 + idle * breath * 0.003, breathe)
    }

    /* ------------------- Leg joints + ground pin ----------------- */
    if (legLRef.current) legLRef.current.rotation.x = MathUtils.damp(legLRef.current.rotation.x, legL, 18, dt)
    if (legRRef.current) legRRef.current.rotation.x = MathUtils.damp(legRRef.current.rotation.x, legR, 18, dt)
    if (kneeLRef.current) kneeLRef.current.rotation.x = MathUtils.damp(kneeLRef.current.rotation.x, kneeL, 18, dt)
    if (kneeRRef.current) kneeRRef.current.rotation.x = MathUtils.damp(kneeRRef.current.rotation.x, kneeR, 18, dt)

    const legLNow = legLRef.current?.rotation.x ?? legL
    const legRNow = legRRef.current?.rotation.x ?? legR
    const kneeLNow = kneeLRef.current?.rotation.x ?? kneeL
    const kneeRNow = kneeRRef.current?.rotation.x ?? kneeR
    const leanNow = hips.rotation.x

    // Counter-rotate the ankle while the knee is straight so the stance boot
    // stays level on the ground; bent swing legs keep a natural toe follow.
    const shinPitchL = leanNow + legLNow + kneeLNow
    const shinPitchR = leanNow + legRNow + kneeRNow
    const kneeNormL = clamp01((kneeLNow - 0.05) / 1.15)
    const kneeNormR = clamp01((kneeRNow - 0.05) / 1.15)
    const ankleTargetL = -shinPitchL * (1 - 0.82 * kneeNormL) + air * 0.18
    const ankleTargetR = -shinPitchR * (1 - 0.82 * kneeNormR) + air * 0.18

    if (ankleLRef.current) ankleLRef.current.rotation.x = MathUtils.damp(ankleLRef.current.rotation.x, ankleTargetL, 16, dt)
    if (ankleRRef.current) ankleRRef.current.rotation.x = MathUtils.damp(ankleRRef.current.rotation.x, ankleTargetR, 16, dt)

    const ankleLNow = ankleLRef.current?.rotation.x ?? ankleTargetL
    const ankleRNow = ankleRRef.current?.rotation.x ?? ankleTargetR
    const footL = footBottom(leanNow, legLNow, kneeLNow, ankleLNow)
    const footR = footBottom(leanNow, legRNow, kneeRNow, ankleRNow)
    const targetHipY = Math.max(0.72, -Math.min(footL, footR) + GROUND_MARGIN)
    if (grounded) {
      // The FK angles above are already smoothed, so pinning the hip with them
      // keeps the lowest sole exactly on the ground without jitter.
      hips.position.y = targetHipY
    } else {
      hips.position.y = MathUtils.damp(hips.position.y, HIP_HEIGHT + 0.015, 9, dt)
    }

    /* --------------------------- Arms ---------------------------- */
    const armSwing = (0.5 + 0.5 * run) * move
    let armLX = s * armSwing + idle * Math.sin(t * 1.7 + 0.4) * 0.035
    let armRX = -s * armSwing + idle * Math.sin(t * 1.7 + 0.9) * 0.03
    let armLZ = -0.13 - run * 0.05 - land * 0.28
    let armRZ = 0.14 + run * 0.05 + land * 0.28
    let elbowL = -0.22 - move * (0.12 + 0.55 * run) - Math.max(0, -s) * 0.25 * move
    let elbowR = -0.26 - move * (0.12 + 0.55 * run) - Math.max(0, s) * 0.25 * move

    // Jump overlay: arms open and lift for balance
    armLX = MathUtils.lerp(armLX, -0.62, air)
    armRX = MathUtils.lerp(armRX, -0.38, air)
    armLZ = MathUtils.lerp(armLZ, -0.55, air)
    armRZ = MathUtils.lerp(armRZ, 0.62, air)
    elbowL = MathUtils.lerp(elbowL, -0.95, air)
    elbowR = MathUtils.lerp(elbowR, -0.7, air)

    if (armLRef.current) {
      armLRef.current.rotation.x = MathUtils.damp(armLRef.current.rotation.x, armLX, 14, dt)
      armLRef.current.rotation.z = MathUtils.damp(armLRef.current.rotation.z, armLZ, 12, dt)
    }
    if (armRRef.current) {
      armRRef.current.rotation.x = MathUtils.damp(armRRef.current.rotation.x, armRX, 14, dt)
      armRRef.current.rotation.z = MathUtils.damp(armRRef.current.rotation.z, armRZ, 12, dt)
    }
    if (elbowLRef.current) elbowLRef.current.rotation.x = MathUtils.damp(elbowLRef.current.rotation.x, elbowL, 16, dt)
    if (elbowRRef.current) elbowRRef.current.rotation.x = MathUtils.damp(elbowRRef.current.rotation.x, elbowR, 16, dt)

    /* --------------------------- Head ---------------------------- */
    if (headRef.current) {
      const glance = idle * Math.sin(t * 0.42) * 0.16 + idle * Math.sin(t * 0.9 + 1.2) * 0.02
      const headYaw =
        glance - hips.rotation.y * 0.35 - (chestRef.current?.rotation.y ?? 0) * 0.2 + air * 0.04
      const headPitch =
        -leanNow * 0.55 + air * 0.08 - land * 0.1 + idle * Math.sin(t * 0.33) * 0.02
      headRef.current.rotation.y = MathUtils.damp(headRef.current.rotation.y, headYaw, 7, dt)
      headRef.current.rotation.x = MathUtils.damp(headRef.current.rotation.x, headPitch, 9, dt)
      headRef.current.rotation.z = MathUtils.damp(headRef.current.rotation.z, -hips.rotation.z * 0.4, 8, dt)
    }

    /* --------------------- Cloth & accessories ------------------- */
    const tailLift = 0.08 + wind * 0.34 + air * 0.25 + land * 0.12
    if (coatLRef.current) {
      coatLRef.current.rotation.x = MathUtils.damp(
        coatLRef.current.rotation.x,
        tailLift + Math.sin(p) * 0.03 * move,
        8,
        dt,
      )
      coatLRef.current.rotation.z = MathUtils.damp(
        coatLRef.current.rotation.z,
        0.06 + Math.sin(t * 1.7) * 0.02 + hips.rotation.z * 0.3,
        8,
        dt,
      )
    }
    if (coatRRef.current) {
      coatRRef.current.rotation.x = MathUtils.damp(
        coatRRef.current.rotation.x,
        tailLift + Math.sin(p + 0.6) * 0.03 * move,
        8,
        dt,
      )
      coatRRef.current.rotation.z = MathUtils.damp(
        coatRRef.current.rotation.z,
        -0.06 + Math.sin(t * 1.7 + 1) * 0.02 + hips.rotation.z * 0.3,
        8,
        dt,
      )
    }
    if (scarfBackRef.current) {
      scarfBackRef.current.rotation.x = MathUtils.damp(
        scarfBackRef.current.rotation.x,
        0.2 + wind * 0.55 + air * 0.3 + Math.sin(t * 3.1) * 0.05,
        7,
        dt,
      )
      scarfBackRef.current.rotation.z = MathUtils.damp(
        scarfBackRef.current.rotation.z,
        Math.sin(t * 2.4) * 0.05 + hips.rotation.z * 0.4,
        7,
        dt,
      )
    }
    if (scarfFrontRef.current) {
      scarfFrontRef.current.rotation.x = MathUtils.damp(
        scarfFrontRef.current.rotation.x,
        -0.12 + wind * 0.22 + air * 0.18 + Math.sin(t * 2.6) * 0.03,
        8,
        dt,
      )
    }
    if (satchelRef.current) {
      satchelRef.current.rotation.x = MathUtils.damp(
        satchelRef.current.rotation.x,
        Math.sin(p * 2) * 0.035 * move - air * 0.08,
        9,
        dt,
      )
      satchelRef.current.rotation.z = MathUtils.damp(
        satchelRef.current.rotation.z,
        -0.05 + Math.sin(p) * 0.05 * move + land * 0.12,
        9,
        dt,
      )
    }
    if (charmRef.current) {
      charmRef.current.rotation.z = MathUtils.damp(
        charmRef.current.rotation.z,
        Math.sin(t * 2.2) * 0.14 + Math.sin(p) * 0.12 * move + hips.rotation.z * 0.6,
        7,
        dt,
      )
      charmRef.current.rotation.x = MathUtils.damp(
        charmRef.current.rotation.x,
        wind * 0.25 + air * 0.3,
        7,
        dt,
      )
    }
  })

  return (
    <group name="procedural-avatar" scale={AVATAR_SCALE}>
      <group ref={hipsRef} position={[0, HIP_HEIGHT, 0]}>
        {/* ------------------------- Coat tails ------------------------ */}
        <group ref={coatLRef} position={[-0.1, -0.02, -0.15]} rotation={[0.08, 0, 0.06]}>
          <mesh geometry={coatTailGeometry} material={mats.jacketDark} castShadow />
          <mesh position={[0, -0.345, 0]} material={mats.trim}>
            <boxGeometry args={[0.19, 0.022, 0.038]} />
          </mesh>
          <mesh position={[-0.03, -0.02, -0.018]} material={mats.trimDeep}>
            <boxGeometry args={[0.028, 0.028, 0.02]} />
          </mesh>
        </group>
        <group ref={coatRRef} position={[0.1, -0.02, -0.15]} rotation={[0.08, 0, -0.06]}>
          <mesh geometry={coatTailGeometry} material={mats.jacketDark} castShadow />
          <mesh position={[0, -0.345, 0]} material={mats.trim}>
            <boxGeometry args={[0.19, 0.022, 0.038]} />
          </mesh>
        </group>

        {/* Open-front jacket hem panels */}
        <mesh position={[-0.125, -0.05, 0.105]} rotation={[0, 0, 0.08]} material={mats.jacketDark} castShadow>
          <boxGeometry args={[0.1, 0.2, 0.035]} />
        </mesh>
        <mesh position={[-0.125, -0.15, 0.108]} rotation={[0, 0, 0.08]} material={mats.trim}>
          <boxGeometry args={[0.102, 0.018, 0.037]} />
        </mesh>
        <mesh position={[0.125, -0.05, 0.105]} rotation={[0, 0, -0.08]} material={mats.jacketDark} castShadow>
          <boxGeometry args={[0.1, 0.2, 0.035]} />
        </mesh>
        <mesh position={[0.125, -0.15, 0.108]} rotation={[0, 0, -0.08]} material={mats.trim}>
          <boxGeometry args={[0.102, 0.018, 0.037]} />
        </mesh>

        {/* ---------------------------- Legs --------------------------- */}
        {/* Left leg */}
        <group ref={legLRef} position={[-0.105, 0, 0]}>
          <mesh position={[0, -0.21, 0]} material={mats.pants} castShadow>
            <capsuleGeometry args={[0.095, 0.22, 6, 12]} />
          </mesh>
          <group ref={kneeLRef} position={[0, -THIGH_LEN, 0]}>
            <mesh position={[0, -0.2, 0]} material={mats.pantsDark} castShadow>
              <capsuleGeometry args={[0.078, 0.24, 6, 12]} />
            </mesh>
            {/* Knee guard */}
            <mesh position={[0, -0.01, 0.068]} scale={[0.085, 0.1, 0.05]} material={mats.leather} castShadow>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.01, 0.112]} material={mats.trim}>
              <sphereGeometry args={[0.018, 8, 6]} />
            </mesh>
            {/* Ankle + boot */}
            <group ref={ankleLRef} position={[0, -SHIN_LEN, 0]}>
              <mesh position={[0, 0.08, 0]} material={mats.boots} castShadow>
                <cylinderGeometry args={[0.092, 0.1, 0.18, 12]} />
              </mesh>
              <mesh position={[0, 0.17, 0]} material={mats.leatherDark} castShadow>
                <cylinderGeometry args={[0.105, 0.1, 0.055, 12]} />
              </mesh>
              <mesh position={[0, 0.155, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
                <torusGeometry args={[0.103, 0.009, 6, 16]} />
              </mesh>
              <mesh position={[0, 0.03, 0.097]} material={mats.trim}>
                <boxGeometry args={[0.05, 0.035, 0.02]} />
              </mesh>
              <mesh position={[0, -0.045, 0.045]} material={mats.boots} castShadow>
                <boxGeometry args={[0.165, 0.075, 0.25]} />
              </mesh>
              <mesh position={[0, -0.03, 0.14]} scale={[1, 0.65, 1.15]} material={mats.boots} castShadow>
                <sphereGeometry args={[0.08, 12, 10]} />
              </mesh>
              <mesh position={[0, -0.0725, 0.06]} material={mats.sole} castShadow>
                <boxGeometry args={[0.18, 0.035, 0.32]} />
              </mesh>
              <mesh position={[0, -0.045, -0.085]} material={mats.sole}>
                <boxGeometry args={[0.15, 0.055, 0.06]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Right leg */}
        <group ref={legRRef} position={[0.105, 0, 0]}>
          <mesh position={[0, -0.21, 0]} material={mats.pants} castShadow>
            <capsuleGeometry args={[0.095, 0.22, 6, 12]} />
          </mesh>
          {/* Thigh strap with field pouch */}
          <mesh position={[0, -0.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.leatherDark}>
            <torusGeometry args={[0.096, 0.015, 6, 16]} />
          </mesh>
          <mesh position={[0.072, -0.29, 0.01]} material={mats.leather}>
            <boxGeometry args={[0.065, 0.095, 0.075]} />
          </mesh>
          <mesh position={[0.072, -0.265, 0.048]} material={mats.trim}>
            <boxGeometry args={[0.03, 0.025, 0.012]} />
          </mesh>
          <group ref={kneeRRef} position={[0, -THIGH_LEN, 0]}>
            <mesh position={[0, -0.2, 0]} material={mats.pantsDark} castShadow>
              <capsuleGeometry args={[0.078, 0.24, 6, 12]} />
            </mesh>
            <mesh position={[0, -0.01, 0.068]} scale={[0.085, 0.1, 0.05]} material={mats.leather} castShadow>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.01, 0.112]} material={mats.trim}>
              <sphereGeometry args={[0.018, 8, 6]} />
            </mesh>
            <group ref={ankleRRef} position={[0, -SHIN_LEN, 0]}>
              <mesh position={[0, 0.08, 0]} material={mats.boots} castShadow>
                <cylinderGeometry args={[0.092, 0.1, 0.18, 12]} />
              </mesh>
              <mesh position={[0, 0.17, 0]} material={mats.leatherDark} castShadow>
                <cylinderGeometry args={[0.105, 0.1, 0.055, 12]} />
              </mesh>
              <mesh position={[0, 0.155, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
                <torusGeometry args={[0.103, 0.009, 6, 16]} />
              </mesh>
              <mesh position={[0, 0.03, 0.097]} material={mats.trim}>
                <boxGeometry args={[0.05, 0.035, 0.02]} />
              </mesh>
              <mesh position={[0, -0.045, 0.045]} material={mats.boots} castShadow>
                <boxGeometry args={[0.165, 0.075, 0.25]} />
              </mesh>
              <mesh position={[0, -0.03, 0.14]} scale={[1, 0.65, 1.15]} material={mats.boots} castShadow>
                <sphereGeometry args={[0.08, 12, 10]} />
              </mesh>
              <mesh position={[0, -0.0725, 0.06]} material={mats.sole} castShadow>
                <boxGeometry args={[0.18, 0.035, 0.32]} />
              </mesh>
              <mesh position={[0, -0.045, -0.085]} material={mats.sole}>
                <boxGeometry args={[0.15, 0.055, 0.06]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* --------------------- Belt & hip pouches -------------------- */}
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} material={mats.leather} castShadow>
          <torusGeometry args={[0.172, 0.03, 8, 22]} />
        </mesh>
        <mesh position={[0, 0.045, 0.168]} material={mats.trim}>
          <boxGeometry args={[0.085, 0.062, 0.03]} />
        </mesh>
        <mesh position={[0, 0.045, 0.185]} material={mats.trimDeep}>
          <boxGeometry args={[0.045, 0.03, 0.012]} />
        </mesh>

        {/* Left front pouch */}
        <group position={[-0.17, 0.0, 0.1]} rotation={[0, 0.35, 0]}>
          <mesh material={mats.leather} castShadow>
            <boxGeometry args={[0.09, 0.12, 0.06]} />
          </mesh>
          <mesh position={[0, 0.04, 0.004]} material={mats.leatherDark}>
            <boxGeometry args={[0.095, 0.045, 0.068]} />
          </mesh>
          <mesh position={[0, 0.02, 0.036]} material={mats.trim}>
            <sphereGeometry args={[0.014, 8, 6]} />
          </mesh>
        </group>

        {/* Right back pouch */}
        <group position={[0.16, -0.02, -0.085]} rotation={[0, -0.4, 0]}>
          <mesh material={mats.leather} castShadow>
            <boxGeometry args={[0.1, 0.13, 0.055]} />
          </mesh>
          <mesh position={[0, 0.045, -0.004]} material={mats.leatherDark}>
            <boxGeometry args={[0.105, 0.05, 0.062]} />
          </mesh>
          <mesh position={[0, 0.025, -0.034]} material={mats.trim}>
            <sphereGeometry args={[0.014, 8, 6]} />
          </mesh>
        </group>

        {/* --------------------------- Satchel -------------------------- */}
        <group ref={satchelRef} position={[-0.285, -0.03, 0.0]} rotation={[0, 0.15, -0.05]}>
          <mesh material={mats.leather} castShadow>
            <boxGeometry args={[0.17, 0.22, 0.13]} />
          </mesh>
          <mesh position={[0, 0.075, 0.005]} material={mats.leatherDark} castShadow>
            <boxGeometry args={[0.18, 0.1, 0.14]} />
          </mesh>
          {/* Flap clasp */}
          <mesh position={[0, 0.035, 0.077]} material={mats.trim}>
            <boxGeometry args={[0.04, 0.05, 0.02]} />
          </mesh>
          <mesh position={[0, 0.02, 0.089]} material={mats.trimDeep}>
            <boxGeometry args={[0.02, 0.02, 0.008]} />
          </mesh>
          {/* Side seam */}
          <mesh position={[0, -0.045, 0.066]} material={mats.leatherDark}>
            <boxGeometry args={[0.172, 0.02, 0.012]} />
          </mesh>

          {/* Spirit vial in the front pocket */}
          <mesh position={[-0.048, -0.052, 0.076]} material={mats.glow}>
            <sphereGeometry args={[0.028, 10, 8]} />
          </mesh>
          <mesh position={[-0.048, -0.018, 0.076]} material={mats.trim}>
            <cylinderGeometry args={[0.016, 0.02, 0.04, 8]} />
          </mesh>

          {/* Field journal tucked under the flap */}
          <mesh position={[0.055, 0.085, 0.07]} material={mats.shirt} castShadow>
            <boxGeometry args={[0.075, 0.15, 0.028]} />
          </mesh>
          <mesh position={[0.055, 0.115, 0.086]} material={mats.trim}>
            <boxGeometry args={[0.077, 0.014, 0.01]} />
          </mesh>
          <mesh position={[0.055, 0.07, 0.086]} material={mats.jacket} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.045, 0.035, 0.008]} />
          </mesh>
        </group>

        {/* Hanging compass charm */}
        <group ref={charmRef} position={[0.13, -0.01, 0.155]}>
          <mesh position={[0, -0.04, 0]} material={mats.leatherDark}>
            <boxGeometry args={[0.012, 0.07, 0.012]} />
          </mesh>
          <mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.PI / 4]} material={mats.trim}>
            <boxGeometry args={[0.058, 0.012, 0.012]} />
          </mesh>
          <mesh position={[0, -0.1, 0]} rotation={[0, 0, -Math.PI / 4]} material={mats.trim}>
            <boxGeometry args={[0.058, 0.012, 0.012]} />
          </mesh>
          <mesh position={[0, -0.1, 0]} material={mats.trim}>
            <sphereGeometry args={[0.013, 8, 6]} />
          </mesh>
        </group>


        {/* ------------------------ Upper body ------------------------- */}
        <group ref={chestRef}>
          {/* ---------------------- Layered jacket ---------------------- */}
          <group ref={jacketRef}>
            <mesh geometry={torsoGeometry} scale={[1, 1, 0.74]} material={mats.jacket} castShadow />

            {/* Cream shirt panel visible in the open jacket */}
            <mesh position={[0, 0.39, 0.138]} material={mats.shirt} castShadow>
              <boxGeometry args={[0.13, 0.25, 0.026]} />
            </mesh>

            {/* Upper chest yoke + gold piping */}
            <mesh position={[0, 0.525, 0.118]} rotation={[-0.1, 0, 0]} material={mats.jacketLight} castShadow>
              <boxGeometry args={[0.34, 0.085, 0.035]} />
            </mesh>
            <mesh position={[0, 0.482, 0.14]} material={mats.trim}>
              <boxGeometry args={[0.3, 0.01, 0.012]} />
            </mesh>

            {/* Waist piping */}
            <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} material={mats.trimDeep}>
              <torusGeometry args={[0.178, 0.006, 6, 24]} />
            </mesh>

            {/* Lapels */}
            <group position={[-0.068, 0.43, 0.148]} rotation={[0, 0, 0.17]}>
              <mesh material={mats.jacketDark} castShadow>
                <boxGeometry args={[0.078, 0.3, 0.028]} />
              </mesh>
              <mesh position={[0.032, 0, 0.012]} material={mats.trim}>
                <boxGeometry args={[0.012, 0.29, 0.012]} />
              </mesh>
            </group>
            <group position={[0.068, 0.43, 0.148]} rotation={[0, 0, -0.17]}>
              <mesh material={mats.jacketDark} castShadow>
                <boxGeometry args={[0.078, 0.3, 0.028]} />
              </mesh>
              <mesh position={[-0.032, 0, 0.012]} material={mats.trim}>
                <boxGeometry args={[0.012, 0.29, 0.012]} />
              </mesh>
            </group>

            {/* Stand collar */}
            <group position={[-0.068, 0.56, 0.105]} rotation={[-0.25, 0.1, 0.55]}>
              <mesh material={mats.jacketDark} castShadow>
                <boxGeometry args={[0.1, 0.045, 0.03]} />
              </mesh>
              <mesh position={[0, -0.026, 0.002]} material={mats.trim}>
                <boxGeometry args={[0.1, 0.01, 0.032]} />
              </mesh>
            </group>
            <group position={[0.068, 0.56, 0.105]} rotation={[-0.25, -0.1, -0.55]}>
              <mesh material={mats.jacketDark} castShadow>
                <boxGeometry args={[0.1, 0.045, 0.03]} />
              </mesh>
              <mesh position={[0, -0.026, 0.002]} material={mats.trim}>
                <boxGeometry args={[0.1, 0.01, 0.032]} />
              </mesh>
            </group>

            {/* Compass-star emblem on the back */}
            <group position={[-0.03, 0.465, -0.152]}>
              <mesh rotation={[0, 0, Math.PI / 4]} material={mats.trim}>
                <boxGeometry args={[0.115, 0.014, 0.012]} />
              </mesh>
              <mesh rotation={[0, 0, -Math.PI / 4]} material={mats.trim}>
                <boxGeometry args={[0.115, 0.014, 0.012]} />
              </mesh>
              <mesh material={mats.trim}>
                <sphereGeometry args={[0.017, 8, 6]} />
              </mesh>
            </group>
          </group>

          {/* Neck */}
          <mesh position={[0, 0.655, 0]} material={mats.skin} castShadow>
            <cylinderGeometry args={[0.06, 0.07, 0.13, 10]} />
          </mesh>

          {/* -------------------- Satchel sash + shoulder ----------------- */}
          <group position={[0, 0.3, 0]} rotation={[0, 0, 0.83]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.522, 1]} material={mats.leatherDark} castShadow>
              <torusGeometry args={[0.297, 0.022, 8, 44]} />
            </mesh>
          </group>
          {/* Sash buckle on the chest */}
          <mesh position={[0.105, 0.405, 0.142]} rotation={[0, -0.35, -0.62]} material={mats.trim}>
            <boxGeometry args={[0.06, 0.036, 0.02]} />
          </mesh>
          <mesh position={[0.105, 0.405, 0.15]} rotation={[0, -0.35, -0.62]} material={mats.trimDeep}>
            <boxGeometry args={[0.028, 0.018, 0.012]} />
          </mesh>
          {/* Leather shoulder pad where the sash crosses */}
          <mesh position={[0.215, 0.53, 0]} scale={[0.098, 0.048, 0.105]} material={mats.leatherDark} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
          <mesh position={[0.215, 0.57, 0.022]} material={mats.trim}>
            <sphereGeometry args={[0.017, 8, 6]} />
          </mesh>
          <mesh position={[0.215, 0.562, -0.05]} material={mats.trimDeep}>
            <boxGeometry args={[0.075, 0.016, 0.022]} />
          </mesh>

          {/* ---------------------------- Arms --------------------------- */}
          {/* Left */}
          <group ref={armLRef} position={[-0.225, 0.49, 0]} rotation={[0, 0, -0.13]}>
            <mesh scale={[1.05, 0.95, 0.95]} material={mats.jacket} castShadow>
              <sphereGeometry args={[0.085, 14, 10]} />
            </mesh>
            <mesh position={[0, -0.16, 0]} material={mats.jacket} castShadow>
              <capsuleGeometry args={[0.072, 0.18, 6, 10]} />
            </mesh>
            <mesh position={[0, -0.292, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
              <torusGeometry args={[0.066, 0.01, 6, 14]} />
            </mesh>
            <group ref={elbowLRef} position={[0, -0.31, 0]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacketDark} castShadow>
                <capsuleGeometry args={[0.06, 0.17, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.255, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
                <torusGeometry args={[0.056, 0.009, 6, 14]} />
              </mesh>
              <mesh position={[0, -0.295, 0]} material={mats.leatherDark} castShadow>
                <cylinderGeometry args={[0.068, 0.062, 0.06, 10]} />
              </mesh>
              <group position={[0, -0.35, 0]}>
                <mesh scale={[0.9, 1.05, 0.75]} material={mats.leather} castShadow>
                  <sphereGeometry args={[0.055, 10, 8]} />
                </mesh>
                <mesh position={[0.02, 0.005, 0.035]} material={mats.leatherDark}>
                  <sphereGeometry args={[0.022, 8, 6]} />
                </mesh>
                <mesh position={[0, -0.035, 0.045]} material={mats.trim}>
                  <boxGeometry args={[0.04, 0.012, 0.012]} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Right */}
          <group ref={armRRef} position={[0.225, 0.49, 0]} rotation={[0, 0, 0.13]}>
            <mesh scale={[1.05, 0.95, 0.95]} material={mats.jacket} castShadow>
              <sphereGeometry args={[0.085, 14, 10]} />
            </mesh>
            <mesh position={[0, -0.16, 0]} material={mats.jacket} castShadow>
              <capsuleGeometry args={[0.072, 0.18, 6, 10]} />
            </mesh>
            <mesh position={[0, -0.292, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
              <torusGeometry args={[0.066, 0.01, 6, 14]} />
            </mesh>
            <group ref={elbowRRef} position={[0, -0.31, 0]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacketDark} castShadow>
                <capsuleGeometry args={[0.06, 0.17, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.255, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
                <torusGeometry args={[0.056, 0.009, 6, 14]} />
              </mesh>
              <mesh position={[0, -0.295, 0]} material={mats.leatherDark} castShadow>
                <cylinderGeometry args={[0.068, 0.062, 0.06, 10]} />
              </mesh>
              <group position={[0, -0.35, 0]}>
                <mesh scale={[0.9, 1.05, 0.75]} material={mats.leather} castShadow>
                  <sphereGeometry args={[0.055, 10, 8]} />
                </mesh>
                <mesh position={[-0.02, 0.005, 0.035]} material={mats.leatherDark}>
                  <sphereGeometry args={[0.022, 8, 6]} />
                </mesh>
                <mesh position={[0, -0.035, 0.045]} material={mats.trim}>
                  <boxGeometry args={[0.04, 0.012, 0.012]} />
                </mesh>
              </group>
            </group>
          </group>

          {/* ---------------------------- Scarf -------------------------- */}
          <mesh position={[0, 0.635, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.86, 1]} material={mats.scarf} castShadow>
            <torusGeometry args={[0.098, 0.034, 8, 20]} />
          </mesh>
          <mesh position={[0, 0.603, 0.005]} rotation={[Math.PI / 2, 0.18, 0]} scale={[1.02, 0.92, 1]} material={mats.scarf} castShadow>
            <torusGeometry args={[0.093, 0.026, 8, 20]} />
          </mesh>
          <mesh position={[0.088, 0.598, 0.078]} scale={[1, 0.9, 0.85]} material={mats.scarf} castShadow>
            <sphereGeometry args={[0.035, 10, 8]} />
          </mesh>
          <group ref={scarfFrontRef} position={[0.085, 0.585, 0.1]} rotation={[-0.12, 0, 0.05]}>
            <mesh position={[0, -0.13, 0]} material={mats.scarf} castShadow>
              <boxGeometry args={[0.085, 0.26, 0.028]} />
            </mesh>
            <mesh position={[0, -0.265, 0]} material={mats.trim}>
              <boxGeometry args={[0.09, 0.018, 0.03]} />
            </mesh>
          </group>
          <group ref={scarfBackRef} position={[0.105, 0.615, -0.13]} rotation={[0.2, 0, 0]}>
            <mesh position={[-0.028, -0.17, 0]} material={mats.scarf} castShadow>
              <boxGeometry args={[0.085, 0.34, 0.032]} />
            </mesh>
            <mesh position={[-0.028, -0.345, 0]} material={mats.trim}>
              <boxGeometry args={[0.088, 0.02, 0.034]} />
            </mesh>
            <mesh position={[0.036, -0.13, -0.012]} material={mats.scarf} castShadow>
              <boxGeometry args={[0.064, 0.26, 0.028]} />
            </mesh>
            <mesh position={[0.036, -0.265, -0.012]} material={mats.trim}>
              <boxGeometry args={[0.067, 0.018, 0.03]} />
            </mesh>
          </group>

          {/* ---------------------------- Head --------------------------- */}
          <group ref={headRef} position={[0, 0.79, 0]}>
            <mesh position={[0, 0.04, 0.005]} scale={[0.98, 1.04, 0.94]} geometry={headGeometry} material={mats.skin} castShadow />

            {/* Ears + gold stud */}
            <mesh position={[-0.152, 0.03, 0.005]} scale={[0.55, 1, 0.75]} material={mats.skin}>
              <sphereGeometry args={[0.032, 10, 8]} />
            </mesh>
            <mesh position={[0.152, 0.03, 0.005]} scale={[0.55, 1, 0.75]} material={mats.skin}>
              <sphereGeometry args={[0.032, 10, 8]} />
            </mesh>
            <mesh position={[-0.166, -0.002, 0.02]} material={mats.trim}>
              <sphereGeometry args={[0.011, 8, 6]} />
            </mesh>

            {/* Eyes: sclera, teal iris, pupil, highlight, upper lash line */}
            <mesh position={[-0.057, 0.045, 0.14]} scale={[0.82, 0.98, 0.42]} material={mats.eyeWhite}>
              <sphereGeometry args={[0.03, 12, 10]} />
            </mesh>
            <mesh position={[0.057, 0.045, 0.14]} scale={[0.82, 0.98, 0.42]} material={mats.eyeWhite}>
              <sphereGeometry args={[0.03, 12, 10]} />
            </mesh>
            <mesh position={[-0.057, 0.043, 0.151]} scale={[0.9, 1.02, 0.36]} material={mats.iris}>
              <sphereGeometry args={[0.0165, 10, 8]} />
            </mesh>
            <mesh position={[0.057, 0.043, 0.151]} scale={[0.9, 1.02, 0.36]} material={mats.iris}>
              <sphereGeometry args={[0.0165, 10, 8]} />
            </mesh>
            <mesh position={[-0.057, 0.043, 0.157]} material={mats.pupil}>
              <sphereGeometry args={[0.0075, 8, 6]} />
            </mesh>
            <mesh position={[0.057, 0.043, 0.157]} material={mats.pupil}>
              <sphereGeometry args={[0.0075, 8, 6]} />
            </mesh>
            <mesh position={[-0.051, 0.051, 0.163]} material={mats.eyeWhite}>
              <sphereGeometry args={[0.0065, 8, 6]} />
            </mesh>
            <mesh position={[0.063, 0.051, 0.163]} material={mats.eyeWhite}>
              <sphereGeometry args={[0.0065, 8, 6]} />
            </mesh>
            <mesh position={[-0.057, 0.066, 0.143]} rotation={[0, 0, -0.08]} material={mats.hair}>
              <boxGeometry args={[0.056, 0.009, 0.012]} />
            </mesh>
            <mesh position={[0.057, 0.066, 0.143]} rotation={[0, 0, 0.08]} material={mats.hair}>
              <boxGeometry args={[0.056, 0.009, 0.012]} />
            </mesh>

            {/* Brows */}
            <mesh position={[-0.058, 0.09, 0.141]} rotation={[0, 0, -0.12]} material={mats.hair}>
              <boxGeometry args={[0.052, 0.012, 0.012]} />
            </mesh>
            <mesh position={[0.058, 0.09, 0.141]} rotation={[0, 0, 0.12]} material={mats.hair}>
              <boxGeometry args={[0.052, 0.012, 0.012]} />
            </mesh>

            {/* Nose + mouth */}
            <mesh position={[0, 0.004, 0.146]} rotation={[Math.PI / 2, 0, 0]} material={mats.skinShade}>
              <coneGeometry args={[0.013, 0.036, 6]} />
            </mesh>
            <mesh position={[0, -0.036, 0.146]} material={mats.mouth}>
              <boxGeometry args={[0.03, 0.005, 0.008]} />
            </mesh>

            {/* Hair cap */}
            <mesh position={[0, 0.068, -0.022]} scale={[1.02, 0.99, 1]} material={mats.hair} castShadow>
              <sphereGeometry args={[0.172, 22, 16]} />
            </mesh>

            {/* Swept fringe */}
            <HairStrand position={[-0.093, 0.112, 0.098]} rotation={[-0.2, 0, Math.PI + 0.5]} radius={0.04} height={0.19} material={mats.hair} />
            <HairStrand position={[-0.04, 0.122, 0.116]} rotation={[-0.22, 0, Math.PI + 0.22]} radius={0.038} height={0.18} material={mats.hair} />
            <HairStrand position={[0.012, 0.126, 0.122]} rotation={[-0.22, 0, Math.PI - 0.04]} radius={0.036} height={0.19} material={mats.hair} />
            <HairStrand position={[0.062, 0.122, 0.116]} rotation={[-0.2, 0, Math.PI - 0.3]} radius={0.035} height={0.17} material={mats.hair} />
            <HairStrand position={[0.108, 0.1, 0.092]} rotation={[-0.14, 0, Math.PI - 0.5]} radius={0.032} height={0.18} material={mats.hair} />
            <HairStrand position={[0.036, 0.128, 0.127]} rotation={[-0.22, 0, Math.PI - 0.12]} radius={0.02} height={0.16} material={mats.hairHi} />
            <HairStrand position={[-0.118, 0.06, 0.058]} rotation={[-0.12, 0, Math.PI + 0.34]} radius={0.03} height={0.18} material={mats.hair} />

            {/* Sideburns + side tufts */}
            <mesh position={[-0.145, 0.01, 0.05]} rotation={[0, 0, 0.06]} material={mats.hair}>
              <boxGeometry args={[0.022, 0.12, 0.045]} />
            </mesh>
            <mesh position={[0.145, 0.01, 0.05]} rotation={[0, 0, -0.06]} material={mats.hair}>
              <boxGeometry args={[0.022, 0.12, 0.045]} />
            </mesh>
            <HairStrand position={[-0.15, 0.055, -0.01]} rotation={[0.1, 0, Math.PI + 0.15]} radius={0.034} height={0.15} material={mats.hair} />
            <HairStrand position={[0.15, 0.055, -0.01]} rotation={[0.1, 0, Math.PI - 0.15]} radius={0.034} height={0.15} material={mats.hair} />

            {/* Layered back hair */}
            <HairStrand position={[-0.1, 0.0, -0.115]} rotation={[0.28, 0, Math.PI + 0.08]} radius={0.05} height={0.24} material={mats.hair} />
            <HairStrand position={[0, -0.02, -0.14]} rotation={[0.32, 0, Math.PI]} radius={0.055} height={0.27} material={mats.hair} />
            <HairStrand position={[0.1, 0.0, -0.115]} rotation={[0.28, 0, Math.PI - 0.08]} radius={0.05} height={0.24} material={mats.hair} />
            <HairStrand position={[-0.125, -0.03, -0.06]} rotation={[0.22, 0, Math.PI + 0.28]} radius={0.042} height={0.22} material={mats.hair} />
            <HairStrand position={[0.125, -0.03, -0.06]} rotation={[0.22, 0, Math.PI - 0.28]} radius={0.042} height={0.22} material={mats.hair} />
            <HairStrand position={[0, -0.07, -0.09]} rotation={[0.45, 0, Math.PI]} radius={0.042} height={0.18} material={mats.hair} />
            <HairStrand position={[0.03, -0.09, -0.115]} rotation={[0.52, 0, Math.PI - 0.1]} radius={0.036} height={0.22} material={mats.hair} />

            {/* Soft crown tufts */}
            <HairStrand position={[0.02, 0.182, 0.01]} rotation={[-0.45, 0, 0.6]} radius={0.022} height={0.11} material={mats.hair} />
            <HairStrand position={[-0.04, 0.178, -0.005]} rotation={[-0.4, 0, 0.9]} radius={0.02} height={0.1} material={mats.hair} />
          </group>
        </group>
      </group>
    </group>
  )
}
