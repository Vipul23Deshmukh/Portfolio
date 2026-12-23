import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import { getRockLayout, type RockPlacement } from './worldLayout'
import { clamp } from './terrainMath'

export function buildRockGeometry(): BufferGeometry {
  const g = new SphereGeometry(1, 12, 9)
  const pos = g.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const len = Math.hypot(x, y, z) || 1
    const dx = x / len
    const dy = y / len
    const dz = z / len
    // Angular, layered crag profile
    const f =
      1 +
      0.2 * Math.sin(dx * 3.7 + dy * 2.1 + 1.2) +
      0.13 * Math.cos(dz * 4.4 - dy * 2.6 + 0.4) +
      0.07 * Math.sin((dx + dz) * 7.5 + 2.3)
    let ny = dy * f
    // Flatten the underside slightly so rocks sit into the ground
    if (ny < -0.55) ny = -0.55 + (ny + 0.55) * 0.35
    pos.setXYZ(i, dx * f, ny, dz * f)
  }
  g.computeVertexNormals()

  const posAttr = g.attributes.position as BufferAttribute
  const colors = new Float32Array(posAttr.count * 3)
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i)
    const y = posAttr.getY(i)
    const z = posAttr.getZ(i)
    const up = clamp(y * 0.5 + 0.55, 0, 1)
    const n = 0.9 + 0.1 * Math.sin(x * 5.1 + y * 3.3 + z * 4.2)
    const b = (0.66 + 0.38 * up) * n
    colors[i * 3] = b
    colors[i * 3 + 1] = b * 0.99
    colors[i * 3 + 2] = b * 0.96
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  return g
}

const position = new Vector3()
const quaternion = new Quaternion()
const euler = new Euler()
const scale = new Vector3()
const matrix = new Matrix4()

export function Rocks() {
  const layout = useMemo(() => getRockLayout(), [])
  const meshRef = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildRockGeometry, [])
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        roughness: 0.95,
        metalness: 0.02,
      }),
    [],
  )

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    layout.forEach((rock: RockPlacement, i) => {
      position.set(rock.x, rock.y, rock.z)
      euler.set(rock.rx, rock.ry, rock.rz)
      quaternion.setFromEuler(euler)
      scale.set(rock.sx, rock.sy, rock.sz)
      matrix.compose(position, quaternion, scale)
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, rock.color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [layout])

  return (
    <instancedMesh
      ref={meshRef}
      name="rocks"
      args={[geometry, material, layout.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  )
}
