import { useMemo } from 'react'
import {
  BallCollider,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
} from '@react-three/rapier'
import { BUILDING, WORLD } from '@/data/world'
import { buildingPlateauY, POOL } from '@/three/environment/terrainMath'
import { getRockLayout, getTreeLayout } from '@/three/environment/worldLayout'
import { STRUCTURE_GROUPS, TREE_GROUPS } from './collisionGroups'

/**
 * Static physics for the handcrafted world:
 *  - Wayfarer's Rest tower + cottage
 *  - Tree trunks (thin cylinders)
 *  - Large boulders and the waterfall flank rocks
 */
export function WorldColliders() {
  const trees = useMemo(
    () => getTreeLayout().filter((t) => Math.hypot(t.x, t.z) < WORLD.playRadius + 5),
    [],
  )

  const rocks = useMemo(
    () =>
      getRockLayout().filter(
        (r) => Math.hypot(r.x, r.z) < WORLD.playRadius + 2 && Math.max(r.sx, r.sz) > 0.8,
      ),
    [],
  )

  const cliffRocks = useMemo(
    () => [
      { x: POOL.x - 6.5, y: 4.0, z: -60.7, r: 3.0 },
      { x: POOL.x + 6.6, y: 4.2, z: -61.0, r: 3.1 },
      { x: POOL.x - 11.2, y: 3.0, z: -59.8, r: 3.4 },
      { x: POOL.x + 11.3, y: 3.2, z: -59.6, r: 3.5 },
      { x: POOL.x - 3.7, y: 0.0, z: -58.9, r: 1.5 },
      { x: POOL.x + 3.8, y: 0.0, z: -58.8, r: 1.6 },
    ],
    [],
  )

  return (
    <group name="world-colliders">
      {/* Wayfarer's Rest — colliders live in building-local space */}
      <RigidBody
        type="fixed"
        colliders={false}
        position={[BUILDING.x, buildingPlateauY, BUILDING.z]}
        rotation={[0, BUILDING.rotationY, 0]}
        collisionGroups={STRUCTURE_GROUPS}
        name="building-collider"
      >
        <CylinderCollider args={[3.25, 3.3]} position={[0, 3.25, 0]} friction={0.6} />
        <CuboidCollider args={[2.76, 1.8, 2.16]} position={[3.0, 1.8, 0.55]} friction={0.6} />
        {/* Entrance steps (walkable stoop below the door) */}
        <CuboidCollider args={[1.25, 0.2, 0.65]} position={[0, 0.2, 3.95]} friction={0.8} />
        <CuboidCollider args={[1.55, 0.1, 0.6]} position={[0, 0.1, 4.82]} friction={0.8} />
      </RigidBody>

      {/* Tree trunks */}
      <RigidBody type="fixed" colliders={false} collisionGroups={TREE_GROUPS} name="tree-collider">
        {trees.map((t, i) => {
          const half = 1.9 * t.scale
          return (
            <CylinderCollider
              key={i}
              args={[half, Math.max(0.22, 0.3 * t.scale)]}
              position={[t.x, t.y + half - 0.1, t.z]}
              friction={0.7}
            />
          )
        })}
      </RigidBody>

      {/* Boulders */}
      <RigidBody type="fixed" colliders={false} collisionGroups={STRUCTURE_GROUPS} name="rock-collider">
        {rocks.map((r, i) => (
          <BallCollider
            key={i}
            args={[Math.max(r.sx, r.sz) * 0.74]}
            position={[r.x, r.y, r.z]}
            friction={0.8}
          />
        ))}
        {cliffRocks.map((r, i) => (
          <BallCollider key={`c${i}`} args={[r.r]} position={[r.x, r.y, r.z]} friction={0.8} />
        ))}
      </RigidBody>
    </group>
  )
}
