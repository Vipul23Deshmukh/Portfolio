import { WEATHER_LABELS, type WeatherKind } from '../config/weatherConfig.ts'

interface WorldClockHudProps {
  timeText: string
  periodLabel: string
  isPaused: boolean
  onTogglePause: () => void
  weatherKind: WeatherKind
  onCycleWeather: () => void
  onOpenPhotoMode: () => void
}

export function WorldClockHud({
  timeText,
  periodLabel,
  isPaused,
  onTogglePause,
  weatherKind,
  onCycleWeather,
  onOpenPhotoMode,
}: WorldClockHudProps) {
  return (
    <div className="pointer-events-auto fixed top-4 left-1/2 z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-[#eab664]/35 bg-[#140e24]/82 px-3.5 py-1.5 text-xs text-[#f6ede3] shadow-lg backdrop-blur-md">
      <span className="font-mono font-bold tracking-wider text-[#ffe4ad]">{timeText}</span>
      <span className="text-white/30" aria-hidden="true">
        ·
      </span>
      <span className="font-medium text-[#d4c7e3]">{periodLabel}</span>
      <button
        type="button"
        onClick={onTogglePause}
        aria-label={isPaused ? 'Resume day-night cycle' : 'Pause day-night cycle'}
        className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-semibold text-[#98f7ef] transition hover:border-[#1eaab5]/60 hover:bg-[#1eaab5]/20"
      >
        {isPaused ? 'Resume' : 'Pause'}
      </button>
      <span className="text-white/20" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={onCycleWeather}
        title="Click to cycle weather"
        className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffe4ad] transition hover:border-[#eab664]/60 hover:bg-[#eab664]/20"
      >
        {WEATHER_LABELS[weatherKind]}
      </button>
      <button
        type="button"
        onClick={onOpenPhotoMode}
        title="Enter Photo Mode (P)"
        className="rounded-full border border-[#f2a7bb]/35 bg-[#f2a7bb]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffdce6] transition hover:bg-[#f2a7bb]/25"
      >
        Photo
      </button>
    </div>
  )
}
