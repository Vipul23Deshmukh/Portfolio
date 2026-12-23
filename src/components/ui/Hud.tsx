import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { PROFILE } from '@/data/profile'
import { WORLD } from '@/data/world'
import { PORTFOLIO_DESTINATIONS } from '@/data/destinations'
import { exitGamePointerLock } from '@/store/cameraRuntime'
import { useGameStore, type CharacterState } from '@/store/useGameStore'
import { BrandMark } from './BrandMark'

const STATE_META: Record<CharacterState, { label: string; dot: string; text: string }> = {
  idle: { label: 'At rest', dot: 'bg-jade-300', text: 'text-jade-200' },
  walk: { label: 'On foot', dot: 'bg-gold-300', text: 'text-gold-200' },
  run: { label: 'Sprinting', dot: 'bg-ember', text: 'text-ember' },
  jump: { label: 'Airborne', dot: 'bg-jade-200', text: 'text-jade-200' },
}

const HUD_CONTROLS: ReadonlyArray<{ keys: string[]; label: string }> = [
  { keys: ['WASD'], label: 'Move' },
  { keys: ['Shift'], label: 'Sprint' },
  { keys: ['Space'], label: 'Jump' },
  { keys: ['Mouse'], label: 'Look' },
  { keys: ['E'], label: 'Interact' },
  { keys: ['Tab'], label: 'Destinations' },
  { keys: ['Esc'], label: 'Pause' },
]

function CharacterStatus() {
  const state = useGameStore((store) => store.characterState)
  const stamina = useGameStore((store) => store.stamina)
  const meta = STATE_META[state]
  const staminaPct = Math.max(0, Math.min(100, Math.round((stamina / WORLD.player.maxStamina) * 100)))
  const low = staminaPct < 28
  const staminaFill = low
    ? 'linear-gradient(90deg, #ffb07a 0%, #ff8a58 100%)'
    : 'linear-gradient(90deg, #a8f0de 0%, #64d8bf 45%, #f0d89a 100%)'

  return (
    <div
      className="glass-panel min-w-[13.5rem] rounded-2xl px-4 py-3"
      aria-label={`Character status: ${meta.label}. Stamina ${staminaPct} percent.`}
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-gold-200/80">Status</p>
        <div className="flex items-center gap-2">
          <span
            className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${state === 'run' ? 'animate-soft-pulse' : ''}`}
            aria-hidden="true"
          />
          <span className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${meta.text}`}>
            {meta.label}
          </span>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-3">
        <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-cream-dim/60">Stamina</span>
        <div
          className="relative h-[5px] flex-1 overflow-hidden rounded-full bg-ink-950/70 ring-1 ring-inset ring-cream/10"
          role="meter"
          aria-label="Stamina"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={staminaPct}
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-150 ease-out"
            style={{ width: `${staminaPct}%`, background: staminaFill }}
          />
        </div>
        <span className="w-8 text-right font-mono text-[10px] tabular-nums text-cream-dim/70">
          {staminaPct}
        </span>
      </div>
    </div>
  )
}

/**
 * Minimal in-world HUD. Pointer-events are disabled on the root so the
 * canvas keeps receiving mouse look / drag; individual controls opt back in.
 */
