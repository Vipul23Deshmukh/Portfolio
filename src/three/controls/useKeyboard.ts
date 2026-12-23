import { useEffect, useRef, type RefObject } from 'react'
import { useGameStore } from '@/store/useGameStore'

const BLOCKED_WHEN_PLAYING = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
])

export interface KeyboardInput {
  /** Codes of all currently held keys. */
  keys: RefObject<Set<string>>
  /** Latched true on Space keydown; the controller consumes it. */
  jumpQueued: RefObject<boolean>
}

export function clearKeyboardInput(input: Pick<KeyboardInput, 'keys' | 'jumpQueued'>): void {
  input.keys.current.clear()
  input.jumpQueued.current = false
}

/**
 * Global keyboard tracking for movement. WASD + arrows move, Shift sprints,
 * Space jumps. Default scrolling/button activation is suppressed only while
 * the player is actively exploring. Held keys and queued jumps are cleared on
 * window blur, tab switch and page hide so inputs can never stick.
 */
export function useKeyboard(): KeyboardInput {
  const keys = useRef<Set<string>>(new Set())
  const jumpQueued = useRef(false)

  useEffect(() => {
    const releaseAll = () => {
      keys.current.clear()
      jumpQueued.current = false
    }

    const pauseIfPlaying = () => {
      const store = useGameStore.getState()
      if (store.phase === 'playing') store.setPhase('paused')
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // Leave browser shortcuts (Ctrl/Cmd/Alt combos) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const playing = useGameStore.getState().phase === 'playing'
      if (playing && BLOCKED_WHEN_PLAYING.has(e.code)) e.preventDefault()
      keys.current.add(e.code)
      if (e.code === 'Space' && !e.repeat && playing) jumpQueued.current = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current.delete(e.code)
    }
    const onBlur = () => {
      releaseAll()
      pauseIfPlaying()
    }
    const onVisibility = () => {
      if (document.hidden) {
        releaseAll()
        pauseIfPlaying()
      }
    }
    const onPageHide = () => {
      releaseAll()
      pauseIfPlaying()
    }
    const onFocus = () => {
      // Defensive: keys cannot be trusted across a focus boundary.
      releaseAll()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('visibilitychange', onVisibility)
      releaseAll()
    }
  }, [])

  // Never keep stale movement across pause/overlay transitions.
  useEffect(() => {
    const unsubscribe = useGameStore.subscribe((state, previous) => {
      if (state.phase === previous.phase) return
      if (state.phase === 'playing') return
      clearKeyboardInput({ keys, jumpQueued })
    })
    return unsubscribe
  }, [])

  return { keys, jumpQueued }
}
