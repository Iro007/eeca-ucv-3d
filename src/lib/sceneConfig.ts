export type TimeOfDay = "morning" | "sunset" | "night";

export type CameraPresetId =
  | "aerial"
  | "facade"
  | "pasillo"
  | "classroom"
  | "avila";

export interface CameraPreset {
  id: CameraPresetId;
  index: number;
  label: string;
  shortLabel: string;
  subtitle: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  activatesCutaway?: boolean;
  suggestedTimeOfDay?: TimeOfDay;
}

export interface LightingTheme {
  id: TimeOfDay;
  label: string;
  shortLabel: string;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  sunPosition: [number, number, number];
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  windowGlow: number;
  lampIntensity: number;
  starOpacity: number;
  avilaTint: string;
  bloomIntensity: number;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "aerial",
    index: 1,
    label: "Vista Aérea UCV",
    shortLabel: "Vista Aérea",
    subtitle: "Antiguas Residencias Estudiantiles · Sede EECA, pasillo cubierto y El Ávila",
    position: [30, 21, 35],
    target: [0, 6.2, -3.5],
    fov: 42,
  },
  {
    id: "facade",
    index: 2,
    label: "Fachada EECA · Quiebrasoles",
    shortLabel: "Quiebrasoles",
    subtitle: "Balcones corridos en voladizo que protegen del sol tropical",
    position: [-19.0, 3.6, 21.0],
    target: [1.0, 7.4, 0.0],
    fov: 40,
  },
  {
    id: "pasillo",
    index: 3,
    label: "Pasillo Villanueva",
    shortLabel: "Pasillo UCV",
    subtitle: "Corredor curvo con luz filtrada y pilotes esbeltos",
    position: [-15.2, 2.1, 12.25],
    target: [5.8, 1.2, 8.95],
    fov: 48,
  },
  {
    id: "classroom",
    index: 4,
    label: "Detalle Aula & Estadística",
    shortLabel: "Aula 204",
    subtitle: "Distribución Normal N(μ, σ²) y tabla actuarial en corte",
    position: [4.22, 9.05, 9.6],
    target: [4.22, 8.55, -2.2],
    fov: 37,
    activatesCutaway: true,
  },
  {
    id: "avila",
    index: 5,
    label: "Atardecer con El Ávila",
    shortLabel: "El Ávila",
    subtitle: "Hora dorada caraqueña sobre el Waraira Repano",
    position: [-25, 8.2, 31],
    target: [3, 12.2, -26],
    fov: 44,
    suggestedTimeOfDay: "sunset",
  },
];

export const LIGHTING_THEMES: Record<TimeOfDay, LightingTheme> = {
  morning: {
    id: "morning",
    label: "Mañana UCV",
    shortLabel: "Mañana",
    skyZenith: "#1a68b8",
    skyMid: "#5ba4e0",
    skyHorizon: "#dcebf6",
    sunColor: "#fff6e5",
    sunPosition: [44, 46, 34],
    sunIntensity: 3.1,
    hemiSkyColor: "#9cd0ff",
    hemiGroundColor: "#6e6558",
    hemiIntensity: 1.05,
    ambientColor: "#dceaff",
    ambientIntensity: 0.35,
    fogColor: "#cfe2f0",
    fogNear: 135,
    fogFar: 345,
    windowGlow: 0.08,
    lampIntensity: 0.0,
    starOpacity: 0.0,
    avilaTint: "#275a42",
    bloomIntensity: 0.22,
  },
  sunset: {
    id: "sunset",
    label: "Atardecer Caraqueño",
    shortLabel: "Atardecer",
    skyZenith: "#1c2448",
    skyMid: "#8c4a5e",
    skyHorizon: "#f29b58",
    sunColor: "#ff9b4a",
    sunPosition: [-52, 13.5, -28],
    sunIntensity: 3.4,
    hemiSkyColor: "#ffaa78",
    hemiGroundColor: "#422c30",
    hemiIntensity: 0.85,
    ambientColor: "#ffbe92",
    ambientIntensity: 0.28,
    fogColor: "#d98b66",
    fogNear: 120,
    fogFar: 325,
    windowGlow: 0.72,
    lampIntensity: 1.25,
    starOpacity: 0.18,
    avilaTint: "#3f2c48",
    bloomIntensity: 0.42,
  },
  night: {
    id: "night",
    label: "Noche en el Campus",
    shortLabel: "Noche",
    skyZenith: "#050914",
    skyMid: "#0c1730",
    skyHorizon: "#1c2c4a",
    sunColor: "#7da6e8",
    sunPosition: [-26, 38, 22],
    sunIntensity: 0.65,
    hemiSkyColor: "#284478",
    hemiGroundColor: "#141822",
    hemiIntensity: 0.42,
    ambientColor: "#2a3f66",
    ambientIntensity: 0.24,
    fogColor: "#0e172a",
    fogNear: 115,
    fogFar: 310,
    windowGlow: 1.55,
    lampIntensity: 2.8,
    starOpacity: 0.95,
    avilaTint: "#101b2c",
    bloomIntensity: 0.68,
  },
};

