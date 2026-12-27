import { useMemo } from "react";
import * as THREE from "three";
import { BAY, BAYS, CORES, EDGE, ENTRANCE, HALF_LENGTH, WALL } from "@/lib/residencia";
import { AVENUE, FOOTPATHS, KIOSK, NEIGHBORS, POOL_DECK, SERVICE_ROAD } from "@/lib/sector";
import { seededRandom } from "@/lib/textures";
import { Batch, floorRotation, plane, pole, useDaylight, useMaps, type Part } from "./resources";
import { CampusTrees } from "./CampusTrees";

const vertical = new THREE.Vector3(0, 1, 0);
const yaw = (angle: number) => new THREE.Quaternion().setFromAxisAngle(vertical, angle);
const roadY = -0.465;
const lawnY = -0.315;

// Cafetín del testero este, fotos 3–5 de Wikimedia (febrero de 2024).
function kiosk(objects: Part[], metal: Part[]) {
  const [cx, cz, width, depth] = KIOSK;
  const frame = "#494449", shell = "#e1ddd1", steel = "#b7b8b3";
  function panel(x: number, y: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) {
    objects.push({ p: [cx + x, y - 0.037, cz + z], size: [w, h, d], color, tilt });
  }
  function tube(x: number, y: number, z: number, diameter: number, h: number, color: string) {
    metal.push({ p: [cx + x, y - 0.037, cz + z], size: [diameter, h, diameter], color });
  }

  panel(0, 0.14, 0, 2.42, 0.28, 2.23, frame);
  panel(0, 0.63, 0, 2.44, 0.71, 2.25, shell);
  panel(-0.16, 1.57, 0.16, 2.06, 1.2, 1.85, "#372e29");
  panel(0, 2.27, 0, 2.46, 0.34, 2.26, frame);
  panel(-1.18, 1.54, 0, 0.09, 1.2, 2.24, shell);
  panel(0, 1.54, 1.08, 2.44, 1.2, 0.09, shell);
  for (const side of [-1, 1]) {
    panel(1.16, 1.54, side * 0.89, 0.12, 1.19, 0.48, shell);
    panel(side * 0.88, 1.54, -1.05, 0.49, 1.19, 0.16, shell);
    panel(side * 1.17, 2.51, 0, 0.055, 0.095, depth - 0.11, frame);
    panel(0, 2.51, side * 1.08, width - 0.11, 0.095, 0.055, frame);
    panel(0, 2.44, side * 0.89, width - 0.15, 0.075, 0.053, frame);
    panel(side * 0.89, 2.45, -1.71, 0.055, 0.052, 1.39, frame, -0.18);
  }
  panel(1.28, 0.99, 0, 0.62, 0.055, 1.62, steel);
  panel(0, 0.99, -1.17, 1.65, 0.055, 0.52, steel);
  panel(0, 2.03, -1.53, 1.73, 0.052, 0.91, "#928c80", -0.19);
  panel(1.62, 2.03, 0, 0.96, 0.061, 1.83, "#828079");
  panel(0, 2.62, 0, width, 0.132, depth, "#cd6323");
  panel(0, 2.54, 0, width - 0.08, 0.039, depth - 0.08, "#494035");
  panel(0, 2.69, 0, width - 0.06, 0.02, depth - 0.06, "#a95323");
  tube(2.83, 0.54, -0.14, 0.058, 1.08, frame);
  tube(2.83, 0.036, -0.14, 0.59, 0.06, frame);
  tube(2.83, 1.09, -0.14, 1.03, 0.053, "#a59b82");
  for (const [x, z] of [[2.76, -0.92], [2.77, 0.72], [3.62, -0.16]]) {
    tube(x, 0.74, z, 0.37, 0.045, "#95785b");
    for (const side of [-1, 1]) {
      panel(x + side * 0.16, 0.28, z, 0.022, 0.022, 0.36, steel);
      panel(x, 0.28, z + side * 0.16, 0.36, 0.022, 0.022, steel);
      for (const sign of [-1, 1]) tube(x + side * 0.16, 0.36, z + sign * 0.16, 0.025, 0.72, steel);
    }
  }
}

