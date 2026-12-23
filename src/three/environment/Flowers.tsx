import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three'
import { getFlowerLayout } from './worldLayout'

const position = new Vector3()
const quaternion = new Quaternion()
const euler = new Euler()
const scale = new Vector3()
const matrix = new Matrix4()

/**
 * Tiny wildflower clusters: one instanced hexagon blossom + instanced stem.
 * Two draw calls for hundreds of flowers.
 */
export function Flowers() {
  const layout = useMemo(() => getFlowerLayout(), [])
  const blossomRef = useRef<InstancedMesh>(null)
  const stemRef = useRef<InstancedMesh>(null)

  const blossomGeometry = useMemo(() => {
    const g = new CircleGeometry(0.11, 6)
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0.33, 0)
    return g
  }, [])

  const stemGeometry = useMemo(() => {
    const g = new CylinderGeometry(0.012, 0.016, 0.34, 4, 1)
    g.translate(0, 0.17, 0)
    return g
  }, [])

  const blossomMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.8,
        metalness: 0,
        side: DoubleSide,
        emissive: '#221c12',
        emissiveIntensity: 0.35,
      }),
    [],
  )

  const stemMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#4c7a37', roughness: 0.95, metalness: 0 }),
    [],
  )

  useLayoutEffect(() => {
    const blossoms = blossomRef.current
    const stems = stemRef.current
    if (!blossoms || !stems) return
    const tint = new Color()
    layout.forEach((f, i) => {
      position.set(f.x, f.y, f.z)
      euler.set((Math.sin(i * 12.7) * 0.16), f.rotationY, (Math.cos(i * 7.9) * 0.16))
      quaternion.setFromEuler(euler)
      scale.setScalar(f.scale)
      matrix.compose(position, quaternion, scale)
      blossoms.setMatrixAt(i, matrix)
      stems.setMatrixAt(i, matrix)
      tint.copy(f.color)
      blossoms.setColorAt(i, tint)
    })
    blossoms.instanceMatrix.needsUpdate = true
    stems.instanceMatrix.needsUpdate = true
    if (blossoms.instanceColor) blossoms.instanceColor.needsUpdate = true
    blossoms.computeBoundingSphere()
    stems.computeBoundingSphere()
  }, [layout])

  return (
    <group name="flowers">
      <instancedMesh
        ref={stemRef}
        args={[stemGeometry, stemMaterial, layout.length]}
        frustumCulled={false}
        receiveShadow
      />
      <instancedMesh
        ref={blossomRef}
        args={[blossomGeometry, blossomMaterial, layout.length]}
        frustumCulled={false}
      />
    </group>
  )
}
