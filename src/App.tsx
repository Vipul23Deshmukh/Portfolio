import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import { audioManager } from './audio/AudioManager.ts'
import { AudioControls } from './components/AudioControls.tsx'
import { IslandNav } from './components/IslandNav.tsx'
import {
  type LandmarkId,
  LANDMARKS,
  TOUR_CHAPTERS,
  type TourPhase,
} from './components/landmarks.ts'
import { LandmarkPanel } from './components/LandmarkPanel.tsx'
import { RecruiterQuickView } from './components/RecruiterQuickView.tsx'
import { TourOverlay } from './components/TourOverlay.tsx'
import { AssetPreview } from './scene/AssetPreview.tsx'
import { Experience } from './scene/Experience.tsx'
import type { CameraMode, TravelRequest } from './scene/PlayerController.tsx'

const isAssetPreview =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'assets'

const SHORTCUT_LANDMARKS: LandmarkId[] = ['summit', 'western', 'eastern', 'central', 'southern']

function App() {
  const [viewMode, setViewMode] = useState<'island' | 'recruiter'>('island')
  const [cameraMode, setCameraMode] = useState<CameraMode>('aerial')
  const [nearbyLandmark, setNearbyLandmark] = useState<LandmarkId | null>(null)
  const [selectedNavLandmark, setSelectedNavLandmark] = useState<LandmarkId | null>(null)
  const [travelRequest, setTravelRequest] = useState<TravelRequest | null>(null)
  const [activeLandmark, setActiveLandmark] = useState<LandmarkId | null>(null)
  const [isClosingPanel, setIsClosingPanel] = useState(false)

  // Guided Tour state
  const [tourPhase, setTourPhase] = useState<TourPhase>('idle')
  const [tourChapterIndex, setTourChapterIndex] = useState(0)
  const [tourPaused, setTourPaused] = useState(false)

  const handleOpenLandmark = useCallback((id: LandmarkId) => {
    setIsClosingPanel(false)
    setActiveLandmark(id)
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
    tourPhase,
    activeLandmark,
    handleCloseLandmark,
    handleExitTour,
    handleTravelToLandmark,
  ])

  const highlightedLandmark = nearbyLandmark ?? selectedNavLandmark
  const nearbyInfo = nearbyLandmark ? LANDMARKS[nearbyLandmark] : null
  const activeInfo = activeLandmark ? LANDMARKS[activeLandmark] : null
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
          position: isAssetPreview ? [12, 8, 16] : [0, 34, 53],
          fov: isAssetPreview ? 40 : 42,
          near: 0.5,
          far: 400,
        }}
        onCreated={({ camera }) => {
          if (isAssetPreview) {
            camera.lookAt(0, 1.5, 1)
          } else {
            camera.lookAt(0, 3.2, -2)
          }
        }}
      >
        {isAssetPreview ? (
          <AssetPreview />
        ) : (
          <Experience
            cameraMode={cameraMode}
            onCameraModeChange={setCameraMode}
            isInteractionOpen={Boolean(activeLandmark)}
            onNearbyLandmarkChange={setNearbyLandmark}
            onInteract={handleOpenLandmark}
            travelRequest={travelRequest}
            tourState={{ phase: tourPhase, chapterId: currentChapterId, isPaused: tourPaused }}
          />
        )}
      </Canvas>

      {!isAssetPreview && <AudioControls />}

      {!isAssetPreview && tourPhase === 'idle' && (
        <IslandNav
          selectedLandmark={highlightedLandmark}
          cameraMode={cameraMode}
          onSelectLandmark={handleTravelToLandmark}
          onAerialView={handleAerialView}
          onStartTour={handleStartTour}
          onOpenQuickView={() => setViewMode('recruiter')}
        />
      )}

      {!isAssetPreview && tourPhase === 'idle' && nearbyInfo && !activeInfo && (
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

      {!isAssetPreview && activeInfo && (
        <LandmarkPanel
          landmark={activeInfo}
          isClosing={isClosingPanel}
          onClose={tourPhase === 'idle' ? handleCloseLandmark : handleExitTour}
        />
      )}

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

      {!isAssetPreview && tourPhase === 'idle' && (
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
