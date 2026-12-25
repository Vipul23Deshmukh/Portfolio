import { useEffect, useState } from 'react'
import { audioManager, type AudioStatus } from '../audio/AudioManager.ts'

export function AudioControls() {
  const [status, setStatus] = useState<AudioStatus>(() => audioManager.getStatus())

  useEffect(() => {
    return audioManager.subscribe(setStatus)
  }, [])

  return (
    <div
      aria-label="Audio Controls"
      className="pointer-events-auto fixed top-3 right-3 z-20 flex items-center gap-2 rounded-full border border-[#eab664]/30 bg-[#140e24]/80 px-3 py-1.5 text-xs text-[#f6ede3] shadow-[0_8px_30px_rgba(8,4,18,0.6)] backdrop-blur-xl sm:top-4 sm:right-4"
    >
      <button
        type="button"
        onClick={() => void audioManager.togglePlay()}
        className="rounded-full border border-[#eab664]/40 bg-[#eab664]/15 px-2.5 py-1 text-[11px] font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/25"
        title={
          status.missingAssets
            ? 'Add exploration-theme.mp3 and tour-theme.mp3 to public/audio/'
            : 'Toggle background music'
        }
      >
        {status.isPlaying ? 'Pause Music' : 'Play Music'}
      </button>

      <button
        type="button"
        onClick={() => audioManager.setMuted(!status.isMuted)}
        className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-medium text-[#dfd5ea] transition hover:bg-white/15"
      >
        {status.isMuted ? 'Unmute' : 'Mute'}
      </button>

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={status.isMuted ? 0 : status.volume}
        onChange={(e) => audioManager.setVolume(Number(e.target.value))}
        aria-label="Music Volume"
        className="hidden h-1 w-16 cursor-pointer accent-[#eab664] sm:block"
      />

      {status.missingAssets && (
        <span
          className="hidden text-[10px] text-[#c7b8db] md:inline"
          title="Place licensed tracks in public/audio/exploration-theme.mp3 and tour-theme.mp3"
        >
          No audio files
        </span>
      )}
    </div>
  )
}
