import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect } from "postprocessing";
import * as THREE from "three";
import { LIGHTING_THEMES, type TimeOfDay } from "@/lib/sceneConfig";
import { useMaps, useDaylight } from "./resources";

const themes = [LIGHTING_THEMES.morning, LIGHTING_THEMES.sunset, LIGHTING_THEMES.night].map((theme) => ({
  ...theme,
  sun: new THREE.Vector3(...theme.sunPosition),
  sunlight: new THREE.Color(theme.sunColor),
  sky: new THREE.Color(theme.hemiSkyColor),
  ground: new THREE.Color(theme.hemiGroundColor),
  bounce: new THREE.Color(theme.ambientColor),
  mist: new THREE.Color(theme.fogColor),
}));

const SKY_VERTEX = `
  varying vec3 look;
  void main() {
    look = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
    gl_Position = clip.xyww;
  }
`;

const SKY_FRAGMENT = `
  uniform sampler2D morning;
  uniform sampler2D sunset;
  uniform sampler2D relief;
  uniform vec3 weights;
  uniform float angularOffset;
  uniform vec3 mist;
  varying vec3 look;
  float hash(vec2 p) {
    return fract(sin(dot(p,vec2(12.35, 57.41))) * 36831.43);
  }
  // Unwrap the derivative across the south seam of the panoramas.
  vec4 panorama(sampler2D tex, vec2 uv) {
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(.5 + dx.x);
    dy.x -= floor(.5 + dy.x);
    return textureGrad(tex, uv, dx, dy);
  }
  void main() {
    vec3 dir = normalize(look);
    float az = atan(dir.x, -dir.z) / 6.2831853;
    float elevation = asin(clamp(dir.y, -1., 1.)) / 1.570796;
    float altitude = max(0., elevation);
    vec3 am = panorama(morning, vec2(az + .413, altitude)).rgb;
    vec3 pm = panorama(sunset, vec2(az + .893, altitude)).rgb;
    am = 4.25 * am * am;
    pm = 5.8 * pm * pm * vec3(1., .82, .83);
    pm += vec3(.026,.065,.18) * smoothstep(.075, .37, altitude);
    vec3 dark = mix(vec3(.05,.088,.187), vec3(.003,.008,.023), smoothstep(.0,.54,altitude));
    vec2 cell = vec2(az, altitude*.25)*1420.;
    float stars = step(.996, hash(floor(cell))) * (1. - smoothstep(.0, .39, length(fract(cell)-.5)));
    dark += (.38 * am + .3) * stars * smoothstep(.02,.24,altitude);
    dark += am * .024;
    vec3 sky = am * weights.x + pm * weights.y + dark * weights.z;
    // SRTM and distant city silhouettes: -4° at the bottom, +19° at the top.
    vec4 m = panorama(relief, vec2(az + .5 + angularOffset, (elevation * 90. + 4.) / 23.));
    float sun = max(0.,dot(dir, normalize(vec3(-1.,.15,.28))));
    vec3 dusk = vec3(.018,.025,.059) + m.rgb * vec3(.98, .57, .6);
    dusk += vec3(.6,.135,.033) * pow(sun, 3.);
    dusk += vec3(.092,.041,.023) * (1. - smoothstep(.0, .149, altitude));
    vec3 mountain = m.rgb * weights.x + dusk * weights.y + (.008 + .077 * m.rgb) * vec3(.48,.85,1.4) * weights.z;
    vec3 color = mix(sky, mountain, m.a * (1. - smoothstep(.20, .215, elevation)));
    // At the far edge of the terrain, sky and ground meet at the same fog color.
    float horizon = -atan((cameraPosition.y + .51) / 293.) / 1.570796;
    color = mix(mist, color, smoothstep(horizon + .006, horizon + .062, elevation));
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function LightingAndAtmosphere({ timeOfDay, reduced }: { timeOfDay: TimeOfDay; reduced: boolean }) {
  const { manana, tarde, "relieve-caracas": mountain } = useMaps();
  const weights = useDaylight();
  const haze = useMemo(() => new THREE.Color(), []);
  const sky = useMemo(() => ({
    morning: { value: manana },
    sunset: { value: tarde },
    relief: { value: mountain },
    angularOffset: { value: Math.atan(0.258) / (Math.PI * 2) },
    mist: { value: haze },
    weights: { value: weights },
  }), [manana, tarde, mountain, weights, haze]);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const mist = useRef<THREE.Fog>(null);
  const bloom = useRef<BloomEffect>(null);
  const initial = LIGHTING_THEMES.morning;
  const last = useRef(new THREE.Vector3());
  const tint = useMemo(() => new THREE.Color(), []);
  const small = useThree(({ size }) => size.width < 760);
  const quality = useThree(({ gl }) => gl.capabilities.maxSamples);
  const shadowSize = small || reduced ? 2048 : 4096;

  useFrame(({ gl }) => {
    if (!sun.current || !fill.current || !ambient.current || !mist.current) return;
    if (last.current.equals(weights)) return;
    last.current.copy(weights);
    gl.shadowMap.needsUpdate = true;
    const dir = sun.current, hemi = fill.current, base = ambient.current, fog = mist.current;
    dir.position.setScalar(0);
    dir.color.setScalar(0);
    hemi.color.setScalar(0);
    hemi.groundColor.setScalar(0);
    base.color.setScalar(0);
    fog.color.setScalar(0);
    dir.intensity = hemi.intensity = base.intensity = fog.near = fog.far = 0;
    let bloomGain = 0;
    for (const [index, source] of themes.entries()) {
      const w = weights.getComponent(index);
      dir.position.addScaledVector(source.sun, w);
      dir.color.add(tint.copy(source.sunlight).multiplyScalar(w));
      hemi.color.add(tint.copy(source.sky).multiplyScalar(w));
      hemi.groundColor.add(tint.copy(source.ground).multiplyScalar(w));
      base.color.add(tint.copy(source.bounce).multiplyScalar(w));
      fog.color.add(tint.copy(source.mist).multiplyScalar(w));
      dir.intensity += source.sunIntensity * w;
      hemi.intensity += source.hemiIntensity * w;
      base.intensity += source.ambientIntensity * w;
      fog.near += source.fogNear * w;
      fog.far += source.fogFar * w;
      bloomGain += source.bloomIntensity * w;
    }
    if (bloom.current) bloom.current.intensity = bloomGain;
    haze.copy(fog.color);
  });

  return (
    <>
      <fog ref={mist} attach="fog" args={[initial.fogColor, initial.fogNear, initial.fogFar]} />
      <mesh frustumCulled={false} renderOrder={4}>
        <sphereGeometry args={[1, 32, 16]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          uniforms={sky}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <directionalLight
        ref={sun}
        position={initial.sunPosition}
        intensity={initial.sunIntensity}
        color={initial.sunColor}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={203}
        shadow-camera-left={-68}
        shadow-camera-right={68}
        shadow-camera-top={58}
        shadow-camera-bottom={-55}
        shadow-bias={-0.000055}
        shadow-normalBias={0.025}
        shadow-radius={2}
      />
      <hemisphereLight ref={fill} args={[initial.hemiSkyColor, initial.hemiGroundColor, initial.hemiIntensity]} />
      <ambientLight ref={ambient} color={initial.ambientColor} intensity={initial.ambientIntensity} />
      <EffectComposer multisampling={reduced ? 0 : Math.min(quality, small ? 2 : 4)}>
        <Bloom ref={bloom} luminanceThreshold={1.02} luminanceSmoothing={0.32}
          intensity={LIGHTING_THEMES[timeOfDay].bloomIntensity} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.3} darkness={0.29} />
      </EffectComposer>
    </>
  );
}
