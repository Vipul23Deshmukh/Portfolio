import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { PORTFOLIO_DESTINATIONS, type PortfolioDestinationId } from '@/data/destinations'
import { getPortfolioEntry } from '@/data/portfolio'
import { PROFILE } from '@/data/profile'
import { exitGamePointerLock } from '@/store/cameraRuntime'
import { requestPlayerTeleport } from '@/store/playerRuntime'
import { useGameStore } from '@/store/useGameStore'
import { heightAt } from '@/three/environment/terrainMath'

function DestinationNav({
  activeId,
  onSelect,
}: {
  activeId: PortfolioDestinationId
  onSelect: (id: PortfolioDestinationId) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {PORTFOLIO_DESTINATIONS.map((d) => {
        const active = d.id === activeId
        return (
          <button
            key={d.id}
            type="button"
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(d.id)}
            className={[
              'rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition',
              active
                ? 'border-gold-300/70 bg-gold-300/12 text-gold-100'
                : 'border-cream/15 bg-ink-900/30 text-cream/70 hover:border-gold-300/35 hover:text-cream',
            ].join(' ')}
          >
            {d.label}
          </button>
        )
      })}
    </div>
  )
}

function Tag({ label, accent }: { label: string; accent: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-cream/85"
      style={{ borderColor: `${accent}55`, backgroundColor: `${accent}14` }}
    >
      {label}
    </span>
  )
}

