import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { WORLD } from '../src/data/world.ts'
import {
  COYOTE_TIME,
  createMotionState,
  createPlayerTuning,
  JUMP_BUFFER_TIME,
  PHYSICS_STEP,
  readMoveAxes,
  stepPlayerMotion,
  type MotionInput,
  type MotionSensors,
  type MotionState,
} from '../src/three/controls/playerMotion.ts'

const tuning = createPlayerTuning(WORLD.player)
const DT = PHYSICS_STEP
const CAMERA_YAW = WORLD.camera.initialYaw
const GROUND: MotionSensors = { grounded: true, inWater: false, cameraYaw: CAMERA_YAW }
const AIR: MotionSensors = { grounded: false, inWater: false, cameraYaw: CAMERA_YAW }

const NEUTRAL: MotionInput = { forward: 0, right: 0, sprintHeld: false, jumpPressed: false }
const WALK: MotionInput = { forward: 1, right: 0, sprintHeld: false, jumpPressed: false }
const SPRINT: MotionInput = { forward: 1, right: 0, sprintHeld: true, jumpPressed: false }

function simulate(
  state: MotionState,
  steps: number,
  input: MotionInput,
  sensors: MotionSensors = GROUND,
) {
  for (let i = 0; i < steps; i++) stepPlayerMotion(state, input, sensors, tuning, DT)
}

function step(
  state: MotionState,
  input: MotionInput,
  sensors: MotionSensors = GROUND,
) {
  stepPlayerMotion(state, input, sensors, tuning, DT)
}

function near(actual: number, expected: number, epsilon = 1e-3, message?: string) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    message ?? `expected ${actual} to be within ${epsilon} of ${expected}`,
  )
}

/* ------------------------------------------------------------------ */
/* 1. Idle                                                             */
/* ------------------------------------------------------------------ */

test('idle: no input keeps the character at rest with full stamina', () => {
  const state = createMotionState(tuning)
  simulate(state, 90, NEUTRAL, GROUND)

  assert.equal(state.state, 'idle')
  assert.equal(state.vx, 0)
  assert.equal(state.vz, 0)
  assert.equal(state.speed, 0)
  assert.equal(state.sprinting, false)
  assert.equal(state.stamina, tuning.maxStamina)
})

/* ------------------------------------------------------------------ */
/* 2. Walking with WASD and arrow keys                                 */
/* ------------------------------------------------------------------ */

test('input mapping: WASD and arrow keys map to the same axes; Shift sprints', () => {
  const w = readMoveAxes(new Set(['KeyW']))
  const up = readMoveAxes(new Set(['ArrowUp']))
  assert.deepEqual(w, { forward: 1, right: 0, sprintHeld: false })
  assert.deepEqual(up, w)

  assert.deepEqual(readMoveAxes(new Set(['KeyS'])), { forward: -1, right: 0, sprintHeld: false })
  assert.deepEqual(readMoveAxes(new Set(['ArrowDown'])), { forward: -1, right: 0, sprintHeld: false })
  assert.deepEqual(readMoveAxes(new Set(['KeyA'])), { forward: 0, right: -1, sprintHeld: false })
  assert.deepEqual(readMoveAxes(new Set(['ArrowLeft'])), { forward: 0, right: -1, sprintHeld: false })
  assert.deepEqual(readMoveAxes(new Set(['KeyD'])), { forward: 0, right: 1, sprintHeld: false })
  assert.deepEqual(readMoveAxes(new Set(['ArrowRight'])), { forward: 0, right: 1, sprintHeld: false })
  assert.equal(readMoveAxes(new Set(['KeyW', 'ShiftLeft'])).sprintHeld, true)
  assert.equal(readMoveAxes(new Set(['KeyW', 'ShiftRight'])).sprintHeld, true)

  // Opposite keys cancel, and mixing WASD with an equivalent arrow still points forward.
  assert.deepEqual(readMoveAxes(new Set(['KeyW', 'KeyS'])), {
    forward: 0,
    right: 0,
    sprintHeld: false,
  })
  const mixed = readMoveAxes(new Set(['KeyW', 'ArrowUp']))
  assert.ok(mixed.forward > 0 && mixed.right === 0)
})

