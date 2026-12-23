/** Presentation metadata and verified portfolio identity. */
export const PROFILE = {
  brand: 'VIPULVERSE',
  tagline: "A developer's journey, built world by world.",
  developer: {
    name: 'Vipul Deshmukh',
    title: 'Java Backend / Full Stack Developer',
    location: 'Pune, India',
  },
  phase: {
    number: '01',
    title: 'The Valley Awakens',
  },
  overviewIntro:
    'An interactive 3D developer portfolio world. Explore the valley, visit each destination, and review experience, projects, skills, education, and contact information.',
  highlights: [
    'Java backend and full-stack development with Spring Boot, REST APIs, and SQL',
    'Project experience with React, Node.js, MongoDB, MySQL, JWT, and RBAC',
    'Interactive 3D portfolio world with recruiter-friendly destination navigation',
    'Verified professional profile, education, projects, and skills in one place',
  ],
  roadmap: [
    { phase: '02', title: 'The Wayfarer\u2019s Rest', note: 'Enterable hub and first portfolio building' },
    { phase: '03', title: 'Six Districts', note: 'Skill, project and experience pavilions' },
    { phase: '04', title: 'Recruiter Mode', note: 'Guided tour and structured panels' },
    { phase: '05', title: 'Final Avatar & Polish', note: 'GLB character, audio and post-processing' },
  ],
} as const