export function Hud() {
  const rootRef = useRef<HTMLDivElement>(null)
  const toastRef = useRef<HTMLDivElement>(null)
  const nearbyDestinationId = useGameStore((state) => state.nearbyDestinationId)
  const nearbyDestination = PORTFOLIO_DESTINATIONS.find((d) => d.id === nearbyDestinationId) ?? null
  const setQuickNavOpen = useGameStore((state) => state.setQuickNavOpen)
  const setActiveDestinationId = useGameStore((state) => state.setActiveDestinationId)
  const setPhase = useGameStore((state) => state.setPhase)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-hud]',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.08 },
      )
      if (toastRef.current) {
        gsap.fromTo(
          toastRef.current,
          { y: -14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', delay: 0.25 },
        )
        gsap.to(toastRef.current, { opacity: 0, y: -10, duration: 1.2, ease: 'power2.in', delay: 9 })
      }
    }, root)
    return () => ctx.revert()
  }, [])

  const openDestinations = () => {
    exitGamePointerLock()
    const fallback = nearbyDestinationId ?? ('engineering-city' as const)
    setActiveDestinationId(fallback)
    setQuickNavOpen(true)
    setPhase('interacting')
  }

  return (
    <div ref={rootRef} className="pointer-events-none fixed inset-0 z-20 select-none">
      <div className="vignette-layer absolute inset-0" />
      <div className="film-grain absolute inset-0" />

      <div data-hud className="absolute left-4 top-4 flex items-center gap-3 sm:left-7 sm:top-6">
        <BrandMark className="h-8 w-8 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
        <div className="min-w-0">
          <p className="font-display text-[1.05rem] font-bold uppercase leading-none tracking-[0.42em] text-gold-300 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-[1.15rem]">
            {PROFILE.brand}
          </p>
          <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.32em] text-gold-300/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
            {PROFILE.developer.name} — Developer Portfolio
          </p>
        </div>
      </div>

      <div ref={toastRef} className="absolute left-1/2 top-7 hidden -translate-x-1/2 lg:block">
        <div className="glass-panel flex items-center gap-2.5 rounded-full px-5 py-2">
          <span className="text-[10px] text-gold-300">✦</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-cream/85">
            {nearbyDestination
              ? `${nearbyDestination.label} — ${nearbyDestination.area}  •  Press E to view`
              : 'Explore the valley, or press Tab for destinations'}
          </span>
        </div>
      </div>

      <div data-hud className="absolute right-4 top-4 sm:right-8 sm:top-7">
        <CharacterStatus />
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-4 pb-4 sm:px-8 sm:pb-7">
        <div data-hud className="glass-panel hidden rounded-2xl px-4 py-3 lg:block">
          <div className="flex items-center gap-5">
            {HUD_CONTROLS.map((control) => (
              <div key={control.label} className="flex items-center gap-2.5">
                <span className="flex shrink-0 gap-1">
                  {control.keys.map((key) => (
                    <kbd key={key} className="hud-kbd">{key}</kbd>
                  ))}
                </span>
                <span className="whitespace-nowrap text-[11px] font-medium tracking-wide text-cream/70">
                  {control.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div data-hud className="glass-panel pointer-events-auto rounded-2xl px-4 py-3 lg:hidden">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/80">Explore the portfolio world</p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-cream-dim/60">Drag to look · walk near a marker · tap View</p>
          <button type="button" className="btn-ghost mt-3 px-3 py-2 text-[9px]" onClick={openDestinations}>
            Destinations
          </button>
        </div>

        <div data-hud className="glass-panel pointer-events-auto max-w-[21rem] rounded-2xl px-4 py-3 text-right">
          {nearbyDestination ? (
            <>
              <p className="flex items-center justify-end gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold-200">
                <span className="animate-soft-pulse h-1.5 w-1.5 rounded-full bg-gold-300 shadow-[0_0_10px_2px_rgba(243,217,153,0.7)]" />
                Nearby Destination
              </p>
              <p className="font-display mt-1.5 text-[1.05rem] font-semibold tracking-wide text-cream">{nearbyDestination.label}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-cream-dim/65">{nearbyDestination.area}</p>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button type="button" className="btn-ghost px-3 py-2 text-[9px]" onClick={openDestinations}>All destinations</button>
                <button
                  type="button"
                  className="btn-gold px-4 py-2 text-[10px]"
                  onClick={() => {
                    exitGamePointerLock()
                    setActiveDestinationId(nearbyDestination.id)
                    setPhase('interacting')
                  }}
                >
                  View <span className="hidden sm:inline">(E)</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="flex items-center justify-end gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold-200">
                <span className="animate-soft-pulse h-1.5 w-1.5 rounded-full bg-gold-300 shadow-[0_0_10px_2px_rgba(243,217,153,0.7)]" />
                Portfolio World
              </p>
              <p className="font-display mt-1.5 text-[1.05rem] font-semibold tracking-wide text-cream">The Wayfarer’s Rest</p>
              <p className="mt-1 text-[10px] leading-relaxed text-cream-dim/65">
                Visit the marked destinations to explore work, projects, skills, education, and contact.
              </p>
              <button type="button" className="btn-ghost mt-3 px-3 py-2 text-[9px]" onClick={openDestinations}>
                Open destinations (Tab)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
