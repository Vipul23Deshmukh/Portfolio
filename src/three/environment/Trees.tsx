import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  ConeGeometry,
  type IUniform,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { getTreeLayout, type TreePlacement } from './worldLayout'
import { clamp } from './terrainMath'

/* ------------------------------------------------------------------ */
/* Geometry builders                                                   */
/* ------------------------------------------------------------------ */

function displacedSphere(
  radius: number,
  scale: [number, number, number],
  offset: [number, number, number],
  seed: number,
): BufferGeometry {
  const g = new SphereGeometry(radius, 10, 8)
  const pos = g.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const len = Math.hypot(x, y, z) || 1
    const dx = x / len
    const dy = y / len
    const dz = z / len
    const f =
      1 +
      0.12 * Math.sin(dx * 5.3 + seed) +
      0.09 * Math.cos(dy * 4.1 + seed * 1.7) +
      0.07 * Math.sin(dz * 6.2 + seed * 0.6)
    pos.setXYZ(i, (x / len) * radius * f * scale[0], (y / len) * radius * f * scale[1], (z / len) * radius * f * scale[2])
  }
  g.translate(offset[0], offset[1], offset[2])
  g.computeVertexNormals()
  return g
}

function addHeightColors(geometry: BufferGeometry, yMin: number, yMax: number, low: number, high: number, warm = 1.03): void {
  const pos = geometry.attributes.position as BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const t = clamp((y - yMin) / (yMax - yMin), 0, 1)
    const n = 0.93 + 0.07 * Math.sin(x * 3.1 + y * 4.3 + z * 2.7)
    const b = (low + (high - low) * t) * n
    colors[i * 3] = b * warm
    colors[i * 3 + 1] = b
    colors[i * 3 + 2] = b * 0.9
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
}

function buildBroadleafCanopy(): BufferGeometry {
  const blobs = [
    displacedSphere(1.9, [1.0, 0.88, 1.0], [0, 4.95, 0], 1.1),
    displacedSphere(1.4, [1.0, 0.95, 1.0], [-1.4, 4.45, 0.35], 2.4),
    displacedSphere(1.42, [1.0, 0.92, 1.0], [1.4, 4.55, -0.3], 3.7),
    displacedSphere(1.3, [1.0, 0.95, 1.0], [0.3, 5.75, -0.55], 5.2),
    displacedSphere(1.2, [1.0, 0.9, 1.0], [0.15, 4.3, 1.15], 6.8),
    displacedSphere(1.25, [1.0, 0.95, 1.0], [-0.3, 4.5, -1.1], 8.1),
  ]
  const merged = mergeGeometries(blobs, false)
  blobs.forEach((b) => b.dispose())
  if (!merged) throw new Error('Failed to build broadleaf canopy geometry')
  merged.computeVertexNormals()
  addHeightColors(merged, 2.9, 7.3, 0.62, 1.04)
  return merged
}

function buildPineCanopy(): BufferGeometry {
  const layers: Array<[radius: number, height: number, y: number, yaw: number]> = [
    [1.8, 2.4, 3.1, 0.2],
    [1.5, 2.25, 4.35, 1.1],
    [1.15, 2.05, 5.45, 2.2],
    [0.74, 1.65, 6.4, 0.6],
  ]
  const cones = layers.map(([radius, height, y, yaw], idx) => {
    const g = new ConeGeometry(radius, height, 9, 1)
    const pos = g.attributes.position as BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i)
      const py = pos.getY(i)
      const pz = pos.getZ(i)
      const len = Math.hypot(px, pz)
      if (len > 0.05) {
        const f = 1 + 0.1 * Math.sin(Math.atan2(pz, px) * 5 + idx * 1.7)
        pos.setX(i, px * f)
        pos.setZ(i, pz * f)
      }
      pos.setY(i, py)
    }
    g.rotateY(yaw)
    g.translate(0, y, 0)
    g.computeVertexNormals()
    return g
  })
  const merged = mergeGeometries(cones, false)
  cones.forEach((c) => c.dispose())
  if (!merged) throw new Error('Failed to build pine canopy geometry')
  addHeightColors(merged, 2.0, 7.3, 0.52, 1.02, 0.95)
  return merged
}