test('walk: WASD accelerates smoothly to walk speed and releases smoothly', () => {
  const state = createMotionState(tuning)
  const speeds: number[] = []
  for (let i = 0; i < 8; i++) {
    step(state, WALK)
    speeds.push(state.speed)
  }

  assert.equal(state.state, 'walk')
  assert.ok(speeds[0] > 0, 'first step should already respond')
  assert.ok(speeds[0] < tuning.walkSpeed * 0.5, 'acceleration should not snap to full speed')
  for (let i = 1; i < speeds.length; i++) {
    assert.ok(speeds[i] >= speeds[i - 1], 'speed should build monotonically')
  }

  simulate(state, 60, WALK)
  near(state.speed, tuning.walkSpeed, 0.02)
  // Camera-relative forward at the configured camera yaw.
  near(state.vx, -Math.sin(CAMERA_YAW) * tuning.walkSpeed, 0.02)
  near(state.vz, -Math.cos(CAMERA_YAW) * tuning.walkSpeed, 0.02)

  // Release: deceleration is smooth, then settles at rest.
  step(state, NEUTRAL)
  assert.ok(state.speed < tuning.walkSpeed && state.speed > 0)
  assert.equal(state.state, 'walk')
  const decel: number[] = [state.speed]
  for (let i = 0; i < 10; i++) {
    step(state, NEUTRAL)
    decel.push(state.speed)
  }
  for (let i = 1; i < decel.length; i++) {
    assert.ok(decel[i] <= decel[i - 1] + 1e-9, 'speed should fall monotonically')
  }

  simulate(state, 30, NEUTRAL)
  assert.equal(state.speed, 0)
  assert.equal(state.state, 'idle')
})