function campus() {
  const concrete: Part[] = [], objects: Part[] = [], shadows: Part[] = [], turf: Part[] = [];
  const metal: Part[] = [], roads: Part[] = [], weeds: Part[] = [], litter: Part[] = [];
  const rand = seededRandom(1948);
  const gray = (v: number) => new THREE.Color(v, v, v * 0.98);
  function slab(x: number, z: number, w: number, d: number, y: number, color = gray(0.72 + rand() * 0.26), angle = 0) {
    concrete.push({ p: [x, y - 0.27, z], size: [w, 0.54, d], color, rotation: yaw(angle) });
  }
  function contact(x: number, y: number, z: number, w: number, d: number) {
    shadows.push({ p: [x, y, z], size: [w, d, 1], color: "#17140e", rotation: floorRotation });
  }
  function bench(x: number, z: number, y = 0, angle = 0) {
    const color = "#1e342e";
    const first = objects.length;
    for (const offset of [-0.94, 0, 0.94]) {
      for (const side of [-1, 1]) {
        objects.push({ p: [x + offset, 0.2, z + 0.17 * side], size: [0.055, 0.42, 0.054], tilt: side * 0.22, color });
        objects.push({ p: [x + offset, 0.026, z + 0.21 * side], size: [0.11, 0.052, 0.13], color });
      }
      objects.push({ p: [x + offset, 0.61, z + 0.228], size: [0.055, 0.55, 0.04], tilt: 0.14, color });
      objects.push({ p: [x + offset, 0.39, z], size: [0.047, 0.044, 0.5], color });
    }
    for (let i = 0; i < 5; i++) {
      objects.push({ p: [x, 0.43, z - 0.205 + i * 0.093], size: [2.22, 0.046, 0.08], color });
      objects.push({ p: [x, 0.516 + i * 0.087, z + 0.16 + i * 0.012], size: [2.22, 0.072, 0.034], tilt: 0.14, color });
    }
    if (angle) {
      const rotation = yaw(angle);
      for (const item of objects.slice(first)) {
        item.p = new THREE.Vector3(item.p[0] - x, item.p[1] + y, item.p[2] - z)
          .applyQuaternion(rotation).add(new THREE.Vector3(x, 0, z)).toArray();
        item.rotation = rotation.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(item.tilt ?? 0, 0, 0)));
      }
    }
    contact(x, y + 0.01, z, angle ? 1.34 : 3.4, angle ? 3.4 : 1.34);
  }

  function grass(x: number, z: number, width: number, depth: number, y: number) {
    turf.push({ p: [x, y - 0.32, z], size: [width, 0.64, depth], color: "#e6e3c3" });
  }
  function grassStrip(start: number, end: number) {
    const x = (start + end) / 2;
    grass(x, -11.98, end - start, 4.62, lawnY);
    slab(x, -14.37, end - start, 0.16, lawnY + 0.02, gray(1));
  }
  grass(0, 0, 520, 520, -0.51);
  grass(-4, 7.165, 159, 33.67, -0.106);
  grass(-15, 60, 120, 72, -0.26);
  grass(0, -66, 151, 88, -0.36);
  const stepWidth = 5.88;
  const opening = stepWidth / 2 + 0.11;
  grassStrip(-75, -ENTRANCE - opening);
  grassStrip(-ENTRANCE + opening, ENTRANCE - opening);
  grassStrip(ENTRANCE + opening, 75.5);
  const [rx, rz, rw, rd] = SERVICE_ROAD;
  roads.push({ p: [rx, roadY - 0.08, rz], size: [rw, 0.16, rd], color: "#ffffff" });
  // La avenida gira hacia el SO al pasar la Residencia III.
  AVENUE.forEach(([x, z, width, depth, angle], i) => {
    roads.push({ p: [x, roadY - 0.079 + i * 0.001, z], size: [width, 0.16, depth],
      color: "#f5f2ef", rotation: yaw(angle) });
  });
  for (const [[x, z, w, d, angle], y] of FOOTPATHS) slab(x, z, w, d, y, gray(0.93), angle);

  for (let i = -BAYS; i < BAYS; i++) {
    const x = (i + 0.5) * BAY / 2;
    slab(x, -7.99, BAY / 2 - 0.017, 3.36, 0, gray(0.51 + rand() * 0.16));
    for (let row = 0; row < 3; row++) {
      const z = WALL + (row + 0.5) * 2.95;
      const gap = row === 0 ? 0.019 : 0.038 + rand() * 0.047;
      slab(x, z, BAY / 2 - gap, 2.95 - gap, -row * 0.008, gray(0.72 + rand() * 0.27));
      if (!row) continue;
      const patches = Math.floor(rand() * 15);
      for (let j = 0; j < patches; j++) {
        const px = x + (j % 2 ? 1.375 : (rand() - 0.5) * 2.75);
        const pz = z + (j % 2 ? (rand() - 0.5) * 2.95 : 1.475);
        const size = 0.09 + rand() * rand() * 0.33;
        weeds.push({ p: [px, size * 0.1 - row * 0.008, pz], size: [size, size * 0.46, 1],
          color: rand() > 0.5 ? "#ffdf84" : "#cddf8b", rotation: yaw(rand() * Math.PI) });
      }
    }
  }
  for (const x of CORES) {
    for (let s = 0; s < 3; s++) {
      const z = -10.467 - s * 1.593;
      const y = -0.155 * (s + 1);
      slab(x, z, stepWidth, 1.593, y, gray(0.54));
    }
    for (const hand of [-1, 1]) {
      concrete.push({ p: [x + hand * (stepWidth + 0.11) / 2, -0.47, -12.05], size: [0.11, 0.54, 4.82],
        tilt: -0.094, color: gray(0.81) });
    }
    if (x !== ENTRANCE) continue;
    bench(x - 3.77, -6.77);
    bench(x + 5.08, -6.77);
    for (const side of [-1, 1]) {
      objects.push({ p: [x + 3.15 * side, 1.47, -6.38], size: [0.108, 0.146, 0.03], color: "#737468" });
    }
    objects.push({ p: [x + 4.64, 1.47, -6.43], size: [0.29, 0.71, 0.21], color: "#203529" });
    objects.push({ p: [x + 4.64, 1.54, -6.54], size: [0.223, 0.37, 0.024], color: "#5a6971" });
    slab(x - 6.5, -10.85, 0.74, 0.88, lawnY + 0.026, gray(0.58), -0.04);
    slab(x - 8.5, -11.51, 0.68, 0.54, lawnY + 0.014, gray(0.74));
    const binX = x - 10.62;
    metal.push({ p: [binX, 0.37, -9], size: [0.58, 0.73, 0.58], color: "#808782" });
    metal.push({ p: [binX, 0.77, -9], size: [0.61, 0.15, 0.61], color: "#243d5b" });
    metal.push({ p: [binX, 0.85, -9], size: [0.48, 0.012, 0.48], color: "#1e2429" });
    contact(binX, 0.012, -9, 1.25, 1.25);
  }
  for (let i = 0; i < 610; i++) {
    const x = (rand() - 0.5) * HALF_LENGTH * 2, north = rand() > 0.55;
    const z = north ? -6.58 - rand() * 3.02 : 6.65 + rand() * 8.27;
    litter.push({
      p: [x, north ? 0.009 : 0.009 - Math.floor((z - WALL) / 2.95) * 0.008, z],
      size: [0.064 + rand() * 0.11, 0.07 + rand() * 0.12, 1],
      color: rand() > 0.67 ? "#f0b250" : "#bb8f48", rotation: yaw(rand() * 6).multiply(floorRotation),
    });
  }
  slab(-59.3, -10.1, 8.58, 4, -0.06);
  slab(-59.3, 9.77, 8.58, 8.5, -0.06);
  slab(-63.9, 0, 7.67, 19, -0.08);

  // La caminería continúa hasta la avenida. Deja césped entre el quiosco y el testero.
  for (let col = 0; col < 7; col++) {
    const x = HALF_LENGTH + (col + 0.5) * BAY / 2;
    for (let row = 1; row < 3; row++) {
      slab(x, WALL + (row + 0.5) * 2.95, BAY / 2 - 0.023, 2.92, -row * 0.008);
    }
    if (col < 5) slab(x, -10.06, BAY / 2 - 0.023, 3.86, -0.044);
  }
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 6; row++) {
      slab(61.875 + col * BAY / 2, 7.75 - row * 2.89, 2.728, 2.86, -0.037);
    }
  }
  bench(62.47, 5.2, -0.037, -Math.PI / 2);
  metal.push({ p: [67.36, -0.009, 11.72], size: [0.673, 0.012, 0.673], color: "#6e6a5e" });
  for (let i = -9; i <= 9; i++) {
    const z = i * 0.032;
    objects.push({ p: [67.36, 0, 11.72 + z], size: [2 * Math.sqrt(0.1024 - z*z), 0.005, 0.006], color: "#a19f8f" });
  }

  kiosk(objects, metal);
  contact(KIOSK[0], -0.03, KIOSK[1], 7.02, 6.41);
  contact(KIOSK[0] + 2.83, -0.03, KIOSK[1], 3.2, 3.2);

  // Contexto lejano, huellas simplificadas: Deportes, piscinas, Comedor y Bioanálisis.
  for (const [x, z, width, depth, angle, floors] of NEIGHBORS) {
    const rotation = yaw(angle);
    objects.push({ p: [x, 1.55 * floors - 0.33, z], size: [width - 1, 3.1 * floors, depth - 1.6], color: "#929895", rotation });
    for (let i = 1; i <= floors; i++) {
      objects.push({ p: [x, i * 3.1 - 0.74, z], size: [width, 0.93, depth], color: "#b7b9b2", rotation });
    }
    slab(x, z, width, depth, floors * 3.1 - 0.25, gray(1), angle);
  }
  const [px, pz, pw, pd, azimuth] = POOL_DECK;
  slab(px, pz, pw, pd, -0.24, gray(1), azimuth);
  for (const [x, z, d] of [[-39.8, -70, 49], [-10.55, -71.3, 20.5]]) {
    objects.push({ p: [x, -0.23, z], size: [20, 0.045, d], color: "#398790", rotation: yaw(azimuth) });
  }
  return { concrete, objects, shadows, turf, metal, roads, weeds, litter };
}

