import type { ReactNode } from 'react'
import { Physics } from '@react-three/rapier'
import { WORLD } from '@/data/world'
import { useGameStore } from '@/store/useGameStore'
import { ThirdPersonCamera } from '@/three/camera/ThirdPersonCamera'
import { Building } from '@/three/environment/Building'
import { Clouds } from '@/three/environment/Clouds'
import { DistantMountains } from '@/three/environment/DistantMountains'
import { Flowers } from '@/three/environment/Flowers'
import { Grass } from '@/three/environment/Grass'
import { Path } from '@/three/environment/Path'
import { PollenField } from '@/three/environment/particles'
import { DestinationGuides } from '@/three/environment/DestinationGuides'
import { PortfolioDestinations } from '@/three/environment/PortfolioDestinations'
import { Props } from '@/three/environment/Props'
import { River } from '@/three/environment/River'
import { Rocks } from '@/three/environment/Rocks'
import { Sky } from '@/three/environment/Sky'
import { Terrain, TerrainSkirt } from '@/three/environment/Terrain'
import { Trees } from '@/three/environment/Trees'
import { Waterfall } from '@/three/environment/Waterfall'
import { Lighting } from '@/three/lighting/Lighting'
import { PlayerController } from '@/three/controls/PlayerController'
import { TerrainCollider } from '@/three/physics/TerrainCollider'
import { WorldColliders } from '@/three/physics/WorldColliders'
import { SceneReady } from './SceneReady'

const FOG_COLOR = '#c6dfe8'
const FOG_NEAR = 62
const FOG_FAR = 290

/**
 * Thin subscriber around `<Physics>` so toggling pause only re-renders this
 * wrapper, not the surrounding valley tree. Pausing freezes the Rapier world
 * (and therefore before-step player logic) while exploration is not active.
 */
function WorldPhysics({ children }: { children: ReactNode }) {
  const paused = useGameStore((state) => state.phase === 'paused' || state.phase === 'interacting')
  return (
    <Physics
      gravity={[0, WORLD.player.gravity, 0]}
      timeStep={1 / 60}
      interpolate
      numSolverIterations={6}
      paused={paused}
    >
      {children}
    </Physics>
  )
}

/**
 * The complete Phase 01 world: Dawnvale Hollow.
 * Physics (terrain trimesh, landmark/boulder/tree colliders, player capsule)
 * is mounted before the visual-only instancing layers.
 */
export function ValleyWorld() {
  return (
    <group name="dawnvale-hollow">
      <color attach="background" args={[FOG_COLOR]} />
      <fog attach="fog" args={[FOG_COLOR, FOG_NEAR, FOG_FAR]} />

      {/* Atmosphere & light */}
      <Lighting />
      <Sky />
      <Clouds />
      <DistantMountains />

      {/* Simulation */}
      <WorldPhysics>
        <TerrainCollider />
        <WorldColliders />
        <PlayerController />
        <ThirdPersonCamera />
      </WorldPhysics>

      {/* Handcrafted valley */}
      <Terrain />
      <TerrainSkirt />
      <River />
      <Waterfall />
      <Path />
      <Building />
      <DestinationGuides />
      <PortfolioDestinations />
      <Rocks />
      <Props />

      {/* Instanced vegetation */}
      <Trees />
      <Grass />
      <Flowers />

      {/* Drifting motes */}
      <PollenField count={420} />

      <SceneReady />
    </group>
  )
}




