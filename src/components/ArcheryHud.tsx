import type { ArcheryHudState } from './archeryTypes.ts'

interface ArcheryHudProps {
  hud: ArcheryHudState
  onRestart: () => void
  onExit: () => void
}

export function ArcheryHud({ hud, onRestart, onExit }: ArcheryHudProps) {
  const accuracy = hud.shots > 0 ? Math.round((hud.hits / hud.shots) * 100) : 0

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Stage Info, Score & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto max-w-md rounded-2xl border border-[#eab664]/45 bg-[#140e24]/88 px-4 py-3 text-[#f6ede3] shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7ef2e6] uppercase">
            Seaside Archery Challenge
          </p>
          <h2 className="mt-0.5 text-sm font-bold text-[#ffe4ad] sm:text-base">
            {hud.stageTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#dfd5ea]">{hud.stageInstruction}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#cfc3dc]">
            <span>
              Stage Hits:{' '}
              <strong className="text-white">
                {hud.stageHits}/{hud.stageTargetHits}
              </strong>
            </span>
            <span>
              Score: <strong className="text-[#eab664]">{hud.score}</strong>
            </span>
            <span>
              Accuracy: <strong className="text-[#98f7ef]">{accuracy}%</strong>
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="rounded-xl border border-[#1eaab5]/50 bg-[#140e24]/85 px-3.5 py-2 text-xs font-semibold text-[#98f7ef] shadow-lg backdrop-blur-md transition hover:bg-[#1eaab5]/25"
          >
            Restart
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

      {/* Center Aiming Reticle */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative flex h-8 w-8 items-center justify-center">
            <span className="h-5 w-5 rounded-full border border-[#ffe4ad]/80 shadow-[0_0_8px_rgba(234,182,100,0.65)]" />
            <span className="absolute h-1.5 w-1.5 rounded-full bg-[#eab664]" />
          </div>
          {hud.lastHitLabel && hud.lastHitPoints !== null && (
            <p className="mt-2 whitespace-nowrap text-center text-xs font-bold text-[#ffe4ad] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {hud.lastHitLabel} +{hud.lastHitPoints}
            </p>
          )}
        </div>
      )}

      {/* Completion Summary Card */}
      {hud.phase === 'completed' && (
        <div className="pointer-events-auto mx-auto my-auto w-full max-w-sm rounded-3xl border border-[#eab664]/55 bg-gradient-to-b from-[#1f122a]/96 to-[#130c1f]/96 p-6 text-center text-[#f6ede3] shadow-[0_24px_70px_rgba(6,3,16,0.9)] backdrop-blur-xl">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#7ef2e6] uppercase">
            Challenge Complete
          </p>
          <h3 className="mt-1 text-xl font-bold text-[#fff3da]">Master of the Coastal Bow</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#dfd5ea]">
            You cleared all four archery stages beside the sea.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div>
              <p className="text-[10px] text-[#cfc3dc] uppercase">Score</p>
              <p className="mt-0.5 text-base font-bold text-[#eab664]">{hud.score}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#cfc3dc] uppercase">Hits</p>
              <p className="mt-0.5 text-base font-bold text-white">
                {hud.hits}/{hud.shots}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#cfc3dc] uppercase">Accuracy</p>
              <p className="mt-0.5 text-base font-bold text-[#98f7ef]">{accuracy}%</p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="rounded-xl border border-[#eab664]/65 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-4 py-2 text-xs font-bold text-[#140e24] transition hover:brightness-110"
            >
              Play Again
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

      {/* Bottom Controls Hint */}
      <div className="flex justify-center">
        <div className="rounded-full border border-white/15 bg-[#140e24]/80 px-4 py-1.5 text-[11px] text-[#e5dcf0] backdrop-blur-md">
          Move Mouse to Aim · Click or Space to Shoot · Esc to Exit
        </div>
      </div>
    </div>
  )
}