export interface ActuarialRow {
  age: number;
  lx: string;
  qx: string;
  ax: string;
  ex: string;
}

export const ACTUARIAL_SAMPLE_ROWS: ActuarialRow[] = [
  { age: 20, lx: "99,142", qx: "0.00084", ax: "22.41", ex: "58.6" },
  { age: 30, lx: "98,210", qx: "0.00112", ax: "20.87", ex: "49.1" },
  { age: 40, lx: "96,954", qx: "0.00198", ax: "18.64", ex: "39.7" },
  { age: 50, lx: "94,518", qx: "0.00425", ax: "15.72", ex: "30.6" },
  { age: 65, lx: "84,906", qx: "0.01480", ax: "10.35", ex: "18.2" },
];

/**
 * Standard normal probability density function N(mu, sigma^2).
 */
export function gaussianPdf(x: number, mu = 0, sigma = 1): number {
  if (sigma <= 0) {
    throw new Error("sigma must be positive");
  }
  const z = (x - mu) / sigma;
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

/**
 * Generates normalized 2D coordinates (x, y) for a Gaussian bell curve
 * scaled to fit cleanly inside the 3D classroom projection space.
 */
export function generateGaussianPoints(
  samples = 64,
  width = 3.2,
  height = 1.15
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const peak = gaussianPdf(0, 0, 1);
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const z = -3.2 + t * 6.4;
    const x = (t - 0.5) * width;
    const y = (gaussianPdf(z, 0, 1) / peak) * height;
    points.push([x, y]);
  }
  return points;
}

/**
 * Generates the iconic Caracas Cerro El Ávila (Waraira Repano) mountain ridge
 * profile along X, featuring Pico Naiguatá, Pico Oriental, and Silla de Caracas.
 */
export function generateAvilaRidgePoints(
  segments = 96,
  spanX = 320,
  maxElevation = 48
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = (t - 0.5) * spanX;
    // Layered Gaussian peaks mimicking Waraira Repano viewed from CUC Sector Norte
    const picoAvila = 0.62 * Math.exp(-Math.pow((t - 0.24) / 0.14, 2));
    const sillaWest = 0.86 * Math.exp(-Math.pow((t - 0.44) / 0.12, 2));
    const picoOriental = 0.96 * Math.exp(-Math.pow((t - 0.56) / 0.11, 2));
    const picoNaiguata = 1.0 * Math.exp(-Math.pow((t - 0.78) / 0.13, 2));
    const foothills =
      0.16 +
      0.06 * Math.sin(t * Math.PI * 7.0) +
      0.03 * Math.cos(t * Math.PI * 15.0) +
      0.015 * Math.sin(t * Math.PI * 29.0);
    const edgeTaper = Math.sin(t * Math.PI);
    const normalized = Math.max(
      0.05,
      (picoAvila + sillaWest + picoOriental + picoNaiguata + foothills) *
        (0.45 + 0.55 * edgeTaper)
    );
    const y = Math.min(maxElevation, normalized * maxElevation * 0.76);
    points.push([x, y]);
  }
  return points;
}
