import { useState } from 'react'
import type { NpcSpec } from './npcs.ts'
import type { NpcStorySpec } from './npcStories.ts'

interface NpcStoryModalProps {
  npc: NpcSpec
  story: NpcStorySpec
  onClose: () => void
  onOpenRecruiterQuickView: () => void
}

export function NpcStoryModal({
  npc,
  story,
  onClose,
  onOpenRecruiterQuickView,
}: NpcStoryModalProps) {
  const [chapterIndex, setChapterIndex] = useState(0)
  const totalChapters = story.chapters.length
  const chapter = story.chapters[chapterIndex]
  const isLastChapter = chapterIndex === totalChapters - 1

  const goNext = () => {
    if (!isLastChapter) {
      setChapterIndex((prev) => prev + 1)
    } else {
      onClose()
    }
  }

  const goPrev = () => {
    if (chapterIndex > 0) {
      setChapterIndex((prev) => prev - 1)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${npc.name} — ${story.storyTitle}`}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0716]/68 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#eab664]/45 bg-gradient-to-b from-[#1f122a]/96 to-[#130c1f]/96 text-[#f6ede3] shadow-[0_28px_90px_rgba(6,3,16,0.9)] backdrop-blur-xl">
        {/* Header with accessible Recruiter Quick View & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eab664]/20 bg-[#271630]/60 px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#f2a7bb] uppercase">
              {story.badge}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">
              {story.storyTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenRecruiterQuickView}
              className="rounded-xl border border-[#1eaab5]/50 bg-[#1eaab5]/18 px-3 py-1.5 text-xs font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/30"
            >
              Recruiter Quick View
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#dfd5ea] transition hover:border-[#eab664]/50 hover:bg-white/15"
            >
              Close (Esc)
            </button>
          </div>
        </div>

        {/* Chapter Progress Dots */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5 sm:px-6">
          <div className="flex items-center gap-1.5">
            {story.chapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChapterIndex(idx)}
                aria-label={`Go to ${ch.chapterLabel}`}
                className={`h-2 rounded-full transition-all ${
                  idx === chapterIndex
                    ? 'w-7 bg-[#eab664]'
                    : idx < chapterIndex
                      ? 'w-3 bg-[#f2a7bb]/70 hover:bg-[#f2a7bb]'
                      : 'w-2.5 bg-white/20 hover:bg-white/35'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-[#d4c7e3]">
            {chapter.chapterLabel} of {totalChapters}
          </span>
        </div>

        {/* Cinematic Story Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <p className="text-[11px] leading-relaxed text-[#f2a7bb]/90">
            {story.fictionalDisclaimer}
          </p>

          <div
            key={chapter.id}
            className="space-y-3.5 rounded-2xl border border-[#eab664]/25 bg-white/[0.03] p-5 transition-all"
          >
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#eab664] uppercase">
                {chapter.chapterLabel} · Narrated by {npc.name}
              </p>
              <h3 className="mt-1 text-xl font-bold text-[#fff3da] sm:text-2xl">
                {chapter.title}
              </h3>
            </div>

            <p className="text-xs italic text-[#d4c7e3]">{chapter.atmosphere}</p>

            <p className="text-sm leading-relaxed text-[#f5ecf8] sm:text-[15px]">
              {chapter.narrative}
            </p>

            <p className="border-l-2 border-[#f2a7bb]/60 pl-3 text-xs italic text-[#ffdce6]">
              {npc.name}: &ldquo;{chapter.hanaWhisper}&rdquo;
            </p>
          </div>

          {/* Short Technology Summary at the end of the tale */}
          {isLastChapter && (
            <div className="rounded-2xl border border-[#1eaab5]/40 bg-[#1eaab5]/10 p-4">
              <p className="text-xs font-bold tracking-wider text-[#7ef2e6] uppercase">
                {story.techSummary.heading}
              </p>
              <p className="mt-1 text-[11px] text-[#c9f7f2]">{story.techSummary.note}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {story.techSummary.items.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-white/10 bg-[#120b1d]/70 px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-[#ffe4ad]">{item.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#dfd5ea]">{item.role}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Next / Previous Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#110a1c]/90 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={chapterIndex === 0}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#e5dcf0] transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <div className="flex items-center gap-2">
            {!isLastChapter && (
              <button
                type="button"
                onClick={() => setChapterIndex(totalChapters - 1)}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#cfc3dc] transition hover:bg-white/15"
              >
                Skip to Finale
              </button>
            )}
            <button
              type="button"
              onClick={goNext}
              className="rounded-xl border border-[#eab664]/65 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-5 py-2 text-xs font-bold text-[#140e24] transition hover:brightness-110"
            >
              {isLastChapter ? 'Finish Tale' : 'Next Chapter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
