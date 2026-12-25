export type ProjectId = 'vipulverse' | 'syvi-ai' | 'flight-booking'

export interface ArchitectureLayer {
  layer: string
  detail: string
}

export interface ProjectCaseStudy {
  id: ProjectId
  title: string
  tagline: string
  status: string
  overview: string
  problemSolved: string
  architectureLayers: ArchitectureLayer[]
  features: string[]
  contributions: string[]
  tags: string[]
  githubUrl: string
  liveUrl: string
  hasInAppPreview?: boolean
}

export const PROJECT_CASE_STUDIES: ProjectCaseStudy[] = [
  {
    id: 'vipulverse',
    title: 'VIPULVERSE',
    tagline: 'Interactive 3D Inazuma-Inspired Developer Portfolio',
    status: 'Interactive 3D Portfolio',
    overview:
      'A 3D web portfolio set on a Japanese-inspired floating island, combining third-person exploration, a guided cinematic tour, custom GLSL water and sunset sky shaders, and a fast-loading Recruiter Quick View.',
    problemSolved:
      'Traditional static developer portfolios often fail to stand out or demonstrate real-time frontend engineering. VIPULVERSE pairs an immersive 3D world for exploration with an instant Recruiter Quick View for rapid screening.',
    architectureLayers: [
      {
        layer: 'UI & Portfolio Layer',
        detail: 'React 19 + TypeScript + Tailwind CSS (IslandNav, LandmarkPanel, RecruiterQuickView, ProjectCaseStudyView)',
      },
      {
        layer: '3D Scene & Rendering',
        detail: 'Three.js + React Three Fiber + Drei (InstancedMesh vegetation, procedural shrines, custom GLSL ocean/river/sky shaders)',
      },
      {
        layer: 'Player & Camera System',
        detail: 'Pointer Lock + drag-orbit third-person camera, WASD/Sprint/Jump movement, analytical terrain & bridge collision',
      },
      {
        layer: 'Cinematic Tour & Audio',
        detail: '5-chapter guided camera choreography and dual-deck HTML5 audio crossfader (AudioManager)',
      },
    ],
    features: [
      'Five interactive island landmarks mapped to About Me, Work Experience, Technical Skills, Featured Projects, and Contact Me.',
      'Genshin-style third-person exploration with Pointer Lock mouse-look, wheel zoom, WASD movement, Shift sprint, and Space jump.',
      'Guided Portfolio Tour with aerial-to-plaza introduction, chapter camera transitions, and exploration/tour audio crossfading.',
      'Fast-loading Recruiter Quick View and detailed Project Case Studies without requiring 3D rendering when browsing.',
    ],
    contributions: [
      'Architected the deterministic terrain heightmap, continuous sandstone paths, stone staircases, and three arched bridges.',
      'Built procedural Inazuma-inspired shrine architecture, custom GLSL water/waterfall/sky shaders, and instanced foliage.',
      'Implemented third-person camera controls, ground collision, guided tour choreography, dual-deck audio crossfading, and responsive UI.',
    ],
    tags: ['React', 'TypeScript', 'Three.js', 'React Three Fiber', 'Tailwind CSS', 'GLSL'],
    githubUrl: '',
    liveUrl: '',
    hasInAppPreview: true,
  },
  {
    id: 'syvi-ai',
    title: 'AI-Powered Chatbot – Syvi',
    tagline: 'Full-Stack LLM Chatbot with Admin Usage Monitoring',
    status: '2025 · Full Stack AI',
    overview:
      'A full-stack AI chatbot application integrating the NVIDIA LLM API with a Spring Boot backend, ReactJS user interface, MongoDB persistence, and an Admin Dashboard for monitoring usage.',
    problemSolved:
      'Provides fast, authenticated conversational AI responses with centralized session security and administrative visibility into chatbot usage.',
    architectureLayers: [
      {
        layer: 'Frontend Client',
        detail: 'ReactJS chat interface and Admin Dashboard for usage monitoring',
      },
      {
        layer: 'Security & API Layer',
        detail: 'Spring Boot REST APIs secured with JWT Authentication and Role-Based Access Control (RBAC)',
      },
      {
        layer: 'AI Integration',
        detail: 'NVIDIA LLM API integration delivering sub-2-second average response time',
      },
      {
        layer: 'Data Persistence',
        detail: 'MongoDB document storage for user sessions and chat history',
      },
    ],
    features: [
      'Real-time conversational AI powered by the NVIDIA LLM API with sub-2-second average response time.',
      'JWT-authenticated user sessions with Role-Based Access Control (RBAC).',
      'Dedicated ReactJS Admin Dashboard for monitoring chatbot usage.',
      'Persistent conversation storage backed by MongoDB.',
    ],
    contributions: [
      'Built the Spring Boot backend integrating the NVIDIA LLM API and REST endpoints.',
      'Implemented JWT authentication and RBAC session protection.',
      'Developed the ReactJS chat interface and Admin Dashboard connected to MongoDB.',
    ],
    tags: ['Spring Boot', 'ReactJS', 'NVIDIA API', 'MongoDB', 'JWT / RBAC'],
    githubUrl: 'https://github.com/Vipul23Deshmukh/Syvi',
    liveUrl: '',
  },
  {
    id: 'flight-booking',
    title: 'Flight Ticket Booking Web Application',
    tagline: 'Full-Stack Airline Reservation & Role-Based Booking Platform',
    status: 'Jan 2026 · Full Stack',
    overview:
      'A full-stack airline reservation system supporting flight search, ticket booking, and cancellation workflows, backed by a relational MySQL schema and Spring Boot REST APIs.',
    problemSolved:
      'Streamlines end-to-end flight discovery, seat reservation, and booking cancellation while enforcing role-based access control across users and administrators.',
    architectureLayers: [
      {
        layer: 'Frontend Interface',
        detail: 'React user interface for flight search, booking checkout, and cancellation flows',
      },
      {
        layer: 'Backend & Security',
        detail: 'Java + Spring Boot (15+ REST endpoints) with JWT Authentication and RBAC',
      },
      {
        layer: 'Relational Database',
        detail: 'MySQL schema with 8+ relational tables for flights, bookings, and users',
      },
      {
        layer: 'API Verification',
        detail: 'Validated end-to-end using 50+ Postman test cases',
      },
    ],
    features: [
      'End-to-end flight search, ticket booking, and cancellation workflows.',
      '15+ RESTful API endpoints protected by JWT Authentication and Role-Based Access Control (RBAC).',
      'Normalized 8+ table MySQL relational database schema.',
      'Comprehensive API test suite with 50+ Postman test cases.',
    ],
    contributions: [
      'Designed the 8+ table relational database schema in MySQL and built 15+ Spring Boot REST endpoints.',
      'Implemented JWT Authentication and Role-Based Access Control (RBAC).',
      'Built frontend booking/cancellation flows and validated APIs with 50+ Postman test cases.',
    ],
    tags: ['Java', 'Spring Boot', 'MySQL', 'REST APIs', 'JWT', 'React'],
    githubUrl: 'https://github.com/Vipul23Deshmukh/Cdac_Final_Project',
    liveUrl: '',
  },
]
