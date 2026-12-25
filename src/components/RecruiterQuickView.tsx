import { useState } from 'react'
import { CONTACT_CONFIG, isContactConfigured } from '../config/contactConfig.ts'
import { LANDMARKS, PROFILE_META } from './landmarks.ts'
import { PROJECT_CASE_STUDIES, type ProjectId } from './projectCaseStudies.ts'
import { ProjectCaseStudyView } from './ProjectCaseStudyView.tsx'

interface RecruiterQuickViewProps {
  onReturnToIsland: () => void
  onStartTour: () => void
}

export function RecruiterQuickView({
  onReturnToIsland,
  onStartTour,
}: RecruiterQuickViewProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectId | null>(null)

  if (selectedProject) {
    return (
      <ProjectCaseStudyView
        projectId={selectedProject}
        onSelectProject={setSelectedProject}
        onBackToQuickView={() => setSelectedProject(null)}
        onReturnToIsland={onReturnToIsland}
      />
    )
  }

  const hasResume = isContactConfigured(CONTACT_CONFIG.resumeUrl)
  const hasEmail = isContactConfigured(CONTACT_CONFIG.email)
  const hasGithub = isContactConfigured(CONTACT_CONFIG.githubUrl)
  const hasLinkedin = isContactConfigured(CONTACT_CONFIG.linkedinUrl)

  const experience = LANDMARKS.western.timeline ?? []
  const skills = LANDMARKS.eastern.skillCategories ?? []
  const projects = PROJECT_CASE_STUDIES

  return (
    <div className="h-screen w-screen overflow-y-auto bg-[#0d0919] text-[#f6ede3]">
      {/* Subtle ambient backdrop gradients */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(234,182,100,0.08),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(30,170,181,0.08),transparent_42%)]" />

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#110c21]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#eab664]" />
            <span className="text-sm font-semibold tracking-[0.16em] text-white uppercase">
              VIPULVERSE
            </span>
            <span className="hidden rounded-full border border-[#1eaab5]/40 bg-[#1eaab5]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#7ef2e6] sm:inline-block">
              Recruiter Quick View
            </span>
          </div>

          <nav className="hidden items-center gap-4 text-xs font-medium text-[#cfc3dc] md:flex">
            <a href="#qv-about" className="transition hover:text-[#eab664]">
              About
            </a>
            <a href="#qv-experience" className="transition hover:text-[#eab664]">
              Experience
            </a>
            <a href="#qv-projects" className="transition hover:text-[#eab664]">
              Projects
            </a>
            <a href="#qv-skills" className="transition hover:text-[#eab664]">
              Skills
            </a>
            <a href="#qv-education" className="transition hover:text-[#eab664]">
              Education
            </a>
            <a href="#qv-contact" className="transition hover:text-[#eab664]">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onStartTour}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#e5dcf0] transition hover:border-[#eab664]/45 hover:bg-white/10"
            >
              Guided 3D Tour
            </button>
            <button
              type="button"
              onClick={onReturnToIsland}
              className="rounded-lg border border-[#eab664]/55 bg-[#eab664]/20 px-3.5 py-1.5 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
            >
              Return to 3D Island
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-5xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero / About */}
        <section
          id="qv-about"
          className="rounded-2xl border border-[#eab664]/30 bg-[#150f28]/80 p-6 shadow-2xl sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#eab664] uppercase">
                {PROFILE_META.location}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {PROFILE_META.name}
              </h1>
              <p className="mt-1 text-base font-medium text-[#7ef2e6] sm:text-lg">
                {PROFILE_META.role}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#dfd5ea] sm:text-base">
                {PROFILE_META.summary}
              </p>
            </div>

            {/* Quick Contact & Resume Actions */}
            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
              {hasResume ? (
                <a
                  href={CONTACT_CONFIG.resumeUrl}
                  download={CONTACT_CONFIG.resumeFileName}
                  className="inline-flex items-center justify-center rounded-xl border border-[#eab664]/60 bg-[#eab664]/20 px-4 py-2.5 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/30"
                >
                  Download Resume (PDF)
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Place PDF in public/ and configure resumeUrl in src/config/contactConfig.ts"
                  className="inline-flex cursor-not-allowed items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#9c90ad]"
                >
                  Resume PDF Unavailable
                </button>
              )}

              <div className="flex flex-wrap gap-2">
                {hasEmail && (
                  <a
                    href={`mailto:${CONTACT_CONFIG.email}`}
                    className="rounded-xl border border-[#1eaab5]/40 bg-[#1eaab5]/15 px-3.5 py-2 text-xs font-medium text-[#98f7ef] transition hover:bg-[#1eaab5]/25"
                  >
                    Email
                  </a>
                )}
                {hasGithub && (
                  <a
                    href={CONTACT_CONFIG.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition hover:border-[#eab664]/45 hover:bg-white/10"
                  >
                    GitHub
                  </a>
                )}
                {hasLinkedin && (
                  <a
                    href={CONTACT_CONFIG.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition hover:border-[#eab664]/45 hover:bg-white/10"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Work Experience */}
        <section id="qv-experience" className="space-y-4">
          <SectionHeading title="Work Experience" tag="Backend Engineering" />
          <div className="space-y-4">
            {experience.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{item.role}</h3>
                    <p className="text-sm font-medium text-[#7ef2e6]">
                      {item.organization}
                      {item.location ? ` · ${item.location}` : ''}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#eab664]/35 bg-[#eab664]/10 px-3 py-1 text-xs font-medium text-[#f5cf86]">
                    {item.period}
                  </span>
                </div>
                {item.highlights && (
                  <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[#dfd5ea]">
                    {item.highlights.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#eab664]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Featured Projects */}
        <section id="qv-projects" className="space-y-4">
          <SectionHeading title="Featured Projects" tag="Selected Work" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#150f28]/75 p-5 transition hover:border-[#eab664]/45"
              >
                <div>
                  <span className="inline-block rounded-full border border-[#eab664]/30 bg-[#eab664]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f5cf86]">
                    {project.status}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-white">{project.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#dfd5ea]">
                    {project.overview}
                  </p>
                </div>
                <div className="mt-4 space-y-3 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[#1eaab5]/25 bg-[#1eaab5]/10 px-2 py-0.5 text-[11px] font-medium text-[#98f7ef]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project.id)}
                    className="w-full rounded-xl border border-[#eab664]/40 bg-[#eab664]/12 px-3 py-2 text-xs font-semibold text-[#ffe4ad] transition hover:bg-[#eab664]/22"
                  >
                    View Case Study →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Technical Skills */}
        <section id="qv-skills" className="space-y-4">
          <SectionHeading title="Technical Skills" tag="Core Stack" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {skills.map((group) => (
              <div
                key={group.category}
                className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-5"
              >
                <h3 className="text-xs font-semibold tracking-wider text-[#eab664] uppercase">
                  {group.category}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-[#f1e9f7]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Education & Leadership */}
        <section id="qv-education" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <SectionHeading title="Education" tag="Academic Background" />
            <div className="space-y-3">
              {PROFILE_META.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white sm:text-base">{edu.degree}</h3>
                    <span className="text-xs font-medium text-[#eab664]">{edu.period}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#cfc3dc]">{edu.institution}</p>
                  <p className="mt-0.5 text-xs text-[#9c90ad]">
                    {edu.location}
                    {edu.detail ? ` · ${edu.detail}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <SectionHeading title="Leadership & Activities" tag="Campus Involvement" />
            <div className="space-y-3">
              {PROFILE_META.leadership.map((lead, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-[#150f28]/75 p-5"
                >
                  <h3 className="text-sm font-semibold text-white sm:text-base">{lead.role}</h3>
                  <p className="mt-0.5 text-xs font-medium text-[#7ef2e6]">{lead.organization}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#dfd5ea]">{lead.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section
          id="qv-contact"
          className="rounded-2xl border border-[#eab664]/30 bg-[#150f28]/80 p-6"
        >
          <SectionHeading title="Contact" tag="Connect" />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                Email
              </p>
              {hasEmail ? (
                <a
                  href={`mailto:${CONTACT_CONFIG.email}`}
                  className="mt-1 block text-sm font-medium break-all text-white hover:text-[#ffe4ad]"
                >
                  {CONTACT_CONFIG.email}
                </a>
              ) : (
                <p className="mt-1 text-xs text-[#9c90ad]">Not configured</p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                Phone
              </p>
              <p className="mt-1 text-sm font-medium text-white">{CONTACT_CONFIG.phone}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                GitHub
              </p>
              {hasGithub ? (
                <a
                  href={CONTACT_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block text-sm font-medium break-all text-white hover:text-[#ffe4ad]"
                >
                  github.com/Vipul23Deshmukh
                </a>
              ) : (
                <p className="mt-1 text-xs text-[#9c90ad]">Not configured</p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
                LinkedIn
              </p>
              {hasLinkedin ? (
                <a
                  href={CONTACT_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block text-sm font-medium break-all text-white hover:text-[#ffe4ad]"
                >
                  linkedin.com/in/vipul23deshmukh
                </a>
              ) : (
                <p className="mt-1 text-xs text-[#9c90ad]">Not configured</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function SectionHeading({ title, tag }: { title: string; tag: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-2">
      <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
      <span className="text-[11px] font-semibold tracking-wider text-[#eab664] uppercase">
        {tag}
      </span>
    </div>
  )
}