test('walk: arrow keys drive identical movement and diagonal speed is normalised', () => {
  const wasd = createMotionState(tuning)
  const arrows = createMotionState(tuning)
  simulate(wasd, 60, { forward: readMoveAxes(new Set(['KeyW'])).forward, right: 0, sprintHeld: false, jumpPressed: false })
  simulate(arrows, 60, { forward: readMoveAxes(new Set(['ArrowUp'])).forward, right: 0, sprintHeld: false, jumpPressed: false })
  near(arrows.vx, wasd.vx, 1e-9)
  near(arrows.vz, wasd.vz, 1e-9)

  const diagonal = createMotionState(tuning)
  const yaw0: MotionSensors = { grounded: true, inWater: false, cameraYaw: 0 }
  simulate(diagonal, 60, { forward: 1, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  near(diagonal.speed, tuning.walkSpeed, 0.02, 'diagonal movement must not exceed walk speed')
  near(diagonal.vx, tuning.walkSpeed / Math.SQRT2, 0.02)
  near(diagonal.vz, -tuning.walkSpeed / Math.SQRT2, 0.02)
})

/* ------------------------------------------------------------------ */
/* 3. Sprint activation + run state                                    */
/* ------------------------------------------------------------------ */

test('sprint: holding Shift while moving activates sprint and the run state', () => {
  const state = createMotionState(tuning)
  simulate(state, 45, WALK)
  const walkSpeed = state.speed
  assert.equal(state.state, 'walk')

  step(state, SPRINT)
  assert.equal(state.sprinting, true)
  assert.equal(state.state, 'run')
  assert.ok(state.speed > walkSpeed, 'sprint should immediately accelerate past walk speed')

  simulate(state, 60, SPRINT)
  assert.equal(state.state, 'run')
  near(state.speed, tuning.runSpeed, 0.05)
  assert.ok(state.speed > walkSpeed)
})

test('sprint: Shift without movement, or standing still, does not sprint', () => {
  const state = createMotionState(tuning)
  simulate(state, 30, { ...NEUTRAL, sprintHeld: true })
  assert.equal(state.sprinting, false)
  assert.equal(state.state, 'idle')
  assert.equal(state.stamina, tuning.maxStamina)
})

test('sprint: releasing Shift returns to walk and cancels sprinting', () => {
  const state = createMotionState(tuning)
  simulate(state, 60, SPRINT)
  assert.equal(state.sprinting, true)
  step(state, WALK)
  assert.equal(state.sprinting, false)
  assert.equal(state.state, 'walk')
})

/* ------------------------------------------------------------------ */
/* 4 + 5. Stamina drain and regeneration                               */
/* ------------------------------------------------------------------ */

test('stamina: drains at the configured sprint rate only while sprinting', () => {
  const state = createMotionState(tuning)
  simulate(state, 60, SPRINT)
  near(state.stamina, tuning.maxStamina - tuning.sprintDrain * 60 * DT, 0.05)

  const before = state.stamina
  step(state, { ...SPRINT, forward: 1 })
  near(state.stamina, before - tuning.sprintDrain * DT, 1e-6)

  const walking = createMotionState(tuning)
  simulate(walking, 60, WALK)
  assert.equal(walking.stamina, tuning.maxStamina)
})

test('stamina: regenerates after releasing Shift and sprinting can resume', () => {
  const state = createMotionState(tuning)
  simulate(state, 90, SPRINT)
  const drained = state.stamina
  assert.ok(drained < tuning.maxStamina)

  simulate(state, 30, WALK)
  assert.equal(state.sprinting, false)
  near(state.stamina, drained + tuning.staminaRegen * 30 * DT, 0.05)
  assert.ok(state.stamina > drained)

  simulate(state, 300, WALK)
  assert.equal(state.stamina, tuning.maxStamina)

  // After recovering above the resume threshold, Shift works again.
  step(state, SPRINT)
  assert.equal(state.sprinting, true)
  assert.equal(state.state, 'run')
})

test('stamina: exhaustion stops sprinting; release is required before auto-restart', () => {
  const state = createMotionState(tuning)
  let guard = 0
  while (state.stamina > 0 && guard++ < 1000) step(state, SPRINT)

  assert.equal(state.stamina, 0)
  assert.equal(state.sprinting, false)
  assert.equal(state.exhausted, true)
  assert.equal(state.state, 'walk')

  // Still holding Shift: stamina recovers, but sprint stays locked off.
  simulate(state, 180, SPRINT)
  assert.equal(state.sprinting, false)
  assert.equal(state.exhausted, true)
  assert.ok(state.stamina > tuning.sprintResumeAt)
  assert.equal(state.state, 'walk')

  // Releasing Shift clears the exhaustion latch; pressing again sprints.
  step(state, WALK)
  assert.equal(state.exhausted, false)
  step(state, SPRINT)
  assert.equal(state.sprinting, true)
  assert.equal(state.state, 'run')
})

test('stamina: water and airborne recovery rules still apply', () => {
  const water = createMotionState(tuning)
  simulate(water, 10, SPRINT, { grounded: true, inWater: true, cameraYaw: CAMERA_YAW })
  assert.equal(water.sprinting, false)
  assert.equal(water.state, 'walk')
  assert.equal(water.stamina, tuning.maxStamina)

  const air = createMotionState(tuning)
  simulate(air, 60, SPRINT, AIR)
  // Sprint keeps draining during a jump, while non-sprinting air regen is slower.
  assert.equal(air.sprinting, true)
  near(air.stamina, tuning.maxStamina - tuning.sprintDrain * 60 * DT, 0.05)
})

/* ------------------------------------------------------------------ */
/* 6. Jump activation, buffering, coyote time and landing              */
/* ------------------------------------------------------------------ */

test('jump: Space launches once with upward velocity and jump state', () => {
  const state = createMotionState(tuning)
  simulate(state, 10, NEUTRAL, GROUND)

  const before = { ...state }
  step(state, { ...NEUTRAL, jumpPressed: true }, GROUND)
  assert.equal(state.jumped, true)
  assert.equal(state.state, 'jump')
  assert.equal(state.vy, tuning.jumpVelocity)
  assert.ok(state.vy > before.vy)
  assert.equal(state.jumpBuffer, 0)

  // Gravity applies exactly once per fixed step while airborne (no double gravity).
  step(state, NEUTRAL, AIR)
  near(state.vy, tuning.jumpVelocity + tuning.gravity * DT, 1e-6)
  assert.equal(state.jumped, false)
  assert.equal(state.state, 'jump')

  let apex = state.vy
  let airborneSteps = 1
  while (state.vy > 0 && airborneSteps < 200) {
    step(state, NEUTRAL, AIR)
    apex = Math.max(apex, state.vy)
    airborneSteps++
  }
  assert.ok(apex < tuning.jumpVelocity && apex > 0)
  // ~8.4 / 26 ≈ 0.323 s to apex at 60 Hz.
  near(airborneSteps * DT, tuning.jumpVelocity / -tuning.gravity, 3 * DT)
  assert.equal(state.state, 'jump')

  // Landing returns to ground state and cancels the jump animation.
  step(state, NEUTRAL, GROUND)
  assert.equal(state.vy, -2.2)
  assert.equal(state.state, 'idle')
  assert.equal(state.jumped, false)

  // A single press never re-jumps by itself.
  simulate(state, 120, NEUTRAL, GROUND)
  assert.equal(state.jumped, false)
  assert.equal(state.state, 'idle')
  assert.equal(state.vy, -2.2)
})

test('jump: landing while moving returns to walk/run, not jump', () => {
  const state = createMotionState(tuning)
  simulate(state, 30, WALK)
  step(state, { ...WALK, jumpPressed: true }, GROUND)
  assert.equal(state.state, 'jump')

  simulate(state, 20, WALK, AIR)
  assert.equal(state.state, 'jump')
  step(state, WALK, GROUND)
  assert.equal(state.state, 'walk')

  const runner = createMotionState(tuning)
  simulate(runner, 30, SPRINT)
  step(runner, { ...SPRINT, jumpPressed: true }, GROUND)
  simulate(runner, 20, SPRINT, AIR)
  step(runner, SPRINT, GROUND)
  assert.equal(runner.sprinting, true)
  assert.equal(runner.state, 'run')
})

test('jump: buffered press just before landing fires on touchdown', () => {
  const state = createMotionState(tuning)
  simulate(state, 5, NEUTRAL, GROUND)
  step(state, { ...NEUTRAL, jumpPressed: true }, GROUND)
  simulate(state, 20, NEUTRAL, AIR)
  assert.ok(state.vy < 0, 'should be falling')

  // Press within the buffer window (5 steps ≈ 0.083 s < 0.14 s) while still in the air.
  simulate(state, 5, NEUTRAL, AIR)
  step(state, { ...NEUTRAL, jumpPressed: true }, AIR)
  assert.equal(state.jumped, false, 'cannot jump mid-air')
  assert.ok(state.jumpBuffer > 0)

  // A few steps later, touchdown consumes the buffer.
  simulate(state, 3, NEUTRAL, AIR)
  step(state, NEUTRAL, GROUND)
  assert.equal(state.jumped, true)
  assert.equal(state.state, 'jump')
  assert.equal(state.vy, tuning.jumpVelocity)
  assert.equal(state.jumpBuffer, 0)
})

test('jump: a stale buffered press expires and does not fire on landing', () => {
  const state = createMotionState(tuning)
  simulate(state, 5, NEUTRAL, GROUND)
  step(state, { ...NEUTRAL, jumpPressed: true }, GROUND)
  simulate(state, 10, NEUTRAL, AIR)
  step(state, { ...NEUTRAL, jumpPressed: true }, AIR)
  const staleSteps = Math.ceil(JUMP_BUFFER_TIME / DT) + 2
  simulate(state, staleSteps, NEUTRAL, AIR)
  assert.equal(state.jumpBuffer, 0)

  step(state, NEUTRAL, GROUND)
  assert.equal(state.jumped, false)
  assert.equal(state.state, 'idle')
})

test('jump: coyote time allows a ledge jump only within the grace window', () => {
  const within = createMotionState(tuning)
  simulate(within, 10, NEUTRAL, GROUND)
  simulate(within, Math.floor(COYOTE_TIME / DT) - 1, NEUTRAL, AIR)
  step(within, { ...NEUTRAL, jumpPressed: true }, AIR)
  assert.equal(within.jumped, true)
  assert.equal(within.state, 'jump')
  assert.equal(within.vy, tuning.jumpVelocity)

  const late = createMotionState(tuning)
  simulate(late, 10, NEUTRAL, GROUND)
  simulate(late, Math.ceil(COYOTE_TIME / DT) + 1, NEUTRAL, AIR)
  step(late, { ...NEUTRAL, jumpPressed: true }, AIR)
  assert.equal(late.jumped, false)
  assert.equal(late.vy < 0, true)
  assert.equal(late.state, 'jump', 'still falling, so the airborne animation plays')
})

test('jump: water jumps are damped', () => {
  const state = createMotionState(tuning)
  const waterGround: MotionSensors = { grounded: true, inWater: true, cameraYaw: CAMERA_YAW }
  simulate(state, 5, NEUTRAL, waterGround)
  step(state, { ...NEUTRAL, jumpPressed: true }, waterGround)
  assert.equal(state.jumped, true)
  near(state.vy, tuning.jumpVelocity * 0.66, 1e-6)
})

/* ------------------------------------------------------------------ */
/* 7. Movement direction and smooth rotation                           */
/* ------------------------------------------------------------------ */

test('facing: movement direction is camera-relative and yaw smoothly follows it', () => {
  const forward = createMotionState(tuning)
  simulate(forward, 90, WALK, GROUND)
  assert.ok(forward.vz < -tuning.walkSpeed * 0.95, 'camera-forward at yaw≈0.22 moves toward -Z')
  assert.ok(forward.vx < 0)
  // Desired yaw = atan2(dirX, dirZ) = cameraYaw + PI (wrapped).
  const expectedForwardYaw = Math.atan2(-Math.sin(CAMERA_YAW), -Math.cos(CAMERA_YAW))
  near(Math.atan2(Math.sin(forward.yaw), Math.cos(forward.yaw)), expectedForwardYaw, 0.02)

  const right = createMotionState(tuning)
  const yaw0: MotionSensors = { grounded: true, inWater: false, cameraYaw: 0 }
  simulate(right, 90, { forward: 0, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  assert.ok(right.vx > tuning.walkSpeed * 0.95)
  near(right.vz, 0, 0.02)
  near(right.yaw, Math.PI / 2, 0.02)

  // Reversing should rotate through the shortest arc, one bounded step at a time.
  const turning = createMotionState(tuning)
  simulate(turning, 90, WALK, yaw0)
  near(Math.abs(Math.sin(turning.yaw)), 0, 0.01)
  assert.ok(Math.cos(turning.yaw) < -0.99, 'starts facing -Z')

  step(turning, { forward: 0, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  const firstDelta = Math.abs(turning.yaw - Math.PI) // approaching π/2 from π
  assert.ok(firstDelta > 0.05, 'rotation should begin immediately')
  assert.ok(firstDelta < 0.35, 'rotation should ease in, not snap')

  let previousError = Math.abs(turning.yaw - Math.PI / 2)
  for (let i = 0; i < 15; i++) {
    step(turning, { forward: 0, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
    const yawError = Math.abs(turning.yaw - Math.PI / 2)
    assert.ok(yawError < previousError, 'turn progress should ease toward the target')
    previousError = yawError
  }
  simulate(turning, 75, { forward: 0, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  near(turning.yaw, Math.PI / 2, 0.02)
  assert.equal(turning.state, 'walk')

  // Diagonal heading at camera yaw 0: forward-right → +X/-Z, yaw = 3π/4.
  const diagonal = createMotionState(tuning)
  simulate(diagonal, 120, { forward: 1, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  near(Math.atan2(Math.sin(diagonal.yaw), Math.cos(diagonal.yaw)), (3 * Math.PI) / 4, 0.02)
})

test('rotation: facing keeps following residual velocity while stopping', () => {
  const state = createMotionState(tuning)
  const yaw0: MotionSensors = { grounded: true, inWater: false, cameraYaw: 0 }
  simulate(state, 60, WALK, yaw0) // faces -Z
  // A single strafe-right step starts turning right; releasing should keep
  // easing toward the residual velocity direction without snapping.
  step(state, { forward: 0, right: 1, sprintHeld: false, jumpPressed: false }, yaw0)
  assert.ok(state.yaw < Math.PI, 'turn should begin toward +X')
  const releaseYaw = state.yaw
  const releaseDirection = Math.atan2(state.vx, state.vz)

  step(state, NEUTRAL, yaw0)
  assert.ok(Math.abs(state.yaw - releaseYaw) < 0.1, 'post-release turn should be gradual')
  simulate(state, 30, NEUTRAL, yaw0)
  near(
    Math.atan2(Math.sin(state.yaw), Math.cos(state.yaw)),
    releaseDirection,
    0.03,
    'facing should settle on the residual velocity direction',
  )
  assert.equal(state.state, 'idle')
})
