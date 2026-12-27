import { CLASSROOM, ENTRANCE } from "./residencia";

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
  bloomIntensity: number;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "aerial",
    index: 1,
    label: "Vista Aérea UCV",
    shortLabel: "Entrada",
    subtitle: "Acceso norte · Residencia Estudiantil III",
    position: [ENTRANCE + 8.8, 10.35, -27.2],
    target: [ENTRANCE - 1.5, 6.22, -7.45],
    fov: 50,
  },
  {
    id: "facade",
    index: 2,
    label: "Fachada EECA · Quiebrasoles",
    shortLabel: "Balcones",
    subtitle: "Fachada sur · Galerías y parasoles metálicos",
    position: [59.01, 1.68, 13.53],
    target: [48.63, 6.67, 7.4],
    fov: 60,
  },
  {
    id: "pasillo",
    index: 3,
    label: "Pasillo Villanueva",
    shortLabel: "Celosía",
    subtitle: "Vestíbulo de la EECA · Módulo V",
    position: [ENTRANCE + 0.05, 1.21, -16.7],
    target: [ENTRANCE - 1.05, 4.29, -7.4],
    fov: 85,
  },
  {
    id: "classroom",
    index: 4,
    label: "Detalle Aula & Estadística",
    shortLabel: "Aula",
    subtitle: "Aula · Corte didáctico ilustrativo",
    position: [CLASSROOM.x, CLASSROOM.y + 1.85, 8.75],
    target: [CLASSROOM.x, CLASSROOM.y + 1.39, 0.6],
    fov: 32.8,
    activatesCutaway: true,
  },
  {
    id: "avila",
    index: 5,
    label: "Atardecer con El Ávila",
    shortLabel: "Ávila",
    subtitle: "Vista aérea · Waraira Repano",
    position: [37, 20.2, 49.2],
    target: [15, 15.5, -15],
    fov: 45,
    suggestedTimeOfDay: "sunset",
  },
];

export const LIGHTING_THEMES: Record<TimeOfDay, LightingTheme> = {
  morning: {
    id: "morning",
    label: "Mañana UCV",
    shortLabel: "Mañana",
    sunColor: "#fff1d9",
    sunPosition: [76, 68, -34],
    sunIntensity: 3.75,
    hemiSkyColor: "#c7dcff",
    hemiGroundColor: "#b1b8ba",
    hemiIntensity: 1.52,
    ambientColor: "#deeaff",
    ambientIntensity: 0.32,
    fogColor: "#b7c6cf",
    fogNear: 71,
    fogFar: 299,
    windowGlow: 0.006,
    lampIntensity: 0.0,
    bloomIntensity: 0.12,
  },
  sunset: {
    id: "sunset",
    label: "Atardecer Caraqueño",
    shortLabel: "Atardecer",
    sunColor: "#ffb069",
    sunPosition: [-93, 19, 26],
    sunIntensity: 3.9,
    hemiSkyColor: "#9fc5ff",
    hemiGroundColor: "#b2a397",
    hemiIntensity: 1.21,
    ambientColor: "#d5d9ff",
    ambientIntensity: 0.15,
    fogColor: "#bb8b76",
    fogNear: 40,
    fogFar: 263,
    windowGlow: 0.21,
    lampIntensity: 0.64,
    bloomIntensity: 0.28,
  },
  night: {
    id: "night",
    label: "Noche en el Campus",
    shortLabel: "Noche",
    sunColor: "#8cafe9",
    sunPosition: [-45, 82, 36],
    sunIntensity: 0.44,
    hemiSkyColor: "#748ecd",
    hemiGroundColor: "#524e65",
    hemiIntensity: 0.57,
    ambientColor: "#99b7ef",
    ambientIntensity: 0.16,
    fogColor: "#243755",
    fogNear: 12,
    fogFar: 140,
    windowGlow: 1,
    lampIntensity: 1,
    bloomIntensity: 0.36,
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
