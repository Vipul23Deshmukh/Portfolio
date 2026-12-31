import type { ArenaHudState } from './arenaTypes.ts'

interface ArenaHudProps {
  hud: ArenaHudState
  onRestart: () => void
  onExit: () => void
}

export function ArenaHud({ hud, onRestart, onExit }: ArenaHudProps) {
  const playerPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100))
  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Health Bars & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex w-full max-w-xl flex-col gap-2.5 rounded-2xl border border-[#eab664]/45 bg-[#140e24]/88 p-3.5 text-[#f6ede3] shadow-xl backdrop-blur-md sm:p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Player Health */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#98f7ef]">Traveler</span>
                <span className="text-[#dfd5ea]">
                  {Math.ceil(hud.playerHp)} / {hud.playerMaxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1eaab5] to-[#7ef2e6] transition-all duration-150"
                  style={{ width: `${playerPct}%` }}
                />
              </div>
            </div>

            {/* Opponent Health */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#f2a7bb]">{hud.bossName}</span>
                <span className="text-[#dfd5ea]">
                  {Math.ceil(hud.bossHp)} / {hud.bossMaxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#c92e42] to-[#eab664] transition-all duration-150"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span
              className={`font-medium ${
                hud.isBossTelegraphing
                  ? 'font-bold text-[#ff8a96]'
                  : hud.isPlayerBlocking
                    ? 'text-[#7ef2e6]'
                    : 'text-[#ffe4ad]'
              }`}
            >
              {hud.statusText}
            </span>
            <span className="text-[#cfc3dc]">Time: {Math.floor(hud.elapsedSeconds)}s</span>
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

      {/* Victory / Defeat Overlay */}
      {(hud.phase === 'victory' || hud.phase === 'defeat') && (
        <div className="pointer-events-auto mx-auto my-auto w-full max-w-sm rounded-3xl border border-[#eab664]/55 bg-gradient-to-b from-[#1f122a]/96 to-[#130c1f]/96 p-6 text-center text-[#f6ede3] shadow-[0_24px_70px_rgba(6,3,16,0.9)] backdrop-blur-xl">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#7ef2e6] uppercase">
            {hud.phase === 'victory' ? 'Arena Victory' : 'Duel Ended'}
          </p>
          <h3 className="mt-1 text-xl font-bold text-[#fff3da]">
            {hud.phase === 'victory' ? 'Champion of the Stone Ring' : 'Regroup and Strike Again'}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#dfd5ea]">
            {hud.phase === 'victory'
              ? 'The Crimson Ronin bows in respect as the gathered warriors cheer your victory!'
              : 'Watch the Ronin’s glowing wind-up—block or dodge, then counter-attack.'}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div>
              <p className="text-[10px] text-[#cfc3dc] uppercase">Duel Time</p>
              <p className="mt-0.5 text-base font-bold text-[#eab664]">
                {Math.floor(hud.elapsedSeconds)}s
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#cfc3dc] uppercase">Remaining HP</p>
              <p className="mt-0.5 text-base font-bold text-[#98f7ef]">
                {Math.ceil(hud.playerHp)}
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="rounded-xl border border-[#eab664]/65 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-4 py-2 text-xs font-bold text-[#140e24] transition hover:brightness-110"
            >
              {hud.phase === 'victory' ? 'Duel Again' : 'Try Again'}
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
        <div className="rounded-full border border-white/15 bg-[#140e24]/80 px-4 py-1.5 text-center text-[11px] text-[#e5dcf0] backdrop-blur-md">
          WASD Move · Left Click / J Slash · Right Click / K Block · Space Dodge · Esc Exit
        </div>
      </div>
    </div>
  )
}
