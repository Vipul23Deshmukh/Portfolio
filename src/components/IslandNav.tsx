import { useState } from 'react'
import type { CameraMode } from '../scene/PlayerController.tsx'
import { type LandmarkId, LANDMARKS } from './landmarks.ts'

const NAV_ORDER: LandmarkId[] = ['summit', 'western', 'eastern', 'central', 'southern']

interface IslandNavProps {
  selectedLandmark: LandmarkId | null
  cameraMode: CameraMode
  onSelectLandmark: (id: LandmarkId) => void
  onAerialView: () => void
  onStartTour: () => void
  onOpenQuickView: () => void
}

export function IslandNav({
  selectedLandmark,
  cameraMode,
  onSelectLandmark,
  onAerialView,
  onStartTour,
  onOpenQuickView,
}: IslandNavProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <nav
      aria-label="Island Landmark Navigation"
      className="pointer-events-auto fixed top-3 left-3 z-20 w-[calc(100vw-1.5rem)] max-w-[260px] rounded-2xl border border-[#eab664]/30 bg-[#140e24]/80 text-[#f6ede3] shadow-[0_12px_40px_rgba(8,4,18,0.65)] backdrop-blur-xl sm:top-4 sm:left-4"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#eab664]" />
          <span className="text-xs font-semibold tracking-[0.16em] text-white uppercase">
            VIPULVERSE
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-[#d6c9e6] transition hover:bg-white/15"
        >
          {collapsed ? 'Show' : 'Hide'}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-1.5 p-2.5">
          {NAV_ORDER.map((id, index) => {
            const info = LANDMARKS[id]
            const isSelected = selectedLandmark === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectLandmark(id)}
                className={`group flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? 'border-[#eab664]/65 bg-[#eab664]/18 text-white'
                    : 'border-white/5 bg-white/[0.03] text-[#dfd5ea] hover:border-[#eab664]/35 hover:bg-white/[0.08]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {info.sectionTitle}
                  </p>
                  <p
                    className={`truncate text-[11px] ${
                      isSelected ? 'text-[#f5cf86]' : 'text-[#b7a8cc]'
                    }`}
                  >
                    {info.landmarkName}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    isSelected
                      ? 'bg-[#eab664] text-[#140e24]'
                      : 'border border-white/15 bg-white/5 text-[#cfc3dc] group-hover:border-[#eab664]/40'
                  }`}
                >
                  {index + 1}
                </span>
              </button>
            )
          })}

          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={onStartTour}
              className="flex w-full items-center justify-between rounded-xl border border-[#eab664]/55 bg-gradient-to-r from-[#eab664]/25 to-[#c92e42]/20 px-3 py-2 text-xs font-semibold text-[#ffe4ad] transition hover:from-[#eab664]/35 hover:to-[#c92e42]/30"
            >
              <span>Guided Portfolio Tour</span>
              <span className="text-[10px] tracking-wider uppercase text-[#eab664]">Start</span>
            </button>

            <button
              type="button"
              onClick={onOpenQuickView}
              className="flex w-full items-center justify-between rounded-xl border border-[#1eaab5]/45 bg-[#1eaab5]/15 px-3 py-2 text-xs font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/25"
            >
              <span>Recruiter Quick View</span>
              <span className="text-[10px] tracking-wider uppercase text-[#7ef2e6]">Fast</span>
            </button>

            <button
              type="button"
              onClick={onAerialView}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition ${
                cameraMode === 'aerial'
                  ? 'border-[#eab664]/55 bg-[#eab664]/15 text-[#ffe4ad]'
                  : 'border-white/10 bg-white/[0.04] text-[#e5dcf0] hover:border-[#eab664]/35 hover:bg-white/[0.08]'
              }`}
            >
              <span>Aerial Island View</span>
              <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold">
                V
              </span>
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}
