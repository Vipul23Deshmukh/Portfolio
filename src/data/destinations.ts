export type PortfolioDestinationId =
  | 'engineering-city'
  | 'ai-lab'
  | 'developer-workshop'
  | 'learning-island'
  | 'project-hub'
  | 'opportunity-tower'

export interface PortfolioDestination {
  id: PortfolioDestinationId
  /** Category label shown in-world; not personal portfolio content. */
  label: string
  /** Future portfolio destination this area is reserved for. */
  area: string
  x: number
  z: number
  rotationY: number
  accent: string
  accentSoft: string
  radius: number
}

/**
 * Reserved destinations for future portfolio buildings/content.
 * Positions are placed on open ground in the existing valley.
 */
export const PORTFOLIO_DESTINATIONS: readonly PortfolioDestination[] = [
  {
    id: 'engineering-city',
    label: 'Engineering City',
    area: 'Work Experience',
    x: 30,
    z: -6,
    rotationY: -0.45,
    accent: '#78d8ff',
    accentSoft: '#b9efff',
    radius: 4.4,
  },
  {
    id: 'ai-lab',
    label: 'AI Lab',
    area: 'AI Projects',
    x: 24,
    z: 26,
    rotationY: -2.1,
    accent: '#a88bff',
    accentSoft: '#dccfff',
    radius: 4.2,
  },
  {
    id: 'developer-workshop',
    label: 'Developer Workshop',
    area: 'Skills',
    x: -2,
    z: -28,
    rotationY: 0.2,
    accent: '#ffbf72',
    accentSoft: '#ffe2b8',
    radius: 4.3,
  },
  {
    id: 'learning-island',
    label: 'Learning Island',
    area: 'Education',
    x: -34,
    z: 24,
    rotationY: 1.2,
    accent: '#7ee6a7',
    accentSoft: '#c9f5da',
    radius: 4.1,
  },
  {
    id: 'project-hub',
    label: 'Project Hub',
    area: 'Personal Projects',
    x: -32,
    z: -8,
    rotationY: 0.85,
    accent: '#ff8fb1',
    accentSoft: '#ffd0df',
    radius: 4.2,
  },
  {
    id: 'opportunity-tower',
    label: 'Opportunity Tower',
    area: 'Resume and Contact',
    x: 14,
    z: -38,
    rotationY: -0.2,
    accent: '#ffd86e',
    accentSoft: '#fff0b8',
    radius: 4.0,
  },
] as const

export function getDestinationById(id: PortfolioDestinationId): PortfolioDestination {
  const found = PORTFOLIO_DESTINATIONS.find((d) => d.id === id)
  if (!found) throw new Error(`Unknown destination: ${id}`)
  return found
}
