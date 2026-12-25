import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

function createMistMaterial(colorHex: string, opacity: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float dist = distance(vUv, vec2(0.5));
        float wisp = 0.88 + 0.12 * sin(vUv.x * 9.0 + uTime * 0.35) * cos(vUv.y * 7.0 - uTime * 0.25);
        float alpha = smoothstep(0.5, 0.05, dist) * uOpacity * wisp;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })
}

export function MistAndClouds() {
  const cloudDriftRef = useRef<THREE.Group>(null)
  const valleyDriftRef = useRef<THREE.Group>(null)

  const { seaMistMat, valleyMistMat, cloudLightMat, cloudShadowMat } = useMemo(() => {
    return {
      seaMistMat: createMistMaterial('#f2c0df', 0.34),
      valleyMistMat: createMistMaterial('#e2c2ed', 0.34),
      cloudLightMat: createMistMaterial('#ffe0cc', 0.5),
      cloudShadowMat: createMistMaterial('#dca4cc', 0.36),
    }
  }, [])

  const coastalMist = useMemo<Array<{ pos: [number, number, number]; scale: [number, number, number] }>>(
    () => [
      { pos: [-34, 0.8, 8], scale: [40, 28, 1] },
      { pos: [32, 0.9, 6], scale: [40, 28, 1] },
      { pos: [-28, 2.2, -16], scale: [42, 30, 1] },
      { pos: [28, 2.2, -16], scale: [42, 30, 1] },
    ],
    [],
  )

  const mountainMist = useMemo<Array<{ pos: [number, number, number]; scale: [number, number, number] }>>(
    () => [
      { pos: [-36, 4.5, -62], scale: [86, 36, 1] },
      { pos: [38, 4.5, -64], scale: [86, 36, 1] },
      { pos: [0, 6.2, -92], scale: [145, 44, 1] },
      { pos: [-52, 8.0, -124], scale: [130, 46, 1] },
      { pos: [52, 8.0, -126], scale: [130, 46, 1] },
      { pos: [0, 10.0, -158], scale: [190, 54, 1] },
    ],
    [],
  )

  // Volumetric-feeling multi-puff cloud clusters
  const cloudClusters = useMemo<
    Array<{ pos: [number, number, number]; scale: number }>
  >(
    () => [
      { pos: [-54, 24, -78], scale: 1.1 },
      { pos: [48, 26, -82], scale: 1.15 },
      { pos: [-12, 30, -104], scale: 1.3 },
      { pos: [28, 32, -118], scale: 1.2 },
      { pos: [-44, 30, -130], scale: 1.35 },
    ],
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (cloudDriftRef.current) {
      cloudDriftRef.current.position.x = Math.sin(t * 0.045) * 7.0
    }
    if (valleyDriftRef.current) {
      valleyDriftRef.current.position.x = Math.cos(t * 0.035) * 5.0
    }
  })

  return (
    <group>
      {coastalMist.map((m, i) => (
        <mesh
          key={`sea-mist-${i}`}
          position={m.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={m.scale}
          material={seaMistMat}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}

      <group ref={valleyDriftRef}>
        {mountainMist.map((m, i) => (
          <mesh
            key={`valley-mist-${i}`}
            position={m.pos}
            rotation={[-Math.PI / 2 + 0.08, 0, 0]}
            scale={m.scale}
            material={valleyMistMat}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>

      <group ref={cloudDriftRef}>
        {cloudClusters.map((c, i) => (
          <group key={`cloud-cluster-${i}`} position={c.pos} scale={c.scale}>
            {/* Lower rose-lavender cloud belly */}
            <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2 + 0.25, 0, 0]} scale={[44, 18, 1]} material={cloudShadowMat}>
              <planeGeometry args={[1, 1]} />
            </mesh>
            {/* Upper sunlit peach-gold cloud puffs */}
            <mesh position={[-8, 0.8, 1]} rotation={[-Math.PI / 2 + 0.22, 0, 0]} scale={[32, 16, 1]} material={cloudLightMat}>
              <planeGeometry args={[1, 1]} />
            </mesh>
            <mesh position={[8, 1.4, -1]} rotation={[-Math.PI / 2 + 0.22, 0, 0]} scale={[36, 17, 1]} material={cloudLightMat}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
