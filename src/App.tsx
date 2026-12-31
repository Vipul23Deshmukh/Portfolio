import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import { audioManager } from './audio/AudioManager.ts'
import { AudioControls } from './components/AudioControls.tsx'
import { ArcheryHud } from './components/ArcheryHud.tsx'
import { type ArcheryHudState, INITIAL_ARCHERY_HUD } from './components/archeryTypes.ts'
import { ArenaHud } from './components/ArenaHud.tsx'
import { type ArenaHudState, INITIAL_ARENA_HUD } from './components/arenaTypes.ts'
import { SummitSunsetHud } from './components/SummitSunsetHud.tsx'
import { INITIAL_SUNSET_HUD, type SunsetHudState } from './components/sunsetTypes.ts'
import { WorldClockHud } from './components/WorldClockHud.tsx'
import { DEFAULT_DAY_DURATION_SECONDS, formatInGameTime, INITIAL_WORLD_HOUR } from './config/dayNightConfig.ts'
import { IslandNav } from './components/IslandNav.tsx'
import {
  type LandmarkId,
  LANDMARKS,
  TOUR_CHAPTERS,
  type TourPhase,
} from './components/landmarks.ts'
import { LandmarkPanel } from './components/LandmarkPanel.tsx'
import { NpcDialoguePanel } from './components/NpcDialoguePanel.tsx'
import { NpcStoryModal } from './components/NpcStoryModal.tsx'
import { type NpcId, NPCS } from './components/npcs.ts'
import { NPC_STORIES } from './components/npcStories.ts'
import { PhotoModeHud } from './components/PhotoModeHud.tsx'
import { RecruiterQuickView } from './components/RecruiterQuickView.tsx'
import { TourOverlay } from './components/TourOverlay.tsx'
import { WelcomeOverlay } from './components/WelcomeOverlay.tsx'
import { WEATHER_SEQUENCE, type WeatherKind } from './config/weatherConfig.ts'
import { AssetPreview } from './scene/AssetPreview.tsx'
import { Experience } from './scene/Experience.tsx'
import type { ScenicDiscovery } from './config/discoveryConfig.ts'
import type { CameraMode, OpeningPhase, TravelRequest } from './scene/PlayerController.tsx'

const isAssetPreview =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'assets'

const SHORTCUT_LANDMARKS: LandmarkId[] = ['summit', 'western', 'eastern', 'central', 'southern']

