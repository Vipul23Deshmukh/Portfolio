import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { heightAt } from './terrainMath'
import { signTexture, woodTexture } from './textures'
import { GlowSprite } from './particles'

const LAMP_POSTS: Array<{ x: number; z: number; rot: number }> = [
  { x: 11.25, z: 27.3, rot: 2.4 },
  { x: 1.75, z: 18.6, rot: 2.9 },
  { x: -4.95, z: 8.7, rot: 3.4 },
  { x: -2.35, z: -2.1, rot: 4.0 },
]

function LampPost({ x, z, rot }: { x: number; z: number; rot: number }) {
  const y = useMemo(() => heightAt(x, z), [x, z])
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {/* stone footing */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.34, 0.32, 8]} />
        <meshStandardMaterial color="#8c887c" roughness={0.95} />
      </mesh>
      {/* post */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.11, 2.7, 8]} />
        <meshStandardMaterial color="#5b4028" roughness={0.9} />
      </mesh>
      {/* arm */}
      <mesh position={[0.2, 2.78, 0]} rotation={[0, 0, 0.1]} castShadow>
        <boxGeometry args={[0.62, 0.07, 0.07]} />
        <meshStandardMaterial color="#4b3420" roughness={0.9} />
      </mesh>
      {/* hanging lantern */}
      <group position={[0.44, 2.44, 0]}>
        <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.085, 0.02, 5, 10]} />
          <meshStandardMaterial color="#2c3037" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.26, 0.36, 0.26]} />
          <meshStandardMaterial color="#ffd993" emissive="#ffab3d" emissiveIntensity={2.8} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.34, 0.06, 0.34]} />
          <meshStandardMaterial color="#2c3037" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[0.3, 0.05, 0.3]} />
          <meshStandardMaterial color="#2c3037" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      <GlowSprite position={[0.44, 2.44, 0]} scale={1.7} opacity={0.55} />
    </group>
  )
}

