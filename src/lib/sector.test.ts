import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { ENTRANCE, HALF_LENGTH } from "./residencia";
import {
  AVENUE, FOOTPATHS, KIOSK, NEIGHBORS, POOL_DECK, SERVICE_ROAD, canopyLimit, clearGround,
} from "./sector";

describe("Sector H", () => {
  it("excludes the rotated plots, steps, sidewalks and roads from planting", () => {
    const plots = [...NEIGHBORS, POOL_DECK, KIOSK, SERVICE_ROAD, ...AVENUE, ...FOOTPATHS.map(([p]) => p)];
    for (const [x, z, width, depth, yaw] of plots) {
      const u = width * 0.49, v = depth * 0.49;
      expect(clearGround(x + u * Math.cos(yaw) + v * Math.sin(yaw),
        z - u * Math.sin(yaw) + v * Math.cos(yaw), 0)).toBe(false);
    }
    expect(clearGround(ENTRANCE, -12, 0)).toBe(false);
    expect(clearGround(ENTRANCE - 5.26, -11.58, 0.75)).toBe(true);
    expect(clearGround(57.14, -4.18, 0.75)).toBe(true);
  });

  it("keeps the canopy outside the testero and the angled wall of Deportes", () => {
    const east = canopyLimit(57.14, -4.18, 10);
    expect(east(new Vector3(53, 7, -4), 1.6).x).toBeCloseTo(HALF_LENGTH + 1.6);
    const [x, z, , depth, yaw] = NEIGHBORS[0];
    const south = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const center = new Vector3(x, 5, z);
    const trunk = center.clone().addScaledVector(south, depth / 2 + 2);
    const limit = canopyLimit(trunk.x, trunk.z, 7);
    const branch = trunk.clone().addScaledVector(south, -3);
    expect(limit(branch, 1).sub(center).dot(south)).toBeCloseTo(depth / 2 + 1);
  });
});
