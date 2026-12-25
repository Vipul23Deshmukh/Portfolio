import { Suspense } from 'react'
import type { LandmarkId, TourPhase } from '../components/landmarks.ts'
import { DistantMountains } from './DistantMountains.tsx'
import { EnvironmentalPolish } from './EnvironmentalPolish.tsx'
import { IslandTerrain } from './IslandTerrain.tsx'
import { JapaneseArchitecture } from './JapaneseArchitecture.tsx'
import { MistAndClouds } from './MistAndClouds.tsx'
import {
  type CameraMode,
  PlayerController,
  type TravelRequest,
} from './PlayerController.tsx'
import { SkyBackdrop } from './SkyBackdrop.tsx'
import { Vegetation } from './Vegetation.tsx'
import { WaterSystem } from './WaterSystem.tsx'

interface ExperienceProps {
  cameraMode: CameraMode
  onCameraModeChange: (mode: CameraMode) => void
  isInteractionOpen: boolean
  onNearbyLandmarkChange: (id: LandmarkId | null) => void
  onInteract: (id: LandmarkId) => void
  travelRequest: TravelRequest | null
  tourState: { phase: TourPhase; chapterId: LandmarkId; isPaused: boolean }
}

export function Experience({
  cameraMode,
  onCameraModeChange,
  isInteractionOpen,
  onNearbyLandmarkChange,
  onInteract,
  travelRequest,
  tourState,
}: ExperienceProps) {
  return (
    <>
      <color attach="background" args={['#b882a8']} />
      <fog attach="fog" args={['#dfa3c2', 78, 235]} />

      <SkyBackdrop />

      {/* Warm peach-pink sunset & lavender ambient lighting */}
      <hemisphereLight args={['#ffd8c2', '#263e54', 0.98]} />

      <directionalLight
        position={[-34, 36, 24]}
        intensity={1.9}
        color="#ffd2a1"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={5}
        shadow-camera-far={140}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Warm sunset rim light highlighting roofs, sakura tips & cliffs */}
      <directionalLight
        position={[-28, 16, -42]}
        intensity={0.95}
        color="#ff9e8a"
      />

      {/* Cool lavender-violet sky fill */}
      <directionalLight
        position={[32, 20, -24]}
        intensity={0.62}
        color="#c79ef0"
      />

      <WaterSystem />
      <IslandTerrain />
      <JapaneseArchitecture />
      <Suspense fallback={null}>
        <Vegetation />
      </Suspense>
      <EnvironmentalPolish />
      <PlayerController
        cameraMode={cameraMode}
        onCameraModeChange={onCameraModeChange}
        isInteractionOpen={isInteractionOpen}
        onNearbyLandmarkChange={onNearbyLandmarkChange}
        onInteract={onInteract}
        travelRequest={travelRequest}
        tourState={tourState}
      />
      <DistantMountains />
      <MistAndClouds />
    </>
  )
}
