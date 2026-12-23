import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { WORLD } from '../src/data/world.ts'
import { applyCameraLookDelta, applyCameraZoomDelta, cameraRuntime, resetCameraRuntime } from '../src/store/cameraRuntime.ts'

function near(actual: number, expected: number, epsilon = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be near ${expected}`)
}

test('camera runtime: look deltas update yaw and clamp pitch', () => {
  resetCameraRuntime()
  cameraRuntime.yaw = 0
  cameraRuntime.pitch = 0.4

  applyCameraLookDelta(100, 0)
  near(cameraRuntime.yaw, -100 * WORLD.camera.sensitivity)

  applyCameraLookDelta(0, -10_000)
  near(cameraRuntime.pitch, WORLD.camera.minPitch)

  applyCameraLookDelta(0, 10_000)
  near(cameraRuntime.pitch, WORLD.camera.maxPitch)
})

test('camera runtime: zoom delta clamps to configured min/max distance', () => {
  resetCameraRuntime()
  cameraRuntime.distance = WORLD.camera.distance

  applyCameraZoomDelta(-10_000)
  near(cameraRuntime.distance, WORLD.camera.minDistance)

  applyCameraZoomDelta(10_000)
  near(cameraRuntime.distance, WORLD.camera.maxDistance)
})
