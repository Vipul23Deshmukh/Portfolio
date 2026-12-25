import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'

interface PreviewAssetItem {
  label: string
  url: string
  position: [number, number, number]
  targetSize: number
}

interface NormalizedModelProps {
  label: string
  url: string
  position: [number, number, number]
  targetSize: number
}

function NormalizedModel({ label, url, position, targetSize }: NormalizedModelProps) {
  const { scene } = useGLTF(url)

  const { cloned, scale, offset } = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
    copy.updateMatrixWorld(true)

    const box = new THREE.Box3().setFromObject(copy)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const scaleFactor = targetSize / maxDim

    const offsetVec: [number, number, number] = [
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor,
    ]

    return {
      cloned: copy,
      scale: scaleFactor,
      offset: offsetVec,
    }
  }, [scene, targetSize])

  return (
    <group position={position}>
      {/* Display pedestal pad */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.1, 2.2, 0.04, 32]} />
        <meshStandardMaterial color="#cfd6e0" roughness={0.85} />
      </mesh>

      <primitive object={cloned} scale={scale} position={offset} />

      <Html position={[0, 0.15, 2.4]} center distanceFactor={16}>
        <div className="rounded-full border border-slate-300 bg-white/95 px-3 py-1 text-xs font-semibold whitespace-nowrap text-slate-800 shadow-sm">
          {label}
        </div>
      </Html>
    </group>
  )
}

const PREVIEW_ASSETS: PreviewAssetItem[] = [
  { label: 'Shinto Shrine', url: '/models/shinto-shrine.glb', position: [0, 0, -3.5], targetSize: 4.4 },
  { label: 'Pine 1', url: '/models/quaternius-pine-1.glb', position: [-6.5, 0, -3.5], targetSize: 3.2 },
  { label: 'Pine 2', url: '/models/quaternius-pine-2.glb', position: [6.5, 0, -3.5], targetSize: 3.2 },
  { label: 'Tree 1', url: '/models/quaternius-tree-1.glb', position: [-7.5, 0, 3.2], targetSize: 3.2 },
  { label: 'Rock 1', url: '/models/quaternius-rock-1.glb', position: [-2.5, 0, 3.2], targetSize: 2.6 },
  { label: 'Rock 2', url: '/models/quaternius-rock-2.glb', position: [2.5, 0, 3.2], targetSize: 2.6 },
  { label: 'Bush 1', url: '/models/quaternius-bush-1.glb', position: [7.5, 0, 3.2], targetSize: 2.6 },
]

export function AssetPreview() {
  return (
    <>
      <color attach="background" args={['#e8ecf2']} />

      {/* Bright neutral daylight lighting */}
      <hemisphereLight args={['#ffffff', '#b8c4d4', 1.15]} />
      <directionalLight
        position={[12, 22, 14]}
        intensity={1.75}
        color="#fffcf5"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={65}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-12, 14, -10]} intensity={0.65} color="#e6efff" />

      <OrbitControls makeDefault target={[0, 1.4, 0]} />

      {/* Clean neutral ground plane and reference grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#d8dee8" roughness={0.95} />
      </mesh>
      <gridHelper args={[48, 48, '#b8c2d1', '#c7cfdc']} position={[0, 0.005, 0]} />

      <Suspense fallback={null}>
        {PREVIEW_ASSETS.map((asset) => (
          <NormalizedModel
            key={asset.url}
            label={asset.label}
            url={asset.url}
            position={asset.position}
            targetSize={asset.targetSize}
          />
        ))}
      </Suspense>
    </>
  )
}

PREVIEW_ASSETS.forEach((asset) => useGLTF.preload(asset.url))
