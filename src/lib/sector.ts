// Huellas simplificadas del sector H, en los mismos ejes de la Residencia III.
// © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright
import type { Vector3 } from "three";
import { CORES, EDGE, HALF_LENGTH, LEVELS } from "./residencia";

type Plot = [x: number, z: number, width: number, depth: number, yaw: number];
type Building = [...Plot, floors: number];

export const NEIGHBORS: Building[] = [
  [35.6, -37.8, 69, 18.4, 0.135, 3], // Deportes
  [50.2, 60.4, 55, 16.2, 1.064, 4], // Bioanálisis
  [3, 62.8, 38.5, 57.2, -0.064, 2], // Comedor y sus alas
  [-50.5, 63.1, 68, 27, -0.064, 2],
  [-41.5, 84.1, 39.5, 21, -0.064, 2],
  [-59.2, 43.5, 19.6, 14, -0.064, 2],
  [-114, 9.25, 55, 16, 0.302, 4], // Residencias II
];
export const POOL_DECK: Plot = [-29, -71, 68, 58, 0.42];
export const AVENUE: Plot[] = [
  [80.3, -23.5, 9.6, 103, 0],
  [77.95, 34.57, 9.6, 19, -0.31],
  [61, 69.06, 9.6, 64, -0.514],
];
export const KIOSK: Plot = [HALF_LENGTH + 6.85, -2.31, 5.56, 4.9, 0];
export const SERVICE_ROAD: Plot = [0, -18.05, 155, 7.2, 0];
export const FOOTPATHS: [plot: Plot, elevation: number][] = [
  [[9.5, -22.6, 132, 1.9, 0], -0.315],
  [[-4.48, 19.45, 159, 2.18, -0.054], -0.045],
  [[74.6, -14.5, 1.8, 77, 0], -0.11],
  [[-26.57, 16.92, 1.78, 3.86, 0], -0.031],
  [[31.2, 18.3, 1.93, 6.75, -0.055], -0.031],
];

function footprint([x, z, w, d, yaw]: Plot, height = 0) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return {
    height,
    axes: [
      { nx: cos, nz: -sin, half: w / 2 },
      { nx: sin, nz: cos, half: d / 2 },
    ].map(({ nx, nz, half }) => ({
      nx, nz, half, project: (px: number, pz: number) => (px - x) * nx + (pz - z) * nz,
    })),
  };
}

const structures = [
  footprint([0, 0, 2 * HALF_LENGTH, 2 * EDGE, 0], LEVELS[4]),
  ...NEIGHBORS.map(([x, z, w, d, yaw, floors]) => footprint([x, z, w, d, yaw], floors * 3.1)),
  footprint(KIOSK, 2.7),
];
const paving: Plot[] = [
  [0, -8.85, 2 * HALF_LENGTH, 1.64, 0],
  [4.5, 11.58, 139.5, 7.04, 0],
  [64.625, 0.525, 8.25, 17.34, 0],
  [61.875, -10.06, 13.75, 3.86, 0],
  [-63.9, 0, 7.67, 19, 0],
  ...CORES.map((x): Plot => [x, -12.05, 6.1, 4.82, 0]),
  POOL_DECK, SERVICE_ROAD, ...AVENUE, ...FOOTPATHS.map(([plot]) => plot),
];
const occupied = [...structures, ...paving.map((plot) => footprint(plot))];

export function clearGround(x: number, z: number, margin: number) {
  return occupied.every(({ axes }) => axes.some(({ half, project }) => Math.abs(project(x, z)) > half + margin));
}

// Keep branches on the trunk's side of each nearby façade, even at a corner.
export function canopyLimit(x: number, z: number, reach: number) {
  const faces = structures.flatMap(({ axes, height }) => {
    const gap = (a: typeof axes[number]) => Math.abs(a.project(x, z)) - a.half;
    const axis = gap(axes[0]) > gap(axes[1]) ? axes[0] : axes[1];
    return gap(axis) > reach ? [] : [{ ...axis, height, side: Math.sign(axis.project(x, z)) }];
  });
  return (point: Vector3, radius: number) => {
    for (const { nx, nz, half, project, side, height } of faces) {
      if (point.y - radius > height) continue;
      const offset = side * Math.max(0, half + radius - side * project(point.x, point.z));
      point.x += offset * nx;
      point.z += offset * nz;
    }
    return point;
  };
}
