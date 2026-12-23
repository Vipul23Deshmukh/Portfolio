import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { WORLD } from '@/data/world'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useCameraLook } from '@/three/controls/useCameraLook'
import { heightAt } from '@/three/environment/terrainMath'
import { ValleyWorld } from '@/worlds/ValleyWorld'

/** Registers pointer-lock mouse-look and zoom handlers on the live canvas. */
function CameraInput() {
  useCameraLook()
  return null
}

function CanvasFallback() {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950 px-6 text-center">
      <div className="glass-panel-deep max-w-md rounded-3xl px-8 py-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-jade-300/80">
          VIPULVERSE
        </p>
        <h1 className="font-display mt-3 text-3xl font-bold text-cream">The valley could not wake</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/65">
          This world needs WebGL 2. Try enabling hardware acceleration or opening the page in a
          recent desktop browser.
        </p>
      </div>
    </div>
  )
}

/**
 * Persistent full-screen WebGL layer. It stays mounted for the entire session
 * so overlays (loading, title, pause, overview) never tear down the 3D world.
 */
export function GameCanvas() {
  const cameraConfig = useMemo(() => {
    const x = WORLD.spawn.x
    const z = WORLD.spawn.z
    const y = heightAt(x, z) + 3.4
    return {
      fov: WORLD.camera.fov,
      near: 0.15,
      far: 560,
      position: [x + 1.4, y, z + 6.6] as [number, number, number],
    }
  }, [])

  return (
    <ErrorBoundary label="GameCanvas" fallback={<CanvasFallback />}>
      <div className="absolute inset-0">
        <Canvas
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={cameraConfig}
          gl={{
            antialias: true,
            alpha: false,
            stencil: false,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping
            gl.toneMappingExposure = 1.05
            gl.outputColorSpace = SRGBColorSpace
          }}
        >
          <Suspense fallback={null}>
            <ValleyWorld />
          </Suspense>
          <CameraInput />
        </Canvas>
      </div>
    </ErrorBoundary>
  )
}