function Paving({ map, scale }: { map: THREE.Texture; scale: number }) {
  const light = useDaylight();
  return (
    <meshLambertMaterial
      map={map}
      onBeforeCompile={(shader) => {
        shader.uniforms.pattern = { value: scale };
        shader.uniforms.weights = { value: light };
        shader.vertexShader = "varying vec3 site;\nvarying float riser;\n" + shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
           riser = 1. - abs(normal.y);
           site = (instanceMatrix * vec4(position,1.0)).xyz;`,
        );
        shader.fragmentShader = "uniform float pattern;\nuniform vec3 weights;\nvarying vec3 site;\nvarying float riser;\n" +
          shader.fragmentShader.replace("#include <map_fragment>", `
            vec2 tile = (site.xz + vec2(site.y)) / pattern;
            vec3 paving = texture2D(map, tile).rgb;
            paving *= .72 + .55 * texture2D(map, tile * .31).r;
            vec2 delta = max(abs(site.xz) - vec2(${HALF_LENGTH.toFixed(1)}, ${WALL}), 0.);
            float distance = length(delta);
            float shadow = mix(.23, 1., smoothstep(0., 3.9, distance));
            vec2 joint = abs(fract((site.xz - vec2(0.,${WALL})) / vec2(2.75,2.95) + .5) - .5) * vec2(2.75,2.95);
            float wear = 1. - smoothstep(0.,.17,joint.x);
            float stepEdge = 1. - smoothstep(.0, .32, mod(-site.z - 9.67, 1.593));
            float steps = float(site.z < -9.67 && site.z > -14.45 && abs(abs(site.x)-${ENTRANCE}) < 2.94);
            paving *= 1. - .08 * wear * (1. - steps) - .35 * steps * stepEdge;
            if (site.z > 9.15 && site.z < 15.1 && abs(site.x) < ${HALF_LENGTH.toFixed(1)}) {
              float crack = 1. - smoothstep(.01, .21, min(joint.x, joint.y));
              float patches = smoothstep(.19, .55, texture2D(map, tile * .83).g);
              paving *= mix(vec3(1.), vec3(.51,.56,.19), crack * (.18 + .82 * patches));
            }
            if (site.y < -.012 && site.y > -.45 && riser > .5) paving *= .52;
            float basin = smoothstep(0., 1.0, distance * .72);
            float lamps = pow(.5 - .5 * cos(site.x*2.2847946), 2.) * .20 + .80;
            float entry = length(vec2(abs(site.x)-${ENTRANCE}, (site.z + ${EDGE}) * .84));
            float hall = (1. - smoothstep(.0, 5.4, entry)) * .51;
            totalEmissiveRadiance += vec3(1., .82, .59) * (weights.y * .62 + weights.z)
              * paving * (lamps * (1.-smoothstep(.9,5.2,distance)) * .54 + hall) * (basin * .55 + .45);
            diffuseColor.rgb *= paving * shadow;
          `);
      }}
    />
  );
}

export function CampusEnvironment() {
  const site = useMemo(() => campus(), []);
  const { loseta, grama, vialidad, disk, rama } = useMaps();
  return (
    <group name="Ciudad Universitaria · Sector H">
      <Batch items={site.concrete}><Paving map={loseta} scale={3.65} /></Batch>
      <Batch items={site.turf} shadows={false}><Paving map={grama} scale={5.1} /></Batch>
      <Batch items={site.roads} shadows={false}><Paving map={vialidad} scale={6.3} /></Batch>
      <Batch items={site.objects}><meshLambertMaterial /></Batch>
      <Batch items={site.metal} geometry={pole}><meshLambertMaterial /></Batch>
      <Batch items={site.weeds} geometry={plane} shadows={false}>
        <meshLambertMaterial map={rama} emissive="#36341c" alphaTest={0.3} side={THREE.DoubleSide} />
      </Batch>
      <Batch items={site.litter} geometry={plane} shadows={false}>
        <meshLambertMaterial map={rama} alphaTest={0.34} />
      </Batch>
      <Batch items={site.shadows} geometry={plane} shadows={false} receive={false}>
        <meshBasicMaterial map={disk} transparent opacity={0.71} depthWrite={false} />
      </Batch>
      <CampusTrees />
    </group>
  );
}
