import { useMemo } from 'react'
import { BackSide, Color, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { WORLD } from '@/data/world'

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vDirection = normalize(worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBelow;
  uniform vec3 uWarm;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  varying vec3 vDirection;

  void main() {
    vec3 dir = normalize(vDirection);
    float h = clamp(dir.y, -0.25, 1.0);

    vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.52));
    col = mix(col, uBelow, smoothstep(0.0, -0.22, h));

    float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);

    // Wide warm haze on the sunlit horizon
    float horizonBand = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 5.0);
    col = mix(col, uWarm, horizonBand * (0.22 + 0.42 * pow(sunDot, 2.5)));

    // Sun halo + crisp disc
    col += uSunColor * pow(sunDot, 9.0) * 0.22;
    col += uSunColor * pow(sunDot, 90.0) * 0.55;
    col += uSunColor * smoothstep(0.9986, 0.9996, sunDot) * 1.9;

    // Subtle zenith deepening
    col *= mix(1.0, 0.93, smoothstep(0.55, 1.0, dir.y));

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const linear = (hex: string): Color => new Color(hex)

export function Sky() {
  const geometry = useMemo(() => new SphereGeometry(360, 40, 24), [])
  const material = useMemo(() => {
    const sun = new Vector3(...WORLD.sunDirection).normalize()
    return new ShaderMaterial({
      uniforms: {
        uTop: { value: linear('#2f7fd4') },
        uHorizon: { value: linear('#cfe9f6') },
        uBelow: { value: linear('#9fc4d6') },
        uWarm: { value: linear('#ffe1b5') },
        uSunColor: { value: linear('#fff2d2') },
        uSunDirection: { value: sun },
      },
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      fog: false,
    })
  }, [])

  return (
    <mesh name="sky" geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />
  )
}
