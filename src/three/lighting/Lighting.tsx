import { useMemo } from 'react'
import { Vector3 } from 'three'
import { WORLD } from '@/data/world'

/**
 * Primary daylight rig: warm sun key light with a 2048px cascaded-style shadow
 * frustum covering the whole playable valley, cool hemisphere sky bounce, and
 * a soft cool fill from the opposite side.
 */
export function Lighting() {
  const sun = useMemo(() => new Vector3(...WORLD.sunDirection).normalize(), [])

  return (
    <group name="lighting">
      <hemisphereLight args={['#d9efff', '#5f7a57', 1.2]} />
      <ambientLight intensity={0.18} color="#ffe8c9" />

      <directionalLight
        position={[sun.x * 98, sun.y * 98, sun.z * 98]}
        intensity={2.75}
        color="#fff1d2"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={25}
        shadow-camera-far={240}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-bias={-0.0005}
        shadow-normalBias={0.075}
      />

      {/* Cool sky fill + soft warm bounce for a gentle anime afternoon read. */}
      <directionalLight position={[-sun.x * 55, 32, -sun.z * 55]} intensity={0.42} color="#a9d0ff" />
      <directionalLight position={[35, 18, 42]} intensity={0.16} color="#ffd9a8" />
    </group>
  )
}

