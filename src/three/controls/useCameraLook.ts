import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { applyCameraLookDelta, applyCameraZoomDelta, cameraRuntime } from '@/store/cameraRuntime'
import { useGameStore } from '@/store/useGameStore'

/**
 * Mouse-look for the third-person camera.
 *  - Primary: Pointer Lock (click Resume / Begin Exploration), raw mouse deltas
 *  - Fallback: click-drag on the canvas when pointer lock is unavailable
 *  - Wheel: zoom camera distance in/out
 *  - Esc / pointer-lock exit: automatically pauses exploration
 *
 * Orbit convention: camera sits behind the avatar at offset
 * (sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * distance.
 * The camera's forward direction is therefore (-sin(yaw), 0, -cos(yaw)).
 */
export function useCameraLook(): void {
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const canvas = gl.domElement
    cameraRuntime.canvas = canvas

    let dragging = false
    let activePointer: number | null = null
    let lastX = 0
    let lastY = 0

    const applyLook = (dx: number, dy: number) => {
      applyCameraLookDelta(dx, dy)
    }

    const onMouseMove = (e: MouseEvent) => {
      if (useGameStore.getState().phase !== 'playing') return
      if (document.pointerLockElement === canvas) {
        applyLook(e.movementX || 0, e.movementY || 0)
      } else if (dragging && activePointer !== null) {
        const dx = e.clientX - lastX
        const dy = e.clientY - lastY
        lastX = e.clientX
        lastY = e.clientY
        applyLook(dx, dy)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (useGameStore.getState().phase !== 'playing') return
      if (document.pointerLockElement === canvas) return
      if (e.button !== 0) return
      dragging = true
      activePointer = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      canvas.style.cursor = 'grabbing'
    }

    const endDrag = (e: PointerEvent) => {
      if (activePointer !== null && e.pointerId !== activePointer) return
      if (!dragging) return
      dragging = false
      activePointer = null
      canvas.style.cursor = ''
    }

    const onWheel = (e: WheelEvent) => {
      if (useGameStore.getState().phase !== 'playing') return
      e.preventDefault()
      const next = applyCameraZoomDelta(e.deltaY)
      useGameStore.getState().setCameraDistance(next)
    }

    // Pointer-lock exit (or switching tabs while locked) pauses exploration.
    // Also cancel any drag that might still be active when the lock changes.
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas
      const store = useGameStore.getState()
      dragging = false
      activePointer = null
      canvas.style.cursor = ''
      store.setPointerLocked(locked)
      if (!locked && store.phase === 'playing') {
        store.setPhase('paused')
      }
    }

    const onPointerLockError = () => {
      useGameStore.getState().setPointerLocked(false)
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState()
      if (e.code === 'Escape' && store.phase === 'playing' && !document.pointerLockElement) {
        store.setPhase('paused')
      }
    }

    const onBlur = () => {
      dragging = false
      activePointer = null
      canvas.style.cursor = ''
    }

    const onContextMenu = (e: Event) => e.preventDefault()

    // Cancel an in-progress drag whenever exploration stops (pause, overview)
    // so a missed pointerup can never leave the camera in drag mode on resume.
    const unsubscribePhase = useGameStore.subscribe((state, previous) => {
      if (state.phase === previous.phase) return
      if (state.phase === 'playing') return
      dragging = false
      activePointer = null
      canvas.style.cursor = ''
    })

    window.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('pointerlockerror', onPointerLockError)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('blur', onBlur)
    canvas.addEventListener('contextmenu', onContextMenu)

    return () => {
      unsubscribePhase()
      window.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      canvas.removeEventListener('wheel', onWheel)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('pointerlockerror', onPointerLockError)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('blur', onBlur)
      canvas.removeEventListener('contextmenu', onContextMenu)
      canvas.style.cursor = ''
      if (cameraRuntime.canvas === canvas) cameraRuntime.canvas = null
    }
  }, [gl])
}
