import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  ShaderMaterial,
} from 'three'
import { WORLD } from '@/data/world'
import {
  POOL,
  POOL_WATER_RADIUS,
  RIVER_END_Z,
  RIVER_HALF_WIDTH,
  RIVER_START_Z,
  riverCenterX,
} from './terrainMath'

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

function buildRiverRibbon(): BufferGeometry {
  const samples = 150
  const halfWidth = RIVER_HALF_WIDTH + 3.2
  const positions = new Float32Array((samples + 1) * 2 * 3)
  const uvs = new Float32Array((samples + 1) * 2 * 2)
  const indices: number[] = []

  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const z = RIVER_START_Z + (RIVER_END_Z - RIVER_START_Z) * t
    const xc = riverCenterX(z)
    const slope = (riverCenterX(z + 0.25) - riverCenterX(z - 0.25)) / 0.5
    const invLen = 1 / Math.sqrt(1 + slope * slope)
    // Normal perpendicular to the river tangent (dx/dz = slope)
    const nx = invLen
    const nz = -slope * invLen
    // Slight organic width variation
    const hw = halfWidth * (0.94 + 0.06 * Math.sin(z * 0.11 + 1.3))

    const lx = xc - nx * hw
    const lz = z - nz * hw
    const rx = xc + nx * hw
    const rz = z + nz * hw
    const y = WORLD.waterLevel

    const li = i * 2
    const ri = li + 1
    positions[li * 3] = lx
    positions[li * 3 + 1] = y
    positions[li * 3 + 2] = lz
    positions[ri * 3] = rx
    positions[ri * 3 + 1] = y
    positions[ri * 3 + 2] = rz

    uvs[li * 2] = 0
    uvs[li * 2 + 1] = (z - RIVER_START_Z) * 0.1
    uvs[ri * 2] = 1
    uvs[ri * 2 + 1] = (z - RIVER_START_Z) * 0.1

    if (i < samples) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, b, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return geometry
}

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const noiseChunk = /* glsl */ `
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
`

const riverVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const riverFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  uniform vec3 uSunColor;
  varying vec2 vUv;
  ${noiseChunk}
  void main() {
    float flowV = vUv.y * 10.0 + uTime * 0.85;
    float n1 = vnoise(vec2(vUv.x * 7.0, flowV));
    float n2 = vnoise(vec2(vUv.x * 16.0 + 4.1, flowV * 1.7 + uTime * 0.35));
    float ripples = n1 * 0.62 + n2 * 0.38;

    float across = abs(vUv.x - 0.5) * 2.0;
    vec3 col = mix(uDeep, uMid, smoothstep(0.12, 0.85, ripples));
    col = mix(col, uShallow, smoothstep(0.6, 0.96, n2) * 0.55);

    // Long sky-reflecting streaks drifting with the current
    float streak = smoothstep(0.62, 0.86, vnoise(vec2(vUv.x * 24.0, flowV * 2.1 + 7.0)));
    col = mix(col, uSunColor, streak * 0.55);

    // Foam gathered along both banks
    float bankNoise = (n1 - 0.5) * 0.1;
    float foam = smoothstep(0.72, 0.95, across + bankNoise);
    float foamBreak = smoothstep(0.22, 0.6, n2 + 0.2);
    float foamAmt = foam * (0.5 + 0.5 * foamBreak);
    col = mix(col, uFoam, foamAmt * 0.9);

    float alpha = mix(0.8, 0.97, clamp(foamAmt + streak * 0.35, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

const poolVertex = /* glsl */ `
  varying vec2 vLocal;
  void main() {
    vLocal = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const poolFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  uniform vec3 uSunColor;
  uniform float uRadius;
  varying vec2 vLocal;
  ${noiseChunk}
  void main() {
    vec2 p = vLocal;
    float r = length(p);
    float rn = r / uRadius;
    float n1 = vnoise(p * 0.35 + vec2(uTime * 0.12, -uTime * 0.08));
    float n2 = vnoise(p * 0.9 + vec2(-uTime * 0.18, uTime * 0.15));
    float rings = sin(r * 2.6 - uTime * 2.0 + n1 * 3.0) * 0.5 + 0.5;

    vec3 col = mix(uDeep, uMid, smoothstep(0.25, 0.8, n1 * 0.6 + n2 * 0.4 + rings * 0.18));
    col = mix(col, uShallow, smoothstep(0.55, 0.95, rings * 0.55 + n2 * 0.45) * 0.6);

    float sparkle = smoothstep(0.82, 0.98, vnoise(p * 2.2 + vec2(uTime * 0.4, uTime * 0.25)));
    col = mix(col, uSunColor, sparkle * 0.5);

    // Churned foam below the waterfall (north edge of the pool)
    float splash = 1.0 - smoothstep(1.8, 7.6, distance(p, vec2(0.0, -14.2)));
    float splashFoam = splash * (0.55 + 0.45 * n2);

    // Shoreline foam ring
    float shore = smoothstep(0.82, 0.99, rn + (n1 - 0.5) * 0.1);
    float foam = clamp(splashFoam + shore * (0.5 + 0.5 * n2), 0.0, 1.0);
    col = mix(col, uFoam, foam);

    float alpha = mix(0.84, 0.97, foam);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const WATER_COLORS = {
  deep: '#145d7d',
  mid: '#2c98ab',
  shallow: '#82d6d8',
  foam: '#f1fdff',
  sun: '#e2f9ff',
}

export function River() {
  const ribbon = useMemo(buildRiverRibbon, [])
  const pool = useMemo(() => {
    const g = new CircleGeometry(POOL_WATER_RADIUS, 56)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  const materials = useMemo(() => {
    const deep = new Color(WATER_COLORS.deep)
    const mid = new Color(WATER_COLORS.mid)
    const shallow = new Color(WATER_COLORS.shallow)
    const foam = new Color(WATER_COLORS.foam)
    const sun = new Color(WATER_COLORS.sun)

    const riverMat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: deep },
        uMid: { value: mid },
        uShallow: { value: shallow },
        uFoam: { value: foam },
        uSunColor: { value: sun },
      },
      vertexShader: riverVertex,
      fragmentShader: riverFragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      fog: false,
      toneMapped: false,
    })

    const poolMat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: deep },
        uMid: { value: mid },
        uShallow: { value: shallow },
        uFoam: { value: foam },
        uSunColor: { value: sun },
        uRadius: { value: POOL_WATER_RADIUS },
      },
      vertexShader: poolVertex,
      fragmentShader: poolFragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      fog: false,
      toneMapped: false,
    })

    return { riverMat, poolMat }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    materials.riverMat.uniforms.uTime.value = t
    materials.poolMat.uniforms.uTime.value = t
  })

  return (
    <group name="water">
      <mesh geometry={pool} material={materials.poolMat} position={[POOL.x, WORLD.waterLevel + 0.02, POOL.z]} renderOrder={2} />
      <mesh geometry={ribbon} material={materials.riverMat} renderOrder={2} />
    </group>
  )
}