function buildBroadleafTrunk(): BufferGeometry {
  const trunk = new CylinderGeometry(0.17, 0.34, 4.3, 8, 1)
  trunk.translate(0, 2.15, 0)
  const limbA = new CylinderGeometry(0.06, 0.12, 1.7, 6)
  limbA.rotateZ(0.75)
  limbA.translate(0.65, 3.7, 0.1)
  const limbB = new CylinderGeometry(0.05, 0.11, 1.6, 6)
  limbB.rotateZ(-0.8)
  limbB.rotateY(0.5)
  limbB.translate(-0.62, 3.55, -0.2)
  const merged = mergeGeometries([trunk, limbA, limbB], false)
  trunk.dispose()
  limbA.dispose()
  limbB.dispose()
  if (!merged) throw new Error('Failed to build broadleaf trunk geometry')
  merged.computeVertexNormals()
  return merged
}

function buildPineTrunk(): BufferGeometry {
  const trunk = new CylinderGeometry(0.13, 0.3, 5.4, 7, 1)
  trunk.translate(0, 2.7, 0)
  trunk.computeVertexNormals()
  return trunk
}

/* ------------------------------------------------------------------ */
/* Wind material                                                       */
/* ------------------------------------------------------------------ */

function makeWindMaterial(uniform: IUniform<number>, key: string, vertexColors: boolean): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    metalness: 0,
    vertexColors,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniform
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wPhase = instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.27;
        float wBend = sin(uTime * 1.1 + wPhase) * 0.055 + sin(uTime * 2.3 + wPhase * 1.7) * 0.022;
        float wMask = max(position.y - 3.0, 0.0) * 0.03;
        transformed.x += wBend * wMask;
        transformed.z += wBend * 0.55 * wMask;
      #endif
      `,
    )
  }
  material.customProgramCacheKey = () => key
  return material
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const dummy = new Object3D()
const matrix = new Matrix4()
const trunkTint = new Color()

function fillTreePart(
  mesh: InstancedMesh | null,
  trees: TreePlacement[],
  useTreeColor: boolean,
): void {
  if (!mesh) return
  trees.forEach((tree, i) => {
    dummy.position.set(tree.x, tree.y - 0.15, tree.z)
    dummy.rotation.set(0, tree.rotationY, 0)
    dummy.scale.setScalar(tree.scale)
    dummy.updateMatrix()
    matrix.copy(dummy.matrix)
    mesh.setMatrixAt(i, matrix)
    if (useTreeColor) {
      mesh.setColorAt(i, tree.color)
    } else {
      trunkTint.setRGB(0.92 + (tree.scale - 1) * 0.12, 0.9, 0.88)
      mesh.setColorAt(i, trunkTint)
    }
  })
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}

export function Trees() {
  const layout = useMemo(() => getTreeLayout(), [])
  const broadleaf = useMemo(() => layout.filter((t) => t.kind === 'broadleaf'), [layout])
  const pines = useMemo(() => layout.filter((t) => t.kind === 'pine'), [layout])

  const broadleafTrunkRef = useRef<InstancedMesh>(null)
  const broadleafCanopyRef = useRef<InstancedMesh>(null)
  const pineTrunkRef = useRef<InstancedMesh>(null)
  const pineCanopyRef = useRef<InstancedMesh>(null)

  const geometries = useMemo(
    () => ({
      broadleafTrunk: buildBroadleafTrunk(),
      broadleafCanopy: buildBroadleafCanopy(),
      pineTrunk: buildPineTrunk(),
      pineCanopy: buildPineCanopy(),
    }),
    [],
  )

  const timeUniform = useMemo<IUniform<number>>(() => ({ value: 0 }), [])
  const materials = useMemo(
    () => ({
      broadleafCanopy: makeWindMaterial(timeUniform, 'tree-broadleaf-wind', true),
      pineCanopy: makeWindMaterial(timeUniform, 'tree-pine-wind', true),
      trunk: new MeshStandardMaterial({ color: '#8a6a48', roughness: 1, metalness: 0 }),
    }),
    [timeUniform],
  )

  useLayoutEffect(() => {
    fillTreePart(broadleafTrunkRef.current, broadleaf, false)
    fillTreePart(broadleafCanopyRef.current, broadleaf, true)
    fillTreePart(pineTrunkRef.current, pines, false)
    fillTreePart(pineCanopyRef.current, pines, true)
  }, [broadleaf, pines])

  useFrame((state) => {
    timeUniform.value = state.clock.elapsedTime
  })

  return (
    <group name="trees">
      <instancedMesh
        ref={broadleafTrunkRef}
        args={[geometries.broadleafTrunk, materials.trunk, broadleaf.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={broadleafCanopyRef}
        args={[geometries.broadleafCanopy, materials.broadleafCanopy, broadleaf.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={pineTrunkRef}
        args={[geometries.pineTrunk, materials.trunk, pines.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={pineCanopyRef}
        args={[geometries.pineCanopy, materials.pineCanopy, pines.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
    </group>
  )
}
