import type { PortfolioDestinationId } from './destinations'

export interface PortfolioSection {
  title: string
  items: string[]
}

export interface PortfolioProject {
  name: string
  description: string
  tags: string[]
}

export interface PortfolioAction {
  label: string
  href: string
  kind: 'download' | 'link'
  external?: boolean
}

export interface PortfolioEntry {
  id: PortfolioDestinationId
  headline: string
  subtitle: string
  summary: string
  sections: PortfolioSection[]
  projects?: PortfolioProject[]
  skillGroups?: PortfolioSection[]
  actions?: PortfolioAction[]
  note?: string
}

/**
 * Recruiter-facing destination content.
 * Contains only verified information provided by the project owner.
 * No invented metrics, achievements, confidential employer details, or URLs.
 */
export const PORTFOLIO_ENTRIES: Record<PortfolioDestinationId, PortfolioEntry> = {
  'engineering-city': {
    id: 'engineering-city',
    headline: 'Engineering City',
    subtitle: 'Work Experience',
    summary: 'Backend and full-stack development experience in Java and Spring Boot.',
    sections: [
      {
        title: 'Experience',
        items: [
          'Software Engineering Intern — Technohertz (Aug 2026–Present)',
          'Backend project experience involving Beekay Steel and DCM Shriram',
        ],
      },
      {
        title: 'Focus Areas',
        items: [
          'Java, Spring Boot, REST APIs, SQL',
          'Role-based access, reporting, and backend development',
        ],
      },
    ],
  },
  'ai-lab': {
    id: 'ai-lab',
    headline: 'AI Lab',
    subtitle: 'AI Projects',
    summary: 'AI-focused project work with full-stack implementation.',
    projects: [
      {
        name: 'Syvi AI',
        description: 'AI project built with a Spring Boot backend and React frontend.',
        tags: ['Spring Boot', 'React', 'NVIDIA API', 'MongoDB', 'JWT'],
      },
    ],
    sections: [],
  },
  'developer-workshop': {
    id: 'developer-workshop',
    headline: 'Developer Workshop',
    subtitle: 'Skills',
    summary: 'Technologies and tools used across backend and full-stack development.',
    sections: [],
    skillGroups: [
      {
        title: 'Backend',
        items: ['Java', 'Spring Boot', 'REST APIs', 'JWT', 'RBAC'],
      },
      {
        title: 'Data',
        items: ['MySQL', 'MongoDB'],
      },
      {
        title: 'Frontend',
        items: ['React', 'JavaScript'],
      },
      {
        title: 'Tools',
        items: ['Git', 'Maven'],
      },
    ],
  },
  'learning-island': {
    id: 'learning-island',
    headline: 'Learning Island',
    subtitle: 'Education',
    summary: 'Academic foundation in computer science and software development.',
    sections: [
      {
        title: 'Education',
        items: [
          'BE Computer Science — 2021–2025, First Class with Distinction',
          'PG-DAC — C-DAC Pune, Aug 2025–Feb 2026',
        ],
      },
    ],
  },
  'project-hub': {
    id: 'project-hub',
    headline: 'Project Hub',
    subtitle: 'Personal Projects',
    summary: 'Selected software projects with full-stack implementations.',
    projects: [
      {
        name: 'Flight Ticket Booking',
        description: 'Flight ticket booking application with separate frontend and backend services.',
        tags: ['React', 'Node.js', 'Spring Boot', 'MySQL', 'JWT/RBAC'],
      },
    ],
    sections: [],
  },
  'opportunity-tower': {
    id: 'opportunity-tower',
    headline: 'Opportunity Tower',
    subtitle: 'Resume & Contact',
    summary: 'Professional profile, resume access, and contact links.',
    sections: [
      {
        title: 'Profile',
        items: ['Vipul Deshmukh', 'Java Backend / Full Stack Developer', 'Pune, India'],
      },
      {
        title: 'Resume',
        items: ['A resume download will appear here when a resume file is added to the project.'],
      },
      {
        title: 'Contact',
        items: ['GitHub, LinkedIn, and contact details will appear here when verified links are available.'],
      },
    ],
    actions: [],
    note: 'External links and resume download are shown only when verified files/URLs are available.',
  },
}

export function getPortfolioEntry(id: PortfolioDestinationId): PortfolioEntry {
  return PORTFOLIO_ENTRIES[id]
}
