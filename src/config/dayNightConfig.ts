import * as THREE from 'three'

export const DEFAULT_DAY_DURATION_SECONDS = 180 // 3 real-world minutes = 24 in-game hours
export const INITIAL_WORLD_HOUR = 17.5 // Start at 17:30 (warm golden sunset)

export interface WorldLightingState {
  hour: number
  sunDir: THREE.Vector3
  sunPos: THREE.Vector3
  moonDir: THREE.Vector3
  skyTop: THREE.Color
  skyUpper: THREE.Color
  skyMid: THREE.Color
  skyHorizon: THREE.Color
  fogColor: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiIntensity: number
  sunColor: THREE.Color
  sunIntensity: number
  rimIntensity: number
  fillIntensity: number
  lanternFactor: number
  starOpacity: number
  moonOpacity: number
  waterDeep: THREE.Color
  waterShallow: THREE.Color
  waterSkyReflect: THREE.Color
  waterSunset: THREE.Color
}

interface TimeKeyframe {
  hour: number
  skyTop: string
  skyUpper: string
  skyMid: string
  skyHorizon: string
  fog: string
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sunColor: string
  sunIntensity: number
  rimIntensity: number
  fillIntensity: number
  lanternFactor: number
  starOpacity: number
  moonOpacity: number
  waterDeep: string
  waterShallow: string
  waterSkyReflect: string
  waterSunset: string
}

const KEYFRAMES: TimeKeyframe[] = [
  {
    hour: 0,
    skyTop: '#08091c',
    skyUpper: '#131636',
    skyMid: '#1f234d',
    skyHorizon: '#2a2e5c',
    fog: '#1b2042',
    hemiSky: '#6376b8',
    hemiGround: '#141a2e',
    hemiIntensity: 0.45,
    sunColor: '#9fb4ff',
    sunIntensity: 0.45,
    rimIntensity: 0.25,
    fillIntensity: 0.45,
    lanternFactor: 1.0,
    starOpacity: 1.0,
    moonOpacity: 1.0,
    waterDeep: '#092e42',
    waterShallow: '#13576b',
    waterSkyReflect: '#495a94',
    waterSunset: '#9bb2ff',
  },
  {
    hour: 5.5,
    skyTop: '#24234f',
    skyUpper: '#5c4678',
    skyMid: '#cf7c94',
    skyHorizon: '#ffbe8a',
    fog: '#c98ca6',
    hemiSky: '#ffc9b5',
    hemiGround: '#24354d',
    hemiIntensity: 0.78,
    sunColor: '#ffbe85',
    sunIntensity: 1.25,
    rimIntensity: 0.65,
    fillIntensity: 0.55,
    lanternFactor: 0.7,
    starOpacity: 0.25,
    moonOpacity: 0.2,
    waterDeep: '#0f5c6e',
    waterShallow: '#219aa6',
    waterSkyReflect: '#d998b8',
    waterSunset: '#ffbe85',
  },
  {
    hour: 8.5,
    skyTop: '#2a6cb8',
    skyUpper: '#559be0',
    skyMid: '#96cdf2',
    skyHorizon: '#dff4ff',
    fog: '#b8e0f5',
    hemiSky: '#e8f6ff',
    hemiGround: '#325263',
    hemiIntensity: 1.08,
    sunColor: '#fff3d6',
    sunIntensity: 1.85,
    rimIntensity: 0.45,
    fillIntensity: 0.55,
    lanternFactor: 0.12,
    starOpacity: 0.0,
    moonOpacity: 0.0,
    waterDeep: '#0e748c',
    waterShallow: '#24c4cc',
    waterSkyReflect: '#bfe8ff',
    waterSunset: '#fff3d6',
  },
  {
    hour: 12.5,
    skyTop: '#1f5fad',
    skyUpper: '#4c94db',
    skyMid: '#8ecbf0',
    skyHorizon: '#e4f7ff',
    fog: '#c2e8fa',
    hemiSky: '#f0faff',
    hemiGround: '#385c6b',
    hemiIntensity: 1.15,
    sunColor: '#fff8e8',
    sunIntensity: 2.05,
    rimIntensity: 0.35,
    fillIntensity: 0.5,
    lanternFactor: 0.08,
    starOpacity: 0.0,
    moonOpacity: 0.0,
    waterDeep: '#0f7e96',
    waterShallow: '#2ad4db',
    waterSkyReflect: '#cceeff',
    waterSunset: '#fff8e8',
  },
  {
    hour: 16.0,
    skyTop: '#355c96',
    skyUpper: '#7084b8',
    skyMid: '#d6a4c2',
    skyHorizon: '#ffe4b8',
    fog: '#dfb8cc',
    hemiSky: '#ffe8d4',
    hemiGround: '#2c465c',
    hemiIntensity: 1.04,
    sunColor: '#ffdfa8',
    sunIntensity: 1.9,
    rimIntensity: 0.72,
    fillIntensity: 0.58,
    lanternFactor: 0.25,
    starOpacity: 0.0,
    moonOpacity: 0.0,
    waterDeep: '#0f6c7e',
    waterShallow: '#22b2bd',
    waterSkyReflect: '#e6b8d2',
    waterSunset: '#ffd8a8',
  },
  {
    hour: 18.0,
    skyTop: '#4f3f7a',
    skyUpper: '#9a6cb0',
    skyMid: '#f292b2',
    skyHorizon: '#ffd394',
    fog: '#dfa3c2',
    hemiSky: '#ffd8c2',
    hemiGround: '#263e54',
    hemiIntensity: 1.0,
    sunColor: '#ffd2a1',
    sunIntensity: 1.85,
    rimIntensity: 0.95,
    fillIntensity: 0.62,
    lanternFactor: 0.85,
    starOpacity: 0.12,
    moonOpacity: 0.15,
    waterDeep: '#0f6c7e',
    waterShallow: '#1fa9b5',
    waterSkyReflect: '#e6a6c9',
    waterSunset: '#ffc987',
  },
  {
    hour: 20.0,
    skyTop: '#13112e',
    skyUpper: '#282252',
    skyMid: '#4c3266',
    skyHorizon: '#784469',
    fog: '#31234a',
    hemiSky: '#8c7ec2',
    hemiGround: '#181e36',
    hemiIntensity: 0.58,
    sunColor: '#a8b8ff',
    sunIntensity: 0.6,
    rimIntensity: 0.35,
    fillIntensity: 0.52,
    lanternFactor: 1.0,
    starOpacity: 0.85,
    moonOpacity: 0.85,
    waterDeep: '#0b384d',
    waterShallow: '#17687c',
    waterSkyReflect: '#655996',
    waterSunset: '#b8a8ff',
  },
  {
    hour: 24.0,
    skyTop: '#08091c',
    skyUpper: '#131636',
    skyMid: '#1f234d',
    skyHorizon: '#2a2e5c',
    fog: '#1b2042',
    hemiSky: '#6376b8',
    hemiGround: '#141a2e',
    hemiIntensity: 0.45,
    sunColor: '#9fb4ff',
    sunIntensity: 0.45,
    rimIntensity: 0.25,
    fillIntensity: 0.45,
    lanternFactor: 1.0,
    starOpacity: 1.0,
    moonOpacity: 1.0,
    waterDeep: '#092e42',
    waterShallow: '#13576b',
    waterSkyReflect: '#495a94',
    waterSunset: '#9bb2ff',
  },
]

