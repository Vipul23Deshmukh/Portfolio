import { Suspense } from 'react'
import type { ArcheryHudState } from '../components/archeryTypes.ts'
import type { LandmarkId, TourPhase } from '../components/landmarks.ts'
import type { NpcId } from '../components/npcs.ts'
import { DistantMountains } from './DistantMountains.tsx'
import { EnvironmentalPolish } from './EnvironmentalPolish.tsx'
import { ExpansionDistricts } from './ExpansionDistricts.tsx'
import { IslandTerrain } from './IslandTerrain.tsx'
import { JapaneseArchitecture } from './JapaneseArchitecture.tsx'
import { LivingNPCs } from './LivingNPCs.tsx'
import { MistAndClouds } from './MistAndClouds.tsx'
import {
  type CameraMode,
  type OpeningPhase,
  PlayerController,
  type TravelRequest,
} from './PlayerController.tsx'
import { SeasideArchery } from './SeasideArchery.tsx'
import { SkyBackdrop } from './SkyBackdrop.tsx'
import { Vegetation } from './Vegetation.tsx'
import { WaterSystem } from './WaterSystem.tsx'

interface ExperienceProps {
  cameraMode: CameraMode
  onCameraModeChange: (mode: CameraMode) => void
  isInteractionOpen: boolean
  onNearbyLandmarkChange: (id: LandmarkId | null) => void
  onInteract: (id: LandmarkId) => void
  nearbyNpc: NpcId | null
  onNearbyNpcChange: (id: NpcId | null) => void
  onInteractNpc: (id: NpcId) => void
  isArcheryActive: boolean
  archeryRestartSeq: number
  onArcheryHudChange: (hud: ArcheryHudState) => void
  onNearbyArcheryChange: (nearby: boolean) => void
  onStartArchery: () => void
  travelRequest: TravelRequest | null
  tourState: { phase: TourPhase; chapterId: LandmarkId; isPaused: boolean }
  openingPhase: OpeningPhase
  onOpeningFlightComplete: () => void
}

export function Experience({
  cameraMode,
  onCameraModeChange,
  isInteractionOpen,
  onNearbyLandmarkChange,
  onInteract,
  nearbyNpc,
  onNearbyNpcChange,
  onInteractNpc,
  isArcheryActive,
  archeryRestartSeq,
  onArcheryHudChange,
  onNearbyArcheryChange,
  onStartArchery,
  travelRequest,
  tourState,
  openingPhase,
  onOpeningFlightComplete,
}: ExperienceProps) {
  return (
    <>
      <color attach="background" args={['#b882a8']} />
      <fog attach="fog" args={['#dfa3c2', 110, 295]} />

      <SkyBackdrop />

      {/* Warm peach-pink sunset & lavender ambient lighting */}
      <hemisphereLight args={['#ffd8c2', '#263e54', 1.02]} />

      <directionalLight
        position={[-34, 36, 24]}
        intensity={1.9}
        color="#ffd2a1"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={210}
        shadow-camera-left={-88}
        shadow-camera-right={88}
        shadow-camera-top={76}
        shadow-camera-bottom={-76}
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
      <ExpansionDistricts />
      <LivingNPCs nearbyNpc={nearbyNpc} />
      <Suspense fallback={null}>
        <Vegetation />
      </Suspense>
      <EnvironmentalPolish />
      <SeasideArchery
        isActive={isArcheryActive}
        restartSeq={archeryRestartSeq}
        onHudChange={onArcheryHudChange}
      />
      <PlayerController
        cameraMode={cameraMode}
        onCameraModeChange={onCameraModeChange}
        isInteractionOpen={isInteractionOpen}
        onNearbyLandmarkChange={onNearbyLandmarkChange}
        onInteract={onInteract}
        onNearbyNpcChange={onNearbyNpcChange}
        onInteractNpc={onInteractNpc}
        isArcheryActive={isArcheryActive}
        onNearbyArcheryChange={onNearbyArcheryChange}
        onStartArchery={onStartArchery}
        travelRequest={travelRequest}
        tourState={tourState}
        openingPhase={openingPhase}
        onOpeningFlightComplete={onOpeningFlightComplete}
      />
      <DistantMountains />
      <MistAndClouds />
    </>
  )
}
