import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export function SkyBackdrop() {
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
          col += vec3(1.0, 0.74, 0.46) * pow(sunAmt, 4.5) * 0.46;
          col += vec3(1.0, 0.88, 0.64) * pow(sunAmt, 24.0) * 0.6;
          col += vec3(1.0, 0.96, 0.85) * smoothstep(0.9972, 0.9994, sunAmt) * 0.95;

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
      meshRef.current.material.uniforms.uTime.value = clock.getElapsedTime()
    }
  })

  return (
    <mesh ref={meshRef} material={material} scale={280}>
      <sphereGeometry args={[1, 36, 24]} />
    </mesh>
  )
}
