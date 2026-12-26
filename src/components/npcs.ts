export type NpcId = 'hana' | 'ren' | 'kuro' | 'airi' | 'sora' | 'takeshi'

export interface NpcSpec {
  id: NpcId
  name: string
  role: string
  districtName: string
  x: number
  z: number
  fixedY?: number
  rotationY: number
  hairColor: string
  outfitPrimary: string
  outfitSecondary: string
  accentColor: string
  accessory: 'fan' | 'spyglass' | 'scroll' | 'orb' | 'kitsune' | 'staff'
  greeting: string
  districtIntro: string
  futureMiniGameTitle: string
  futureMiniGameTeaser: string
}

export const NPCS: NpcSpec[] = [
  {
    id: 'hana',
    name: 'Hana',
    role: 'Village Tea Master',
    districtName: 'Sakura Village',
    x: -30.4,
    z: 25.5,
    rotationY: -0.65,
    hairColor: '#2c2238',
    outfitPrimary: '#f2a7bb',
    outfitSecondary: '#f7efe6',
    accentColor: '#eab664',
    accessory: 'fan',
    greeting: 'Welcome to Sakura Village, traveler. Care for a warm cup of sencha under the blossoms?',
    districtIntro:
      'This quiet southwest quarter is where visitors unwind among lantern-lit machiya cottages and drifting petals.',
    futureMiniGameTitle: 'Lantern Lighting & Petal Memory',
    futureMiniGameTeaser:
      'Soon you will be able to light festival paper lanterns in sequence and catch drifting sakura blessings.',
  },
  {
    id: 'ren',
    name: 'Captain Ren',
    role: 'Harbor Navigator',
    districtName: 'Adventure Harbor',
    x: 35.5,
    z: 36.2,
    fixedY: 0.76,
    rotationY: -0.25,
    hairColor: '#24304a',
    outfitPrimary: '#1f4e5f',
    outfitSecondary: '#f0e7db',
    accentColor: '#eab664',
    accessory: 'spyglass',
    greeting: 'Fair winds and calm tides! The bay is crystal clear from the pier today.',
    districtIntro:
      'Adventure Harbor connects our island to distant shores—watch the wasen boat bobbing beside the beacon.',
    futureMiniGameTitle: 'Paper Boat Voyage',
    futureMiniGameTeaser:
      'Soon you can fold and launch paper boats across the harbor currents, guiding them through glowing buoys.',
  },
  {
    id: 'kuro',
    name: 'Kuro',
    role: 'Systems Architect Monk',
    districtName: 'Engineering Garden',
    x: 41.4,
    z: -2.3,
    rotationY: 1.45,
    hairColor: '#a8b0bf',
    outfitPrimary: '#2a5c55',
    outfitSecondary: '#e5ddd0',
    accentColor: '#dca552',
    accessory: 'scroll',
    greeting: 'Observe the waterwheel and the raked gravel—clean architecture flows just like water.',
    districtIntro:
      'The Engineering Garden celebrates balanced systems, from the bamboo shishi-odoshi to the stone karesansui.',
    futureMiniGameTitle: 'Water-Channel Harmony',
    futureMiniGameTeaser:
      'Soon you can align bamboo aqueducts and stepping stones to route spring water smoothly through the garden.',
  },
  {
    id: 'airi',
    name: 'Airi',
    role: 'AI Sanctuary Scholar',
    districtName: 'AI Research Sanctuary',
    x: 31.4,
    z: -24.7,
    rotationY: 0.78,
    hairColor: '#e8ecf7',
    outfitPrimary: '#413269',
    outfitSecondary: '#1ecad3',
    accentColor: '#ffe09e',
    accessory: 'orb',
    greeting: 'Greetings, explorer! The observatory runes are resonating brightly tonight.',
    districtIntro:
      'Here in the AI Research Sanctuary, we study neural constellations and the spirit behind projects like Syvi.',
    futureMiniGameTitle: 'Constellation Resonance',
    futureMiniGameTeaser:
      'Soon you will connect starlit rune nodes around the observatory to harmonize the sanctuary core.',
  },
  {
    id: 'sora',
    name: 'Sora',
    role: 'Kitsune Trail Poet',
    districtName: 'Hidden Bamboo Trail',
    x: -43.0,
    z: -18.6,
    rotationY: 0.85,
    hairColor: '#8c3b32',
    outfitPrimary: '#c92e42',
    outfitSecondary: '#f5ede2',
    accentColor: '#eab664',
    accessory: 'kitsune',
    greeting: 'Shh... listen to the bamboo leaves. Only patient travelers find this mossy shrine.',
    districtIntro:
      'The Hidden Bamboo Trail winds through firefly glades and twin kitsune guardians high above the western cove.',
    futureMiniGameTitle: 'Firefly & Shrine Stamp',
    futureMiniGameTeaser:
      'Soon you can collect hidden forest stamps and guide lost fireflies back to the mossy shrine.',
  },
  {
    id: 'takeshi',
    name: 'Master Takeshi',
    role: 'Dojo Sensei',
    districtName: 'Mountain Training Grounds',
    x: -2.5,
    z: -45.4,
    rotationY: 0.0,
    hairColor: '#1f1b2b',
    outfitPrimary: '#7d2230',
    outfitSecondary: '#2a2438',
    accentColor: '#eab664',
    accessory: 'staff',
    greeting: 'You made it up the mountain pass! Catch your breath and take in the view.',
    districtIntro:
      'The Mountain Training Grounds are dedicated to focus, balance, and agility—no combat, only mastery of movement.',
    futureMiniGameTitle: 'Torii Agility Run',
    futureMiniGameTeaser:
      'Soon you can test your movement across the ceremonial balance posts and mountain torii gates.',
  },
]
