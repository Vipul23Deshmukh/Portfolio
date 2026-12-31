export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm'

export interface WeatherState {
  kind: WeatherKind
  cloudCover: number // 0..1
  rainIntensity: number // 0..1
  lightningFlash: number // 0..1
  sunMultiplier: number
  fogTintHex: string
}

export const WEATHER_LABELS: Record<WeatherKind, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Gentle Rain',
  storm: 'Thunderstorm',
}

export const WEATHER_SEQUENCE: WeatherKind[] = ['clear', 'cloudy', 'rain', 'clear', 'storm', 'cloudy']

export function createInitialWeatherState(): WeatherState {
  return {
    kind: 'clear',
    cloudCover: 0,
    rainIntensity: 0,
    lightningFlash: 0,
    sunMultiplier: 1,
    fogTintHex: '#8d99b3',
  }
}

export function targetForWeather(kind: WeatherKind): {
  cloudCover: number
  rainIntensity: number
  sunMultiplier: number
} {
  if (kind === 'cloudy') return { cloudCover: 0.65, rainIntensity: 0, sunMultiplier: 0.72 }
  if (kind === 'rain') return { cloudCover: 0.85, rainIntensity: 0.7, sunMultiplier: 0.56 }
  if (kind === 'storm') return { cloudCover: 1.0, rainIntensity: 1.0, sunMultiplier: 0.42 }
  return { cloudCover: 0, rainIntensity: 0, sunMultiplier: 1.0 }
}
