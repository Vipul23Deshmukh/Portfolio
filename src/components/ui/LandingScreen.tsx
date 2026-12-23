import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { PROFILE } from '@/data/profile'
import { type PortfolioDestinationId } from '@/data/destinations'
import { getPortfolioEntry } from '@/data/portfolio'
import { exitGamePointerLock, requestGamePointerLock } from '@/store/cameraRuntime'
import { useGameStore } from '@/store/useGameStore'
import { BrandMark } from '@/components/ui/BrandMark'

/**
 * Recruiter-facing landing screen. It is the first screen shown after loading
 * (the `ready` phase) and sits above the live 3D valley.
 *
 * Every portfolio section opens directly from here — no exploration of the 3D
 * world is required. External resume / contact actions render only when the
 * portfolio data contains verified files or links (none are bundled yet).
 */
interface SectionLink {
  label: string
  destination: PortfolioDestinationId
}

const SECTION_LINKS: ReadonlyArray<SectionLink> = [
  { label: 'About', destination: 'opportunity-tower' },
  { label: 'Experience', destination: 'engineering-city' },
  { label: 'Projects', destination: 'project-hub' },
  { label: 'Skills', destination: 'developer-workshop' },
  { label: 'Education', destination: 'learning-island' },
  { label: 'Contact', destination: 'opportunity-tower' },
] as const

export function LandingScreen() {
  const rootRef = useRef<HTMLDivElement>(null)
  const setPhase = useGameStore((state) => state.setPhase)
  const setActiveDestinationId = useGameStore((state) => state.setActiveDestinationId)
  const setQuickNavOpen = useGameStore((state) => state.setQuickNavOpen)

  const contactActions = getPortfolioEntry('opportunity-tower').actions ?? []

  const enterWorld = () => {
    setPhase('playing')
    requestGamePointerLock()
  }

  const openSection = (destinationId: PortfolioDestinationId) => {
    exitGamePointerLock()
    setActiveDestinationId(destinationId)
    setQuickNavOpen(true)
    setPhase('interacting')
  }

  const openOverview = () => {
    setPhase('overview')
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-landing]',
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out', stagger: 0.11, delay: 0.08 },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-30 overflow-hidden px-4 sm:px-6 text-center"
    >
      {/* Atmosphere over the live valley */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_90%_at_50%_46%,rgba(4,16,24,0.35)_0%,rgba(4,16,24,0.65)_55%,rgba(3,10,16,0.92)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-ink-950/85 via-ink-950/30 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent" />
      <div className="film-grain pointer-events-none absolute inset-0" />

      {/* Top-left brand lockup */}
      <div className="absolute left-5 top-5 flex items-center gap-2.5 sm:left-8 sm:top-8">
        <BrandMark className="h-7 w-7 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
        <div className="text-left">
          <p className="font-display text-sm font-bold uppercase leading-none tracking-[0.42em] text-gold-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            {PROFILE.brand}
          </p>
          <p className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.32em] text-cream-dim/55">
            Developer Portfolio · Recruiter Experience
          </p>
        </div>
      </div>

      {/* Hero card */}
      <main className="relative z-10 flex max-w-4xl flex-col items-center justify-center gap-5 px-6 py-14 sm:py-20 lg:gap-7">
        <div
          data-landing
          className="rune-line w-64 text-[10px] font-semibold uppercase tracking-[0.38em] sm:w-80"
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-gold-400">✦</span>
            {PROFILE.developer.name}
            <span className="text-gold-400">✦</span>
          </span>
        </div>

        <h1
          data-landing
          className="text-gradient-gold font-display mt-4 text-[2.6rem] font-bold leading-[0.95] tracking-[0.01em] drop-shadow-[0_10px_36px_rgba(0,0,0,0.65)] sm:text-4xl md:text-5xl"
        >
          {PROFILE.developer.name}
        </h1>

        <p data-landing className="mt-2 text-xl font-semibold tracking-wide text-gold-300 sm:text-2xl">
          {PROFILE.developer.title}
        </p>

        <div data-landing className="flex items-center justify-center gap-2.5">
          <span className="glass-panel rounded-full border border-gold-300/20 bg-gold-300/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-300">
            {PROFILE.developer.location}
          </span>
        </div>

        <p
          data-landing
          className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-cream/75 sm:text-base lg:max-w-xl"
        >
          {PROFILE.developer.title} based in {PROFILE.developer.location}. {PROFILE.highlights[0]}.{' '}
          VIPULVERSE is an interactive 3D portfolio world — explore the valley, visit each
          destination, and review experience, projects, skills, education, and contact
          information without playing through the world.
        </p>

        {/* Section navigation: every section opens directly */}
        <nav data-landing aria-label="Portfolio sections" className="mt-6 flex flex-wrap justify-center gap-2 sm:gap-3">
          {SECTION_LINKS.map((section) => (
            <button
              key={section.label}
              type="button"
              aria-label={`Open ${section.label} section`}
              onClick={() => openSection(section.destination)}
              className="btn-ghost px-5 py-2.5 text-[10px] sm:text-sm"
            >
              {section.label}
            </button>
          ))}
        </nav>

        {/* Prominent actions — rendered only when verified files/links exist */}
        <div data-landing className="mt-5 flex flex-wrap justify-center gap-3 sm:gap-4">
          {contactActions.map((action) => (
            <a
              key={action.label}
              href={action.href}
              download={action.kind === 'download' ? '' : undefined}
              target={action.external ? '_blank' : undefined}
              rel={action.external ? 'noreferrer noopener' : undefined}
              className={
                action.kind === 'download'
                  ? 'btn-gold px-5 py-3 text-[10px] sm:text-sm'
                  : 'btn-ghost px-5 py-3 text-[10px] sm:text-sm'
              }
            >
              {action.label}
            </a>
          ))}
          <button type="button" className="btn-gold px-6 py-3.5 text-[10px] sm:text-sm" onClick={enterWorld}>
            Enter the 3D World
          </button>
        </div>

        {contactActions.length === 0 && (
          <p data-landing className="mt-4 text-[10px] leading-relaxed text-cream-dim/50">
            Résumé download and contact links appear here once a verified resume file and
            verified contact links are added to the project.
          </p>
        )}

        <button
          data-landing
          type="button"
          className="mt-8 btn-ghost px-6 py-2.5 text-[10px]"
          onClick={openOverview}
        >
          Phase 01 Overview
        </button>
      </main>

      <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-3 px-4 text-[10px] uppercase tracking-[0.28em] text-cream-dim/45">
        <span className="hidden sm:inline">{PROFILE.developer.name}</span>
        <span className="hidden h-1 w-1 rounded-full bg-gold-400/50 sm:inline-block" />
        <span className="hidden sm:inline">{PROFILE.developer.title}</span>
        <span className="hidden h-1 w-1 rounded-full bg-gold-400/50 sm:inline-block" />
        <span>{PROFILE.developer.location}</span>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">Mouse &amp; keyboard · Click to enter · Esc pauses</span>
      </div>
    </div>
  )
}
