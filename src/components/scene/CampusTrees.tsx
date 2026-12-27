import { useMemo } from "react";
import * as THREE from "three";
import { ENTRANCE } from "@/lib/residencia";
import { canopyLimit, clearGround } from "@/lib/sector";
import { seededRandom } from "@/lib/textures";
import { Batch, floorRotation, plane, useMaps, type Part } from "./resources";

const up = new THREE.Vector3(0, 1, 0);
const limb = new THREE.CylinderGeometry(0.385, 0.51, 1, 8, 1, true);

function frondGeometry() {
  const points: number[] = [], triangles: number[] = [], colors: number[] = [];
  const rand = seededRandom(336);
  function rib(t: number, offset = 0) {
    return [1.66 * t, 1.21 * t - 1.31 * t * t, offset];
  }
  function strip(a: number[], b: number[], c: number[], d: number[], hue: number) {
    const n = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    triangles.push(n, n + 1, n + 2, n, n + 2, n + 3);
    for (const light of [1, 0.96, 0.71, 0.66]) {
      colors.push(hue * light * 0.78, hue * light, hue * light * 0.46);
    }
  }
  for (let i = 0; i < 32; i++) {
    const t = i / 32;
    strip(rib(t, -0.012), rib(t, 0.012), rib(t + 1 / 32, 0.012), rib(t + 1 / 32, -0.012), 1);
    if (i < 4) continue;
    for (const side of [1, -1]) {
      const length = (0.42 + rand() * 0.17) * Math.sin(t * Math.PI * 0.95) ** 0.46;
      const [x, y] = rib(t);
      const dx = x + length * (0.36 + t * 0.29);
      const tip = y - length * (0.76 + rand() * 0.34);
      const mid = (x + dx) / 2, z = side * length;
      const l = rand() * 0.39 + 0.73;
      const a = [mid, y - 0.04, z * 0.64], b = [mid + 0.054, y - 0.036, z * 0.64];
      strip(rib(t), rib(t + 0.022), b, a, l);
      strip(a, b, [dx + 0.008, tip, z], [dx, tip, z], l * 0.86);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

const frond = frondGeometry();

function vegetation() {
  const rand = seededRandom(1950);
  const branches: Part[] = [], fronds: Part[] = [], leaves: Part[] = [], shoots: Part[] = [];
  const shade: Part[] = [], far: Part[] = [];
  function branch(a: THREE.Vector3, b: THREE.Vector3, w: number, tint: number) {
    const v = b.clone().sub(a);
    branches.push({
      p: a.clone().lerp(b, 0.5).toArray(),
      size: [w, v.length() * 1.07, w],
      rotation: new THREE.Quaternion().setFromUnitVectors(up, v.normalize()),
      color: new THREE.Color(tint, tint, tint * 0.93),
    });
  }
  function groundShade(x: number, z: number, radius: number) {
    const y = x < -83.5 || x > 75.5 || (z > 24 && Math.abs(x + 15) > 60) ? -0.499 :
      z < -21 ? -0.35 : z < -9.68 ? -0.306 : z < 24 ? -0.097 : -0.25;
    for (const r of [radius, radius * 0.33]) {
      shade.push({ p: [x, y, z], size: [r * 2, r * 1.68, 1], color: "#19150f", rotation: floorRotation });
    }
  }
  function palm(x: number, z: number, scale: number) {
    if (!clearGround(x, z, 0.45)) return;
    const root = new THREE.Vector3(x, -0.38, z);
    const top = root.clone().add(new THREE.Vector3(rand() * 0.61 - 0.31, scale * 2.58, rand() * 0.26));
    branch(root, top, 0.179 * scale, 0.92);
    groundShade(x, z, 0.99);
    for (let i = 0; i < 13; i++) {
      const rotation = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rand() * 0.22, i * 2.39996 + x, 0.83 - i * 0.1, "YXZ"),
      );
      const s = scale * (0.68 + rand() * 0.32);
      fronds.push({
        p: top.toArray(), rotation, size: [s, s, s],
        color: new THREE.Color().setHSL(0.215 + rand() * 0.044, 0.54, 0.064 + (13 - i) * 0.007),
      });
    }
  }

  function tree(x: number, z: number, h: number, radius: number, detailed: boolean) {
    if (!clearGround(x, z, detailed ? 0.75 : radius)) return;
    const rand = seededRandom(Math.floor(x * 1137 + z * 2973));
    const trunk = new THREE.Vector3(x, -0.53, z);
    const fork = new THREE.Vector3(x + rand() - 0.5, h * (0.24 + rand() * 0.18), z + rand() - 0.5);
    const tint = 0.55 + rand() * 0.58;
    const hue = rand();
    const crownColor = new THREE.Color(0.68 + hue * 0.24, 0.56 + hue * 0.19, 0.72 + hue * 0.18);
    if (detailed) groundShade(x, z, radius * 0.95);
    if (!detailed) {
      branch(trunk, fork, h * 0.04, tint);
      for (let i = 0; i < 4; i++) {
        const tilt = (rand() - 0.5) * 0.82;
        far.push({
          p: [x, h * 0.6, z], size: [radius * 3.02, h * 1.45, 1],
          color: crownColor, rotation: new THREE.Quaternion().setFromEuler(
            new THREE.Euler(tilt, Math.PI * i / 4 + rand() * 0.36, tilt * 0.4, "YXZ"),
          ),
        });
      }
      return;
    }
    const knee = trunk.clone().lerp(fork, 0.38);
    knee.x += rand() * 0.27 - 0.135;
    knee.z += rand() * 0.32 - 0.16;
    branch(trunk, knee, h * 0.049, tint * 0.75);
    branch(knee, fork, h * 0.04, tint);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rand() * 0.6;
      const root = trunk.clone().add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      branch(knee.clone().lerp(trunk, 0.45 + rand() * 0.26), root, h * 0.022, tint * 0.64);
    }
    const clearWall = canopyLimit(x, z, 2 * radius);
    const twist = seededRandom(Math.floor(131 * z - x * 59));
    function bough(a: THREE.Vector3, b: THREE.Vector3, width: number) {
      const bend = a.clone().lerp(b, 0.38 + 0.21 * twist());
      const spread = Math.min(a.distanceTo(b) * 0.14, 0.52);
      bend.x += (twist() - 0.5) * spread;
      bend.z += (twist() - 0.5) * spread;
      clearWall(bend, width);
      branch(a, bend, width, tint);
      branch(bend, b, width * 0.78, tint * 0.92);
    }
    for (let i = 0; i < 8; i++) {
      const yaw = rand() * 0.45 + 2.39996 * i;
      const radial = (rand() * 0.48 + 0.38) * radius;
      const end = clearWall(new THREE.Vector3(
        x + Math.cos(yaw) * radial, h * (0.57 + rand() * 0.34), z + Math.sin(yaw) * radial,
      ), 1);
      const level = 0.39 + 0.6 * rand();
      const start = knee.clone().lerp(fork, i === 0 ? 1 : level);
      const mid = start.clone().lerp(end, 0.52);
      mid.x += 1.6 * rand() - 0.8;
      mid.z += 1.6 * rand() - 0.8;
      clearWall(mid, 0.4);
      bough(start, mid, h * (0.013 + 0.009 * rand()));
      bough(mid, end, h * 0.009);
      for (let j = 0; j < 3; j++) {
        const target = end.clone().add(new THREE.Vector3(
          (rand() - 0.5) * radius * 0.61, rand() * h * 0.13, (rand() - 0.5) * radius * 0.61,
        ));
        const size = radius * (0.62 + 0.58 * rand());
        clearWall(target, size * 0.57);
        branch(mid.clone().lerp(end, rand()), target, h * 0.0046, tint);
        const color = crownColor.clone().multiplyScalar((0.6 + rand() * 0.46) * (target.y / h) ** 1.5);
        for (let k = 0; k < 2; k++) {
          const rotation = new THREE.Quaternion().setFromEuler(
            new THREE.Euler((rand() - 0.5) * 2.44, yaw + k * 1.03, rand() * 1.6 - 0.8, "YXZ"),
          );
          leaves.push({ p: target.toArray(), size: [size, size, 1], color, rotation });
        }
        for (let k = 0; k < 3; k++) {
          const spread = size * 0.29;
          const pos = target.clone().add(new THREE.Vector3(
            (rand() - 0.5) * spread * 2, -rand() * spread * 0.93, (rand() - 0.5) * spread * 2,
          ));
          const rotation = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(rand() - 0.5, rand() * Math.PI, rand() * 6.28, "YXZ"),
          );
          const scale = 1.25 + rand() * 1.57;
          clearWall(pos, scale * 0.57);
          shoots.push({ p: pos.toArray(), size: [scale, scale, 1], color, rotation });
        }
      }
    }
  }
  for (const offset of [-16.7, -10.9, -5.26, 7.59]) {
    palm(ENTRANCE + offset, -11.58, 0.84 + rand() * 0.29);
  }
  // Enmarcar los accesos sin poner árboles dentro de las vistas ni sobre la losa.
  for (const [x, z, h, r] of [
    [57.14, -4.18, 12.5, 5.24], [51.6, -24.7, 16.1, 8.24], [12.4, -24.42, 15, 7.6],
    [6, -12.2, 11.3, 4.78], [-12, -24.55, 13.9, 7.4], [-49.5, -12.5, 14.2, 6],
    [38.32, -12.58, 13.24, 4.48], [48.4, -12, 12.9, 5.05], [-32, 16.08, 12.8, 6.76],
    [-15.8, 16.07, 15.5, 8], [3.73, 16.51, 15.72, 6.8], [13, 25, 12.62, 6.8],
    [43.7, 17.12, 12.6, 5.24], [51, 19.37, 13.19, 6.02], [69.4, 19.45, 13.95, 5.2],
    [71, -9.63, 17.35, 7.78],
    [-69.4, -5, 14.7, 7.1], [-57.1, 19.3, 13.4, 6.7],
    [-69.7, 10.65, 14.25, 6.8], [-74.6, 18.4, 12.1, 7.2],
    [33.5, 17.54, 9.8, 4.3], [64.9, 16.18, 12.3, 4.57],
  ]) tree(x, z, h, r, true);
  for (let i = 0; i < 220; i++) {
    const a = rand() * Math.PI * 2;
    const r = 91 + 81 * rand();
    tree(r * Math.sin(a), r * Math.cos(a), 8 + rand() * 14, 4 + rand() * 9, false);
  }
  for (const x of [-68, -58, -48, -41, -33, -22, -10, 0, 9, 51, 63, 69]) {
    tree(x, 26.6 + rand() * 3.4, 9 + rand() * 5, 5 + rand() * 3, true);
  }
  for (const x of [-66, -59, -41, -30, -23, -19, -6, 64]) tree(x, -27.7, 14, 7.2, true);
  return { branches, fronds, leaves, far, shoots, shade };
}

export function CampusTrees() {
  const { branches, fronds, leaves, far, shoots, shade } = useMemo(() => vegetation(), []);
  const { corteza, rama, copa, disk } = useMaps();
  return (
    <>
      <Batch items={branches} geometry={limb}><meshLambertMaterial map={corteza} /></Batch>
      <Batch items={fronds} geometry={frond}>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </Batch>
      <Batch items={leaves} geometry={plane}>
        <meshLambertMaterial map={copa} alphaTest={0.36} alphaToCoverage side={THREE.DoubleSide} />
      </Batch>
      <Batch items={far} geometry={plane} shadows={false} receive={false}>
        <meshLambertMaterial map={copa} alphaTest={0.22} alphaToCoverage side={THREE.DoubleSide} />
      </Batch>
      <Batch items={shoots} geometry={plane}>
        <meshLambertMaterial map={rama} alphaTest={0.39} alphaToCoverage side={THREE.DoubleSide} />
      </Batch>
      <Batch items={shade} geometry={plane} shadows={false} receive={false}>
        <meshBasicMaterial map={disk} transparent opacity={0.55} depthWrite={false} />
      </Batch>
    </>
  );
}
