import { useState } from 'react'

interface PhotoModeHudProps {
  onExit: () => void
}

export function PhotoModeHud({ onExit }: PhotoModeHudProps) {
  const [hideUi, setHideUi] = useState(false)

  if (hideUi) {
    return (
      <div className="pointer-events-none fixed right-4 bottom-4 z-40">
        <button
          type="button"
          onClick={() => setHideUi(false)}
          className="pointer-events-auto rounded-full border border-white/20 bg-[#140e24]/60 px-3 py-1.5 text-[11px] font-medium text-[#f6ede3] backdrop-blur-md transition hover:bg-[#140e24]/90"
        >
          Show Controls
        </button>
      </div>
    )
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Subtle cinematic letterbox framing lines */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-2xl border border-[#eab664]/45 bg-[#140e24]/82 px-4 py-2.5 text-[#f6ede3] shadow-lg backdrop-blur-md">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7ef2e6] uppercase">
            Photo Mode · Free Camera
          </p>
          <p className="mt-0.5 text-xs text-[#dfd5ea]">
            Frame any vista across the island, then hide controls for a clean shot.
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHideUi(true)}
            className="rounded-xl border border-[#1eaab5]/50 bg-[#140e24]/85 px-3.5 py-2 text-xs font-semibold text-[#98f7ef] shadow-lg backdrop-blur-md transition hover:bg-[#1eaab5]/25"
          >
            Hide UI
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

      <div className="flex justify-center">
        <div className="rounded-full border border-white/15 bg-[#140e24]/80 px-4 py-1.5 text-center text-[11px] text-[#e5dcf0] backdrop-blur-md">
          WASD Fly · Space/E Up · Q/C Down · Shift Fast · Mouse Look · Wheel FOV · Esc Exit
        </div>
      </div>
    </div>
  )
}
