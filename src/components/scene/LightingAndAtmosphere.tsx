"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { LIGHTING_THEMES, TimeOfDay } from "@/lib/sceneConfig";

interface LightingAndAtmosphereProps {
  timeOfDay: TimeOfDay;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uStarOpacity;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth 3-stop Caracas tropical atmospheric gradient
    vec3 lower = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
    vec3 sky = mix(lower, uZenith, smoothstep(0.18, 0.78, h));

    // Soft solar disc + warm Mie atmospheric halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunGlow = pow(sunDot, 10.0) * 0.38;
    float sunCore = smoothstep(0.9965, 0.9994, sunDot) * 1.15;
    sky += uSunColor * (sunGlow + sunCore);

    // Delicate night starfield above horizon
    if (uStarOpacity > 0.01 && h > 0.08) {
      vec3 grid = floor(dir * 210.0);
      float n = hash(grid);
      float star = smoothstep(0.9955, 0.9998, n) * smoothstep(0.08, 0.35, h);
      sky += vec3(0.85, 0.92, 1.0) * star * uStarOpacity * 0.9;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function LightingAndAtmosphere({
  timeOfDay,
}: LightingAndAtmosphereProps) {
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  const initialSkyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(LIGHTING_THEMES.morning.skyZenith) },
      uMid: { value: new THREE.Color(LIGHTING_THEMES.morning.skyMid) },
      uHorizon: { value: new THREE.Color(LIGHTING_THEMES.morning.skyHorizon) },
      uSunDir: {
        value: new THREE.Vector3(
          ...LIGHTING_THEMES.morning.sunPosition
        ).normalize(),
      },
      uSunColor: { value: new THREE.Color(LIGHTING_THEMES.morning.sunColor) },
      uStarOpacity: { value: LIGHTING_THEMES.morning.starOpacity },
    }),
    []
  );

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const theme = LIGHTING_THEMES[timeOfDay];
    const step = Math.min(1, delta * 2.6);

    // Sky dome shader smooth transition
    if (skyMatRef.current) {
      const uniforms = skyMatRef.current.uniforms;
      (uniforms.uZenith.value as THREE.Color).lerp(
        tmpColor.set(theme.skyZenith),
        step
      );
      (uniforms.uMid.value as THREE.Color).lerp(
        tmpColor.set(theme.skyMid),
        step
      );
      (uniforms.uHorizon.value as THREE.Color).lerp(
        tmpColor.set(theme.skyHorizon),
        step
      );
      (uniforms.uSunColor.value as THREE.Color).lerp(
        tmpColor.set(theme.sunColor),
        step
      );
      tmpVec.set(...theme.sunPosition).normalize();
      (uniforms.uSunDir.value as THREE.Vector3).lerp(tmpVec, step).normalize();
      uniforms.uStarOpacity.value = THREE.MathUtils.lerp(
        uniforms.uStarOpacity.value as number,
        theme.starOpacity,
        step
      );
    }

    // Directional Sun Light
    if (sunLightRef.current) {
      tmpVec.set(...theme.sunPosition);
      sunLightRef.current.position.lerp(tmpVec, step);
      sunLightRef.current.color.lerp(tmpColor.set(theme.sunColor), step);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        theme.sunIntensity,
        step
      );
    }

    // Hemisphere Fill Light
    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(tmpColor.set(theme.hemiSkyColor), step);
      hemiLightRef.current.groundColor.lerp(
        tmpColor.set(theme.hemiGroundColor),
        step
      );
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        theme.hemiIntensity,
        step
      );
    }

    // Ambient Fill
    if (ambientLightRef.current) {
      ambientLightRef.current.color.lerp(tmpColor.set(theme.ambientColor), step);
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        theme.ambientIntensity,
        step
      );
    }

    // Atmospheric Fog
    if (fogRef.current) {
      fogRef.current.color.lerp(tmpColor.set(theme.fogColor), step);
      fogRef.current.near = THREE.MathUtils.lerp(
        fogRef.current.near,
        theme.fogNear,
        step
      );
      fogRef.current.far = THREE.MathUtils.lerp(
        fogRef.current.far,
        theme.fogFar,
        step
      );
    }
  });

  const bloomIntensity = LIGHTING_THEMES[timeOfDay].bloomIntensity;

  return (
    <>
      <fog
        ref={fogRef}
        attach="fog"
        args={[
          LIGHTING_THEMES.morning.fogColor,
          LIGHTING_THEMES.morning.fogNear,
          LIGHTING_THEMES.morning.fogFar,
        ]}
      />

      {/* Procedural Caracas Sky Dome */}
      <mesh scale={240}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={initialSkyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Primary Key Sun / Moon Light with crisp architectural shadows */}
      <directionalLight
        ref={sunLightRef}
        position={LIGHTING_THEMES.morning.sunPosition}
        intensity={LIGHTING_THEMES.morning.sunIntensity}
        color={LIGHTING_THEMES.morning.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={165}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={36}
        shadow-camera-bottom={-32}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
      />

      {/* Tropical Sky / Plaza Bounce Hemisphere Light */}
      <hemisphereLight
        ref={hemiLightRef}
        args={[
          LIGHTING_THEMES.morning.hemiSkyColor,
          LIGHTING_THEMES.morning.hemiGroundColor,
          LIGHTING_THEMES.morning.hemiIntensity,
        ]}
      />

      {/* Gentle Ambient Shadow Fill */}
      <ambientLight
        ref={ambientLightRef}
        color={LIGHTING_THEMES.morning.ambientColor}
        intensity={LIGHTING_THEMES.morning.ambientIntensity}
      />

      {/* Subtle Cinema Postprocessing: Delicate Bloom + ACES Filmic + Vignette */}
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={0.92}
          luminanceSmoothing={0.28}
          intensity={bloomIntensity}
          mipmapBlur
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.24} darkness={0.42} />
      </EffectComposer>
    </>
  );
}
