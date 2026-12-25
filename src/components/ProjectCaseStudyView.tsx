import { isContactConfigured } from '../config/contactConfig.ts'
import { PROJECT_CASE_STUDIES, type ProjectId } from './projectCaseStudies.ts'

interface ProjectCaseStudyViewProps {
  projectId: ProjectId
  onSelectProject: (id: ProjectId) => void
  onBackToQuickView: () => void
  onReturnToIsland: () => void
}

export function ProjectCaseStudyView({
  projectId,
  onSelectProject,
  onBackToQuickView,
  onReturnToIsland,
}: ProjectCaseStudyViewProps) {
  const currentIdx = PROJECT_CASE_STUDIES.findIndex((p) => p.id === projectId)
  const safeIdx = currentIdx >= 0 ? currentIdx : 0
  const project = PROJECT_CASE_STUDIES[safeIdx]
  const prevProject = PROJECT_CASE_STUDIES[(safeIdx - 1 + PROJECT_CASE_STUDIES.length) % PROJECT_CASE_STUDIES.length]
  const nextProject = PROJECT_CASE_STUDIES[(safeIdx + 1) % PROJECT_CASE_STUDIES.length]

  const hasGithub = isContactConfigured(project.githubUrl)
  const hasLive = isContactConfigured(project.liveUrl)

  return (
    <div className="h-screen w-screen overflow-y-auto bg-[#0d0919] text-[#f6ede3]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(234,182,100,0.08),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(30,170,181,0.08),transparent_42%)]" />

      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#110c21]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToQuickView}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#e5dcf0] transition hover:border-[#eab664]/45 hover:bg-white/10"
            >
              ← Back to Quick View
            </button>
          </div>

          {/* Project Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PROJECT_CASE_STUDIES.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProject(p.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  p.id === project.id
                    ? 'border-[#eab664]/65 bg-[#eab664]/20 text-[#ffe4ad]'
                    : 'border-white/10 bg-white/[0.03] text-[#cfc3dc] hover:bg-white/10'
                }`}
              >
                {idx + 1}. {p.title.split('–')[0].trim()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onReturnToIsland}
            className="rounded-lg border border-[#eab664]/50 bg-[#eab664]/15 px-3 py-1.5 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/25"
          >
            3D Island
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Header */}
        <section className="rounded-2xl border border-[#eab664]/30 bg-[#150f28]/85 p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full border border-[#eab664]/35 bg-[#eab664]/10 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#f5cf86] uppercase">
                {project.status}
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {project.title}
              </h1>
              <p className="mt-1.5 text-base font-medium text-[#7ef2e6]">{project.tagline}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-[#1eaab5]/30 bg-[#1eaab5]/10 px-2.5 py-1 text-xs font-medium text-[#98f7ef]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Verified Repo & Live Links */}
            <div className="flex shrink-0 flex-wrap gap-2.5 lg:flex-col">
              {hasGithub ? (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-xl border border-[#eab664]/60 bg-[#eab664]/20 px-4 py-2.5 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
                >
                  View GitHub Repository ↗
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#9c90ad]"
                >
                  GitHub Link Not Configured
                </button>
              )}

              {project.hasInAppPreview ? (
                <button
                  type="button"
                  onClick={onReturnToIsland}
                  className="inline-flex items-center justify-center rounded-xl border border-[#1eaab5]/50 bg-[#1eaab5]/20 px-4 py-2.5 text-xs font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/30"
                >
                  Explore Live 3D Island
                </button>
              ) : hasLive ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-xl border border-[#1eaab5]/50 bg-[#1eaab5]/20 px-4 py-2.5 text-xs font-semibold text-[#98f7ef] transition hover:bg-[#1eaab5]/30"
                >
                  Open Live Demo ↗
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#9c90ad]"
                >
                  Live Demo Not Configured
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Overview & Problem Solved */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6">
            <h2 className="text-xs font-semibold tracking-wider text-[#eab664] uppercase">
              Project Overview
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#dfd5ea]">{project.overview}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6">
            <h2 className="text-xs font-semibold tracking-wider text-[#7ef2e6] uppercase">
              Problem It Solves
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#dfd5ea]">{project.problemSolved}</p>
          </div>
        </section>

        {/* Visual Architecture Flow */}
        <section className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
            <h2 className="text-lg font-semibold text-white">System Architecture</h2>
            <span className="text-[11px] font-medium text-[#9c90ad]">
              Verified Stack Blueprint
            </span>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {project.architectureLayers.map((node, idx) => (
              <div
                key={idx}
                className="relative rounded-xl border border-[#eab664]/25 bg-white/[0.04] p-4"
              >
                <span className="text-[10px] font-bold tracking-wider text-[#eab664] uppercase">
                  0{idx + 1} · {node.layer}
                </span>
                <p className="mt-2 text-xs leading-relaxed text-[#e5dcf0]">{node.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Main Features & My Contributions */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6">
            <h2 className="text-base font-semibold text-white">Main Features</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#dfd5ea]">
              {project.features.map((feat, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7ef2e6]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6">
            <h2 className="text-base font-semibold text-white">My Development Contributions</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#dfd5ea]">
              {project.contributions.map((item, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#eab664]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Bottom Prev / Next Navigation */}
        <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
          <button
            type="button"
            onClick={() => onSelectProject(prevProject.id)}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#e5dcf0] transition hover:border-[#eab664]/45 hover:bg-white/10"
          >
            ← Previous: {prevProject.title}
          </button>
          <button
            type="button"
            onClick={() => onSelectProject(nextProject.id)}
            className="rounded-xl border border-[#eab664]/45 bg-[#eab664]/15 px-4 py-2.5 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/25"
          >
            Next: {nextProject.title} →
          </button>
        </nav>
      </main>
    </div>
  )
}
