import type { SunsetHudState } from './sunsetTypes.ts'

interface SummitSunsetHudProps {
  hud: SunsetHudState
  onSkipToFireworks: () => void
  onReplay: () => void
  onExit: () => void
}

export function SummitSunsetHud({
  hud,
  onSkipToFireworks,
  onReplay,
  onExit,
}: SummitSunsetHudProps) {
  const pct = Math.round(Math.max(0, Math.min(1, hud.progress)) * 100)

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto max-w-md rounded-2xl border border-[#eab664]/45 bg-[#140e24]/82 px-4 py-3 text-[#f6ede3] shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#f2a7bb] uppercase">
            Summit Overlook · Sunset &amp; Fireworks
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#ffe4ad] sm:text-sm">
            {hud.caption}
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#eab664] via-[#f2a7bb] to-[#7ef2e6] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {hud.phase === 'sunset' && (
            <button
              type="button"
              onClick={onSkipToFireworks}
              className="rounded-xl border border-[#1eaab5]/50 bg-[#140e24]/85 px-3.5 py-2 text-xs font-semibold text-[#98f7ef] shadow-lg backdrop-blur-md transition hover:bg-[#1eaab5]/25"
            >
              Skip to Fireworks
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            className="rounded-xl border border-white/15 bg-[#140e24]/85 px-3.5 py-2 text-xs font-semibold text-[#dfd5ea] shadow-lg backdrop-blur-md transition hover:bg-white/15"
          >
            Replay
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-xl border border-white/20 bg-[#140e24]/85 px-3.5 py-2 text-xs font-semibold text-[#f6ede3] shadow-lg backdrop-blur-md transition hover:border-[#eab664]/60 hover:bg-white/15"
          >
            Exit (Esc)
          </button>
        </div>
      </div>

      {/* Finale Card */}
      {hud.phase === 'finale' && (
        <div className="pointer-events-auto mx-auto mb-10 w-full max-w-sm rounded-3xl border border-[#eab664]/55 bg-[#140e24]/90 p-5 text-center text-[#f6ede3] shadow-[0_24px_70px_rgba(6,3,16,0.9)] backdrop-blur-xl">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#7ef2e6] uppercase">
            Starlit Finale
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#fff3da]">
            Twilight Over the Northern Sea
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#dfd5ea]">
            The horizon settles into calm starlight. Replay the sunset or return to explore the island.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="rounded-xl border border-[#eab664]/65 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-4 py-2 text-xs font-bold text-[#140e24] transition hover:brightness-110"
            >
              Watch Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#dfd5ea] transition hover:bg-white/15"
            >
              Return to Island
            </button>
          </div>
        </div>
      )}

      {/* Bottom Hint */}
      <div className="flex justify-center">
        <div className="rounded-full border border-white/15 bg-[#140e24]/80 px-4 py-1.5 text-[11px] text-[#e5dcf0] backdrop-blur-md">
          Enjoy the view from the Summit Overlook · Press Esc anytime to return
        </div>
      </div>
    </div>
  )
}
