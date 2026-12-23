import { useEffect } from 'react'
import { GameCanvas } from './GameCanvas'
import { Hud } from '@/components/ui/Hud'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { PauseOverlay } from '@/components/ui/PauseOverlay'
import { LandingScreen } from '@/components/ui/LandingScreen'
import { PortfolioPanel } from '@/components/ui/PortfolioPanel'
import { OverviewPage } from '@/pages/OverviewPage'
import { exitGamePointerLock } from '@/store/cameraRuntime'
import { useGameStore } from '@/store/useGameStore'

/**
 * Application shell: one persistent WebGL canvas with a phase-driven overlay
 * stack (loading → title/ready → playing → paused ↔ overview).
 */
export default function App() {
  const phase = useGameStore((state) => state.phase)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const store = useGameStore.getState()

      if (event.code === 'KeyE' && store.phase === 'playing' && store.nearbyDestinationId && !store.activeDestinationId) {
        event.preventDefault()
        exitGamePointerLock()
        store.setActiveDestinationId(store.nearbyDestinationId)
        store.setPhase('interacting')
        return
      }

      if (event.code === 'Tab' && (store.phase === 'playing' || store.phase === 'interacting')) {
        // Quick navigation for recruiters/keyboard users: open portfolio panel.
        event.preventDefault()
        exitGamePointerLock()
        const fallback = store.nearbyDestinationId ?? ('engineering-city' as const)
        store.setActiveDestinationId(store.activeDestinationId ?? fallback)
        store.setQuickNavOpen(true)
        store.setPhase('interacting')
        return
      }

      if (event.code !== 'Escape') return
      // While pointer-locked, Esc releases the lock and `pointerlockchange` pauses.
      if (document.pointerLockElement) return

      if (store.phase === 'interacting') {
        store.setActiveDestinationId(null)
        store.setPhase('playing')
        return
      }
      if (store.quickNavOpen && store.phase === 'playing') {
        store.setQuickNavOpen(false)
        return
      }
      if (store.phase === 'playing') store.setPhase('paused')
      else if (store.phase === 'overview') store.setPhase('paused')
    }

    const onVisibilityChange = () => {
      if (!document.hidden) return
      const store = useGameStore.getState()
      if (store.phase === 'playing') {
        exitGamePointerLock()
        store.setPhase('paused')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-ink-950 font-sans text-cream">
      <GameCanvas />

      {(phase === 'playing' || phase === 'interacting') && <Hud />}
      {phase === 'loading' && <LoadingScreen />}
      {phase === 'ready' && <LandingScreen />}
      {phase === 'paused' && <PauseOverlay />}
      {phase === 'interacting' && <PortfolioPanel />}
      {phase === 'overview' && <OverviewPage />}
    </main>
  )
}
