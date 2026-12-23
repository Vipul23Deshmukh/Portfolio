import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { WORLD } from '../src/data/world.ts'
import { createMotionState, createPlayerTuning, resetMotionForPause } from '../src/three/controls/playerMotion.ts'

test('pause reset: clears velocity, sprinting, jump buffer/coyote and returns to idle', () => {
  const tuning = createPlayerTuning(WORLD.player)
  const motion = createMotionState(tuning)

  motion.vx = 3
  motion.vy = 2
  motion.vz = -1
  motion.speed = 4
  motion.sprinting = true
  motion.exhausted = false
  motion.coyote = 0.1
  motion.jumpBuffer = 0.08
  motion.airTime = 0.2
  motion.jumped = true
  motion.state = 'run'
  motion.stamina = 42

  resetMotionForPause(motion)

  assert.equal(motion.vx, 0)
  assert.equal(motion.vy, 0)
  assert.equal(motion.vz, 0)
  assert.equal(motion.speed, 0)
  assert.equal(motion.sprinting, false)
  assert.equal(motion.coyote, 0)
  assert.equal(motion.jumpBuffer, 0)
  assert.equal(motion.airTime, 0)
  assert.equal(motion.jumped, false)
  assert.equal(motion.state, 'idle')
  // Pause reset is a control-safety reset; stamina is preserved.
  assert.equal(motion.stamina, 42)
})
