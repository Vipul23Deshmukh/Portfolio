import type { NpcSpec } from './npcs.ts'

interface NpcDialoguePanelProps {
  npc: NpcSpec
  onClose: () => void
}

export function NpcDialoguePanel({ npc, onClose }: NpcDialoguePanelProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${npc.name} Dialogue`}
      className="pointer-events-auto fixed inset-x-0 bottom-5 z-40 mx-auto w-[calc(100vw-1.5rem)] max-w-xl px-2 sm:bottom-8"
    >
      <div className="rounded-3xl border border-[#eab664]/45 bg-[#140e24]/92 p-5 text-[#f6ede3] shadow-[0_24px_70px_rgba(6,3,16,0.85)] backdrop-blur-xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#eab664] uppercase">
              {npc.districtName} · {npc.role}
            </p>
            <h2 className="mt-1 text-xl font-bold text-white sm:text-2xl">{npc.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#dfd5ea] transition hover:border-[#eab664]/50 hover:bg-white/15"
          >
            Close (Esc)
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#fff2d6]">&ldquo;{npc.greeting}&rdquo;</p>
        <p className="mt-2 text-xs leading-relaxed text-[#d4c7e3] sm:text-sm">
          {npc.districtIntro}
        </p>

        <div className="mt-4 rounded-2xl border border-[#1eaab5]/40 bg-[#1eaab5]/12 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold tracking-[0.18em] text-[#7ef2e6] uppercase">
              Future District Activity
            </span>
            <span className="rounded-full border border-[#eab664]/40 bg-[#eab664]/15 px-2 py-0.5 text-[10px] font-semibold text-[#ffe4ad]">
              Coming Soon
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-white">{npc.futureMiniGameTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#c9f7f2]">
            {npc.futureMiniGameTeaser}
          </p>
        </div>
      </div>
    </div>
  )
}
