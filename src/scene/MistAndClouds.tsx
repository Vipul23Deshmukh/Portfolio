import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WorldLightingState } from '../config/dayNightConfig.ts'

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

export function MistAndClouds({
  worldStateRef,
}: {
  worldStateRef?: React.RefObject<WorldLightingState>
}) {
  const cloudDriftRef = useRef<THREE.Group>(null)
  const valleyDriftRef = useRef<THREE.Group>(null)
  const seaMistSampleRef = useRef<THREE.Mesh>(null)
  const valleyMistSampleRef = useRef<THREE.Mesh>(null)
  const cloudLightSampleRef = useRef<THREE.Mesh>(null)
  const cloudShadowSampleRef = useRef<THREE.Mesh>(null)

  const { seaMistMat, valleyMistMat, cloudLightMat, cloudShadowMat } = useMemo(() => {
    return {
      seaMistMat: createMistMaterial('#f2c0df', 0.3),
      valleyMistMat: createMistMaterial('#e2c2ed', 0.34),
      cloudLightMat: createMistMaterial('#ffe0cc', 0.5),
      cloudShadowMat: createMistMaterial('#dca4cc', 0.36),
    }
  }, [])

  // Soft coastal mist hugging the outer bays
  const coastalMist = useMemo<
    Array<{ pos: [number, number, number]; scale: [number, number, number] }>
  >(
    () => [
      { pos: [-52, 1.0, 26], scale: [44, 30, 1] },
      { pos: [52, 1.0, 20], scale: [44, 30, 1] },
      { pos: [-48, 2.2, -32], scale: [46, 32, 1] },
      { pos: [48, 2.2, -32], scale: [46, 32, 1] },
    ],
    [],
  )

  // 360-degree valley mist between distant mountain rings (outside playable island)
  const mountainMist = useMemo<
    Array<{ pos: [number, number, number]; scale: [number, number, number]; rotY: number }>
  >(() => {
    const list: Array<{ pos: [number, number, number]; scale: [number, number, number]; rotY: number }> = []
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2
      const r = i % 2 === 0 ? 128 : 162
      list.push({
        pos: [Math.cos(angle) * r, i % 2 === 0 ? 5.5 : 8.5, Math.sin(angle) * r],
        scale: [120, 48, 1],
        rotY: -angle + Math.PI * 0.5,
      })
    }
    return list
  }, [])

  // 360-degree soft fantasy cloud clusters drifting between distant peaks
  const cloudClusters = useMemo<
    Array<{ pos: [number, number, number]; scale: number; rotY: number }>
  >(() => {
    const list: Array<{ pos: [number, number, number]; scale: number; rotY: number }> = []
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + 0.25
      const r = 112 + (i % 3) * 24
      const y = 23 + (i % 4) * 3.5
      list.push({
        pos: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        scale: 1.05 + (i % 3) * 0.16,
        rotY: -angle,
      })
    }
    return list
  }, [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (cloudDriftRef.current) {
      cloudDriftRef.current.rotation.y = t * 0.008
    }
    if (valleyDriftRef.current) {
      valleyDriftRef.current.rotation.y = -t * 0.004
    }

    const seaMat = seaMistSampleRef.current?.material
    const valleyMat = valleyMistSampleRef.current?.material
    const lightMat = cloudLightSampleRef.current?.material
    const shadowMat = cloudShadowSampleRef.current?.material
    const ws = worldStateRef?.current

    if (seaMat instanceof THREE.ShaderMaterial) {
      seaMat.uniforms.uTime.value = t
      if (ws) seaMat.uniforms.uColor.value.copy(ws.fogColor).lerp(ws.skyHorizon, 0.35)
    }
    if (valleyMat instanceof THREE.ShaderMaterial) {
      valleyMat.uniforms.uTime.value = t
      if (ws) valleyMat.uniforms.uColor.value.copy(ws.fogColor).lerp(ws.skyMid, 0.35)
    }
    if (lightMat instanceof THREE.ShaderMaterial) {
      lightMat.uniforms.uTime.value = t
      if (ws) lightMat.uniforms.uColor.value.copy(ws.skyHorizon).lerp(ws.sunColor, 0.25)
    }
    if (shadowMat instanceof THREE.ShaderMaterial) {
      shadowMat.uniforms.uTime.value = t
      if (ws) shadowMat.uniforms.uColor.value.copy(ws.skyMid).lerp(ws.skyUpper, 0.4)
    }
  })

  return (
    <group>
      {coastalMist.map((m, i) => (
        <mesh
          key={`sea-mist-${i}`}
          ref={i === 0 ? seaMistSampleRef : undefined}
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
            ref={i === 0 ? valleyMistSampleRef : undefined}
            position={m.pos}
            rotation={[-Math.PI / 2 + 0.08, m.rotY, 0]}
            scale={m.scale}
            material={valleyMistMat}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>

      <group ref={cloudDriftRef}>
        {cloudClusters.map((c, i) => (
          <group
            key={`cloud-cluster-${i}`}
            position={c.pos}
            rotation={[0, c.rotY, 0]}
            scale={c.scale}
          >
            <mesh
              ref={i === 0 ? cloudShadowSampleRef : undefined}
              position={[0, -1.2, 0]}
              rotation={[-Math.PI / 2 + 0.22, 0, 0]}
              scale={[44, 18, 1]}
              material={cloudShadowMat}
            >
              <planeGeometry args={[1, 1]} />
            </mesh>
            <mesh
              ref={i === 0 ? cloudLightSampleRef : undefined}
              position={[-8, 0.8, 1]}
              rotation={[-Math.PI / 2 + 0.2, 0, 0]}
              scale={[32, 16, 1]}
              material={cloudLightMat}
            >
              <planeGeometry args={[1, 1]} />
            </mesh>
            <mesh
              position={[8, 1.4, -1]}
              rotation={[-Math.PI / 2 + 0.2, 0, 0]}
              scale={[36, 17, 1]}
              material={cloudLightMat}
            >
              <planeGeometry args={[1, 1]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
