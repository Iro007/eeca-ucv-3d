import * as THREE from "three";
import { ACTUARIAL_SAMPLE_ROWS } from "./sceneConfig";

export function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasMap(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSignageTexture() {
  return canvasMap(1024, 256, (ctx) => {
    const rand = seededRandom(1953);
    ctx.fillStyle = "#222123";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#514c47";
    ctx.strokeRect(7, 7, 1010, 242);
    ctx.textAlign = "center";
    ctx.fillStyle = "#969087";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText("UNIVERSIDAD CENTRAL DE VENEZUELA", 512, 76, 655);
    ctx.fillText("FACULTAD DE CIENCIAS ECONÓMICAS Y SOCIALES", 512, 133, 834);
    ctx.font = "bold 54px sans-serif";
    ctx.fillText("ESCUELA DE ESTADÍSTICA Y CIENCIAS ACTUARIALES", 512, 206, 969);
    for (let i = 0; i < 12000; i++) {
      ctx.fillStyle = rand() > 0.75 ? "#c9bcad14" : "#15141432";
      ctx.fillRect(rand() * 1024, rand() * 256, 1 + rand() * 3, 1 + rand() * 7);
    }
  });
}

export function createRailMeshTexture() {
  const tex = canvasMap(64, 64, (ctx) => {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(64, 64);
    ctx.moveTo(0, 64);
    ctx.lineTo(64, 0);
    ctx.stroke();
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 10);
  return tex;
}

export const BOARD = {
  width: 1800, height: 720,
  origin: [456, 506],
  sigma: 115, peak: 225,
} as const;

export function createBlackboardTexture() {
  return canvasMap(BOARD.width, BOARD.height, (c) => {
    const rand = seededRandom(204);
    const white = "#edf2e8", yellow = "#f5ce78", blue = "#98d9fa";
    const text = (s: string, x: number, y: number, size: number, color = white, width = 820) => {
      c.fillStyle = color;
      c.font = `${size}px Georgia, serif`;
      c.fillText(s, x, y, width);
    };
    c.fillStyle = "#132c29";
    c.fillRect(0, 0, 1800, 720);
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = i % 2 ? "#ffffff04" : "#04141007";
      c.fillRect(rand() * 1800, rand() * 720, 5 + rand() * 90, 1 + rand() * 21);
    }
    c.strokeStyle = "#ffffff66";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(900, 46); c.lineTo(900, 670);
    c.moveTo(62, 121); c.lineTo(1738, 121);
    c.moveTo(960, 313); c.lineTo(1738, 313);
    c.stroke();
    text("Distribución normal", 65, 92, 55, blue);
    text("X ∼ N(μ, σ²)", 600, 92, 45);
    text("f(x) = exp(−(x − μ)² / (2σ²)) / (σ√(2π))", 65, 184, 42);
    text("E[X] = μ             Var(X) = σ²", 65, 239, 35);
    const x = (z: number) => BOARD.origin[0] + z * BOARD.sigma;
    const y = BOARD.origin[1];
    c.fillStyle = white;
    c.fillRect(x(-3.2), y, 6.4 * BOARD.sigma, 2);
    ["μ−2σ", "μ−σ", "μ", "μ+σ", "μ+2σ"].forEach((label, i) => {
      c.fillRect(x(i - 2), y, 2, 12);
      c.textAlign = "center";
      text(label, x(i - 2), y + 47, 30);
    });
    c.textAlign = "left";
    text("P(|X − μ| ≤ σ) ≈ 68,27 %     ·     P(|X − μ| ≤ 2σ) ≈ 95,45 %", 69, 625, 35, yellow, 775);
    text("Tabla de mortalidad", 955, 92, 55, yellow);
    text("i = 4 %", 1580, 92, 40);
    text("äₓ = Σ vᵗ · ₜpₓ                 Aₓ = 1 − d · äₓ", 955, 193, 43);
    const columns = [964, 1070, 1256, 1453, 1620];
    ["x", "lₓ", "qₓ", "äₓ", "eₓ"].forEach((label, i) => text(label, columns[i], 289, 44, blue));
    ACTUARIAL_SAMPLE_ROWS.forEach(({ age, lx, qx, ax, ex }, row) => {
      [String(age), lx, qx, ax, ex].forEach((value, i) => {
        text(value, columns[i], 367 + row * 65, 40, i === 2 ? yellow : white);
      });
    });
  });
}

export function softDisk() {
  return canvasMap(128, 128, (ctx) => {
    const radial = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    radial.addColorStop(0, "#ffffff");
    radial.addColorStop(0.4, "#ffffff86");
    radial.addColorStop(1, "#ffffff00");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 128, 128);
  });
}
