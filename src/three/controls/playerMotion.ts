import type { CharacterState } from '@/store/useGameStore'

/**
 * Pure player-movement logic, stepped once per fixed physics tick (1/60 s).
 *
 * Keeping this independent of Rapier / React makes the movement feel
 * deterministic across frame rates and lets the gameplay rules (acceleration,
 * sprint + stamina, coyote time, jump buffering, facing and animation state) be
 * unit-tested directly.
 */

export const PHYSICS_STEP = 1 / 60
export const COYOTE_TIME = 0.12
export const JUMP_BUFFER_TIME = 0.14

const SPRINT_RESUME_FRACTION = 0.14
const MAX_HORIZONTAL_BONUS = 1.5
const GROUND_ACCEL = 14
const GROUND_BRAKE = 18
const AIR_ACCEL = 3
const AIR_DRAG = 0.35
const GROUND_STICK_VELOCITY = -2.2
const MAX_FALL_SPEED = 42
const TURN_RATE_GROUND = 11
const TURN_RATE_AIR = 5.5
const WATER_JUMP_SCALE = 0.66
const WALK_STATE_MIN_SPEED = 0.35
const STOP_SPEED_EPSILON = 0.02

export interface PlayerTuning {
  walkSpeed: number
  runSpeed: number
  waterSpeed: number
  maxSpeed: number
  jumpVelocity: number
  gravity: number
  maxStamina: number
  sprintDrain: number
  staminaRegen: number
  /** Stamina required before a sprint may (re)start. */
  sprintResumeAt: number
}

/** Build tuning from `WORLD.player` (mirrors the original controller's ratios). */
export function createPlayerTuning(player: {
  walkSpeed: number
  runSpeed: number
  jumpVelocity: number
  gravity: number
  maxStamina: number
  sprintDrain: number
  staminaRegen: number
}): PlayerTuning {
  return {
    walkSpeed: player.walkSpeed,
    runSpeed: player.runSpeed,
    waterSpeed: player.walkSpeed * 0.56,
    maxSpeed: player.runSpeed + MAX_HORIZONTAL_BONUS,
    jumpVelocity: player.jumpVelocity,
    gravity: player.gravity,
    maxStamina: player.maxStamina,
    sprintDrain: player.sprintDrain,
    staminaRegen: player.staminaRegen,
    sprintResumeAt: player.maxStamina * SPRINT_RESUME_FRACTION,
  }
}

export interface MoveAxes {
  forward: number
  right: number
  sprintHeld: boolean
}

/**
 * Map currently held key codes to movement axes.
 * WASD moves, arrow keys are equivalent, Shift (either side) sprints.
 * Opposing keys cancel out; the vector is normalised when used.
 */
export function readMoveAxes(keys: ReadonlySet<string>): MoveAxes {
  let forward = 0
  let right = 0
  if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1
  if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1
  if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1
  if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1
  return {
    forward,
    right,
    sprintHeld: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  }
}

export interface MotionState {
  vx: number
  vy: number
  vz: number
  /** Avatar facing yaw (radians), following movement direction. */
  yaw: number
  stamina: number
  sprinting: boolean
  /** Set when stamina runs out; prevents auto-restart until Shift is released. */
  exhausted: boolean
  /** Latest ground-probe result. */
  grounded: boolean
  inWater: boolean
  coyote: number
  jumpBuffer: number
  airTime: number
  /** True on the step a jump was launched. */
  jumped: boolean
  state: CharacterState
  speed: number
}

export function createMotionState(tuning: PlayerTuning): MotionState {
  return {
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    stamina: tuning.maxStamina,
    sprinting: false,
    exhausted: false,
    grounded: false,
    inWater: false,
    coyote: 0,
    jumpBuffer: 0,
    airTime: 0,
    jumped: false,
    state: 'idle',
    speed: 0,
  }
}

/** Clear transient movement/jump state when gameplay is paused or interrupted. */
export function resetMotionForPause(state: MotionState): void {
  state.vx = 0
  state.vy = 0
  state.vz = 0
  state.speed = 0
  state.sprinting = false
  state.coyote = 0
  state.jumpBuffer = 0
  state.airTime = 0
  state.jumped = false
  state.state = 'idle'
}

export interface MotionInput {
  forward: number
  right: number
  sprintHeld: boolean
  /** True only on the step a fresh (non-repeat) Space press is consumed. */
  jumpPressed: boolean
}

export interface MotionSensors {
  /** Ground probe from the physics world. */
  grounded: boolean
  inWater: boolean
  cameraYaw: number
}

/**
 * Advance one fixed physics step in place.
 *
 * The horizontal velocity stored on the state is the authoritative target;
 * the caller keeps the Rapier capsule in sync (zero friction, zero gravity
 * scale) so frame rate and contact friction cannot change the feel.
 */
