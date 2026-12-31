import { useEffect, useState } from 'react'
import { CONTACT_CONFIG, isContactConfigured } from '../config/contactConfig.ts'
import type { LandmarkInfo } from './landmarks.ts'
import { PROJECT_CASE_STUDIES } from './projectCaseStudies.ts'

interface LandmarkPanelProps {
  landmark: LandmarkInfo
  isClosing: boolean
  onClose: () => void
}

export function LandmarkPanel({ landmark, isClosing, onClose }: LandmarkPanelProps) {
  const [entered, setEntered] = useState(false)
  const [expandedProject, setExpandedProject] = useState<string | null>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const visible = entered && !isClosing

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center p-4 transition-opacity duration-200 sm:p-6 ${
        visible ? 'bg-[#0b0716]/35 opacity-100' : 'bg-[#0b0716]/0 opacity-0'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="landmark-panel-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#eab664]/35 bg-[#140e24]/84 text-[#f6ede3] shadow-[0_24px_80px_rgba(8,4,18,0.75)] backdrop-blur-xl transition-all duration-200 ease-out ${
          visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-95 opacity-0'
        }`}
      >
        {/* Subtle top gold accent hairline */}
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#eab664]/80 to-transparent" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#eab664]" />
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#eab664] uppercase">
                {landmark.landmarkName}
              </p>
            </div>
            <h2
              id="landmark-panel-title"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            >
              {landmark.sectionTitle}
            </h2>
            <p className="mt-0.5 text-sm text-[#c9bdd8]">{landmark.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#eab664]/30 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f6ede3] transition hover:border-[#eab664]/60 hover:bg-[#eab664]/15"
          >
            Close <span className="hidden sm:inline">(Esc)</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-relaxed text-[#dfd5ea]">{landmark.intro}</p>

          {/* 1. About Me */}
          {landmark.aboutHighlights && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {landmark.aboutHighlights.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
                >
                  <p className="text-[11px] font-medium tracking-wider text-[#eab664]/90 uppercase">
                    {item.label}
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">{item.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* 2. Work Experience Timeline */}
          {landmark.timeline && (
            <div className="relative space-y-4 pl-5 before:absolute before:top-2 before:bottom-2 before:left-1.5 before:w-px before:bg-gradient-to-b before:from-[#eab664]/70 before:via-[#eab664]/30 before:to-transparent">
              {landmark.timeline.map((entry, idx) => (
                <div
                  key={idx}
                  className="relative rounded-xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <span className="absolute top-5 -left-[19px] h-2.5 w-2.5 rounded-full border-2 border-[#140e24] bg-[#eab664]" />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{entry.role}</h3>
                    <span className="rounded-full border border-[#eab664]/25 bg-[#eab664]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f5cf86]">
                      {entry.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#c5b7d6]">
                    {entry.organization}
                    {entry.location ? ` · ${entry.location}` : ''}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#dfd5ea]">{entry.summary}</p>
                  {entry.highlights && (
                    <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#d7cce3]">
                      {entry.highlights.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#eab664]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 3. Technical Skills Categories */}
          {landmark.skillCategories && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {landmark.skillCategories.map((group) => (
                <div
                  key={group.category}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <h3 className="text-xs font-semibold tracking-wider text-[#eab664] uppercase">
                    {group.category}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {group.items.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-[#f1e9f7]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4. Featured Projects with Interactive Architecture Showcase */}
          {landmark.projects && (
            <div className="grid grid-cols-1 gap-3.5">
              {landmark.projects.map((project, idx) => {
                const study = PROJECT_CASE_STUDIES.find(
                  (cs) =>
                    cs.title.toLowerCase().includes(project.title.toLowerCase().split(' ')[0]) ||
                    project.title.toLowerCase().includes(cs.title.toLowerCase().split(' ')[0]),
                )
                const isExpanded = expandedProject === project.title
                const githubLink =
                  study?.githubUrl && study.githubUrl.length > 0
                    ? study.githubUrl
                    : isContactConfigured(CONTACT_CONFIG.githubUrl)
                      ? CONTACT_CONFIG.githubUrl
                      : ''
                return (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-4 pl-5 transition hover:border-[#eab664]/45 hover:bg-white/[0.06]"
                  >
                    <span className="absolute top-3 bottom-3 left-0 w-1 rounded-r bg-[#eab664]/70 transition group-hover:bg-[#eab664]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold tracking-tight text-white">
                        {project.title}
                      </h3>
                      <span className="rounded-full border border-[#eab664]/30 bg-[#eab664]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f5cf86]">
                        {project.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#dfd5ea]">
                      {project.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-[#eab664]/20 bg-[#eab664]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f8dca0]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {study && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedProject((prev) =>
                              prev === project.title ? null : project.title,
                            )
                          }
                          className="rounded-lg border border-[#1eaab5]/45 bg-[#1eaab5]/15 px-3 py-1 text-[11px] font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/25"
                        >
                          {isExpanded ? 'Hide Architecture' : 'Explore Architecture & Features'}
                        </button>
                        {githubLink && (
                          <a
                            href={githubLink}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#f6ede3] transition hover:border-[#eab664]/50 hover:bg-white/15"
                          >
                            GitHub Repository ↗
                          </a>
                        )}
                      </div>
                    )}

                    {study && isExpanded && (
                      <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-[#100a1c]/70 p-3.5 text-xs">
                        <div>
                          <p className="font-semibold tracking-wider text-[#eab664] uppercase">
                            Problem Solved
                          </p>
                          <p className="mt-1 leading-relaxed text-[#dfd5ea]">
                            {study.problemSolved}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold tracking-wider text-[#7ef2e6] uppercase">
                            Architecture Layers
                          </p>
                          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                            {study.architectureLayers.map((layer) => (
                              <div
                                key={layer.layer}
                                className="rounded-lg border border-white/10 bg-white/[0.03] p-2"
                              >
                                <p className="font-semibold text-[#ffe4ad]">{layer.layer}</p>
                                <p className="mt-0.5 text-[11px] text-[#cfc3dc]">{layer.detail}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="font-semibold tracking-wider text-[#f2a7bb] uppercase">
                            Key Features
                          </p>
                          <ul className="mt-1 space-y-1 text-[11px] text-[#dfd5ea]">
                            {study.features.slice(0, 3).map((feat, fIdx) => (
                              <li key={fIdx} className="flex gap-1.5">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#f2a7bb]" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* 5. Contact & Resume Integration */}
          {landmark.id === 'southern' && <ContactActions />}
        </div>
      </div>
    </div>
  )
}

function ContactActions() {
  const hasResume = isContactConfigured(CONTACT_CONFIG.resumeUrl)
  const hasEmail = isContactConfigured(CONTACT_CONFIG.email)
  const hasGithub = isContactConfigured(CONTACT_CONFIG.githubUrl)
  const hasLinkedin = isContactConfigured(CONTACT_CONFIG.linkedinUrl)

  return (
    <div className="space-y-3.5">
      {/* Primary Resume / CV Card */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#eab664]/25 bg-white/[0.04] p-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold tracking-wider text-[#eab664] uppercase">
              Resume / CV
            </p>
            {!hasResume && (
              <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#bfb1d1]">
                Not configured
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#dfd5ea]">
            {hasResume
              ? 'Download a PDF copy of my resume.'
              : 'No resume PDF configured yet (place PDF in public/ and set resumeUrl).'}
          </p>
        </div>

        {hasResume ? (
          <a
            href={CONTACT_CONFIG.resumeUrl}
            download={CONTACT_CONFIG.resumeFileName}
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#eab664]/60 bg-[#eab664]/20 px-4 py-2 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
          >
            Download PDF
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-[#8d829e]"
          >
            PDF Unavailable
          </button>
        )}
      </div>

      {/* Email, GitHub, LinkedIn Action Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Email */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                Email
              </p>
              {!hasEmail && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-[#bfb1d1]">
                  Placeholder
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs break-all text-[#cfc3dc]">
              {hasEmail ? CONTACT_CONFIG.email : 'Email not configured'}
            </p>
          </div>
          {hasEmail ? (
            <a
              href={`mailto:${CONTACT_CONFIG.email}`}
              className="mt-3 inline-flex items-center justify-center rounded-lg border border-[#eab664]/40 bg-[#eab664]/15 px-3 py-1.5 text-xs font-medium text-[#ffe4ad] transition hover:bg-[#eab664]/25"
            >
              Send Email
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-3 inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#8d829e]"
            >
              Not Configured
            </button>
          )}
        </div>

        {/* GitHub */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                GitHub
              </p>
              {!hasGithub && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-[#bfb1d1]">
                  Placeholder
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs break-all text-[#cfc3dc]">
              {hasGithub ? CONTACT_CONFIG.githubUrl : 'GitHub URL not configured'}
            </p>
          </div>
          {hasGithub ? (
            <a
              href={CONTACT_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center rounded-lg border border-[#eab664]/40 bg-[#eab664]/15 px-3 py-1.5 text-xs font-medium text-[#ffe4ad] transition hover:bg-[#eab664]/25"
            >
              Open GitHub
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-3 inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#8d829e]"
            >
              Not Configured
            </button>
          )}
        </div>

        {/* LinkedIn */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                LinkedIn
              </p>
              {!hasLinkedin && (
                <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-[#bfb1d1]">
                  Placeholder
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs break-all text-[#cfc3dc]">
              {hasLinkedin ? CONTACT_CONFIG.linkedinUrl : 'LinkedIn URL not configured'}
            </p>
          </div>
          {hasLinkedin ? (
            <a
              href={CONTACT_CONFIG.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center rounded-lg border border-[#eab664]/40 bg-[#eab664]/15 px-3 py-1.5 text-xs font-medium text-[#ffe4ad] transition hover:bg-[#eab664]/25"
            >
              Open LinkedIn
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-3 inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#8d829e]"
            >
              Not Configured
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
