import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { WorldLightingState } from '../config/dayNightConfig.ts'

const BASE_TOP = new THREE.Color('#4f3f7a')
const BASE_UPPER = new THREE.Color('#9a6cb0')
const BASE_MID = new THREE.Color('#f292b2')
const BASE_HORIZON = new THREE.Color('#ffd394')

const DEEP_TOP = new THREE.Color('#271c4d')
const DEEP_UPPER = new THREE.Color('#64356b')
const DEEP_MID = new THREE.Color('#d95b72')
const DEEP_HORIZON = new THREE.Color('#ff884d')

const NIGHT_TOP = new THREE.Color('#0c0a22')
const NIGHT_UPPER = new THREE.Color('#1a153a')
const NIGHT_MID = new THREE.Color('#2e1f4d')
const NIGHT_HORIZON = new THREE.Color('#482952')

export function SkyBackdrop({
  sunsetProgressRef,
  worldStateRef,
}: {
  sunsetProgressRef?: React.RefObject<number>
  worldStateRef?: React.RefObject<WorldLightingState>
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uTopColor: { value: new THREE.Color('#4f3f7a') },
        uUpperMidColor: { value: new THREE.Color('#9a6cb0') },
        uMidColor: { value: new THREE.Color('#f292b2') },
        uHorizonColor: { value: new THREE.Color('#ffd394') },
        uSunDir: { value: new THREE.Vector3(-0.46, 0.21, -0.86).normalize() },
        uMoonDir: { value: new THREE.Vector3(0.46, 0.35, -0.82).normalize() },
        uMoonOpacity: { value: 0.0 },
        uStarOpacity: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uUpperMidColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform float uMoonOpacity;
        uniform float uStarOpacity;
        varying vec3 vWorldPosition;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = dir.y;

          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.16, h));
          col = mix(col, uUpperMidColor, smoothstep(0.14, 0.38, h));
          col = mix(col, uTopColor, smoothstep(0.35, 0.72, h));

          // Warm peach-gold sunset glow & sun disc
          float sunAmt = max(dot(dir, uSunDir), 0.0);
          float sunAbove = smoothstep(-0.15, 0.08, uSunDir.y);
          col += vec3(1.0, 0.74, 0.46) * pow(sunAmt, 4.5) * 0.42 * sunAbove;
          col += vec3(1.0, 0.88, 0.64) * pow(sunAmt, 24.0) * 0.55 * sunAbove;
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.9972, 0.9994, sunAmt) * 0.95 * sunAbove;

          // Nighttime moon disc & soft silver halo
          if (uMoonOpacity > 0.01) {
            float moonAmt = max(dot(dir, uMoonDir), 0.0);
            col += vec3(0.7, 0.78, 1.0) * pow(moonAmt, 28.0) * 0.28 * uMoonOpacity;
            col += vec3(0.94, 0.96, 1.0) * smoothstep(0.9982, 0.9993, moonAmt) * 0.95 * uMoonOpacity;
          }

          // Twinkling stars at night in upper sky
          if (uStarOpacity > 0.01 && h > 0.08) {
            vec2 starCell = floor(dir.xz / (h + 0.35) * 58.0);
            float starRand = hash(starCell);
            if (starRand > 0.978) {
              vec2 starLocal = fract(dir.xz / (h + 0.35) * 58.0) - 0.5;
              float starDist = length(starLocal);
              float twinkle = 0.6 + 0.4 * sin(uTime * (2.0 + starRand * 4.0) + starRand * 40.0);
              float starMask = smoothstep(0.28, 0.02, starDist) * smoothstep(0.08, 0.32, h);
              col += vec3(0.92, 0.95, 1.0) * starMask * twinkle * uStarOpacity * 0.95;
            }
          }

          // Soft painted sunset cloud bands
          if (h > 0.01 && h < 0.64) {
            vec2 cloudUv = dir.xz / (h + 0.18) * 1.4;
            cloudUv.x += uTime * 0.007;
            float n = fbm(cloudUv * 1.15);
            float detail = fbm(cloudUv * 2.6 - vec2(uTime * 0.004, 0.0));
            float cloudMask = smoothstep(0.46, 0.76, n * 0.75 + detail * 0.25);
            float bandFade = smoothstep(0.01, 0.12, h) * smoothstep(0.64, 0.26, h);
            vec3 cloudLit = mix(vec3(0.96, 0.74, 0.86), vec3(1.0, 0.9, 0.74), pow(sunAmt, 1.6));
            col = mix(col, cloudLit, cloudMask * bandFade * 0.66);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  }, [])

  useFrame(({ clock }) => {
    if (meshRef.current && meshRef.current.material instanceof THREE.ShaderMaterial) {
      const u = meshRef.current.material.uniforms
      u.uTime.value = clock.getElapsedTime()
      const p = sunsetProgressRef?.current ?? 0
      if (p > 0.001) {
        if (p < 0.45) {
          const t = p / 0.45
          u.uTopColor.value.lerpColors(BASE_TOP, DEEP_TOP, t)
          u.uUpperMidColor.value.lerpColors(BASE_UPPER, DEEP_UPPER, t)
          u.uMidColor.value.lerpColors(BASE_MID, DEEP_MID, t)
          u.uHorizonColor.value.lerpColors(BASE_HORIZON, DEEP_HORIZON, t)
          u.uSunDir.value.set(-0.46, 0.21 - t * 0.16, -0.86).normalize()
          u.uMoonOpacity.value = 0
          u.uStarOpacity.value = t * 0.2
        } else {
          const t = Math.min(1, (p - 0.45) / 0.55)
          u.uTopColor.value.lerpColors(DEEP_TOP, NIGHT_TOP, t)
          u.uUpperMidColor.value.lerpColors(DEEP_UPPER, NIGHT_UPPER, t)
          u.uMidColor.value.lerpColors(DEEP_MID, NIGHT_MID, t)
          u.uHorizonColor.value.lerpColors(DEEP_HORIZON, NIGHT_HORIZON, t)
          u.uSunDir.value.set(-0.46, 0.05 - t * 0.12, -0.86).normalize()
          u.uMoonOpacity.value = t * 0.65
          u.uStarOpacity.value = 0.2 + t * 0.75
        }
      } else if (worldStateRef?.current) {
        const ws = worldStateRef.current
        u.uTopColor.value.copy(ws.skyTop)
        u.uUpperMidColor.value.copy(ws.skyUpper)
        u.uMidColor.value.copy(ws.skyMid)
        u.uHorizonColor.value.copy(ws.skyHorizon)
        u.uSunDir.value.copy(ws.sunDir)
        u.uMoonDir.value.copy(ws.moonDir)
        u.uMoonOpacity.value = ws.moonOpacity
        u.uStarOpacity.value = ws.starOpacity
      } else {
        u.uTopColor.value.copy(BASE_TOP)
        u.uUpperMidColor.value.copy(BASE_UPPER)
        u.uMidColor.value.copy(BASE_MID)
        u.uHorizonColor.value.copy(BASE_HORIZON)
        u.uSunDir.value.set(-0.46, 0.21, -0.86).normalize()
        u.uMoonOpacity.value = 0
        u.uStarOpacity.value = 0
      }
    }
  })

  return (
    <mesh ref={meshRef} material={material} scale={280}>
      <sphereGeometry args={[1, 36, 24]} />
    </mesh>
  )
}
