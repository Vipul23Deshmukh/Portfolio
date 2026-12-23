import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { PROFILE } from '@/data/profile'
import { WORLD } from '@/data/world'
import { requestGamePointerLock } from '@/store/cameraRuntime'
import { useGameStore } from '@/store/useGameStore'
import { BrandMark } from '@/components/ui/BrandMark'

const HIGHLIGHT_TITLES = [
  'A Camera That Never Clips',
  'Grounded, Physical Movement',
  'A Valley Born of Code',
  'The Wayfarer\u2019s Rest',
] as const

const HIGHLIGHT_TAGS = ['Camera', 'Physics', 'World', 'Landmark'] as const

const CHIPS = ['Third-person exploration', 'Physics-driven movement', 'Procedural world', 'Original landmark'] as const

/**
 * Temporary Phase 01 exit interface. Reached from the pause menu or the title
 * screen; presents the build's scope, the developer, and the road ahead before
 * returning to the valley. Kept as a scrollable overlay above the live scene.
 */
export function OverviewPage() {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-ov]',
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out', stagger: 0.07, delay: 0.05 },
      )
      gsap.fromTo(
        '[data-ov-card]',
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, ease: 'power2.out', stagger: 0.07, delay: 0.3 },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  const returnToValley = () => {
    useGameStore.getState().setPhase('playing')
    requestGamePointerLock()
  }

  const backToTitle = () => {
    useGameStore.getState().setPhase('ready')
  }

  return (
    <div
      ref={rootRef}
      className="overview-scroll fixed inset-0 z-40 overflow-y-auto overflow-x-hidden bg-ink-950"
      role="dialog"
      aria-modal="true"
      aria-label="Phase 01 overview"
    >
      {/* Layered backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(130%_90%_at_12%_-5%,#154458_0%,#0a2433_38%,#051520_68%,#030c13_100%)]" />
      <div className="pointer-events-none fixed -left-40 top-1/3 h-[520px] w-[520px] rounded-full bg-jade-500/10 blur-[130px]" />
      <div className="pointer-events-none fixed -right-40 top-10 h-[460px] w-[460px] rounded-full bg-gold-400/10 blur-[130px]" />
      <div className="film-grain pointer-events-none fixed inset-0" />

      <div className="relative mx-auto w-full max-w-5xl px-5 pb-16 pt-6 sm:px-8 sm:pt-8">
        {/* ---------------- Top bar ---------------- */}
        <header data-ov className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <div>
              <p className="font-display text-sm font-bold uppercase leading-none tracking-[0.4em] text-gold-300">
                {PROFILE.brand}
              </p>
              <p className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.3em] text-cream-dim/55">
                Phase {PROFILE.phase.number} · Overview
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" className="btn-ghost hidden px-5 py-2.5 text-[10px] sm:inline-flex" onClick={backToTitle}>
              Title Screen
            </button>
            <button type="button" className="btn-gold px-5 py-2.5 text-[10px]" onClick={returnToValley}>
              Return to Valley
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </header>

        {/* ---------------- Hero ---------------- */}
        <section className="pb-4 pt-14 text-center sm:pt-20">
          <div data-ov className="rune-line mx-auto w-64 text-[10px] font-semibold uppercase tracking-[0.38em] sm:w-80">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-gold-400">✦</span>
              Phase {PROFILE.phase.number} · {PROFILE.phase.title}
              <span className="text-gold-400">✦</span>
            </span>
          </div>

          <h1
            data-ov
            className="text-gradient-gold font-display mt-6 text-5xl font-bold leading-[0.95] tracking-[0.01em] drop-shadow-[0_10px_34px_rgba(0,0,0,0.55)] sm:text-6xl md:text-7xl"
          >
            {WORLD.name}
          </h1>

          <p
            data-ov
            className="mx-auto mt-6 max-w-2xl text-[0.98rem] leading-relaxed text-cream/75 sm:text-lg"
          >
            {PROFILE.overviewIntro}
          </p>

          <div data-ov className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            {CHIPS.map((chip) => (
              <span
                key={chip}
                className="glass-panel rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/75"
              >
                {chip}
              </span>
            ))}
          </div>
        </section>

        {/* ---------------- Highlights ---------------- */}
        <section className="pt-12">
          <div data-ov className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-jade-300/80">
                Inside this slice
              </p>
              <h2 className="font-display mt-2 text-2xl font-semibold tracking-[0.06em] text-cream sm:text-3xl">
                Crafted for this world
              </h2>
            </div>
            <span className="hidden font-display text-5xl font-bold text-gold-400/15 sm:block">01</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {PROFILE.highlights.map((highlight, index) => (
              <article
                key={highlight}
                data-ov-card
                className="glass-panel group relative overflow-hidden rounded-2xl p-6 transition-colors duration-300 hover:border-gold-400/45"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-jade-400/10 blur-2xl transition-opacity duration-300 group-hover:opacity-100 sm:opacity-60" />
                <div className="flex items-center justify-between">
                  <span className="font-display text-3xl font-bold leading-none text-gold-400/35">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="rounded-full border border-jade-400/25 bg-jade-500/10 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-jade-200/90">
                    {HIGHLIGHT_TAGS[index]}
                  </span>
                </div>
                <h3 className="font-display mt-5 text-xl font-semibold tracking-[0.04em] text-cream">
                  {HIGHLIGHT_TITLES[index]}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-cream/65">{highlight}</p>
              </article>
            ))}
          </div>
        </section>

        <div data-ov className="rune-line my-12 text-xs">
          <span className="text-gold-400/80">✦</span>
        </div>

        {/* ---------------- Roadmap ---------------- */}
        <section>
          <div data-ov className="mb-6 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-jade-300/80">
              The road ahead
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[0.06em] text-cream sm:text-3xl">
              Built world by world
            </h2>
          </div>

          <ol className="grid gap-4 md:grid-cols-2">
            {/* Current phase */}
            <li
              data-ov-card
              className="relative overflow-hidden rounded-2xl border border-jade-400/40 bg-gradient-to-br from-jade-500/15 via-ink-850/80 to-ink-900/80 p-6 shadow-[0_18px_50px_-22px_rgba(70,185,162,0.55)] md:col-span-2"
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-jade-400/15 blur-3xl" />
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display rounded-full border border-jade-300/50 bg-jade-500/20 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-jade-200">
                  Phase {PROFILE.phase.number}
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-jade-300">
                  <span className="animate-soft-pulse inline-block h-1.5 w-1.5 rounded-full bg-jade-300" />
                  Live now
                </span>
              </div>
              <h3 className="font-display mt-4 text-2xl font-semibold tracking-[0.05em] text-cream">
                {PROFILE.phase.title}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream/70">
                Dawnvale Hollow: a playable open-world slice with a third-person camera, physical
                traversal, a procedural river valley and its first landmark — built as the
                foundation for everything that follows.
              </p>
            </li>

            {PROFILE.roadmap.map((item) => (
              <li
                key={item.phase}
                data-ov-card
                className="glass-panel rounded-2xl p-6 transition-colors duration-300 hover:border-gold-400/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display rounded-full border border-gold-400/30 bg-gold-400/10 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-gold-300">
                    Phase {item.phase}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-400/60" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold tracking-[0.05em] text-cream/95">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-cream/60">{item.note}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------------- Closing card ---------------- */}
        <section
          data-ov-card
          className="glass-panel-deep relative mt-12 overflow-hidden rounded-[28px] px-6 py-10 text-center sm:px-10"
        >
          <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[28rem] -translate-x-1/2 rounded-full bg-gold-400/10 blur-3xl" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-gold-300/85">
            The valley is better walked than read
          </p>
          <h2 className="text-gradient-gold font-display mt-3 text-3xl font-bold tracking-[0.03em] sm:text-4xl">
            Step back into {WORLD.name}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-cream/65">
            Follow the lantern-lit path from the spawn meadow down to the Wayfarer&rsquo;s Rest, or
            wander north to the waterfall pool at the edge of the valley.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button type="button" className="btn-gold w-full sm:w-auto" onClick={returnToValley}>
              Return to the Valley
            </button>
            <button type="button" className="btn-ghost w-full sm:w-auto" onClick={backToTitle}>
              Title Screen
            </button>
          </div>
          <p className="mt-7 text-[10px] uppercase tracking-[0.24em] text-cream-dim/40">
            Temporary Phase {PROFILE.phase.number} overview · Full exit interface arrives with later phases
          </p>
        </section>

        <footer data-ov className="mt-10 flex flex-col items-center gap-1.5 text-center">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.36em] text-gold-300/70">
            {PROFILE.brand}
          </p>
          <p className="text-[10px] uppercase tracking-[0.26em] text-cream-dim/40">
            {PROFILE.developer.name} · {PROFILE.developer.title} · {PROFILE.developer.location}
          </p>
        </footer>
      </div>
    </div>
  )
}
