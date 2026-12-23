import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readMoveAxes } from '../src/three/controls/playerMotion.ts'
import { clearKeyboardInputState, createKeyboardInputState } from '../src/three/controls/inputState.ts'

test('input state: blur/focus/page-hide style clearing removes stuck keys and queued jump', () => {
  const state = createKeyboardInputState()
  state.keys.add('KeyW')
  state.keys.add('ShiftLeft')
  state.keys.add('ArrowUp')
  state.jumpQueued = true

  assert.equal(readMoveAxes(state.keys).forward, 1)
  assert.equal(readMoveAxes(state.keys).sprintHeld, true)
  assert.equal(state.jumpQueued, true)

  clearKeyboardInputState(state)

  assert.deepEqual([...state.keys], [])
  assert.equal(state.jumpQueued, false)
  assert.deepEqual(readMoveAxes(state.keys), { forward: 0, right: 0, sprintHeld: false })
})

test('input state: clearing does not resurrect movement on the next poll', () => {
  const state = createKeyboardInputState()
  state.keys.add('KeyD')
  state.keys.add('ShiftRight')
  const before = readMoveAxes(state.keys)
  assert.deepEqual(before, { forward: 0, right: 1, sprintHeld: true })

  clearKeyboardInputState(state)
  const after = readMoveAxes(state.keys)
  assert.deepEqual(after, { forward: 0, right: 0, sprintHeld: false })
})
