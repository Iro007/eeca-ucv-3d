import { describe, expect, it } from "vitest";
import {
  ACTUARIAL_SAMPLE_ROWS,
  CAMERA_PRESETS,
  LIGHTING_THEMES,
  gaussianPdf,
  generateAvilaRidgePoints,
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
      expect(preset.fov).toBeLessThanOrEqual(60);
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

  it("generates a bounded Cerro El Ávila mountain ridge profile", () => {
    const ridge = generateAvilaRidgePoints(80, 320, 48);
    expect(ridge).toHaveLength(81);
    const maxY = Math.max(...ridge.map(([, y]) => y));
    const minY = Math.min(...ridge.map(([, y]) => y));
    expect(minY).toBeGreaterThan(0);
    expect(maxY).toBeLessThanOrEqual(48);
    expect(maxY).toBeGreaterThan(20);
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
