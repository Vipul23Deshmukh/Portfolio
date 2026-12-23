import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { WORLD } from '@/data/world'
import { POOL, heightAt } from './terrainMath'
import { Puffs } from './particles'
import { buildRockGeometry } from './Rocks'

const waterfallVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // The sheet narrows slightly near the lip and bulges outward as it falls
    p.x *= mix(1.06, 0.84, smoothstep(0.25, 1.0, uv.y));
    p.z += sin(uv.y * 3.14159) * 0.28;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const waterfallFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uWater;
  uniform vec3 uWaterLight;
  uniform vec3 uFoam;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = vUv;
    // Scroll patterns downward (+uTime moves phase toward lower uv.y)
    float fall = uv.y * 5.2 + uTime * 1.65;
    float n1 = vnoise(vec2(uv.x * 8.0, fall));
    float n2 = vnoise(vec2(uv.x * 20.0 + 3.0, fall * 2.2 + 0.7));
    float n3 = vnoise(vec2(uv.x * 3.5 - 1.7, fall * 0.6));

    float streak = smoothstep(0.3, 0.78, n1 * 0.5 + n2 * 0.5);
    float body = smoothstep(0.25, 0.75, n3 * 0.65 + n1 * 0.35);

    vec3 col = mix(uWater, uWaterLight, body * 0.7);
    col = mix(col, uFoam, streak * 0.85);

    // White churning lip at the top + aerated froth at the bottom
    float lip = smoothstep(0.9, 0.99, uv.y);
    float bottom = 1.0 - smoothstep(0.0, 0.22, uv.y);
    col = mix(col, uFoam, clamp(lip * 0.9 + bottom * (0.45 + 0.55 * streak), 0.0, 1.0));

    // Soft, ragged side edges
    float edgeNoise = (n1 - 0.5) * 0.07;
    float edge = smoothstep(0.0, 0.1, uv.x + edgeNoise) * smoothstep(1.0, 0.9, uv.x - edgeNoise);
    float alpha = edge * (0.72 + 0.28 * streak);

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

interface CliffRock {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  ry: number
}

function buildCliffRocks(topY: number): CliffRock[] {
  const o = POOL.x
  const wl = WORLD.waterLevel
  return [
    // Flanking the falls
    { x: o - 6.5, y: topY * 0.36, z: -60.7, sx: 3.6, sy: 6.2, sz: 3.8, ry: 0.4 },
    { x: o + 6.6, y: topY * 0.38, z: -61.0, sx: 3.8, sy: 6.7, sz: 4.0, ry: 1.7 },
    // Outer shoulders
    { x: o - 11.2, y: topY * 0.27, z: -59.8, sx: 4.6, sy: 5.0, sz: 4.3, ry: 2.6 },
    { x: o + 11.3, y: topY * 0.3, z: -59.6, sx: 4.8, sy: 5.3, sz: 4.2, ry: 0.9 },
    // Lip rocks framing the top of the cascade
    { x: o - 3.3, y: topY - 0.9, z: -62.4, sx: 2.6, sy: 2.3, sz: 2.6, ry: 0.2 },
    { x: o + 3.4, y: topY - 0.8, z: -62.5, sx: 2.7, sy: 2.4, sz: 2.7, ry: 1.4 },
    // Boulders at the plunge pool
    { x: o - 3.7, y: wl + 0.15, z: -58.9, sx: 2.2, sy: 1.5, sz: 2.0, ry: 2.1 },
    { x: o + 3.8, y: wl + 0.2, z: -58.8, sx: 2.4, sy: 1.7, sz: 2.1, ry: 0.6 },
    { x: o - 12.4, y: wl + 0.15, z: -57.6, sx: 3.0, sy: 2.0, sz: 2.8, ry: 1.1 },
    { x: o + 12.2, y: wl + 0.1, z: -57.8, sx: 3.2, sy: 2.2, sz: 2.6, ry: 2.8 },
    // Highland crown rocks behind the cliff
    { x: o - 8.0, y: topY + 0.6, z: -65.0, sx: 4.4, sy: 3.4, sz: 4.0, ry: 0.7 },
    { x: o + 8.5, y: topY + 0.9, z: -65.4, sx: 4.8, sy: 3.8, sz: 4.2, ry: 2.2 },
  ]
}

/** The cascade, cliff rocks and drifting mist at the north end of the pool. */
export function Waterfall() {
  const cliffTop = useMemo(() => heightAt(POOL.x, -61.4) + 0.6, [])
  const height = Math.max(8, cliffTop - (WORLD.waterLevel - 0.4))
  const centerY = (cliffTop + (WORLD.waterLevel - 0.4)) / 2
  const centerZ = -60.75

  const geometry = useMemo(() => new PlaneGeometry(5.2, height, 10, 26), [height])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uWater: { value: new Color('#2f9cb4') },
          uWaterLight: { value: new Color('#8fe0ea') },
          uFoam: { value: new Color('#f4feff') },
        },
        vertexShader: waterfallVertex,
        fragmentShader: waterfallFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    [],
  )

  const rockGeometry = useMemo(buildRockGeometry, [])
  const rockMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#9aa2ab',
        vertexColors: true,
        roughness: 0.95,
        metalness: 0.02,
      }),
    [],
  )
  const rocks = useMemo(() => buildCliffRocks(cliffTop), [cliffTop])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
  })

  return (
    <group name="waterfall">
      <mesh geometry={geometry} material={material} position={[POOL.x, centerY, centerZ]} rotation={[-0.1, 0, 0]} renderOrder={3} />

      {rocks.map((r, i) => (
        <mesh
          key={i}
          geometry={rockGeometry}
          material={rockMaterial}
          position={[r.x, r.y, r.z]}
          rotation={[0.1 * Math.sin(i * 2.1), r.ry, 0.08 * Math.cos(i * 1.7)]}
          scale={[r.sx, r.sy, r.sz]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Plunge-pool mist */}
      <Puffs
        origin={[POOL.x, WORLD.waterLevel + 0.5, -59.4]}
        count={46}
        radius={2.4}
        rise={3.6}
        spread={1.3}
        speed={0.32}
        size={1.6}
        color="#e9f9ff"
        opacity={0.42}
      />
      {/* Fine spray at the lip */}
      <Puffs
        origin={[POOL.x, cliffTop - 0.1, -62.0]}
        count={16}
        radius={1.5}
        rise={1.5}
        spread={0.8}
        speed={0.42}
        size={0.9}
        color="#f2fdff"
        opacity={0.32}
      />
    </group>
  )
}
