import { useId } from 'react'

/** VIPULVERSE compass-star sigil, drawn inline so it needs no asset request. */
export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const grad = `url(#${id}-mark)`
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-mark`} x1="7" y1="6" x2="41" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fbecc4" />
          <stop offset="0.5" stopColor="#e7c67a" />
          <stop offset="1" stopColor="#a3efe0" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20.5" fill="none" stroke={grad} strokeWidth="1.4" opacity="0.85" />
      <circle
        cx="24"
        cy="24"
        r="15.2"
        fill="none"
        stroke={grad}
        strokeWidth="0.9"
        opacity="0.5"
        strokeDasharray="2.4 4.2"
      />
      <path d="M24 3.8 28.4 19.6 44.2 24 28.4 28.4 24 44.2 19.6 28.4 3.8 24 19.6 19.6Z" fill={grad} />
      <path d="M24 12.6 26.8 21.2 35.4 24 26.8 26.8 24 35.4 21.2 26.8 12.6 24 21.2 21.2Z" fill="#071720" opacity="0.88" />
      <circle cx="24" cy="24" r="2.5" fill={grad} />
    </svg>
  )
}
