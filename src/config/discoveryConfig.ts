export interface ScenicDiscovery {
  id: string
  name: string
  description: string
  x: number
  z: number
}

export const SCENIC_DISCOVERIES: ScenicDiscovery[] = [
  {
    id: 'lotus-alcove',
    name: 'Lotus Moss Alcove',
    description: 'A quiet lantern-lit garden tucked beside Sakura Village’s southern cove.',
    x: -17.5,
    z: 29.5,
  },
  {
    id: 'bamboo-shrine',
    name: 'Whispering Bamboo Shrine',
    description: 'A peaceful mossy bluff overlooking the western bamboo glade.',
    x: -36.5,
    z: -26.5,
  },
  {
    id: 'tidepool-perch',
    name: 'Tidepool Starlight Perch',
    description: 'A serene eastern cliff viewpoint watching the waves below.',
    x: 42.5,
    z: 12.5,
  },
]
