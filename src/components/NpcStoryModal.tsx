import { useEffect, useRef, useState } from 'react'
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
  const [isVisible, setIsVisible] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)

  const totalChapters = story.chapters.length
  const safeIndex = Math.max(0, Math.min(totalChapters - 1, chapterIndex))
  const chapter = story.chapters[safeIndex]
  const isFirstChapter = safeIndex === 0
  const isLastChapter = safeIndex === totalChapters - 1

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setIsVisible(true))
    return () => {
      window.cancelAnimationFrame(raf)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const triggerClose = () => {
    if (isClosing) return
    setIsClosing(true)
    setIsVisible(false)
    closeTimerRef.current = window.setTimeout(() => {
      onClose()
    }, 180)
  }

  const goToChapter = (nextIndex: number) => {
    if (isClosing) return
    const clamped = Math.max(0, Math.min(totalChapters - 1, nextIndex))
    setChapterIndex(clamped)
  }

  const goNext = () => {
    if (!isLastChapter) {
      goToChapter(safeIndex + 1)
    } else {
      triggerClose()
    }
  }

  const goPrev = () => {
    if (!isFirstChapter) {
      goToChapter(safeIndex - 1)
    }
  }

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [safeIndex])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && safeIndex < totalChapters - 1) {
        e.preventDefault()
        setChapterIndex((prev) => Math.min(totalChapters - 1, prev + 1))
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        e.preventDefault()
        setChapterIndex((prev) => Math.max(0, prev - 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [safeIndex, totalChapters])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${npc.name} — ${story.storyTitle}`}
      onClick={triggerClose}
      className={`pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0716]/72 p-2.5 backdrop-blur-sm transition-opacity duration-200 sm:p-6 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#eab664]/45 bg-gradient-to-b from-[#1f122a]/96 to-[#130c1f]/96 text-[#f6ede3] shadow-[0_28px_90px_rgba(6,3,16,0.9)] backdrop-blur-xl transition-all duration-200 sm:rounded-3xl ${
          isVisible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.98] opacity-0'
        }`}
      >
        {/* Header with NPC narrator, story title, Recruiter Quick View & Close */}
        <div className="flex flex-col gap-3 border-b border-[#eab664]/20 bg-[#271630]/65 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold tracking-[0.18em] uppercase">
              <span className="text-[#f2a7bb]">{story.badge}</span>
              <span className="text-white/30" aria-hidden="true">
                •
              </span>
              <span className="text-[#eab664]">
                {npc.name} · {npc.role}
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold leading-snug text-white sm:text-xl">
              {story.storyTitle}
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenRecruiterQuickView}
              className="rounded-xl border border-[#1eaab5]/50 bg-[#1eaab5]/18 px-3 py-1.5 text-xs font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/30"
            >
              Recruiter Quick View
            </button>
            <button
              type="button"
              onClick={triggerClose}
              aria-label="Close story modal"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#dfd5ea] transition hover:border-[#eab664]/50 hover:bg-white/15"
            >
              Close (Esc)
            </button>
          </div>
        </div>

        {/* Chapter Progress Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#190f24]/60 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Story chapters">
            {story.chapters.map((ch, idx) => {
              const isCurrent = idx === safeIndex
              const isVisited = idx < safeIndex
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Go to ${ch.chapterLabel}: ${ch.title}`}
                  onClick={() => goToChapter(idx)}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    isCurrent
                      ? 'w-7 bg-[#eab664] shadow-[0_0_10px_rgba(234,182,100,0.5)]'
                      : isVisited
                        ? 'w-3.5 bg-[#f2a7bb]/75 hover:bg-[#f2a7bb]'
                        : 'w-2.5 bg-white/20 hover:bg-white/40'
                  }`}
                />
              )
            })}
          </div>
          <span className="shrink-0 text-[11px] font-medium text-[#d4c7e3]">
            {chapter.chapterLabel} <span className="text-white/40">({safeIndex + 1}/{totalChapters})</span>
          </span>
        </div>

        {/* Cinematic Story Body */}
        <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-7 sm:py-6">
          <p className="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2 text-[11px] leading-relaxed text-[#f2a7bb]/90">
            {story.fictionalDisclaimer}
          </p>

          <article
            key={chapter.id}
            className="space-y-4 rounded-2xl border border-[#eab664]/25 bg-white/[0.035] p-4 shadow-inner sm:p-6"
          >
            <header>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#eab664] uppercase">
                {chapter.chapterLabel} · Narrated by {npc.name}
              </p>
              <h3 className="mt-1 text-lg font-bold leading-snug text-[#fff3da] sm:text-2xl">
                {chapter.title}
              </h3>
            </header>

            <p className="text-xs leading-relaxed italic text-[#d4c7e3] sm:text-[13px]">
              {chapter.atmosphere}
            </p>

            <p className="text-[14px] leading-[1.72] text-[#f5ecf8] sm:text-[15.5px]">
              {chapter.narrative}
            </p>

            <blockquote className="border-l-2 border-[#f2a7bb]/65 bg-[#f2a7bb]/[0.04] py-1.5 pl-3.5 pr-2 text-xs leading-relaxed italic text-[#ffdce6] sm:text-[13px]">
              {npc.name}: &ldquo;{chapter.hanaWhisper}&rdquo;
            </blockquote>
          </article>

          {/* Short Technology Summary at the end of the tale */}
          {isLastChapter && (
            <section
              aria-label={story.techSummary.heading}
              className="rounded-2xl border border-[#1eaab5]/45 bg-gradient-to-br from-[#1eaab5]/14 to-[#120b1d]/80 p-4 shadow-[0_12px_32px_rgba(12,60,70,0.22)] sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wider text-[#7ef2e6] uppercase">
                  {story.techSummary.heading}
                </p>
                <span className="rounded-full border border-[#1eaab5]/40 bg-[#1eaab5]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#98f7ef]">
                  Story Finale
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#c9f7f2]">
                {story.techSummary.note}
              </p>
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {story.techSummary.items.map((item, idx) => {
                  const isOddLast =
                    story.techSummary.items.length % 2 === 1 &&
                    idx === story.techSummary.items.length - 1
                  return (
                    <div
                      key={item.name}
                      className={`rounded-xl border border-white/12 bg-[#120b1d]/75 px-3.5 py-2.5 transition hover:border-[#1eaab5]/45 ${
                        isOddLast ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#ffe4ad]">{item.name}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#dfd5ea]">
                        {item.role}
                      </p>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        {/* Bottom Next / Previous Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#110a1c]/92 px-4 py-3 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={goPrev}
            disabled={isFirstChapter}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#e5dcf0] transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
          >
            Previous
          </button>

          <div className="flex items-center gap-2">
            {!isLastChapter ? (
              <button
                type="button"
                onClick={() => goToChapter(totalChapters - 1)}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#cfc3dc] transition hover:bg-white/15 sm:px-3.5"
              >
                Skip to Finale
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToChapter(0)}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#cfc3dc] transition hover:bg-white/15 sm:px-3.5"
              >
                Read Again
              </button>
            )}
            <button
              type="button"
              onClick={goNext}
              className="rounded-xl border border-[#eab664]/65 bg-gradient-to-r from-[#eab664] to-[#d98a4c] px-4 py-2 text-xs font-bold text-[#140e24] transition hover:brightness-110 sm:px-5"
            >
              {isLastChapter ? 'Finish & Return' : 'Next Chapter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
