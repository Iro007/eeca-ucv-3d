import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ATLAS, surfaceAtlas } from "@/lib/lightmap";
import { BAY, BEAM, buildResidence, EDGE, ENTRANCE, GATE, LEVELS, OVERHANG, WALL, type Detail } from "@/lib/residencia";
import { LIGHTING_THEMES } from "@/lib/sceneConfig";
import { Batch, plane, pole, useDaylight, useMaps } from "./resources";
import { Classroom } from "./Classroom";

function wallGeometry(faces: ReturnType<typeof surfaceAtlas>) {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], lightUv: number[] = [], indices: number[] = [];
  const point = new THREE.Vector3(), rgb = new THREE.Color();
  const axisU = new THREE.Vector3(), axisV = new THREE.Vector3();
  for (const face of faces) {
    const { origin, u, v, width, height, x, y, color } = face;
    const offset = positions.length / 3;
    rgb.set(color);
    axisU.set(...u).normalize();
    axisV.set(...v).normalize();
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      point.set(origin[0] + i*u[0] + j*v[0], origin[1] + i*u[1] + j*v[1], origin[2] + i*u[2] + j*v[2]);
      positions.push(point.x, point.y, point.z);
      colors.push(rgb.r, rgb.g, rgb.b);
      uv.push(point.dot(axisU) / 1.9, point.dot(axisV) / 1.9);
      lightUv.push((x + 0.5 + i * (width - 1)) / ATLAS.width, (y + 0.5 + j * (height - 1)) / ATLAS.height);
    }
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("uv1", new THREE.Float32BufferAttribute(lightUv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function model() {
  const { blocks, details } = buildResidence();
  const faces = surfaceAtlas(blocks);
  function section(cut: boolean) {
    const parts = details.filter((item) => item.cut === cut);
    const group = (kind: Detail["kind"]) => parts.filter((item) => item.kind === kind);
    return {
      walls: wallGeometry(faces.filter((face) => face.cut === cut)),
      glass: group("glass"), metal: group("metal"), lattice: group("mesh"),
      lamp: group("lamp"), flood: group("flood"), round: group("round"),
      tube: group("tube"), panel: group("panel"),
      beams: group("beam").map((part) => ({
        ...part,
        rotation: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), part.p[2] < 0 ? Math.PI : 0),
      })),
    };
  }
  return { fixed: section(false), opening: section(true) };
}

// R = indirect visibility, G = light from fixtures, B = spill from windows.
const LIGHTMAP = `
  vec3 bake = texture2D(aoMap, vAoMapUv).rgb;
  reflectedLight.indirectDiffuse *= mix(.125, 1., pow(bake.r, 1.38));
  float twilight = weights.y * .64 + weights.z;
  float hallX = abs(abs(site.x) - ${ENTRANCE});
  float core = (1. - smoothstep(5.1, 6.1, hallX)) * (1. - smoothstep(-.6, .1, site.z));
  core *= 1. - smoothstep(${LEVELS[4] - 0.15}, ${LEVELS[4].toFixed(1)}, site.y);
  float interior = core * smoothstep(-${EDGE + 0.24}, -${EDGE - 0.88}, site.z);
  float stairs = 1. - smoothstep(2.5, 5.6, hallX);
  float portico = smoothstep(2.8, 3.55, site.y) + .06;
  float ceiling = smoothstep(2.15, 2.96, mod(site.y - .2, 3.2));
  float reflected = .31 + .48 * stairs + ceiling * .31;
  reflected *= mix(portico, 1., smoothstep(-6.47, -5.98, site.z));
  float lobby = interior * smoothstep(-5.9, -1.1, site.z);
  reflectedLight.indirectDiffuse *= 1. - lobby * .36;
  vec3 temperature = mix(vec3(1., .77, .55), vec3(.88, .962, 1.), core);
  vec3 fixtures = temperature * bake.g * bake.g * (1.04 - .66 * core + 1.86 * interior);
  vec3 spill = vec3(1., .74, .5) * bake.b * bake.b * .28;
  vec3 diffuse = temperature * interior * reflected * (.49 + bake.r * .47);
  totalEmissiveRadiance += diffuseColor.rgb * (
    (fixtures + spill) * twilight + diffuse * (.023 + .10 * ceiling + 1.15 * twilight)
  );
`;

