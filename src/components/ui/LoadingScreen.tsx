import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { WORLD } from '@/data/world'
import { PROFILE } from '@/data/profile'
import { useGameStore } from '@/store/useGameStore'
import { BrandMark } from '@/components/ui/BrandMark'

const STATUS_STEPS: ReadonlyArray<readonly [number, string]> = [
  [0, 'Charting the valley floor'],
  [0.16, 'Raising highlands & the waterfall cliff'],
  [0.34, 'Carving the river and plunge pool'],
  [0.52, 'Planting the Elderwood & meadow grass'],
  [0.7, 'Laying stone for the Wayfarer\u2019s Rest'],
  [0.88, 'Lighting the lanterns'],
  [1, 'The valley is ready'],
]

function statusFor(progress: number): string {
  let label = STATUS_STEPS[0][1]
  for (const [threshold, text] of STATUS_STEPS) {
    if (progress >= threshold) label = text
  }
  return label
}

/**
 * First-visit loading veil. Progress eases toward 90% while the WebGL scene
 * builds, completes once `sceneReady` is signalled, then hands over to the
 * title overlay (`phase: 'ready'`).
 */
export function LoadingScreen() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const progress = useGameStore((state) => state.loadProgress)

  /* Simulated + real readiness progress */
  useEffect(() => {
    let raf = 0
    let cancelled = false
    const startedAt = performance.now()
    let last = startedAt
    let value = 0
    let lastPublished = -1
    let readyAt: number | null = null
    let fullAt: number | null = null

    const tick = (now: number) => {
      if (cancelled) return
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
      last = now
      const ready = useGameStore.getState().sceneReady

      if (ready) {
        if (readyAt === null) readyAt = now
        const elapsed = (now - readyAt) / 1000
        const rate = elapsed > 0.3 ? 1.05 : 0.28
        value = Math.min(1, value + dt * rate)
      } else {
        value += (0.9 - value) * Math.min(1, dt * 0.8) + dt * 0.012
        value = Math.min(value, 0.9)
      }

      const rounded = Math.round(value * 100) / 100
      if (rounded !== lastPublished) {
        lastPublished = rounded
        useGameStore.getState().setLoadProgress(rounded)
      }

      if (value >= 1) {
        if (fullAt === null) fullAt = now
        // Hold at 100% briefly, and never flash the veil for less than ~1.3s
        if (now - fullAt > 600 && now - startedAt > 1300) {
          setLeaving(true)
          return
        }
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [])

  /* Entrance choreography */
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctx = gsap.context(() => {
      gsap.from('[data-load-anim]', {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.09,
        delay: 0.05,
      })
      gsap.from('[data-load-bar]', {
        scaleX: 0.7,
        opacity: 0,
        transformOrigin: 'left center',
        duration: 1,
        ease: 'power2.out',
        delay: 0.15,
      })
    }, root)
    return () => ctx.revert()
  }, [])

  /* Exit veil → title overlay */
  useEffect(() => {
    if (!leaving) return
    const root = rootRef.current
    const finish = () => useGameStore.getState().setPhase('ready')
    if (!root) {
      finish()
      return
    }
    const ctx = gsap.context(() => {
      gsap.to('[data-load-content]', { y: -22, scale: 0.985, duration: 0.65, ease: 'power2.inOut' })
      gsap.to(root, { opacity: 0, duration: 0.65, ease: 'power2.inOut', onComplete: finish })
    }, root)
    return () => ctx.revert()
  }, [leaving])

  const pct = Math.round(progress * 100)
  const barWidth = Math.max(4, Math.min(100, pct))

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-ink-950"
      style={{ pointerEvents: leaving ? 'none' : 'auto' }}
      role="status"
      aria-live="polite"
      aria-label={`Loading Dawnvale Hollow — ${pct}%`}
    >
      {/* Backdrop atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_95%_at_50%_0%,#154459_0%,#0b2635_36%,#051520_66%,#030c13_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(70%_80%_at_50%_110%,rgba(70,185,162,0.28)_0%,rgba(70,185,162,0.06)_45%,transparent_72%)]" />
      <div className="absolute left-1/2 top-1/2 h-[780px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-400/10" />
      <div className="absolute left-1/2 top-1/2 h-[580px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-gold-400/15" />
      <div className="animate-spin-slow absolute left-1/2 top-1/2 h-[980px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-jade-400/[0.07] [mask-image:linear-gradient(180deg,black,transparent_62%)]" />
      <div className="film-grain pointer-events-none absolute inset-0" />

      {/* Content */}
      <div data-load-content className="relative z-10 flex w-full max-w-2xl flex-col items-center px-6 text-center">
        <div data-load-anim className="mb-9 flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <span className="font-display text-sm font-bold uppercase tracking-[0.52em] text-gold-300">
            {PROFILE.brand}
          </span>
        </div>

        <p data-load-anim className="mb-4 text-[11px] font-semibold uppercase tracking-[0.42em] text-jade-300/85">
          Phase {PROFILE.phase.number} · {PROFILE.phase.title}
        </p>

        <h1
          data-load-anim
          className="text-gradient-gold font-display text-6xl font-bold leading-[0.95] tracking-[0.02em] drop-shadow-[0_10px_34px_rgba(0,0,0,0.55)] sm:text-7xl"
        >
          {WORLD.name}
        </h1>

        <p data-load-anim className="mt-5 max-w-md text-sm leading-relaxed text-cream/70 sm:text-base">
          {PROFILE.tagline}
        </p>

        <div data-load-anim className="mt-11 w-full max-w-md">
          <div className="mb-2.5 flex items-end justify-between gap-4">
            <span className="text-left text-[10px] font-medium uppercase tracking-[0.24em] text-cream-dim/75 sm:text-[11px]">
              {statusFor(progress)}
            </span>
            <span className="font-display text-lg font-semibold leading-none tracking-[0.06em] text-gold-200">
              {pct}
              <span className="ml-0.5 text-xs text-gold-400/70">%</span>
            </span>
          </div>

          <div
            data-load-bar
            className="relative h-[7px] w-full overflow-hidden rounded-full border border-gold-400/20 bg-ink-900/80 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]"
          >
            <div
              className="progress-shimmer relative h-full overflow-hidden rounded-full bg-gradient-to-r from-jade-500 via-jade-300 to-gold-300 transition-[width] duration-200 ease-out"
              style={{ width: `${barWidth}%` }}
            />
          </div>

          <div className="mt-3.5 flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.24em] text-cream-dim/45 sm:text-[10px]">
            <span>Procedural world · Nothing to download</span>
            <span>{WORLD.region}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 flex flex-col items-center gap-1.5 px-6 text-center">
        <div className="hairline-gold mb-2 w-40 opacity-70" />
        <p className="text-[10px] uppercase tracking-[0.3em] text-cream-dim/50">
          Built world by world · An interactive developer portfolio
        </p>
      </div>
    </div>
  )
}
