import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { getTerrainMesh } from './terrainGeometry'
import { terrainDetailTexture } from './textures'

/**
 * The valley floor: a single vertex-coloured mesh with a tiled procedural
 * detail map. Height, slope, shoreline, path and plaza colours are baked into
 * vertex colours for a rich look with only one draw call.
 */
export function Terrain() {
  const { geometry } = useMemo(() => getTerrainMesh(), [])

  const material = useMemo(() => {
    const map = terrainDetailTexture(44, 44)
    return new MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.4,
    })
  }, [])

  return <mesh name="terrain" geometry={geometry} material={material} receiveShadow castShadow frustumCulled={false} />
}

/** Invisible skirt to hide the terrain edge when viewed from low angles. */
export function TerrainSkirt() {
  return (
    <mesh position={[0, -14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[190, 48]} />
      <meshBasicMaterial color="#31485a" fog />
    </mesh>
  )
}
