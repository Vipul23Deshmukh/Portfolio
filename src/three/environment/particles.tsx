import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  ShaderMaterial,
  SpriteMaterial,
  type Group,
} from 'three'
import { glowTexture } from './textures'
import { heightAt, mulberry32 } from './terrainMath'
import { WORLD } from '@/data/world'

/* ------------------------------------------------------------------ */
/* Soft glow sprite (fake bloom for lanterns, windows, fireflies)      */
/* ------------------------------------------------------------------ */

export function GlowSprite({
  position,
  scale = 1.6,
  color = '#ffc978',
  opacity = 0.8,
}: {
  position: [number, number, number]
  scale?: number
  color?: string
  opacity?: number
}) {
  const material = useMemo(
    () =>
      new SpriteMaterial({
        map: glowTexture(),
        color: new Color(color),
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [color, opacity],
  )
  return <sprite position={position} scale={[scale, scale, 1]} material={material} renderOrder={5} />
}

/* ------------------------------------------------------------------ */
/* Pollen / light motes drifting on the breeze                         */
/* ------------------------------------------------------------------ */

const pollenVertex = /* glsl */ `
  uniform float uTime;
  attribute vec3 aSeed;
  attribute float aSize;
  varying float vTwinkle;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.33 + aSeed.x * 6.2831 + position.z * 0.11) * 1.8;
    p.y += sin(uTime * 0.57 + aSeed.y * 6.2831 + position.x * 0.19) * 0.85;
    p.z += cos(uTime * 0.29 + aSeed.z * 6.2831 + position.x * 0.13) * 1.8;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (95.0 / max(1.0, -mv.z));
    vTwinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aSeed.x * 21.0 + aSeed.z * 9.0);
  }
`

const pollenFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTwinkle;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.06, d) * vTwinkle * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`

export function PollenField({ count = 420 }: { count?: number }) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(8123)
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * 58
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      positions[i * 3] = x
      positions[i * 3 + 1] = heightAt(x, z) + 0.6 + rng() * 5.5
      positions[i * 3 + 2] = z
      seeds[i * 3] = rng()
      seeds[i * 3 + 1] = rng()
      seeds[i * 3 + 2] = rng()
      sizes[i] = 1.2 + rng() * 2.4
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(positions, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seeds, 3))
    geo.setAttribute('aSize', new BufferAttribute(sizes, 1))
    const mat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new Color('#ffe9ae') },
        uOpacity: { value: 0.85 },
      },
      vertexShader: pollenVertex,
      fragmentShader: pollenFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    })
    return { geometry: geo, material: mat }
  }, [count])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
}

/* ------------------------------------------------------------------ */
/* Rising soft puffs (waterfall mist, chimney smoke, campfire embers)   */
/* ------------------------------------------------------------------ */

const puffVertex = /* glsl */ `
  uniform float uTime;
  uniform vec3 uOrigin;
  uniform float uRadius;
  uniform float uRise;
  uniform float uSpread;
  uniform float uSpeed;
  uniform float uSize;
  uniform float uPointScale;
  attribute vec4 aSeed;
  varying float vLife;
  void main() {
    float life = fract(uTime * uSpeed * (0.7 + aSeed.w * 0.6) + aSeed.z);
    float ang = aSeed.x * 6.28318;
    float rad = uRadius * (0.2 + aSeed.y) * (0.35 + life);
    vec3 p = uOrigin;
    p.x += cos(ang) * rad + sin(uTime * 0.6 + aSeed.z * 11.0) * uSpread * life;
    p.z += sin(ang) * rad * 0.8;
    p.y += life * uRise * (0.65 + aSeed.w * 0.7);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = uSize * (0.45 + life * 1.6) * (0.65 + aSeed.w * 0.7);
    gl_PointSize = size * (uPointScale / max(1.0, -mv.z));
    vLife = smoothstep(0.0, 0.16, life) * (1.0 - smoothstep(0.5, 1.0, life));
  }
`

const puffFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vLife;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float soft = smoothstep(0.5, 0.05, d);
    float a = soft * vLife * uOpacity;
    if (a < 0.005) discard;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`

interface PuffsProps {
  origin: [number, number, number]
  count?: number
  radius?: number
  rise?: number
  spread?: number
  speed?: number
  size?: number
  color?: string
  opacity?: number
  additive?: boolean
  pointScale?: number
}

/**
 * GPU point-sprite puffs. All motion (rise, spread, fade, size growth) happens
 * in the vertex shader, so the CPU cost per frame is a single uniform update.
 */
export function Puffs({
  origin,
  count = 36,
  radius = 1.4,
  rise = 2.6,
  spread = 0.6,
  speed = 0.3,
  size = 1.2,
  color = '#eaf8ff',
  opacity = 0.5,
  additive = false,
  pointScale = 620,
}: PuffsProps) {
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(Math.round(origin[0] * 37 + origin[2] * 61 + count))
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = rng()
      seeds[i * 4 + 1] = rng()
      seeds[i * 4 + 2] = rng()
      seeds[i * 4 + 3] = rng()
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(positions, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seeds, 4))
    const mat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOrigin: { value: origin },
        uRadius: { value: radius },
        uRise: { value: rise },
        uSpread: { value: spread },
        uSpeed: { value: speed },
        uSize: { value: size },
        uPointScale: { value: pointScale },
        uColor: { value: new Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: puffVertex,
      fragmentShader: puffFragment,
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
      fog: false,
    })
    return { geometry: geo, material: mat }
  }, [count, origin, radius, rise, spread, speed, size, color, opacity, additive, pointScale])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />
}

/** A small cluster of drifting fireflies around a point (used near the riverbank). */
export function Fireflies({ center, count = 26 }: { center: [number, number, number]; count?: number }) {
  const groupRef = useRef<Group>(null)
  const { geometry, material } = useMemo(() => {
    const rng = mulberry32(4411)
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = center[0] + (rng() - 0.5) * 14
      positions[i * 3 + 1] = WORLD.waterLevel + 0.8 + rng() * 2.6
      positions[i * 3 + 2] = center[2] + (rng() - 0.5) * 14
      seeds[i * 3] = rng()
      seeds[i * 3 + 1] = rng()
      seeds[i * 3 + 2] = rng()
      sizes[i] = 2.2 + rng() * 2.8
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(positions, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seeds, 3))
    geo.setAttribute('aSize', new BufferAttribute(sizes, 1))
    const mat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new Color('#d8ff9e') },
        uOpacity: { value: 0.9 },
      },
      vertexShader: pollenVertex,
      fragmentShader: pollenFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    })
    return { geometry: geo, material: mat }
  }, [center, count])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.15
    }
  })

  return (
    <group ref={groupRef}>
      <points geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
    </group>
  )
}