const tmpColorA = new THREE.Color()
const tmpColorB = new THREE.Color()

function lerpHex(out: THREE.Color, hexA: string, hexB: string, t: number) {
  tmpColorA.set(hexA)
  tmpColorB.set(hexB)
  out.lerpColors(tmpColorA, tmpColorB, t)
}

export function createInitialWorldLightingState(): WorldLightingState {
  const state: WorldLightingState = {
    hour: INITIAL_WORLD_HOUR,
    sunDir: new THREE.Vector3(-0.46, 0.21, -0.86).normalize(),
    sunPos: new THREE.Vector3(-34, 36, 24),
    moonDir: new THREE.Vector3(0.46, 0.35, -0.82).normalize(),
    skyTop: new THREE.Color('#4f3f7a'),
    skyUpper: new THREE.Color('#9a6cb0'),
    skyMid: new THREE.Color('#f292b2'),
    skyHorizon: new THREE.Color('#ffd394'),
    fogColor: new THREE.Color('#dfa3c2'),
    hemiSky: new THREE.Color('#ffd8c2'),
    hemiGround: new THREE.Color('#263e54'),
    hemiIntensity: 1.0,
    sunColor: new THREE.Color('#ffd2a1'),
    sunIntensity: 1.85,
    rimIntensity: 0.95,
    fillIntensity: 0.62,
    lanternFactor: 0.85,
    starOpacity: 0.12,
    moonOpacity: 0.15,
    waterDeep: new THREE.Color('#0f6c7e'),
    waterShallow: new THREE.Color('#1fa9b5'),
    waterSkyReflect: new THREE.Color('#e6a6c9'),
    waterSunset: new THREE.Color('#ffc987'),
  }
  computeWorldTimeState(INITIAL_WORLD_HOUR, state)
  return state
}

