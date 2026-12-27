import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { cameraPose, constrainOrbit, flyTo, orbitPosition, roundsEnd } from "./camera";
import { CLASSROOM, EDGE, ENTRANCE, HALF_LENGTH, LEVELS } from "./residencia";
import {
  ACTUARIAL_SAMPLE_ROWS,
  CAMERA_PRESETS,
  LIGHTING_THEMES,
  gaussianPdf,
  generateGaussianPoints,
} from "./sceneConfig";

describe("EECA UCV 3D sceneConfig", () => {
  it("defines all 5 required cinematic camera presets above ground", () => {
    expect(CAMERA_PRESETS).toHaveLength(5);
    expect(CAMERA_PRESETS.map((p) => p.label)).toEqual([
      "Vista Aérea UCV",
      "Fachada EECA · Quiebrasoles",
      "Pasillo Villanueva",
      "Detalle Aula & Estadística",
      "Atardecer con El Ávila",
    ]);

    for (const preset of CAMERA_PRESETS) {
      expect(preset.position[1]).toBeGreaterThan(1.0);
      expect(preset.target[1]).toBeGreaterThan(0.5);
      expect(preset.fov).toBeGreaterThanOrEqual(30);
      expect(preset.fov).toBeLessThanOrEqual(90);
    }
  });

  it("defines morning, sunset, and night lighting themes with progressive night illumination", () => {
    expect(LIGHTING_THEMES.morning.lampIntensity).toBe(0);
    expect(LIGHTING_THEMES.sunset.lampIntensity).toBeGreaterThan(0);
    expect(LIGHTING_THEMES.night.lampIntensity).toBeGreaterThan(
      LIGHTING_THEMES.sunset.lampIntensity
    );
    expect(LIGHTING_THEMES.night.windowGlow).toBeGreaterThan(
      LIGHTING_THEMES.morning.windowGlow
    );
  });

  it("computes the standard normal PDF accurately", () => {
    const peak = gaussianPdf(0, 0, 1);
    expect(peak).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 6);
    expect(gaussianPdf(-1.5)).toBeCloseTo(gaussianPdf(1.5), 6);
    expect(() => gaussianPdf(0, 0, 0)).toThrow();
  });

  it("generates symmetric 3D Gaussian curve points peaking at the target height", () => {
    const pts = generateGaussianPoints(64, 3.6, 1.2);
    expect(pts).toHaveLength(65);
    const mid = pts[32];
    expect(mid[0]).toBeCloseTo(0, 5);
    expect(mid[1]).toBeCloseTo(1.2, 4);
    expect(pts[0][1]).toBeCloseTo(pts[64][1], 5);
  });

  it("looks at the actual north entrance, the south galleries and northward to El Ávila", () => {
    for (const aspect of [16 / 9, 4 / 3, 390 / 844]) {
      const [entry, south, steps, classroom, ridge] = CAMERA_PRESETS.map((p) => cameraPose(p, aspect));
      for (const view of [entry, steps]) {
        expect(view.position.z).toBeLessThan(-EDGE);
        expect(Math.abs(view.target.x - ENTRANCE)).toBeLessThan(3);
      }
      expect(south.position.z).toBeGreaterThan(EDGE);
      expect(classroom.target.x).toBe(CLASSROOM.x);
      expect(ridge.target.z).toBeLessThan(ridge.position.z);
      expect(ridge.position.y).toBeGreaterThan(LEVELS[4]);
    }
  });

  it("keeps every preset transition and the tour out of the building", () => {
    const pos = new Vector3();
    const inside = () => Math.abs(pos.x) < HALF_LENGTH && Math.abs(pos.z) < EDGE && pos.y < LEVELS[4] + 0.15;
    for (const aspect of [16 / 9, 390 / 844]) {
      const poses = CAMERA_PRESETS.map((p) => cameraPose(p, aspect));
      for (const { position: from } of poses) {
        for (const { position: to } of poses) {
          for (let i = 0; i <= 100; i++) {
            flyTo(pos, from, to, i / 100);
            if (inside()) throw new Error(`Camera crosses building at ${pos.toArray()}`);
          }
          expect(pos.distanceTo(to)).toBeCloseTo(0);
        }
      }
    }
    for (let i = 0; i < 360; i++) {
      orbitPosition(pos, Math.PI * i / 180);
      expect(inside()).toBe(false);
    }
  });

  it("rounds the east end instead of filling the shot with the roof between façades", () => {
    const pos = new Vector3();
    for (const aspect of [16 / 9, 390 / 844]) {
      const [entry, south, steps, classroom, ridge] = CAMERA_PRESETS.map((p) => cameraPose(p, aspect));
      for (const { position: from } of [entry, steps]) {
        for (const { position: to } of [south, classroom, ridge]) {
          expect(roundsEnd(from, to)).toBe(true);
          for (let i = 0; i <= 100; i++) {
            flyTo(pos, from, to, i / 100);
            if (Math.abs(pos.z) < EDGE) expect(pos.x).toBeGreaterThan(HALF_LENGTH + 15);
            const reverse = flyTo(new Vector3(), to, from, 1 - i / 100);
            expect(pos.distanceTo(reverse)).toBeCloseTo(0);
          }
        }
      }
    }
  });

  it("constrains a manual dolly at either façade, above the roof and at ground level", () => {
    for (const side of [-1, 1]) {
      const close = new Vector3(ENTRANCE, 4, side * (EDGE - 1));
      constrainOrbit(close, new Vector3(ENTRANCE, 4, 0));
      expect(side * close.z).toBeGreaterThan(EDGE);
    }
    const overhead = new Vector3(0, 10, 0);
    constrainOrbit(overhead, new Vector3(0, 4, 0));
    expect(overhead.y).toBeGreaterThan(LEVELS[4]);
    const ground = new Vector3(5, -2, 19);
    constrainOrbit(ground, new Vector3());
    expect(ground.y).toBeGreaterThan(0);
  });

  it("provides valid actuarial mortality table rows", () => {
    expect(ACTUARIAL_SAMPLE_ROWS.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < ACTUARIAL_SAMPLE_ROWS.length; i++) {
      expect(ACTUARIAL_SAMPLE_ROWS[i].age).toBeGreaterThan(
        ACTUARIAL_SAMPLE_ROWS[i - 1].age
      );
    }
  });
});
