import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, CylinderGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'
import { PORTFOLIO_DESTINATIONS } from '@/data/destinations'
import { heightAt, mulberry32 } from './terrainMath'

const dummy = new Object3D()

interface Stone {
  x: number
  y: number
  z: number
  s: number
  ry: number
  c: Color
}

function buildGuideStones(): Stone[] {
  const rng = mulberry32(4404)
  const stones: Stone[] = []
  const origin = { x: 0, z: 8 }

  for (const dest of PORTFOLIO_DESTINATIONS) {
    const dx = dest.x - origin.x
    const dz = dest.z - origin.z
    const len = Math.hypot(dx, dz) || 1
    const steps = Math.max(4, Math.floor(len / 4.8))

    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const x = origin.x + dx * t + (rng() - 0.5) * 0.9
      const z = origin.z + dz * t + (rng() - 0.5) * 0.9
      if (Math.hypot(x - dest.x, z - dest.z) < dest.radius + 1.2) continue
      if (Math.hypot(x - origin.x, z - origin.z) < 2.2) continue
      stones.push({
        x,
        y: heightAt(x, z) + 0.03,
        z,
        s: 0.2 + rng() * 0.16,
        ry: rng() * Math.PI * 2,
        c: new Color().setHSL(0.1, 0.08, 0.54 + rng() * 0.1),
      })
    }
  }

  return stones
}

export function DestinationGuides() {
  const stones = useMemo(buildGuideStones, [])
  const geom = useMemo(() => new CylinderGeometry(0.24, 0.32, 0.12, 6), [])
  const mat = useMemo(() => new MeshStandardMaterial({ color: '#d4cdc0', roughness: 0.96, metalness: 0.01, vertexColors: true }), [])
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    stones.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z)
      dummy.rotation.set(0, s.ry, 0)
      dummy.scale.set(s.s, 1, s.s * 0.85)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, s.c)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [stones])

  return <instancedMesh ref={ref} args={[geom, mat, stones.length]} castShadow receiveShadow />
}
