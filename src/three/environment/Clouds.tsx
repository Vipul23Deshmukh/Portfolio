import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, SRGBColorSpace, SpriteMaterial, type Group } from 'three'
import { cloudTexture } from './textures'
import { mulberry32 } from './terrainMath'

interface CloudDef {
  angle: number
  radius: number
  y: number
  scaleX: number
  scaleY: number
  opacity: number
  rotation: number
  color: string
}

function buildClouds(): CloudDef[] {
  const rng = mulberry32(3301)
  const clouds: CloudDef[] = []
  const palette = ['#ffffff', '#fff7ef', '#f3f6ff', '#fff2e2', '#eef4ff']

  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.35
    const radius = 78 + rng() * 92
    const scaleX = 44 + rng() * 44
    clouds.push({
      angle,
      radius,
      y: 42 + rng() * 30 + radius * 0.08,
      scaleX,
      scaleY: scaleX * (0.34 + rng() * 0.14),
      opacity: 0.55 + rng() * 0.3,
      rotation: (rng() - 0.5) * 0.25,
      color: palette[Math.floor(rng() * palette.length)],
    })
  }
  return clouds
}

/** Slow-drifting billboard clouds built from a single procedural texture. */
export function Clouds() {
  const groupRef = useRef<Group>(null)
  const defs = useMemo(buildClouds, [])

  const materials = useMemo(() => {
    const map = cloudTexture()
    return defs.map(
      (c) =>
        new SpriteMaterial({
          map,
          color: new Color().setStyle(c.color, SRGBColorSpace),
          transparent: true,
          opacity: c.opacity,
          depthWrite: false,
          fog: false,
          rotation: c.rotation,
        }),
    )
  }, [defs])

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return
    group.rotation.y += Math.min(delta, 0.05) * 0.0035
  })

  return (
    <group ref={groupRef} name="clouds">
      {defs.map((c, i) => {
        const x = Math.cos(c.angle) * c.radius
        const z = Math.sin(c.angle) * c.radius
        return (
          <sprite
            key={i}
            position={[x, c.y, z]}
            scale={[c.scaleX, c.scaleY, 1]}
            material={materials[i]}
            renderOrder={-5}
          />
        )
      })}
    </group>
  )
}
