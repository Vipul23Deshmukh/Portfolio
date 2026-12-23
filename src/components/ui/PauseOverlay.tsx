import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { WORLD } from '@/data/world'
import { requestGamePointerLock } from '@/store/cameraRuntime'
import { useGameStore } from '@/store/useGameStore'

const CONTROLS: ReadonlyArray<{ keys: string[]; label: string }> = [
  { keys: ['W', 'A', 'S', 'D'], label: 'Move' },
  { keys: ['Shift'], label: 'Sprint' },
  { keys: ['Space'], label: 'Jump' },
  { keys: ['Mouse'], label: 'Look' },
  { keys: ['Wheel'], label: 'Zoom' },
  { keys: ['Esc'], label: 'Pause' },
]

/**
 * Shown whenever exploration is interrupted (Esc / pointer-lock release).
 * Offers instant resume, the temporary overview page, and a control recap.
 */
export function PauseOverlay() {
  const rootRef = useRef<HTMLDivElement>(null)
  const mountedAt = useRef(0)

  useEffect(() => {
    mountedAt.current = performance.now()
    const root = rootRef.current
    if (!root) return
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-pause-dim]', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' })
      gsap.fromTo(
        '[data-pause]',
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06, delay: 0.04 },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  const resume = () => {
    useGameStore.getState().setPhase('playing')
    requestGamePointerLock()
  }

  const openOverview = () => {
    useGameStore.getState().setPhase('overview')
  }

  /* Esc toggles back into the valley (ignoring the keypress that opened the pause) */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat) return
      if (performance.now() - mountedAt.current < 280) return
      if (useGameStore.getState().phase !== 'paused') return
      event.preventDefault()
      resume()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-5 py-8">
      <div
        data-pause-dim
        className="absolute inset-0 bg-ink-950/60 backdrop-blur-md"
        onClick={resume}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="glass-panel-deep relative w-full max-w-lg overflow-hidden rounded-[28px] px-6 py-9 text-center sm:px-10"
      >
        {/* Corner ornaments */}
        <div className="pointer-events-none absolute left-5 top-5 h-7 w-7 rounded-tl-xl border-l border-t border-gold-400/40" />
        <div className="pointer-events-none absolute right-5 top-5 h-7 w-7 rounded-tr-xl border-r border-t border-gold-400/40" />
        <div className="pointer-events-none absolute bottom-5 left-5 h-7 w-7 rounded-bl-xl border-b border-l border-gold-400/40" />
        <div className="pointer-events-none absolute bottom-5 right-5 h-7 w-7 rounded-br-xl border-b border-r border-gold-400/40" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-jade-400/10 blur-3xl" />

        <p data-pause className="text-[10px] font-semibold uppercase tracking-[0.44em] text-jade-300/85">
          Journey Paused
        </p>

        <h2
          id="pause-title"
          data-pause
          className="text-gradient-gold font-display mt-3 text-4xl font-bold leading-tight tracking-[0.02em] sm:text-5xl"
        >
          {WORLD.name}
        </h2>

        <p data-pause className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-cream/70">
          Take a breath. The lanterns still burn along the path, and the valley waits right where
          you left it.
        </p>

        <div data-pause className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn-gold px-6 py-3.5 text-xs" onClick={resume}>
            Resume Journey
          </button>
          <button type="button" className="btn-ghost px-6 py-3 text-xs" onClick={openOverview}>
            View Overview
          </button>
        </div>

        <div data-pause className="hairline-gold my-8" />

        <div data-pause>
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.36em] text-gold-300/80">
            Controls
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
            {CONTROLS.map((control) => (
              <div key={control.label} className="flex items-center gap-2">
                <span className="flex shrink-0 gap-1">
                  {control.keys.map((key) => (
                    <kbd key={key} className="hud-kbd">
                      {key}
                    </kbd>
                  ))}
                </span>
                <span className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.14em] text-cream/70">
                  {control.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p data-pause className="mt-8 text-[10px] uppercase tracking-[0.26em] text-cream-dim/45">
          Press Esc to slip back into the valley
        </p>
      </div>
    </div>
  )
}
