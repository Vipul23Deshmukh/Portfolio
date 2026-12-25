import {
  LANDMARKS,
  TOUR_CHAPTERS,
  type TourPhase,
} from './landmarks.ts'

interface TourOverlayProps {
  phase: TourPhase
  chapterIndex: number
  isPaused: boolean
  onSkipIntro: () => void
  onPrev: () => void
  onNext: () => void
  onTogglePause: () => void
  onExit: () => void
}

export function TourOverlay({
  phase,
  chapterIndex,
  isPaused,
  onSkipIntro,
  onPrev,
  onNext,
  onTogglePause,
  onExit,
}: TourOverlayProps) {
  if (phase === 'idle') return null

  const chapterId = TOUR_CHAPTERS[chapterIndex] ?? 'summit'
  const chapterInfo = LANDMARKS[chapterId]
  const total = TOUR_CHAPTERS.length

  return (
    <>
      {/* Subtle cinematic letterbox bars */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-[#0b0716]/75 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-[#0b0716]/85 to-transparent" />

      {/* Cinematic Introduction Title */}
      {phase === 'intro' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <div className="rounded-2xl border border-[#eab664]/30 bg-[#140e24]/55 px-8 py-6 backdrop-blur-md">
            <p className="text-[11px] font-semibold tracking-[0.28em] text-[#eab664] uppercase">
              VIPULVERSE · Interactive 3D Portfolio
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-wide text-white drop-shadow sm:text-5xl">
              The Journey of a Developer
            </h1>
            <div className="mx-auto mt-4 h-px w-36 bg-gradient-to-r from-transparent via-[#eab664]/80 to-transparent" />
            <p className="mt-3 text-xs tracking-wider text-[#dfd5ea] sm:text-sm">
              Approaching the Central Sanctuary...
            </p>
          </div>
        </div>
      )}

      {/* Chapter Transition Location Banner */}
      {phase === 'chapter-travel' && (
        <div className="pointer-events-none fixed top-14 left-1/2 z-20 -translate-x-1/2 px-4 text-center">
          <div className="rounded-2xl border border-[#eab664]/35 bg-[#140e24]/75 px-6 py-3 backdrop-blur-lg">
            <p className="text-[10px] font-semibold tracking-[0.24em] text-[#eab664] uppercase">
              Chapter {chapterIndex + 1} of {total} · {chapterInfo.landmarkName}
            </p>
            <p className="mt-1 text-lg font-semibold text-white sm:text-xl">
              {chapterInfo.sectionTitle}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Guided Tour Controls */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#eab664]/35 bg-[#140e24]/88 px-4 py-2.5 text-xs text-[#f6ede3] shadow-[0_12px_40px_rgba(8,4,18,0.75)] backdrop-blur-xl">
          {/* Progress Indicator */}
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-[#eab664]/35 bg-[#eab664]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ffe4ad]">
              {phase === 'intro' ? 'Intro' : `${chapterIndex + 1} / ${total}`}
            </span>
            <div className="hidden items-center gap-1 sm:flex">
              {TOUR_CHAPTERS.map((id, idx) => (
                <span
                  key={id}
                  className={`h-1.5 rounded-full transition-all ${
                    phase !== 'intro' && idx === chapterIndex
                      ? 'w-5 bg-[#eab664]'
                      : idx < chapterIndex && phase !== 'intro'
                        ? 'w-2 bg-[#eab664]/55'
                        : 'w-2 bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Tour Action Buttons */}
          <div className="flex items-center gap-1.5">
            {phase === 'intro' ? (
              <button
                type="button"
                onClick={onSkipIntro}
                className="rounded-lg border border-[#eab664]/45 bg-[#eab664]/20 px-3 py-1.5 font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
              >
                Begin Chapter 1
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={chapterIndex === 0}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-medium text-[#e5dcf0] transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-medium text-[#e5dcf0] transition hover:bg-white/15"
                >
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="rounded-lg border border-[#eab664]/50 bg-[#eab664]/20 px-3 py-1.5 font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
                >
                  {chapterIndex === total - 1 ? 'Finish' : 'Next'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onExit}
              className="rounded-lg border border-[#c92e42]/45 bg-[#c92e42]/20 px-2.5 py-1.5 font-medium text-[#ffd0d6] transition hover:bg-[#c92e42]/35"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
