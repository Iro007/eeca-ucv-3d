import { describe, expect, it } from "vitest";
import { ATLAS, surfaceAtlas } from "./lightmap";
import {
  BAY, BAYS, CLASSROOM, CORES, EDGE, ENTRANCE, GATE, HALF_LENGTH,
  LEVELS, MODULES, SCREEN, WALL, buildResidence,
} from "./residencia";

const { blocks, details } = buildResidence();

describe("Residencia Estudiantil III", () => {
  it("joins the six modules within 1% of the documented 1,766 m² footprint", () => {
    expect(MODULES).toHaveLength(6);
    expect(Math.abs(4 * HALF_LENGTH * EDGE / 1766 - 1)).toBeLessThan(0.01);
    expect(MODULES[0].left).toBe(-HALF_LENGTH);
    for (const [i, m] of MODULES.entries()) {
      expect(m.left + m.span * BAY).toBe(MODULES[i + 1]?.left ?? HALF_LENGTH);
    }
    expect(CORES).toEqual([MODULES[1].center, MODULES[4].center]);
    expect(ENTRANCE).toBe(MODULES[4].center);
    expect(LEVELS).toEqual([0, 3.4, 6.6, 9.8, 13]);
  });

  it("keeps the ground entrances and three upper concrete screens on the north side", () => {
    for (const x of CORES) {
      const gate = details.find((d) => d.kind === "round" && d.p[0] === x && d.p[2] === -WALL);
      expect(gate?.size).toEqual([GATE.pier, GATE.height, GATE.pier]);
      for (const base of LEVELS.slice(1, -1)) {
        const grid = blocks.filter((b) => b.p[2] < -EDGE && Math.abs(x - b.p[0]) <= SCREEN.width / 2 &&
          b.p[1] > base && b.p[1] < base + 3 && b.size[2] < 0.4);
        expect(grid.filter((b) => b.size[1] > 1)).toHaveLength(SCREEN.columns + 1);
        expect(grid.filter((b) => b.size[0] === SCREEN.width)).toHaveLength(SCREEN.rowsPerFloor - 1);
      }
    }
  });

  it("uses open mesh railings only along the three south galleries", () => {
    const rails = details.filter((d) => d.kind === "mesh");
    expect(rails).toHaveLength(3 * 4 * BAYS);
    expect(rails.every((d) => d.p[2] > WALL && d.p[1] > LEVELS[1])).toBe(true);
    const base = blocks.filter((b) => b.p[2] === WALL && b.p[1] < LEVELS[1]);
    expect(new Set(base.map((b) => b.color)).size).toBeGreaterThan(1);
  });

  it("only removes the two south bays of the illustrative classroom", () => {
    const opening = [...blocks, ...details].filter((part) => part.cut);
    expect(opening.length).toBeGreaterThan(0);
    expect(opening.every(({ p: [x, y, z] }) =>
      Math.abs(x - CLASSROOM.x) <= BAY && z >= WALL - 0.15 &&
      y >= CLASSROOM.y && y < LEVELS[3])).toBe(true);
  });

  it("keeps all faces inside the baked atlas including two guard texels per edge", () => {
    const faces = surfaceAtlas(blocks);
    expect(faces).toHaveLength(blocks.length * 6);
    expect(faces.every(({ x, y, width, height }) =>
      x >= 2 && y >= 2 && width > 1 && height > 1 &&
      x + width + 2 <= ATLAS.width && y + height + 2 <= ATLAS.height)).toBe(true);
  });
});