function Signboard() {
  const x = -1.45
  const z = 6.05
  const y = heightAt(x, z)
  const yaw = 0.45 // faces the approaching visitor from the spawn meadow

  const frontMat = useMemo(
    () =>
      new MeshStandardMaterial({
        map: signTexture(),
        roughness: 0.85,
        metalness: 0,
        emissive: '#2a1c0c',
        emissiveIntensity: 0.35,
      }),
    [],
  )
  const frameMat = useMemo(() => {
    return new MeshStandardMaterial({ map: woodTexture(1, 1), color: '#a98a68', roughness: 0.9 })
  }, [])
  const darkMat = useMemo(
    () => new MeshStandardMaterial({ color: '#4c3520', roughness: 0.9 }),
    [],
  )

  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      {/* Post */}
      <mesh position={[0, 1.25, 0]} material={darkMat} castShadow>
        <cylinderGeometry args={[0.11, 0.15, 2.5, 8]} />
      </mesh>
      {/* Board body */}
      <mesh position={[0, 2.28, 0]} material={frameMat} castShadow>
        <boxGeometry args={[2.25, 1.16, 0.12]} />
      </mesh>
      {/* Face */}
      <mesh position={[0, 2.28, 0.064]} material={frontMat}>
        <planeGeometry args={[2.15, 1.06]} />
      </mesh>
      {/* Little shingle cap */}
      <mesh position={[0, 2.92, 0.02]} rotation={[0.12, 0, 0]} material={darkMat} castShadow>
        <boxGeometry args={[2.5, 0.09, 0.42]} />
      </mesh>
      <mesh position={[0, 2.96, 0.0]} rotation={[-0.1, 0, 0]} material={darkMat}>
        <boxGeometry args={[2.46, 0.07, 0.36]} />
      </mesh>
      {/* Base stones */}
      <mesh position={[0.24, 0.12, 0.14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#8d887c" roughness={0.95} />
      </mesh>
      <mesh position={[-0.22, 0.1, -0.06]} rotation={[0.3, 0.6, 0.1]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#7a766b" roughness={0.95} />
      </mesh>
    </group>
  )
}

function FenceSegment({ ax, az, bx, bz }: { ax: number; az: number; bx: number; bz: number }) {
  const data = useMemo(() => {
    const ay = heightAt(ax, az)
    const by = heightAt(bx, bz)
    const dx = bx - ax
    const dz = bz - az
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(-dz, dx)
    return {
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      midX: (ax + bx) / 2,
      midY: (ay + by) / 2,
      midZ: (az + bz) / 2,
      len,
      yaw,
    }
  }, [ax, az, bx, bz])

  const wood = useMemo(() => new MeshStandardMaterial({ color: '#6b4c30', roughness: 0.92 }), [])

  return (
    <group>
      {/* Posts */}
      <mesh position={[data.ax, data.ay + 0.55, data.az]} material={wood} castShadow>
        <boxGeometry args={[0.16, 1.25, 0.16]} />
      </mesh>
      <mesh position={[data.bx, data.by + 0.55, data.bz]} material={wood} castShadow>
        <boxGeometry args={[0.16, 1.25, 0.16]} />
      </mesh>
      {/* Rails (follow the slope roughly via midpoint + tilt) */}
      <group position={[data.midX, data.midY, data.midZ]} rotation={[0, data.yaw, 0]}>
        <group rotation={[0, 0, Math.atan2(data.by - data.ay, data.len)]}>
          <mesh position={[0, 0.92, 0]} material={wood} castShadow>
            <boxGeometry args={[data.len, 0.1, 0.09]} />
          </mesh>
          <mesh position={[0, 0.5, 0]} material={wood} castShadow>
            <boxGeometry args={[data.len, 0.1, 0.09]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function Crate({ x, z, size, rot, stacked }: { x: number; z: number; size: number; rot: number; stacked?: boolean }) {
  const y = heightAt(x, z)
  const mat = useMemo(
    () => new MeshStandardMaterial({ map: woodTexture(1, 1), color: '#c9a47e', roughness: 0.9 }),
    [],
  )
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, size / 2 + 0.02, 0]} material={mat} castShadow receiveShadow>
        <boxGeometry args={[size, size, size]} />
      </mesh>
      {/* corner slats */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (size / 2 - 0.04), size / 2 + 0.02, size / 2 + 0.012]} material={mat} castShadow>
          <boxGeometry args={[0.09, size, 0.04]} />
        </mesh>
      ))}
      {stacked && (
        <mesh position={[0.08, size * 1.5 + 0.04, -0.05]} rotation={[0, 0.4, 0]} material={mat} castShadow>
          <boxGeometry args={[size * 0.78, size * 0.78, size * 0.78]} />
        </mesh>
      )}
    </group>
  )
}

function Barrel({ x, z }: { x: number; z: number }) {
  const y = heightAt(x, z)
  const wood = useMemo(
    () => new MeshStandardMaterial({ map: woodTexture(1, 1), color: '#b98f66', roughness: 0.88 }),
    [],
  )
  const iron = useMemo(() => new MeshStandardMaterial({ color: '#3b3d42', roughness: 0.5, metalness: 0.6 }), [])
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.46, 0]} material={wood} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.31, 0.92, 14]} />
      </mesh>
      <mesh position={[0, 0.93, 0]} material={wood}>
        <cylinderGeometry args={[0.3, 0.3, 0.04, 14]} />
      </mesh>
      {[0.16, 0.46, 0.76].map((h, i) => (
        <mesh key={i} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={iron}>
          <torusGeometry args={[0.335, 0.022, 6, 18]} />
        </mesh>
      ))}
    </group>
  )
}

export function Props() {
  return (
    <group name="props">
      {LAMP_POSTS.map((p, i) => (
        <LampPost key={i} {...p} />
      ))}
      <Signboard />
      <FenceSegment ax={-9.4} az={-4.9} bx={-6.5} bz={-4.3} />
      <FenceSegment ax={-2.2} az={-3.5} bx={0.7} bz={-4.1} />
      <FenceSegment ax={0.7} az={-4.1} bx={3.3} bz={-5.4} />
      <Crate x={-0.9} z={-12.6} size={0.78} rot={0.6} stacked />
      <Crate x={-1.9} z={-12.9} size={0.62} rot={1.3} />
      <Barrel x={0.0} z={-11.9} />
      <Barrel x={0.65} z={-12.7} />
    </group>
  )
}
