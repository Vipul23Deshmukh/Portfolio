import { useFrame } from '@react-three/fiber'
import { Suspense, useCallback, useRef } from 'react'
import * as THREE from 'three'
import {
  computeWorldTimeState,
  createInitialWorldLightingState,
  DEFAULT_DAY_DURATION_SECONDS,
  formatInGameTime,
  INITIAL_WORLD_HOUR,
} from '../config/dayNightConfig.ts'
import {
  createInitialWeatherState,
  targetForWeather,
  type WeatherKind,
} from '../config/weatherConfig.ts'
import type { ArcheryHudState } from '../components/archeryTypes.ts'
import type { ArenaHudState } from '../components/arenaTypes.ts'
import type { LandmarkId, TourPhase } from '../components/landmarks.ts'
import type { NpcId } from '../components/npcs.ts'
import type { SunsetHudState } from '../components/sunsetTypes.ts'
import { DistantMountains } from './DistantMountains.tsx'
import { EnvironmentalPolish } from './EnvironmentalPolish.tsx'
import { ExpansionDistricts } from './ExpansionDistricts.tsx'
import type { ScenicDiscovery } from '../config/discoveryConfig.ts'
import { HiddenDiscoveries } from './HiddenDiscoveries.tsx'
import { IslandTerrain } from './IslandTerrain.tsx'
import { JapaneseArchitecture } from './JapaneseArchitecture.tsx'
import { LivingNature } from './LivingNature.tsx'
import { LivingNPCs } from './LivingNPCs.tsx'
import { MistAndClouds } from './MistAndClouds.tsx'
import {
  type CameraMode,
  type OpeningPhase,
  PlayerController,
  type TravelRequest,
} from './PlayerController.tsx'
import { SeasideArchery } from './SeasideArchery.tsx'
import { WarriorArena } from './WarriorArena.tsx'
import { SkyBackdrop } from './SkyBackdrop.tsx'
import { SummitSunset } from './SummitSunset.tsx'
import { Vegetation } from './Vegetation.tsx'
import { WaterSystem } from './WaterSystem.tsx'
import { WeatherSystem } from './WeatherSystem.tsx'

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
  isArenaActive: boolean
  arenaRestartSeq: number
  onArenaHudChange: (hud: ArenaHudState) => void
  onNearbyArenaChange: (nearby: boolean) => void
  onStartArena: () => void
  isSunsetActive: boolean
  sunsetSkipSeq: number
  sunsetReplaySeq: number
  onSunsetHudChange: (hud: SunsetHudState) => void
  onNearbySunsetChange: (nearby: boolean) => void
  onStartSunset: () => void
  isClockPaused?: boolean
  dayDurationSeconds?: number
  onWorldTimeChange?: (display: { timeText: string; periodLabel: string }) => void
  weatherKind?: WeatherKind
  isPhotoMode?: boolean
  onNearbyDiscoveryChange?: (discovery: ScenicDiscovery | null) => void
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
  isArenaActive,
  arenaRestartSeq,
  onArenaHudChange,
  onNearbyArenaChange,
  onStartArena,
  isSunsetActive,
  sunsetSkipSeq,
  sunsetReplaySeq,
  onSunsetHudChange,
  onNearbySunsetChange,
  onStartSunset,
  isClockPaused = false,
  dayDurationSeconds = DEFAULT_DAY_DURATION_SECONDS,
  onWorldTimeChange,
  weatherKind = 'clear',
  isPhotoMode = false,
  onNearbyDiscoveryChange,
  travelRequest,
  tourState,
  openingPhase,
  onOpeningFlightComplete,
}: ExperienceProps) {
  const sunsetProgressRef = useRef(0)
  const worldHourRef = useRef(INITIAL_WORLD_HOUR)
  const worldStateRef = useRef(createInitialWorldLightingState())
  const weatherStateRef = useRef(createInitialWeatherState())
  const lightningTimerRef = useRef(5.5)
  const timeSyncTimerRef = useRef(0)

  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const fogRef = useRef<THREE.Fog>(null)

  const handleSunsetProgress = useCallback((p: number) => {
    sunsetProgressRef.current = p
  }, [])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    if (!isClockPaused && !isSunsetActive) {
      worldHourRef.current =
        (worldHourRef.current + (dt / Math.max(10, dayDurationSeconds)) * 24) % 24
    }

    computeWorldTimeState(worldHourRef.current, worldStateRef.current)
    const ws = worldStateRef.current
    const sp = sunsetProgressRef.current

    // Smooth weather interpolation & occasional distant lightning during storms
    const wTarget = targetForWeather(weatherKind)
    const wState = weatherStateRef.current
    wState.kind = weatherKind
    const wAlpha = 1 - Math.exp(-1.5 * dt)
    wState.cloudCover += (wTarget.cloudCover - wState.cloudCover) * wAlpha
    wState.rainIntensity += (wTarget.rainIntensity - wState.rainIntensity) * wAlpha
    wState.sunMultiplier += (wTarget.sunMultiplier - wState.sunMultiplier) * wAlpha

    if (weatherKind === 'storm') {
      lightningTimerRef.current -= dt
      if (lightningTimerRef.current <= 0) {
        wState.lightningFlash = 1.0
        lightningTimerRef.current = 5.5 + ((worldHourRef.current * 13) % 5.5)
      }
    }
    wState.lightningFlash = Math.max(0, wState.lightningFlash - dt * 5.2)

    if (hemiLightRef.current) {
      if (sp > 0.001) {
        hemiLightRef.current.intensity = 1.02 - sp * 0.58
      } else {
        hemiLightRef.current.color.copy(ws.hemiSky)
        hemiLightRef.current.groundColor.copy(ws.hemiGround)
        hemiLightRef.current.intensity =
          ws.hemiIntensity * (0.75 + 0.25 * wState.sunMultiplier) + wState.lightningFlash * 0.9
      }
    }
    if (sunLightRef.current) {
      if (sp > 0.001) {
        sunLightRef.current.intensity = 1.9 - sp * 1.45
      } else {
        sunLightRef.current.position.copy(ws.sunPos)
        sunLightRef.current.color.copy(ws.sunColor)
        sunLightRef.current.intensity =
          ws.sunIntensity * wState.sunMultiplier + wState.lightningFlash * 1.4
      }
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = sp > 0.001 ? 0.95 * (1 - sp) : ws.rimIntensity * wState.sunMultiplier
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = ws.fillIntensity + wState.lightningFlash * 0.8
    }
    if (fogRef.current) {
      if (sp > 0.001) {
        fogRef.current.color.set('#dfa3c2').lerp(new THREE.Color('#221738'), Math.min(1, sp * 1.15))
      } else {
        fogRef.current.color.copy(ws.fogColor).lerp(
          new THREE.Color(weatherKind === 'storm' ? '#333b54' : '#7b8aa6'),
          wState.cloudCover * 0.42,
        )
      }
    }

    if (onWorldTimeChange) {
      timeSyncTimerRef.current += dt
      if (timeSyncTimerRef.current >= 0.45) {
        timeSyncTimerRef.current = 0
        onWorldTimeChange(formatInGameTime(worldHourRef.current))
      }
    }
  })

  return (
    <>
      <color attach="background" args={['#b882a8']} />
      <fog ref={fogRef} attach="fog" args={['#dfa3c2', 110, 295]} />

      <SkyBackdrop sunsetProgressRef={sunsetProgressRef} worldStateRef={worldStateRef} />

      {/* Dynamic hemisphere ambient lighting */}
      <hemisphereLight ref={hemiLightRef} args={['#ffd8c2', '#263e54', 1.02]} />

      <directionalLight
        ref={sunLightRef}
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
        ref={rimLightRef}
        position={[-28, 16, -42]}
        intensity={0.95}
        color="#ff9e8a"
      />

      {/* Cool lavender-violet sky fill */}
      <directionalLight
        ref={fillLightRef}
        position={[32, 20, -24]}
        intensity={0.62}
        color="#c79ef0"
      />

      <WaterSystem worldStateRef={worldStateRef} />
      <IslandTerrain />
      <JapaneseArchitecture />
      <ExpansionDistricts />
      <LivingNPCs nearbyNpc={nearbyNpc} />
      <Suspense fallback={null}>
        <Vegetation />
      </Suspense>
      <EnvironmentalPolish worldStateRef={worldStateRef} />
      <WeatherSystem weatherStateRef={weatherStateRef} />
      <LivingNature worldStateRef={worldStateRef} />
      <HiddenDiscoveries />
      <SeasideArchery
        isActive={isArcheryActive}
        restartSeq={archeryRestartSeq}
        onHudChange={onArcheryHudChange}
      />
      <WarriorArena
        isActive={isArenaActive}
        restartSeq={arenaRestartSeq}
        onHudChange={onArenaHudChange}
      />
      <SummitSunset
        isActive={isSunsetActive}
        skipSeq={sunsetSkipSeq}
        replaySeq={sunsetReplaySeq}
        onProgressChange={handleSunsetProgress}
        onHudChange={onSunsetHudChange}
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
        isArenaActive={isArenaActive}
        onNearbyArenaChange={onNearbyArenaChange}
        onStartArena={onStartArena}
        isSunsetActive={isSunsetActive}
        onNearbySunsetChange={onNearbySunsetChange}
        onStartSunset={onStartSunset}
        isPhotoMode={isPhotoMode}
        onNearbyDiscoveryChange={onNearbyDiscoveryChange}
        travelRequest={travelRequest}
        tourState={tourState}
        openingPhase={openingPhase}
        onOpeningFlightComplete={onOpeningFlightComplete}
      />
      <DistantMountains worldStateRef={worldStateRef} />
      <MistAndClouds worldStateRef={worldStateRef} />
    </>
  )
}
