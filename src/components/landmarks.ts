import type { PlatformSpec } from '../scene/terrainMath.ts'

export type LandmarkId = PlatformSpec['id']

export type TourPhase = 'idle' | 'intro' | 'chapter-travel' | 'chapter-reading'

export const TOUR_CHAPTERS: LandmarkId[] = [
  'summit',
  'western',
  'eastern',
  'central',
  'southern',
]

export interface TimelineEntry {
  role: string
  organization: string
  location?: string
  period: string
  summary: string
  highlights?: string[]
}

export interface SkillCategory {
  category: string
  items: string[]
}

export interface ProjectCard {
  title: string
  status: string
  description: string
  tags: string[]
}

export interface EducationEntry {
  degree: string
  institution: string
  location: string
  period: string
  detail?: string
}

export interface LeadershipEntry {
  role: string
  organization: string
  detail: string
}

export interface LandmarkInfo {
  id: LandmarkId
  landmarkName: string
  sectionTitle: string
  subtitle: string
  intro: string
  aboutHighlights?: Array<{ label: string; value: string }>
  timeline?: TimelineEntry[]
  skillCategories?: SkillCategory[]
  projects?: ProjectCard[]
}

export const PROFILE_META = {
  name: 'Vipul Deshmukh',
  role: 'Java Backend / Full Stack Developer',
  location: 'Pune, Maharashtra, India',
  summary:
    'Software Engineer skilled in Java, Spring Boot, microservices, and REST APIs, with experience building backend workflow automation, PDF generation, JWT/RBAC security, and ReactJS integrations for enterprise platforms.',
  education: [
    {
      degree: 'Post Graduate Diploma in Advanced Computing (PG-DAC)',
      institution: 'Centre for Development of Advanced Computing (C-DAC)',
      location: 'Pune, Maharashtra',
      period: 'Aug 2025 – Feb 2026',
    },
    {
      degree: 'B.E., Computer Science',
      institution: 'College of Engineering and Technology, Akola',
      location: 'Akola, Maharashtra',
      period: '2021 – 2025',
      detail: 'CGPA: 8.63 / 10',
    },
  ] satisfies EducationEntry[],
  leadership: [
    {
      role: 'Founder & Lead, Tech Club',
      organization: 'College of Engineering and Technology, Akola',
      detail:
        'Led a 50+ member tech community, running 5+ coding events and mentoring students in Java and Git.',
    },
    {
      role: 'Head Coordinator, Training & Placement Cell',
      organization: 'College of Engineering and Technology, Akola',
      detail:
        'Coordinated campus recruitment drives for 100+ students in partnership with recruiters and faculty.',
    },
  ] satisfies LeadershipEntry[],
}

export const LANDMARKS: Record<LandmarkId, LandmarkInfo> = {
  summit: {
    id: 'summit',
    landmarkName: 'Northern Shrine',
    sectionTitle: 'About Me',
    subtitle: `${PROFILE_META.name} · ${PROFILE_META.role}`,
    intro: PROFILE_META.summary,
    aboutHighlights: [
      { label: 'Role', value: 'Java Backend / Full Stack Developer' },
      { label: 'Location', value: 'Pune, Maharashtra, India' },
      { label: 'Education', value: 'B.E. CS (8.63 CGPA) · PG-DAC, C-DAC Pune' },
    ],
  },
  western: {
    id: 'western',
    landmarkName: 'Western Shrine',
    sectionTitle: 'Work Experience',
    subtitle: 'Enterprise Java & Spring Boot Engineering',
    intro:
      'Hands-on backend engineering building workflow automation, scheduled reminders, PDF generation, and secure REST APIs.',
    timeline: [
      {
        role: 'Software Engineering Intern',
        organization: 'Technohertz',
        location: 'Pune, Maharashtra',
        period: 'Aug 2026 – Present',
        summary:
          'Engineered Spring Boot backend enhancements, automated safety notifications, and dynamic PDF generation across Entity, Service, and REST layers.',
        highlights: [
          'Automated 12 safety-workflow email notifications in Spring Boot, removing manual status tracking.',
          'Built a 5-tier scheduled reminder engine for overdue safety actions using cron-based logic.',
          'Automated Training Pass PDF generation with iText/OpenPDF, populating employee data dynamically.',
          'Fixed 6 backend validation defects and built role-based validation across 3 user types.',
          'Added target-date tracking and section-wise dashboard filtering across Entity, Service, and REST layers.',
        ],
      },
    ],
  },
  eastern: {
    id: 'eastern',
    landmarkName: 'Eastern Pavilion',
    sectionTitle: 'Technical Skills',
    subtitle: 'Languages, Frameworks, Databases & Tools',
    intro:
      'Core technologies across Java/Spring Boot backend systems, SQL & NoSQL data modeling, ReactJS frontends, and interactive 3D web graphics.',
    skillCategories: [
      {
        category: 'Languages',
        items: ['Java', 'C/C++', 'SQL', 'JavaScript', 'TypeScript'],
      },
      {
        category: 'Backend & Security',
        items: ['Spring', 'Spring Boot', 'Spring MVC', 'Hibernate/JPA', 'REST APIs', 'Microservices', 'JWT Auth', 'RBAC'],
      },
      {
        category: 'Frontend & 3D',
        items: ['ReactJS', 'HTML', 'CSS', 'Three.js', 'Tailwind CSS'],
      },
      {
        category: 'Databases & Tools',
        items: ['MySQL', 'MongoDB', 'Git', 'GitHub', 'Maven', 'Swagger', 'Postman', 'IntelliJ', 'VS Code'],
      },
    ],
  },
  central: {
    id: 'central',
    landmarkName: 'Central Plaza',
    sectionTitle: 'Featured Projects',
    subtitle: 'Full-Stack Systems, AI & 3D Web',
    intro:
      'Selected projects spanning interactive 3D experiences, LLM-powered applications, and secure enterprise-style reservation backends.',
    projects: [
      {
        title: 'VIPULVERSE',
        status: 'Interactive 3D Portfolio',
        description:
          'Interactive 3D Japanese-inspired floating island portfolio featuring third-person exploration, custom water and sky shaders, guided cinematic tour, and landmark-driven portfolio panels.',
        tags: ['React', 'TypeScript', 'Three.js', 'React Three Fiber', 'Tailwind CSS'],
      },
      {
        title: 'AI-Powered Chatbot – Syvi',
        status: '2025 · Full Stack AI',
        description:
          'Full-stack chatbot integrating the NVIDIA LLM API with sub-2-second average response time, JWT/RBAC session security, MongoDB persistence, and a ReactJS Admin Dashboard for usage monitoring.',
        tags: ['Spring Boot', 'ReactJS', 'NVIDIA API', 'MongoDB', 'JWT / RBAC'],
      },
      {
        title: 'Flight Ticket Booking Web Application',
        status: 'Jan 2026 · Full Stack',
        description:
          'Full-stack airline reservation system with search, booking, and cancellation flows, 15+ REST endpoints secured with JWT & RBAC, an 8+ table relational schema, and 50+ Postman test cases.',
        tags: ['Java', 'Spring Boot', 'MySQL', 'REST APIs', 'JWT', 'React'],
      },
    ],
  },
  southern: {
    id: 'southern',
    landmarkName: 'Southern Temple',
    sectionTitle: 'Contact Me',
    subtitle: 'Resume, Email & Developer Profiles',
    intro:
      'Connect with Vipul Deshmukh via email, GitHub, or LinkedIn below.',
  },
}
