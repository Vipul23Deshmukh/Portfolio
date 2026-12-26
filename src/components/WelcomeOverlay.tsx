import type { OpeningPhase } from '../scene/PlayerController.tsx'

interface WelcomeOverlayProps {
  phase: OpeningPhase
  onExploreIsland: () => void
  onRecruiterQuickView: () => void
  onSkipIntro: () => void
}

export function WelcomeOverlay({
  phase,
  onExploreIsland,
  onRecruiterQuickView,
  onSkipIntro,
}: WelcomeOverlayProps) {
  if (phase === 'done') return null

  return (
    <>
      {/* Subtle cinematic letterbox framing while keeping the real-time 3D world visible */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[#0b0716]/75 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-[#0b0716]/85 to-transparent" />

      {phase === 'flying' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex items-center justify-between px-6 sm:px-10">
          <div className="rounded-full border border-[#eab664]/30 bg-[#140e24]/60 px-4 py-1.5 backdrop-blur-md">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#f5cf86] uppercase">
              Approaching Vipulverse · Live 3D World
            </p>
          </div>
          <button
            type="button"
            onClick={onSkipIntro}
            className="pointer-events-auto rounded-full border border-white/20 bg-[#140e24]/75 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#f6ede3] backdrop-blur-md transition hover:border-[#eab664]/60 hover:bg-[#23183d]"
          >
            Skip Intro
          </button>
        </div>
      )}

      {phase === 'welcome' && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4 sm:px-6">
          <div className="pointer-events-auto w-full max-w-2xl rounded-3xl border border-[#eab664]/40 bg-[#140e24]/68 px-6 py-8 text-center text-[#f6ede3] shadow-[0_24px_80px_rgba(8,4,18,0.72)] backdrop-blur-xl sm:px-10 sm:py-10">
            <p className="text-[11px] font-semibold tracking-[0.28em] text-[#eab664] uppercase">
              Vipul Deshmukh · Java Backend &amp; Full Stack Developer
            </p>

            <h1 className="mt-3 bg-gradient-to-r from-[#fff6e5] via-[#ffe0a3] to-[#f7b2c4] bg-clip-text text-3xl font-bold tracking-[0.06em] text-transparent drop-shadow sm:text-5xl">
              WELCOME TO VIPULVERSE
            </h1>

            <p className="mt-2.5 text-base font-medium tracking-wide text-[#f5cf86] sm:text-xl">
              A Journey Through My Developer World
            </p>

            <div className="mx-auto mt-5 h-px w-44 bg-gradient-to-r from-transparent via-[#eab664]/75 to-transparent" />

            <p className="mx-auto mt-4 max-w-xl text-xs leading-relaxed text-[#e2d8ee] sm:text-sm">
              Explore five sacred landmarks across this living Japanese fantasy island to discover
              my engineering experience, technical skills, and projects—or jump straight to a
              recruiter summary.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onExploreIsland}
                className="w-full rounded-xl border border-[#eab664]/70 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-6 py-3 text-sm font-bold tracking-wide text-[#140e24] shadow-[0_8px_24px_rgba(234,182,100,0.3)] transition hover:brightness-110 sm:w-auto"
              >
                Explore Island
              </button>

              <button
                type="button"
                onClick={onRecruiterQuickView}
                className="w-full rounded-xl border border-[#1eaab5]/55 bg-[#1eaab5]/20 px-6 py-3 text-sm font-semibold tracking-wide text-[#a6faf2] transition hover:bg-[#1eaab5]/30 sm:w-auto"
              >
                Recruiter Quick View
              </button>

              <button
                type="button"
                onClick={onSkipIntro}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-[#dfd5ea] transition hover:border-white/30 hover:bg-white/10 sm:w-auto"
              >
                Skip Intro
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
