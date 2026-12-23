import { useMemo } from 'react'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { getTerrainColliderMesh } from '@/three/environment/terrainGeometry'
import { TERRAIN_GROUPS } from './collisionGroups'

/** Static Rapier trimesh matching the rendered valley floor exactly. */
export function TerrainCollider() {
  const { vertices, indices } = useMemo(() => getTerrainColliderMesh(), [])

  return (
    <RigidBody type="fixed" colliders={false} collisionGroups={TERRAIN_GROUPS} name="terrain-collider">
      <TrimeshCollider args={[vertices, indices]} friction={1.0} restitution={0} />
    </RigidBody>
  )
}