// La ortofoto muestra dos huellas en el acabado sobre los núcleos, no
// depósitos de agua. El estudio UCV (§II.3.2) documenta su desaparición.
const FINISH = `
  vec3 stucco = texture2D(map, vMapUv).rgb;
  vec3 variation = texture2D(map, vMapUv * vec2(.29, .22)).rgb;
  float floorY = mod(site.y - .2, 3.2);
  float edge = 1. - smoothstep(.0, .22, min(floorY, 3.2 - floorY));
  float soiling = max(edge * .10, (1. - smoothstep(.0, .41, site.y)) * .26);
  diffuseColor.rgb *= (.71 * stucco + .24) * (.77 + .27 * variation);
  diffuseColor.rgb *= 1. - soiling * clamp(1.85 - variation.r * 1.3, .4, 1.);
  if (site.y > ${LEVELS[4] + 0.125}) {
    vec2 footprint = abs(vec2(abs(site.x) - ${ENTRANCE}, site.z)) - vec2(${BAY}, 2.15);
    float boundary = max(footprint.x, footprint.y);
    float line = abs(fract(site.x / ${BAY} + .5) - .5);
    float weather = texture2D(map, site.xz * vec2(.078, .26)).r;
    float membrane = .53 + .27 * (weather - .7) + .13 * (variation.r - .7);
    membrane -= .13 * (1. - smoothstep(.0, .018, line));
    membrane -= .23 * (1. - smoothstep(.0, .22, abs(boundary)));
    membrane += .09 * (1. - smoothstep(-.1, .0, boundary));
    diffuseColor.rgb *= vec3(1., .967, .925) * membrane;
  }
`;

const GLASS_VERTEX = `
  varying vec3 ray;
  varying vec2 pane;
  varying float seed;
  varying float facing;
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.);
    ray = world.xyz - cameraPosition;
    pane = uv;
    facing = sign(instanceMatrix[3].z);
    seed = fract(sin(dot(instanceMatrix[3].xyz, vec3(4.1,3.6,1.7))) * 912.06);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const GLASS_FRAGMENT = `
  uniform sampler2D park;
  uniform vec3 weights;
  varying vec3 ray;
  varying vec2 pane;
  varying float seed;
  varying float facing;
  #include <fog_pars_fragment>
  void main() {
    vec3 direction = normalize(ray);
    vec3 r = reflect(direction, vec3(0.,0.,1.));
    vec2 uv = vec2(atan(r.x, r.z) / 6.2831853 + .5, asin(r.y) / 3.14159265 + .5);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + .5);
    dy.x -= floor(dy.x + .5);
    vec3 sky = textureGrad(park, uv + vec2(.0007 * seed, .001 * seed), dx, dy).rgb;
    sky = mix(vec3(dot(sky, vec3(.26,.63,.11))), sky, .53);
    sky *= vec3(.85, .88, .97) * smoothstep(-.73, .13, r.y) + .18;
    float incidence = pow(1.0 - abs(direction.z), 3.0);
    vec3 reflection = sky * (.155 + .31 * incidence) * (1. - .94 * weights.z - .47 * weights.y);
    vec2 drift = vec2(direction.x * facing, direction.y) / max(.15, abs(direction.z));
    vec2 inside = pane + drift * vec2(.67, 1.37);
    float jamb = smoothstep(.0, .04, min(inside.x + .26, 1.26 - inside.x));
    float ceiling = smoothstep(.89, .925, inside.y);
    float strip = step(.94, inside.y) * step(inside.y, .987) * step(abs(inside.x-.5), .375);
    float curtain = smoothstep(.62, .68, seed);
    vec2 behind = pane + drift * vec2(.06, .09);
    float slat = smoothstep(.62, .68, fract(behind.y * 19.5));
    float blinds = curtain * step(1.1-seed, behind.y);
    float room = mix(.265 + .49 * jamb + .11 * ceiling, .64 + .29 * slat, blinds);
    float light = dot(weights, vec3(${LIGHTING_THEMES.morning.windowGlow}, ${LIGHTING_THEMES.sunset.windowGlow}, ${LIGHTING_THEMES.night.windowGlow}));
    float lit = step(.515, seed) * (.5 + .48 * sin(6.283 * seed + .3) * sin(6.283 * seed + .3));
    float shade = smoothstep(.0, .08, min(min(pane.y, 1.-pane.y), min(pane.x, 1.-pane.x)));
    vec3 interior = mix(vec3(.014, .022, .031), vec3(.05,.032,.021), seed) * room * (1. - weights.z);
    float switching = light * (1. - weights.y * (.39 - .28 * facing));
    interior += mix(vec3(1.,.48,.18), vec3(.98,.81,.6), seed) * (room + strip * .52) * switching * (.026 + .88 * lit);
    vec3 color = (reflection + interior) * (.58 + .42 * shade);
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function parasol() {
  const geometry = new THREE.BoxGeometry();
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) > 0) position.setZ(i, 0.5 + position.getY(i) * 0.105);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const panel = parasol();

function cantilever() {
  const geometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 2);
  const pos = geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) === 0) pos.setZ(i, BEAM.haunch / OVERHANG - 0.5);
    if (pos.getY(i) < 0 && pos.getZ(i) > -0.5) pos.setY(i, -0.5 + BEAM.drop / BEAM.height);
  }
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  flat.computeVertexNormals();
  return flat;
}
const beam = cantilever();