export function computeWorldTimeState(hour24: number, out: WorldLightingState): void {
  const h = ((hour24 % 24) + 24) % 24
  out.hour = h

  let k0 = KEYFRAMES[0]
  let k1 = KEYFRAMES[KEYFRAMES.length - 1]
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i]
      k1 = KEYFRAMES[i + 1]
      break
    }
  }

  const span = Math.max(0.001, k1.hour - k0.hour)
  const rawT = Math.max(0, Math.min(1, (h - k0.hour) / span))
  const t = rawT * rawT * (3 - 2 * rawT)

  lerpHex(out.skyTop, k0.skyTop, k1.skyTop, t)
  lerpHex(out.skyUpper, k0.skyUpper, k1.skyUpper, t)
  lerpHex(out.skyMid, k0.skyMid, k1.skyMid, t)
  lerpHex(out.skyHorizon, k0.skyHorizon, k1.skyHorizon, t)
  lerpHex(out.fogColor, k0.fog, k1.fog, t)
  lerpHex(out.hemiSky, k0.hemiSky, k1.hemiSky, t)
  lerpHex(out.hemiGround, k0.hemiGround, k1.hemiGround, t)
  lerpHex(out.sunColor, k0.sunColor, k1.sunColor, t)
  lerpHex(out.waterDeep, k0.waterDeep, k1.waterDeep, t)
  lerpHex(out.waterShallow, k0.waterShallow, k1.waterShallow, t)
  lerpHex(out.waterSkyReflect, k0.waterSkyReflect, k1.waterSkyReflect, t)
  lerpHex(out.waterSunset, k0.waterSunset, k1.waterSunset, t)

  out.hemiIntensity = k0.hemiIntensity + (k1.hemiIntensity - k0.hemiIntensity) * t
  out.sunIntensity = k0.sunIntensity + (k1.sunIntensity - k0.sunIntensity) * t
  out.rimIntensity = k0.rimIntensity + (k1.rimIntensity - k0.rimIntensity) * t
  out.fillIntensity = k0.fillIntensity + (k1.fillIntensity - k0.fillIntensity) * t
  out.lanternFactor = k0.lanternFactor + (k1.lanternFactor - k0.lanternFactor) * t
  out.starOpacity = k0.starOpacity + (k1.starOpacity - k0.starOpacity) * t
  out.moonOpacity = k0.moonOpacity + (k1.moonOpacity - k0.moonOpacity) * t

  // Sun arc: rises at 6:00 (+X), peaks at 12:00 (+Y), sets at 18:00 (-X, -Z)
  const dayAngle = ((h - 6) / 24) * Math.PI * 2
  const sunElev = Math.sin(dayAngle)
  const sunHoriz = Math.cos(dayAngle)
  out.sunDir.set(-sunHoriz * 0.65, Math.max(-0.25, sunElev * 0.85), -0.72).normalize()

  // Directional light follows sun during day and moon during night for crisp shadows
  if (sunElev >= -0.05) {
    out.sunPos.set(out.sunDir.x * 58, Math.max(12, out.sunDir.y * 58), out.sunDir.z * 58)
  } else {
    out.sunPos.set(28, 38, -32)
  }

  // Moon rises in the opposite arc at night
  const moonElev = -sunElev
  out.moonDir.set(sunHoriz * 0.52, Math.max(0.08, moonElev * 0.78), -0.76).normalize()
}

export function formatInGameTime(hour24: number): { timeText: string; periodLabel: string } {
  const hNorm = ((hour24 % 24) + 24) % 24
  const hh = Math.floor(hNorm)
  const mm = Math.floor((hNorm - hh) * 60)
  const timeText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`

  let periodLabel = 'Night'
  if (hNorm >= 5 && hNorm < 7) periodLabel = 'Dawn'
  else if (hNorm >= 7 && hNorm < 11.5) periodLabel = 'Morning'
  else if (hNorm >= 11.5 && hNorm < 16.5) periodLabel = 'Daytime'
  else if (hNorm >= 16.5 && hNorm < 19) periodLabel = 'Sunset'
  else if (hNorm >= 19 && hNorm < 21) periodLabel = 'Dusk'

  return { timeText, periodLabel }
}
