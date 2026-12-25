import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  getRiverCenterX,
  getTerrainHeight,
  smoothstep,
  WATERFALL_LOCATIONS,
} from './terrainMath.ts'

function getRiverSurfaceY(z: number): number {
  const upper = 5.42
  const mid = 3.05
  const mouth = -0.28
  if (z < -9.5) return upper
  if (z < -6.2) {
    const t = smoothstep(-9.5, -6.2, z)
    return upper * (1 - t) + mid * t
  }
  if (z < 3.8) return mid
  if (z < 8.5) {
    const t = smoothstep(3.8, 8.5, z)
    return mid * (1 - t) + mouth * t
  }
  return mouth
}

function createCurvedWaterfallGeometry(
  width: number,
  height: number,
  arcDepth = 0.68,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 14, 20)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const t = 0.5 - y / height
    const curveZ = Math.sin(t * Math.PI * 0.68) * arcDepth
    const pinchX = x * (1 + t * 0.16)
    pos.setX(i, pinchX)
    pos.setZ(i, curveZ)
  }
  geo.computeVertexNormals()
  return geo
}

function createMistShaderMaterial(colorHex: string, opacity: number) {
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
        float d = distance(vUv, vec2(0.5));
        float pulse = 0.9 + 0.1 * sin(uTime * 1.4 + vUv.x * 6.0);
        float alpha = smoothstep(0.5, 0.06, d) * uOpacity * pulse;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })
}