export function stepPlayerMotion(
  state: MotionState,
  input: MotionInput,
  sensors: MotionSensors,
  tuning: PlayerTuning,
  dt: number = PHYSICS_STEP,
): void {
  /* ----------------------------- Input ----------------------------- */
  state.jumpBuffer = Math.max(0, state.jumpBuffer - dt)
  if (input.jumpPressed) state.jumpBuffer = JUMP_BUFFER_TIME

  const moving = input.forward !== 0 || input.right !== 0
  let dirX = 0
  let dirZ = 0
  if (moving) {
    // Camera-relative basis on the horizontal plane.
    const sin = Math.sin(sensors.cameraYaw)
    const cos = Math.cos(sensors.cameraYaw)
    const fwdX = -sin
    const fwdZ = -cos
    const rightX = cos
    const rightZ = -sin
    const len = Math.hypot(input.forward, input.right)
    dirX = (fwdX * input.forward + rightX * input.right) / len
    dirZ = (fwdZ * input.forward + rightZ * input.right) / len
  }

  /* ------------------------ Ground tracking ------------------------ */
  const grounded = sensors.grounded
  const inWater = sensors.inWater
  state.grounded = grounded
  state.inWater = inWater
  if (grounded) {
    state.coyote = COYOTE_TIME
    state.airTime = 0
  } else {
    state.coyote = Math.max(0, state.coyote - dt)
    state.airTime += dt
  }

  /* ------------------------ Sprint + stamina ----------------------- */
  if (!input.sprintHeld) state.exhausted = false

  if (state.sprinting && (!input.sprintHeld || !moving || inWater)) {
    state.sprinting = false
  }
  if (
    !state.sprinting &&
    input.sprintHeld &&
    moving &&
    !inWater &&
    !state.exhausted &&
    state.stamina > tuning.sprintResumeAt
  ) {
    state.sprinting = true
  }

  if (state.sprinting && moving) {
    state.stamina = Math.max(0, state.stamina - tuning.sprintDrain * dt)
    if (state.stamina <= 0) {
      state.stamina = 0
      state.sprinting = false
      state.exhausted = true
    }
  } else {
    const recovery = tuning.staminaRegen * dt * (grounded ? 1 : 0.45)
    state.stamina = Math.min(tuning.maxStamina, state.stamina + recovery)
  }

  /* --------------------------- Velocity ---------------------------- */
  const maxSpeed = inWater ? tuning.waterSpeed : state.sprinting ? tuning.runSpeed : tuning.walkSpeed
  const targetVx = dirX * maxSpeed
  const targetVz = dirZ * maxSpeed

  let vx = state.vx
  let vz = state.vz
  // Exponential approach: snappy on foot, floaty in air, smooth stop on release.
  const accelRate = grounded ? (moving ? GROUND_ACCEL : GROUND_BRAKE) : moving ? AIR_ACCEL : AIR_DRAG
  const blend = 1 - Math.exp(-accelRate * dt)
  vx += (targetVx - vx) * blend
  vz += (targetVz - vz) * blend

  if (!moving && grounded && Math.hypot(vx, vz) < STOP_SPEED_EPSILON) {
    vx = 0
    vz = 0
  }

  const hSpeed = Math.hypot(vx, vz)
  if (hSpeed > tuning.maxSpeed) {
    const scale = tuning.maxSpeed / hSpeed
    vx *= scale
    vz *= scale
  }

  /* ----------------------------- Jump ------------------------------ */
  let vy = state.vy
  let jumped = false
  if (state.jumpBuffer > 0 && state.coyote > 0) {
    vy = inWater ? tuning.jumpVelocity * WATER_JUMP_SCALE : tuning.jumpVelocity
    state.jumpBuffer = 0
    state.coyote = 0
    jumped = true
    state.airTime = 0
  } else if (grounded) {
    // Gentle downward bias keeps the capsule glued to slopes while grounded.
    vy = GROUND_STICK_VELOCITY
  } else {
    vy = Math.max(vy + tuning.gravity * dt, -MAX_FALL_SPEED)
  }

  state.vx = vx
  state.vy = vy
  state.vz = vz
  state.jumped = jumped
  state.speed = Math.hypot(vx, vz)

  /* --------------------------- Facing ------------------------------ */
  let facingX = dirX
  let facingZ = dirZ
  if (!moving) {
    facingX = vx
    facingZ = vz
  }
  if (Math.hypot(facingX, facingZ) > 0.2) {
    const desiredYaw = Math.atan2(facingX, facingZ)
    let diff = desiredYaw - state.yaw
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    const turnRate = jumped || !grounded ? TURN_RATE_AIR : TURN_RATE_GROUND
    state.yaw += diff * (1 - Math.exp(-turnRate * dt))
    // Keep yaw wrapped so facing never accumulates unbounded turns.
    if (state.yaw > Math.PI || state.yaw <= -Math.PI) {
      state.yaw = Math.atan2(Math.sin(state.yaw), Math.cos(state.yaw))
    }
  }

  /* ----------------------- Animation state ------------------------- */
  let next: CharacterState
  if (jumped || (!grounded && (vy > 0.8 || state.airTime > 0.1))) next = 'jump'
  else if (state.sprinting && moving && !inWater) next = 'run'
  else if (moving || state.speed > WALK_STATE_MIN_SPEED) next = 'walk'
  else next = 'idle'
  state.state = next
}