function Section({ parts }: { parts: ReturnType<typeof model>["fixed"] }) {
  const maps = useMaps();
  const light = useDaylight();
  const lamp = useRef<THREE.MeshLambertMaterial>(null);
  const strip = useRef<THREE.MeshLambertMaterial>(null);
  const flood = useRef<THREE.MeshLambertMaterial>(null);
  const glass = useMemo(() => THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    { park: { value: null }, weights: { value: null } },
  ]), []);
  const uniforms = useMemo(() => ({
    ...glass, park: { value: maps.reflejos }, weights: { value: light },
  }), [glass, light, maps]);
  useFrame(() => {
    const glow = light.y * LIGHTING_THEMES.sunset.lampIntensity + light.z * LIGHTING_THEMES.night.lampIntensity;
    if (lamp.current) lamp.current.emissiveIntensity = 0.018 + glow * 4.5;
    if (strip.current) strip.current.emissiveIntensity = 0.36 + glow * 5.8;
    if (flood.current) flood.current.emissiveIntensity = glow * 85;
  });
  return (
    <>
      <mesh geometry={parts.walls} castShadow receiveShadow>
        <meshLambertMaterial
          map={maps.friso}
          aoMap={maps.luz}
          vertexColors
          onBeforeCompile={(shader) => {
            shader.uniforms.weights = { value: light };
            shader.vertexShader = "varying vec3 site;\n" + shader.vertexShader.replace(
              "#include <begin_vertex>", "#include <begin_vertex>\nsite = position;",
            );
            shader.fragmentShader = "uniform vec3 weights;\nvarying vec3 site;\n" + shader.fragmentShader
              .replace("#include <map_fragment>", FINISH)
              .replace("#include <aomap_fragment>", LIGHTMAP);
          }}
        />
      </mesh>
      <Batch items={parts.glass} receive={false}>
        <shaderMaterial uniforms={uniforms} vertexShader={GLASS_VERTEX} fragmentShader={GLASS_FRAGMENT} fog />
      </Batch>
      <Batch items={parts.metal}><meshLambertMaterial /></Batch>
      <Batch items={parts.round} geometry={pole}><meshLambertMaterial /></Batch>
      <Batch items={parts.panel} geometry={panel}>
        <meshLambertMaterial color="#e5ecf5" />
      </Batch>
      <Batch items={parts.beams} geometry={beam}><meshLambertMaterial map={maps.friso} /></Batch>
      <Batch items={parts.lattice} geometry={plane} shadows={false}>
        <meshLambertMaterial map={maps.rail} side={THREE.DoubleSide} transparent depthWrite={false} forceSinglePass />
      </Batch>
      <Batch items={parts.lamp} geometry={pole} shadows={false}>
        <meshLambertMaterial ref={lamp} emissive="#fff4db" />
      </Batch>
      <Batch items={parts.tube} shadows={false}>
        <meshLambertMaterial ref={strip} emissive="#fff9ee" />
      </Batch>
      <Batch items={parts.flood} shadows={false}>
        <meshLambertMaterial ref={flood} emissive="#ffda90" />
      </Batch>
    </>
  );
}

export function EECABuilding({ openingRef }: { openingRef: RefObject<boolean> }) {
  const building = useMemo(() => model(), []);
  const { plaque } = useMaps();
  const gallery = useRef<THREE.Group>(null);
  const classroom = useRef<THREE.Group>(null);
  // Swap both groups in the same frame as the camera, before the shadow pass.
  useFrame(({ gl }) => {
    if (!gallery.current || !classroom.current || classroom.current.visible === openingRef.current) return;
    gallery.current.visible = !openingRef.current;
    classroom.current.visible = openingRef.current;
    gl.shadowMap.needsUpdate = true;
  }, -0.25);
  useEffect(() => () => {
    building.fixed.walls.dispose();
    building.opening.walls.dispose();
  }, [building]);
  return (
    <group name="Residencia Estudiantil III">
      <Section parts={building.fixed} />
      <group ref={gallery} name="Galería sur">
        <Section parts={building.opening} />
      </group>
      <Classroom ref={classroom} />
      <group position={[ENTRANCE + GATE.width / 2 + 0.68, 2.24, -WALL - 0.128]} rotation-y={Math.PI}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.91, 0.235, 0.03]} />
          <meshLambertMaterial color="#272624" />
        </mesh>
        <mesh position-z={0.016} receiveShadow>
          <planeGeometry args={[0.9, 0.225]} />
          <meshLambertMaterial map={plaque} />
        </mesh>
      </group>
    </group>
  );
}