export function WaterSystem() {
  const oceanRef = useRef<THREE.Mesh>(null)
  const coastalRef = useRef<THREE.Mesh>(null)
  const riverRef = useRef<THREE.Mesh>(null)
  const waterfallInnerRef = useRef<THREE.Mesh>(null)
  const waterfallOuterRef = useRef<THREE.Mesh>(null)
  const foamRingRef = useRef<THREE.Mesh>(null)
  const mistRef = useRef<THREE.Mesh>(null)

  // Outer ocean plane for distant horizon
  const outerOceanGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(420, 420, 36, 36)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [])

  // Inner high-resolution coastal ocean with precomputed shoreline factor
  const coastalOceanGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(92, 80, 140, 120)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position as THREE.BufferAttribute
    const shore = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const h = getTerrainHeight(x, z)
      shore[i] = 1 - smoothstep(-0.35, -2.2, h)
    }
    geo.setAttribute('aShore', new THREE.BufferAttribute(shore, 1))
    return geo
  }, [])

  // Continuous winding river ribbon from upper basin (z = -12) to south bay (z = 21)
  const riverGeo = useMemo(() => {
    const zStart = -12.0
    const zEnd = 21.0
    const rows = 96
    const cols = 5
    const positions = new Float32Array((rows + 1) * cols * 3)
    const uvs = new Float32Array((rows + 1) * cols * 2)
    const cascades = new Float32Array((rows + 1) * cols)
    const indices: number[] = []

    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const z = zStart + (zEnd - zStart) * t
      const cx = getRiverCenterX(z)
      const y = getRiverSurfaceY(z)
      const nextY = getRiverSurfaceY(z + 0.35)
      const slope = Math.max(0, y - nextY)
      const isCascade = smoothstep(0.04, 0.18, slope)

      const halfW = 1.9 + smoothstep(-8, 18, z) * 1.45

      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1)
        const offset = (u - 0.5) * 2 * halfW
        const idx = i * cols + c
        positions[idx * 3] = cx + offset
        positions[idx * 3 + 1] = y
        positions[idx * 3 + 2] = z
        uvs[idx * 2] = u
        uvs[idx * 2 + 1] = t * 14.0
        cascades[idx] = isCascade
      }

      if (i < rows) {
        const rA = i * cols
        const rB = (i + 1) * cols
        for (let c = 0; c < cols - 1; c++) {
          indices.push(rA + c, rB + c, rA + c + 1)
          indices.push(rA + c + 1, rB + c, rB + c + 1)
        }
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    geo.setAttribute('aCascade', new THREE.BufferAttribute(cascades, 1))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }, [])

  const upper = WATERFALL_LOCATIONS.upperEast
  const lower = WATERFALL_LOCATIONS.lowerWest

  const upperWaterfallInnerGeo = useMemo(
    () => createCurvedWaterfallGeometry(2.75, upper.topY - upper.bottomY + 0.45, 0.65),
    [upper.topY, upper.bottomY],
  )
  const upperWaterfallOuterGeo = useMemo(
    () => createCurvedWaterfallGeometry(2.35, upper.topY - upper.bottomY + 0.4, 0.8),
    [upper.topY, upper.bottomY],
  )
  const lowerWaterfallInnerGeo = useMemo(
    () => createCurvedWaterfallGeometry(3.1, lower.topY - lower.bottomY + 0.85, 0.72),
    [lower.topY, lower.bottomY],
  )
  const lowerWaterfallOuterGeo = useMemo(
    () => createCurvedWaterfallGeometry(2.65, lower.topY - lower.bottomY + 0.8, 0.88),
    [lower.topY, lower.bottomY],
  )

  const coastalOceanMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDeepColor: { value: new THREE.Color('#0f6c7e') },
          uShallowColor: { value: new THREE.Color('#24c2cb') },
          uSunsetColor: { value: new THREE.Color('#ffd4a3') },
          uSkyReflectColor: { value: new THREE.Color('#d89dc4') },
          uFoamColor: { value: new THREE.Color('#e8fcfd') },
        },
        vertexShader: /* glsl */ `
          attribute float aShore;
          uniform float uTime;
          varying float vShore;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vShore = aShore;
            vUv = uv;
            vec3 pos = position;
            float wave = sin(pos.x * 0.16 + uTime * 1.1) * 0.075 + cos(pos.z * 0.18 + uTime * 0.9) * 0.065;
            pos.y += wave * (1.0 - aShore * 0.55);
            vec4 world = modelMatrix * vec4(pos, 1.0);
            vWorldPos = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uSunsetColor;
          uniform vec3 uSkyReflectColor;
          uniform vec3 uFoamColor;
          varying float vShore;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            // Feather outer rectangle edge so coastal ocean blends seamlessly into outer ocean
            float edgeDist = max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0);
            float edgeFade = 1.0 - smoothstep(0.65, 0.98, edgeDist);

            vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.0, 0.85, vShore));

            // Analytical wave ripples for sunset & sky specular reflections
            float waveA = sin(vWorldPos.x * 0.38 + uTime * 1.15) * cos(vWorldPos.z * 0.34 - uTime * 0.85);
            float waveB = sin(vWorldPos.x * 0.72 - uTime * 0.95 + vWorldPos.z * 0.55);
            float skyRefl = smoothstep(0.1, 0.85, waveA * 0.5 + 0.5) * 0.16;
            base = mix(base, uSkyReflectColor, skyRefl * (1.0 - vShore * 0.4));

            float sunGlint = pow(max(0.0, waveA * 0.6 + waveB * 0.4), 3.0);
            float sunMask = smoothstep(34.0, -28.0, vWorldPos.x) * 0.36;
            base = mix(base, uSunsetColor, sunGlint * sunMask);

            // Animated shoreline foam bands hugging the island coast
            float ripple = sin(vShore * 22.0 - uTime * 2.4 + sin(vWorldPos.x * 0.6 + vWorldPos.z * 0.6) * 1.4);
            float foamLine = smoothstep(0.55, 0.92, ripple) * smoothstep(0.18, 0.74, vShore);
            float edgeFoam = smoothstep(0.82, 0.98, vShore) * 0.76;
            float foam = clamp(foamLine * 0.55 + edgeFoam, 0.0, 0.88);

            vec3 finalColor = mix(base, uFoamColor, foam);
            gl_FragColor = vec4(finalColor, 0.94 * edgeFade);
          }
        `,
      }),
    [],
  )

  const riverMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uDeepTurquoise: { value: new THREE.Color('#148fa1') },
          uBrightTurquoise: { value: new THREE.Color('#2cd4da') },
          uSunsetGlow: { value: new THREE.Color('#ffd8ab') },
          uSkyTint: { value: new THREE.Color('#d89dc4') },
          uFoamColor: { value: new THREE.Color('#ecfdfe') },
        },
        vertexShader: /* glsl */ `
          attribute float aCascade;
          uniform float uTime;
          varying vec2 vUv;
          varying float vCascade;
          void main() {
            vUv = uv;
            vCascade = aCascade;
            vec3 pos = position;
            pos.y += sin(uv.y * 4.0 - uTime * 2.4 + uv.x * 5.0) * 0.025;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uDeepTurquoise;
          uniform vec3 uBrightTurquoise;
          uniform vec3 uSunsetGlow;
          uniform vec3 uSkyTint;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          varying float vCascade;
          void main() {
            float centerMask = 1.0 - abs(vUv.x - 0.5) * 2.0;
            float flowA = sin(vUv.y * 6.0 - uTime * 2.8 + sin(vUv.x * 9.0) * 1.2) * 0.5 + 0.5;
            float flowB = sin(vUv.y * 12.0 - uTime * 4.4 - vUv.x * 6.0) * 0.5 + 0.5;

            vec3 col = mix(uDeepTurquoise, uBrightTurquoise, centerMask * 0.55 + flowA * 0.3);
            col = mix(col, uSkyTint, flowB * 0.12 * centerMask);

            // Warm sunset specular reflection ribbons
            float glint = pow(flowA * flowB, 2.0) * centerMask;
            col = mix(col, uSunsetGlow, glint * 0.42);

            // Bank edge foam & whitewater streaks on cascades
            float bankFoam = smoothstep(0.18, 0.0, centerMask) * (0.35 + 0.25 * flowB);
            float cascadeFoam = vCascade * smoothstep(0.32, 0.85, flowB) * 0.82;
            float foam = clamp(bankFoam + cascadeFoam, 0.0, 0.92);

            col = mix(col, uFoamColor, foam);
            gl_FragColor = vec4(col, 0.94);
          }
        `,
      }),
    [],
  )

  const waterfallInnerMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uWaterColor: { value: new THREE.Color('#34c9d4') },
          uFoamColor: { value: new THREE.Color('#e8ffff') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uWaterColor;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
            float streakA = sin(vUv.x * 24.0 + sin(vUv.y * 9.0 + uTime * 3.5)) * 0.5 + 0.5;
            float streakB = sin(vUv.x * 16.0 - uTime * 1.4 + vUv.y * 20.0 + uTime * 8.0) * 0.5 + 0.5;
            float fall = smoothstep(0.25, 0.92, streakA * 0.55 + streakB * 0.65);

            float topFoam = smoothstep(0.84, 0.99, vUv.y);
            float bottomFoam = smoothstep(0.22, 0.0, vUv.y);
            float foam = clamp(fall * 0.6 + topFoam * 0.85 + bottomFoam * 0.9, 0.0, 1.0);

            vec3 col = mix(uWaterColor, uFoamColor, foam);
            float alpha = edgeFade * (0.68 + foam * 0.28);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [],
  )

  const waterfallOuterMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uFoamColor: { value: new THREE.Color('#f4ffff') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float edgeFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
            float ribbon = sin(vUv.x * 32.0 + vUv.y * 24.0 + uTime * 9.5) * 0.5 + 0.5;
            float wisp = smoothstep(0.55, 0.95, ribbon);
            float crest = smoothstep(0.86, 0.99, vUv.y) * 0.7;
            float alpha = edgeFade * clamp(wisp * 0.45 + crest, 0.0, 0.72);
            gl_FragColor = vec4(uFoamColor, alpha);
          }
        `,
      }),
    [],
  )

  const foamRingMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uFoamColor: { value: new THREE.Color('#ebfcfd') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float d = distance(vUv, vec2(0.5)) * 2.0;
            float ring1 = smoothstep(0.18, 0.0, abs(d - fract(uTime * 0.45) * 0.85));
            float ring2 = smoothstep(0.18, 0.0, abs(d - fract(uTime * 0.45 + 0.5) * 0.85));
            float core = smoothstep(0.55, 0.0, d) * 0.72;
            float fade = smoothstep(1.0, 0.65, d);
            float alpha = clamp((ring1 * 0.55 + ring2 * 0.55 + core) * fade, 0.0, 0.9);
            gl_FragColor = vec4(uFoamColor, alpha);
          }
        `,
      }),
    [],
  )

  const outerOceanMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#0f6c7e') },
          uHighlight: { value: new THREE.Color('#188294') },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying float vWave;
          void main() {
            vec3 pos = position;
            float w = sin(pos.x * 0.08 + uTime * 0.65) * 0.1 + cos(pos.z * 0.09 + uTime * 0.55) * 0.09;
            pos.y += w;
            vWave = w;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uHighlight;
          varying float vWave;
          void main() {
            vec3 col = mix(uColor, uHighlight, smoothstep(-0.15, 0.15, vWave) * 0.45);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  )

  const mistMat = useMemo(() => createMistShaderMaterial('#e6f8fa', 0.46), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const animatedMeshes = [
      oceanRef.current,
      coastalRef.current,
      riverRef.current,
      waterfallInnerRef.current,
      waterfallOuterRef.current,
      foamRingRef.current,
      mistRef.current,
    ]
    for (const mesh of animatedMeshes) {
      if (mesh && mesh.material instanceof THREE.ShaderMaterial) {
        mesh.material.uniforms.uTime.value = t
      }
    }
  })

  return (
    <group>
      {/* Distant turquoise ocean (GPU-animated waves) */}
      <mesh ref={oceanRef} geometry={outerOceanGeo} position={[0, -0.36, 0]} material={outerOceanMat} />

      {/* Coastal turquoise ocean with feathered edge, shoreline foam & sunset reflections */}
      <mesh
        ref={coastalRef}
        geometry={coastalOceanGeo}
        position={[0, -0.31, 0]}
        material={coastalOceanMat}
      />

      {/* Continuous turquoise central river with animated flow */}
      <mesh ref={riverRef} geometry={riverGeo} material={riverMat} />

      {/* Upper river plunge pool */}
      <mesh position={[getRiverCenterX(-11.2), 5.44, -11.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.3, 24]} />
        <meshStandardMaterial
          color="#24c4cc"
          emissive="#147e8a"
          emissiveIntensity={0.32}
          roughness={0.22}
        />
      </mesh>

      {/* Waterfall 1: Upper east cliff (layered inner & outer frothy curtains) */}
      <group position={[upper.x, (upper.topY + upper.bottomY) * 0.5 + 0.1, upper.z]}>
        <mesh
          ref={waterfallInnerRef}
          geometry={upperWaterfallInnerGeo}
          rotation={[-0.18, 0.12, 0]}
          material={waterfallInnerMat}
        />
        <mesh
          ref={waterfallOuterRef}
          geometry={upperWaterfallOuterGeo}
          position={[0, 0, 0.08]}
          rotation={[-0.18, 0.12, 0]}
          material={waterfallOuterMat}
        />
        <mesh
          ref={foamRingRef}
          position={[0.1, -(upper.topY - upper.bottomY) * 0.5 + 0.28, 0.85]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={foamRingMat}
        >
          <planeGeometry args={[4.4, 3.6]} />
        </mesh>
        <mesh
          ref={mistRef}
          position={[0.1, -(upper.topY - upper.bottomY) * 0.5 + 0.9, 1.1]}
          material={mistMat}
        >
          <planeGeometry args={[5.4, 3.2]} />
        </mesh>
      </group>

      {/* Waterfall 2: Lower west cove cliff */}
      <group position={[lower.x, (lower.topY + lower.bottomY) * 0.5 - 0.1, lower.z]}>
        <mesh
          geometry={lowerWaterfallInnerGeo}
          rotation={[-0.18, 0.35, 0]}
          material={waterfallInnerMat}
        />
        <mesh
          geometry={lowerWaterfallOuterGeo}
          position={[0.04, 0, 0.08]}
          rotation={[-0.18, 0.35, 0]}
          material={waterfallOuterMat}
        />
        <mesh
          position={[0.35, -(lower.topY - lower.bottomY) * 0.5 - 0.52, 1.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={foamRingMat}
        >
          <planeGeometry args={[5.6, 4.6]} />
        </mesh>
        <mesh
          position={[0.35, -(lower.topY - lower.bottomY) * 0.5 + 0.35, 1.2]}
          rotation={[0, 0.35, 0]}
          material={mistMat}
        >
          <planeGeometry args={[6.2, 3.6]} />
        </mesh>
      </group>
    </group>
  )
}