function App() {
  const [viewMode, setViewMode] = useState<'island' | 'recruiter'>('island')
  const [openingPhase, setOpeningPhase] = useState<OpeningPhase>(() =>
    isAssetPreview ? 'done' : 'flying',
  )
  const [cameraMode, setCameraMode] = useState<CameraMode>('aerial')
  const [nearbyLandmark, setNearbyLandmark] = useState<LandmarkId | null>(null)
  const [nearbyNpc, setNearbyNpc] = useState<NpcId | null>(null)
  const [selectedNavLandmark, setSelectedNavLandmark] = useState<LandmarkId | null>(null)
  const [travelRequest, setTravelRequest] = useState<TravelRequest | null>(null)
  const [activeLandmark, setActiveLandmark] = useState<LandmarkId | null>(null)
  const [activeNpc, setActiveNpc] = useState<NpcId | null>(null)
  const [isClosingPanel, setIsClosingPanel] = useState(false)
  const [nearbyArchery, setNearbyArchery] = useState(false)
  const [isArcheryActive, setIsArcheryActive] = useState(false)
  const [archeryRestartSeq, setArcheryRestartSeq] = useState(0)
  const [archeryHud, setArcheryHud] = useState<ArcheryHudState>(INITIAL_ARCHERY_HUD)
  const [nearbyArena, setNearbyArena] = useState(false)
  const [isArenaActive, setIsArenaActive] = useState(false)
  const [arenaRestartSeq, setArenaRestartSeq] = useState(0)
  const [arenaHud, setArenaHud] = useState<ArenaHudState>(INITIAL_ARENA_HUD)
  const [nearbySunset, setNearbySunset] = useState(false)
  const [isSunsetActive, setIsSunsetActive] = useState(false)
  const [sunsetSkipSeq, setSunsetSkipSeq] = useState(0)
  const [sunsetReplaySeq, setSunsetReplaySeq] = useState(0)
  const [sunsetHud, setSunsetHud] = useState<SunsetHudState>(INITIAL_SUNSET_HUD)
  const [isClockPaused, setIsClockPaused] = useState(false)
  const [worldTime, setWorldTime] = useState(() => formatInGameTime(INITIAL_WORLD_HOUR))
  const [weatherIndex, setWeatherIndex] = useState(0)
  const [isPhotoMode, setIsPhotoMode] = useState(false)
  const [activeDiscovery, setActiveDiscovery] = useState<ScenicDiscovery | null>(null)
  const weatherKind: WeatherKind = WEATHER_SEQUENCE[weatherIndex % WEATHER_SEQUENCE.length]

  // Guided Tour state
  const [tourPhase, setTourPhase] = useState<TourPhase>('idle')
  const [tourChapterIndex, setTourChapterIndex] = useState(0)
  const [tourPaused, setTourPaused] = useState(false)

  const handleOpeningFlightComplete = useCallback(() => {
    setOpeningPhase((prev) => (prev === 'flying' ? 'welcome' : prev))
  }, [])

  const handleExploreIsland = useCallback(() => {
    setOpeningPhase('done')
    setCameraMode('aerial')
    if (!audioManager.getStatus().isPlaying) {
      void audioManager.startAfterInteraction('exploration')
    }
  }, [])

  const handleSkipOpening = useCallback(() => {
    setOpeningPhase('done')
  }, [])

  const handleOpenRecruiterFromWelcome = useCallback(() => {
    setOpeningPhase('done')
    setViewMode('recruiter')
  }, [])

  const handleOpenLandmark = useCallback((id: LandmarkId) => {
    setIsClosingPanel(false)
    setActiveNpc(null)
    setActiveLandmark(id)
  }, [])

  const handleOpenNpc = useCallback(
    (id: NpcId) => {
      if (activeNpc || activeLandmark || isClosingPanel || tourPhase !== 'idle') return
      setActiveLandmark(null)
      setIsClosingPanel(false)
      setActiveNpc(id)
    },
    [activeNpc, activeLandmark, isClosingPanel, tourPhase],
  )

  const handleCloseNpc = useCallback(() => {
    setActiveNpc(null)
  }, [])

  const handleStartArchery = useCallback(() => {
    if (activeNpc || activeLandmark || isClosingPanel || tourPhase !== 'idle') return
    setCameraMode('third-person')
    setArcheryHud({ ...INITIAL_ARCHERY_HUD, phase: 'playing' })
    setIsArcheryActive(true)
  }, [activeNpc, activeLandmark, isClosingPanel, tourPhase])

  const handleExitArchery = useCallback(() => {
    setIsArcheryActive(false)
    if (document.pointerLockElement) {
      document.exitPointerLock()
    }
  }, [])

  const handleRestartArchery = useCallback(() => {
    setArcheryHud({ ...INITIAL_ARCHERY_HUD, phase: 'playing' })
    setArcheryRestartSeq((s) => s + 1)
  }, [])

  const handleStartArena = useCallback(() => {
    if (activeNpc || activeLandmark || isClosingPanel || isArcheryActive || tourPhase !== 'idle') {
      return
    }
    setCameraMode('third-person')
    setArenaHud({ ...INITIAL_ARENA_HUD, phase: 'fighting' })
    setIsArenaActive(true)
  }, [activeNpc, activeLandmark, isClosingPanel, isArcheryActive, tourPhase])

  const handleExitArena = useCallback(() => {
    setIsArenaActive(false)
    if (document.pointerLockElement) {
      document.exitPointerLock()
    }
  }, [])

  const handleRestartArena = useCallback(() => {
    setArenaHud({ ...INITIAL_ARENA_HUD, phase: 'fighting' })
    setArenaRestartSeq((s) => s + 1)
  }, [])

  const handleStartSunset = useCallback(() => {
    if (
      activeNpc ||
      activeLandmark ||
      isClosingPanel ||
      isArcheryActive ||
      isArenaActive ||
      tourPhase !== 'idle'
    ) {
      return
    }
    setCameraMode('third-person')
    setSunsetHud({ ...INITIAL_SUNSET_HUD, phase: 'sunset' })
    setIsSunsetActive(true)
  }, [activeNpc, activeLandmark, isClosingPanel, isArcheryActive, isArenaActive, tourPhase])

  const handleExitSunset = useCallback(() => {
    setIsSunsetActive(false)
  }, [])

  const handleSkipSunset = useCallback(() => {
    setSunsetSkipSeq((s) => s + 1)
  }, [])

  const handleReplaySunset = useCallback(() => {
    setSunsetHud({ ...INITIAL_SUNSET_HUD, phase: 'sunset' })
    setSunsetReplaySeq((s) => s + 1)
  }, [])

  const handleOpenPhotoMode = useCallback(() => {
    if (
      activeNpc ||
      activeLandmark ||
      isClosingPanel ||
      isArcheryActive ||
      isArenaActive ||
      isSunsetActive ||
      tourPhase !== 'idle'
    ) {
      return
    }
    setIsPhotoMode(true)
  }, [activeNpc, activeLandmark, isClosingPanel, isArcheryActive, isArenaActive, isSunsetActive, tourPhase])

  const handleExitPhotoMode = useCallback(() => {
    setIsPhotoMode(false)
    if (document.pointerLockElement) {
      document.exitPointerLock()
    }
  }, [])

  const handleCloseLandmark = useCallback(() => {
    if (!activeLandmark || isClosingPanel) return
    setIsClosingPanel(true)
    window.setTimeout(() => {
      setActiveLandmark(null)
      setIsClosingPanel(false)
    }, 200)
  }, [activeLandmark, isClosingPanel])

  const handleTravelToLandmark = useCallback((id: LandmarkId) => {
    setSelectedNavLandmark(id)
    setCameraMode('third-person')
    setTravelRequest((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }))
  }, [])

  const handleAerialView = useCallback(() => {
    setCameraMode('aerial')
    setSelectedNavLandmark(null)
  }, [])

  const goToTourChapter = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(TOUR_CHAPTERS.length - 1, index))
      const chapterId = TOUR_CHAPTERS[clamped]
      setActiveLandmark(null)
      setIsClosingPanel(false)
      setTourChapterIndex(clamped)
      setTourPhase('chapter-travel')
      handleTravelToLandmark(chapterId)
    },
    [handleTravelToLandmark],
  )

  const handleStartTour = useCallback(() => {
    setViewMode('island')
    setActiveLandmark(null)
    setIsClosingPanel(false)
    setTourPaused(false)
    setTourChapterIndex(0)
    setTourPhase('intro')
    setTravelRequest((prev) => ({ id: 'central', seq: (prev?.seq ?? 0) + 1 }))
    if (audioManager.getStatus().isPlaying) {
      void audioManager.setMode('tour')
    } else {
      void audioManager.startAfterInteraction('tour')
    }
  }, [])

  const handleExitTour = useCallback(() => {
    setTourPhase('idle')
    setTourPaused(false)
    setActiveLandmark(null)
    setIsClosingPanel(false)
    void audioManager.setMode('exploration')
  }, [])

  const handleNextChapter = useCallback(() => {
    if (tourChapterIndex >= TOUR_CHAPTERS.length - 1) {
      handleExitTour()
      return
    }
    goToTourChapter(tourChapterIndex + 1)
  }, [tourChapterIndex, goToTourChapter, handleExitTour])

  const handlePrevChapter = useCallback(() => {
    if (tourChapterIndex > 0) {
      goToTourChapter(tourChapterIndex - 1)
    }
  }, [tourChapterIndex, goToTourChapter])

  // Cinematic Intro -> Chapter 1 timer, and Chapter Travel -> Reading Panel timer
  useEffect(() => {
    if (tourPaused || tourPhase === 'idle' || tourPhase === 'chapter-reading') return

    if (tourPhase === 'intro') {
      const timer = window.setTimeout(() => {
        goToTourChapter(0)
      }, 6200)
      return () => window.clearTimeout(timer)
    }

    if (tourPhase === 'chapter-travel') {
      const timer = window.setTimeout(() => {
        const chapterId = TOUR_CHAPTERS[tourChapterIndex]
        setTourPhase('chapter-reading')
        handleOpenLandmark(chapterId)
      }, 2400)
      return () => window.clearTimeout(timer)
    }
  }, [tourPhase, tourPaused, tourChapterIndex, goToTourChapter, handleOpenLandmark])

  useEffect(() => {
    if (isAssetPreview) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (openingPhase !== 'done') {
        if (e.code === 'Escape') {
          handleSkipOpening()
        }
        return
      }
      if (tourPhase !== 'idle') {
        if (e.code === 'Escape') {
          handleExitTour()
        }
        return
      }
      if (activeLandmark) {
        if (e.code === 'Escape') {
          handleCloseLandmark()
        }
        return
      }
      if (activeNpc) {
        if (e.code === 'Escape') {
          handleCloseNpc()
        }
        return
      }
      if (isArcheryActive) {
        if (e.code === 'Escape') {
          handleExitArchery()
        }
        return
      }
      if (isArenaActive) {
        if (e.code === 'Escape') {
          handleExitArena()
        }
        return
      }
      if (isSunsetActive) {
        if (e.code === 'Escape') {
          handleExitSunset()
        }
        return
      }
      if (isPhotoMode) {
        if (e.code === 'Escape') {
          handleExitPhotoMode()
        }
        return
      }
      if (e.code === 'KeyP' && !e.repeat) {
        handleOpenPhotoMode()
        return
      }
      if (e.code.startsWith('Digit')) {
        const idx = Number(e.code.replace('Digit', '')) - 1
        if (idx >= 0 && idx < SHORTCUT_LANDMARKS.length) {
          handleTravelToLandmark(SHORTCUT_LANDMARKS[idx])
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    openingPhase,
    tourPhase,
    activeLandmark,
    activeNpc,
    isArcheryActive,
    isArenaActive,
    isSunsetActive,
    isPhotoMode,
    handleCloseLandmark,
    handleCloseNpc,
    handleExitArchery,
    handleExitArena,
    handleExitSunset,
    handleExitPhotoMode,
    handleOpenPhotoMode,
    handleExitTour,
    handleSkipOpening,
    handleTravelToLandmark,
  ])

  const highlightedLandmark = nearbyLandmark ?? selectedNavLandmark
  const nearbyInfo = nearbyLandmark ? LANDMARKS[nearbyLandmark] : null
  const nearbyNpcInfo = nearbyNpc ? NPCS.find((n) => n.id === nearbyNpc) ?? null : null
  const activeInfo = activeLandmark ? LANDMARKS[activeLandmark] : null
  const activeNpcInfo = activeNpc ? NPCS.find((n) => n.id === activeNpc) ?? null : null
  const activeNpcStory = activeNpcInfo ? NPC_STORIES[activeNpcInfo.id] ?? null : null
  const currentChapterId = TOUR_CHAPTERS[tourChapterIndex] ?? 'summit'

  if (!isAssetPreview && viewMode === 'recruiter') {
    return (
      <RecruiterQuickView
        onReturnToIsland={() => setViewMode('island')}
        onStartTour={handleStartTour}
      />
    )
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1a1033]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: isAssetPreview ? [12, 8, 16] : [0, 74, 124],
          fov: isAssetPreview ? 40 : 42,
          near: 0.5,
          far: 450,
        }}
        onCreated={({ camera }) => {
          if (isAssetPreview) {
            camera.lookAt(0, 1.5, 1)
          } else {
            camera.lookAt(0, 4, -8)
          }
        }}
      >
        {isAssetPreview ? (
          <AssetPreview />
        ) : (
          <Experience
            cameraMode={cameraMode}
            onCameraModeChange={setCameraMode}
            isInteractionOpen={Boolean(
              activeLandmark ||
                activeNpc ||
                isArcheryActive ||
                isArenaActive ||
                isSunsetActive ||
                isPhotoMode,
            )}
            onNearbyLandmarkChange={setNearbyLandmark}
            onInteract={handleOpenLandmark}
            nearbyNpc={nearbyNpc}
            onNearbyNpcChange={setNearbyNpc}
            onInteractNpc={handleOpenNpc}
            isArcheryActive={isArcheryActive}
            archeryRestartSeq={archeryRestartSeq}
            onArcheryHudChange={setArcheryHud}
            onNearbyArcheryChange={setNearbyArchery}
            onStartArchery={handleStartArchery}
            isArenaActive={isArenaActive}
            arenaRestartSeq={arenaRestartSeq}
            onArenaHudChange={setArenaHud}
            onNearbyArenaChange={setNearbyArena}
            onStartArena={handleStartArena}
            isSunsetActive={isSunsetActive}
            sunsetSkipSeq={sunsetSkipSeq}
            sunsetReplaySeq={sunsetReplaySeq}
            onSunsetHudChange={setSunsetHud}
            onNearbySunsetChange={setNearbySunset}
            onStartSunset={handleStartSunset}
            isClockPaused={isClockPaused}
            dayDurationSeconds={DEFAULT_DAY_DURATION_SECONDS}
            onWorldTimeChange={setWorldTime}
            weatherKind={weatherKind}
            isPhotoMode={isPhotoMode}
            onNearbyDiscoveryChange={setActiveDiscovery}
            travelRequest={travelRequest}
            tourState={{ phase: tourPhase, chapterId: currentChapterId, isPaused: tourPaused }}
            openingPhase={openingPhase}
            onOpeningFlightComplete={handleOpeningFlightComplete}
          />
        )}
      </Canvas>

      {!isAssetPreview && (
        <WelcomeOverlay
          phase={openingPhase}
          onExploreIsland={handleExploreIsland}
          onRecruiterQuickView={handleOpenRecruiterFromWelcome}
          onSkipIntro={handleSkipOpening}
        />
      )}

      {!isAssetPreview && openingPhase === 'done' && !isPhotoMode && <AudioControls />}

      {!isAssetPreview && openingPhase === 'done' && !isSunsetActive && !isPhotoMode && (
        <WorldClockHud
          timeText={worldTime.timeText}
          periodLabel={worldTime.periodLabel}
          isPaused={isClockPaused}
          onTogglePause={() => setIsClockPaused((p) => !p)}
          weatherKind={weatherKind}
          onCycleWeather={() => setWeatherIndex((i) => (i + 1) % WEATHER_SEQUENCE.length)}
          onOpenPhotoMode={handleOpenPhotoMode}
        />
      )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !isArcheryActive &&
        !isArenaActive &&
        !isSunsetActive &&
        !isPhotoMode && (
          <IslandNav
          selectedLandmark={highlightedLandmark}
          cameraMode={cameraMode}
          onSelectLandmark={handleTravelToLandmark}
          onAerialView={handleAerialView}
          onStartTour={handleStartTour}
          onOpenQuickView={() => setViewMode('recruiter')}
        />
      )}

      {!isAssetPreview && openingPhase === 'done' && tourPhase === 'idle' && nearbyInfo && !activeInfo && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 px-4">
          <button
            type="button"
            onClick={() => handleOpenLandmark(nearbyInfo.id)}
            className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#eab664]/50 bg-[#140e24]/85 px-4 py-2 text-xs text-[#f6ede3] shadow-lg backdrop-blur-md transition hover:bg-[#23183d] sm:text-sm"
          >
            <span className="rounded bg-[#eab664] px-1.5 py-0.5 text-xs font-bold text-[#140e24]">
              E
            </span>
            <span className="whitespace-nowrap">
              Press E to interact ·{' '}
              <strong className="font-semibold text-[#ffe0a3]">{nearbyInfo.sectionTitle}</strong>
            </span>
          </button>
        </div>
      )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !nearbyInfo &&
        nearbyNpcInfo &&
        !activeInfo &&
        !activeNpcInfo && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 px-2 sm:w-auto sm:px-4">
            <button
              type="button"
              onClick={() => handleOpenNpc(nearbyNpcInfo.id)}
              className="pointer-events-auto mx-auto flex items-center justify-center gap-2 rounded-full border border-[#eab664]/55 bg-[#140e24]/88 px-4 py-2 text-xs text-[#f6ede3] shadow-[0_8px_28px_rgba(6,3,16,0.65)] backdrop-blur-md transition hover:border-[#eab664] hover:bg-[#23183d] sm:text-sm"
            >
              <span className="shrink-0 rounded bg-[#eab664] px-1.5 py-0.5 text-xs font-bold text-[#140e24]">
                E
              </span>
              <span className="truncate">
                Press E to talk ·{' '}
                <strong className="font-semibold text-[#ffe0a3]">
                  {nearbyNpcInfo.name}
                </strong>{' '}
                <span className="hidden text-[#d4c7e3] sm:inline">
                  ({nearbyNpcInfo.role})
                </span>
              </span>
            </button>
          </div>
        )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !nearbyInfo &&
        !nearbyNpcInfo &&
        nearbyArchery &&
        !activeInfo &&
        !activeNpcInfo &&
        !isArcheryActive &&
        !isArenaActive && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 px-2 sm:w-auto sm:px-4">
            <button
              type="button"
              onClick={handleStartArchery}
              className="pointer-events-auto mx-auto flex items-center justify-center gap-2 rounded-full border border-[#eab664]/55 bg-[#140e24]/88 px-4 py-2 text-xs text-[#f6ede3] shadow-[0_8px_28px_rgba(6,3,16,0.65)] backdrop-blur-md transition hover:border-[#eab664] hover:bg-[#23183d] sm:text-sm"
            >
              <span className="shrink-0 rounded bg-[#eab664] px-1.5 py-0.5 text-xs font-bold text-[#140e24]">
                E
              </span>
              <span className="truncate">
                Press E to play ·{' '}
                <strong className="font-semibold text-[#ffe0a3]">
                  Seaside Archery Challenge
                </strong>
              </span>
            </button>
          </div>
        )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !nearbyInfo &&
        !nearbyNpcInfo &&
        !nearbyArchery &&
        nearbyArena &&
        !activeInfo &&
        !activeNpcInfo &&
        !isArcheryActive &&
        !isArenaActive &&
        !isSunsetActive && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 px-2 sm:w-auto sm:px-4">
            <button
              type="button"
              onClick={handleStartArena}
              className="pointer-events-auto mx-auto flex items-center justify-center gap-2 rounded-full border border-[#eab664]/55 bg-[#140e24]/88 px-4 py-2 text-xs text-[#f6ede3] shadow-[0_8px_28px_rgba(6,3,16,0.65)] backdrop-blur-md transition hover:border-[#eab664] hover:bg-[#23183d] sm:text-sm"
            >
              <span className="shrink-0 rounded bg-[#eab664] px-1.5 py-0.5 text-xs font-bold text-[#140e24]">
                E
              </span>
              <span className="truncate">
                Press E to duel ·{' '}
                <strong className="font-semibold text-[#ffe0a3]">
                  Warrior Arena
                </strong>
              </span>
            </button>
          </div>
        )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !nearbyInfo &&
        !nearbyNpcInfo &&
        !nearbyArchery &&
        !nearbyArena &&
        nearbySunset &&
        !activeInfo &&
        !activeNpcInfo &&
        !isArcheryActive &&
        !isArenaActive &&
        !isSunsetActive && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 px-2 sm:w-auto sm:px-4">
            <button
              type="button"
              onClick={handleStartSunset}
              className="pointer-events-auto mx-auto flex items-center justify-center gap-2 rounded-full border border-[#eab664]/55 bg-[#140e24]/88 px-4 py-2 text-xs text-[#f6ede3] shadow-[0_8px_28px_rgba(6,3,16,0.65)] backdrop-blur-md transition hover:border-[#eab664] hover:bg-[#23183d] sm:text-sm"
            >
              <span className="shrink-0 rounded bg-[#eab664] px-1.5 py-0.5 text-xs font-bold text-[#140e24]">
                E
              </span>
              <span className="truncate">
                Press E to watch ·{' '}
                <strong className="font-semibold text-[#ffe0a3]">
                  Summit Sunset &amp; Fireworks
                </strong>
              </span>
            </button>
          </div>
        )}

      {!isAssetPreview && isArcheryActive && (
        <ArcheryHud
          hud={archeryHud}
          onRestart={handleRestartArchery}
          onExit={handleExitArchery}
        />
      )}

      {!isAssetPreview && isArenaActive && (
        <ArenaHud hud={arenaHud} onRestart={handleRestartArena} onExit={handleExitArena} />
      )}

      {!isAssetPreview && isSunsetActive && (
        <SummitSunsetHud
          hud={sunsetHud}
          onSkipToFireworks={handleSkipSunset}
          onReplay={handleReplaySunset}
          onExit={handleExitSunset}
        />
      )}

      {!isAssetPreview && isPhotoMode && <PhotoModeHud onExit={handleExitPhotoMode} />}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        activeDiscovery &&
        !isPhotoMode &&
        !activeInfo &&
        !activeNpcInfo && (
          <div className="pointer-events-none fixed top-16 left-1/2 z-20 -translate-x-1/2 px-4">
            <div className="rounded-2xl border border-[#7ef2e6]/45 bg-[#140e24]/88 px-4 py-2 text-center shadow-lg backdrop-blur-md">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7ef2e6] uppercase">
                Scenic Discovery
              </p>
              <p className="text-xs font-bold text-[#ffe4ad]">{activeDiscovery.name}</p>
              <p className="text-[11px] text-[#dfd5ea]">{activeDiscovery.description}</p>
            </div>
          </div>
        )}

      {!isAssetPreview && activeInfo && (
        <LandmarkPanel
          landmark={activeInfo}
          isClosing={isClosingPanel}
          onClose={tourPhase === 'idle' ? handleCloseLandmark : handleExitTour}
        />
      )}

      {!isAssetPreview &&
        activeNpcInfo &&
        (activeNpcStory ? (
          <NpcStoryModal
            npc={activeNpcInfo}
            story={activeNpcStory}
            onClose={handleCloseNpc}
            onOpenRecruiterQuickView={() => {
              handleCloseNpc()
              setViewMode('recruiter')
            }}
          />
        ) : (
          <NpcDialoguePanel npc={activeNpcInfo} onClose={handleCloseNpc} />
        ))}

      {!isAssetPreview && (
        <TourOverlay
          phase={tourPhase}
          chapterIndex={tourChapterIndex}
          isPaused={tourPaused}
          onSkipIntro={() => goToTourChapter(0)}
          onPrev={handlePrevChapter}
          onNext={handleNextChapter}
          onTogglePause={() => setTourPaused((p) => !p)}
          onExit={handleExitTour}
        />
      )}

      {!isAssetPreview &&
        openingPhase === 'done' &&
        tourPhase === 'idle' &&
        !isArcheryActive &&
        !isArenaActive &&
        !isSunsetActive && (
          <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-[#1a1230]/75 px-3.5 py-1.5 text-xs text-[#f6eadf] backdrop-blur-md">
          <span>Click Scene Mouse-Look · WASD Move · Wheel Zoom · Shift Sprint · Space Jump</span>
          <button
            type="button"
            onClick={() =>
              setCameraMode((prev) => (prev === 'aerial' ? 'third-person' : 'aerial'))
            }
            className="pointer-events-auto rounded-full bg-[#c92e42] px-2.5 py-0.5 font-medium text-white transition hover:bg-[#dc3c52]"
          >
            {cameraMode === 'aerial' ? 'Third-Person (V)' : 'Aerial View (V)'}
          </button>
        </div>
      )}
    </main>
  )
}

export default App