export function PortfolioPanel() {
  const activeDestinationId = useGameStore((s) => s.activeDestinationId)
  const setActiveDestinationId = useGameStore((s) => s.setActiveDestinationId)
  const [selectedId, setSelectedId] = useState<PortfolioDestinationId | null>(activeDestinationId)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (activeDestinationId) setSelectedId(activeDestinationId)
  }, [activeDestinationId])

  const destination = useMemo(
    () => PORTFOLIO_DESTINATIONS.find((d) => d.id === (selectedId ?? activeDestinationId)) ?? null,
    [selectedId, activeDestinationId],
  )
  const entry = useMemo(() => (destination ? getPortfolioEntry(destination.id) : null), [destination])

  useEffect(() => {
    const root = rootRef.current
    if (!root || !destination) return
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-panel]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out', stagger: 0.04 })
    }, root)
    return () => ctx.revert()
  }, [destination?.id])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' && e.code !== 'KeyE') return
      const store = useGameStore.getState()
      if (store.phase !== 'interacting') return
      e.preventDefault()
      close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!destination || !entry) return null

  const close = () => {
    exitGamePointerLock()
    const store = useGameStore.getState()
    store.setActiveDestinationId(null)
    store.setQuickNavOpen(false)
    store.setPhase('playing')
  }

  return (
    <div ref={rootRef} className="fixed inset-0 z-40 flex items-center justify-center px-4 py-6 sm:px-8">
      <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={destination.label}
        className="glass-panel-deep relative z-10 flex max-h-[min(86vh,860px)] w-full max-w-5xl flex-col overflow-hidden rounded-[28px]"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-gold-300/10 to-transparent" />
        <div className="flex items-start justify-between gap-4 border-b border-gold-300/15 px-5 py-5 sm:px-7">
          <div data-panel className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-jade-300/85">{entry.subtitle}</p>
            <h2 className="text-gradient-gold font-display mt-2 text-3xl font-bold tracking-[0.01em] sm:text-4xl">
              {entry.headline}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream/72">{entry.summary}</p>
          </div>
          <button type="button" className="btn-ghost shrink-0 px-4 py-2 text-[10px]" onClick={close}>
            Close
          </button>
        </div>

        <div className="overview-scroll grid gap-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            <div data-panel>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold-300/80">Quick navigation</p>
              <DestinationNav
                activeId={destination.id}
                onSelect={(id) => {
                  setSelectedId(id)
                  setActiveDestinationId(id)
                }}
              />
              <p className="mt-2 text-[11px] text-cream-dim/55">Select a destination to view details. Use “Travel here” to move your avatar.</p>
            </div>

            {entry.sections
              .filter(
                (section) =>
                  !(destination.id === 'opportunity-tower' && section.title === 'Profile'),
              )
              .map((section) => (
                <section data-panel key={section.title} className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">{section.title}</p>
                  <ul className="mt-3 space-y-2.5">
                    {section.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-cream/82">
                        <span className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: destination.accent }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

            {entry.projects && entry.projects.length > 0 && (
              <section data-panel className="space-y-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">Projects</p>
                {entry.projects.map((project) => (
                  <article key={project.name} className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-semibold tracking-[0.02em] text-cream">{project.name}</h3>
                      <span className="h-2 w-2 shrink-0 rounded-full mt-2" style={{ backgroundColor: destination.accent, boxShadow: `0 0 12px ${destination.accent}` }} />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-cream/72">{project.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {project.tags.map((tag) => (
                        <Tag key={tag} label={tag} accent={destination.accent} />
                      ))}
                    </div>
                  </article>
                ))}
              </section>
            )}

            {entry.skillGroups && entry.skillGroups.length > 0 && (
              <section data-panel className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">Technical Skills</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {entry.skillGroups.map((group) => (
                    <div key={group.title}>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/70">{group.title}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <Tag key={item} label={item} accent={destination.accent} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="space-y-5">
            {destination.id === 'opportunity-tower' && (
              <div data-panel className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">
                  Professional Profile
                </p>
                <div className="mt-3 space-y-1">
                  <p className="text-sm font-semibold text-cream">{PROFILE.developer.name}</p>
                  <p className="text-[11px] font-medium text-jade-300/80">
                    {PROFILE.developer.title}
                  </p>
                  <p className="text-[11px] text-cream-dim/60">{PROFILE.developer.location}</p>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-cream/72">{PROFILE.tagline}</p>
              </div>
            )}
            <div data-panel className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">In this world</p>
              <p className="mt-3 text-sm leading-relaxed text-cream/72">
                This destination represents <span className="text-cream">{entry.subtitle}</span> in the VIPULVERSE portfolio world.
                Details shown here are limited to verified information.
              </p>
              <div className="mt-4 flex items-center gap-2 text-[11px] text-cream-dim/65">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: destination.accent, boxShadow: `0 0 12px ${destination.accent}` }} />
                <span>{destination.label}</span>
              </div>
            </div>

            {entry.actions && entry.actions.length > 0 && (
              <div data-panel className="glass-panel rounded-2xl px-4 py-4 sm:px-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/85">Links & Actions</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {entry.actions.map((action) => (
                    <a
                      key={action.label}
                      href={action.href}
                      download={action.kind === 'download' ? '' : undefined}
                      target={action.external ? '_blank' : undefined}
                      rel={action.external ? 'noreferrer noopener' : undefined}
                      className={action.kind === 'download' ? 'btn-gold px-5 py-3 text-[10px]' : 'btn-ghost px-5 py-3 text-[10px]'}
                    >
                      {action.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {entry.note && (
              <p data-panel className="text-[11px] leading-relaxed text-cream-dim/55 px-1">
                {entry.note}
              </p>
            )}

            <div data-panel className="rounded-2xl border border-cream/10 bg-ink-900/20 px-4 py-4 sm:px-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-cream-dim/70">Controls</p>
              <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-cream/70">
                <span className="inline-flex items-center gap-2"><kbd className="hud-kbd">Esc</kbd> Close</span>
                <span className="inline-flex items-center gap-2"><kbd className="hud-kbd">E</kbd> Close</span>
                <span className="inline-flex items-center gap-2"><kbd className="hud-kbd">Tab</kbd> Destinations</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gold-300/15 px-5 py-4 sm:px-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cream-dim/45">VIPULVERSE portfolio destination</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-ghost px-4 py-2 text-[10px]"
              onClick={() => {
                const store = useGameStore.getState()
                const target = PORTFOLIO_DESTINATIONS.find((d) => d.id === destination.id)
                if (!target) return
                const y = heightAt(target.x, target.z) + 2.2
                requestPlayerTeleport(target.x + 1.2, y, target.z + 2.2)
                store.setActiveDestinationId(null)
                store.setQuickNavOpen(false)
                store.setPhase('playing')
              }}
            >
              Travel here
            </button>
            <button type="button" className="btn-gold px-5 py-2.5 text-[10px]" onClick={close}>
              Back to world
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
