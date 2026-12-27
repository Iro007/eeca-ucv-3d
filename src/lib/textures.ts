import * as THREE from "three";
import { ACTUARIAL_SAMPLE_ROWS, gaussianPdf } from "./sceneConfig";

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Deterministic PRNG so procedural concrete & mosaic textures are crisp and consistent.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Exposed Venezuelan modern architectural concrete (concret brut) with subtle
 * horizontal formwork lines and warm tropical mineral tone.
 */
export function createConcreteTexture(
  baseHex = "#d8d1c4",
  repeatX = 4,
  repeatY = 2
): THREE.CanvasTexture {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext("2d")!;
  const rand = mulberry32(1953);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle formwork bands
  const bandCount = 8;
  const bandH = 512 / bandCount;
  for (let i = 0; i < bandCount; i++) {
    const shade = (rand() - 0.5) * 14;
    ctx.fillStyle =
      shade > 0
        ? `rgba(255,252,244,${(shade / 255).toFixed(3)})`
        : `rgba(48,42,36,${(-shade / 255).toFixed(3)})`;
    ctx.fillRect(0, i * bandH, 512, bandH);

    // Formwork seam line
    ctx.fillStyle = "rgba(70, 62, 54, 0.14)";
    ctx.fillRect(0, i * bandH, 512, 2);

    // Tie-rod holes
    for (let x = 64; x < 512; x += 128) {
      ctx.beginPath();
      ctx.arc(x, i * bandH + bandH * 0.5, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(60, 55, 48, 0.22)";
      ctx.fill();
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const alpha = 0.02 + rand() * 0.05;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(255,250,240,${alpha.toFixed(3)})`
        : `rgba(42,38,34,${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * UCV campus concrete plaza pavers with clean geometric expansion joints.
 */
export function createPlazaTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext("2d")!;
  const rand = mulberry32(1948);

  ctx.fillStyle = "#c8c2b6";
  ctx.fillRect(0, 0, 512, 512);

  const grid = 4;
  const cell = 512 / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const delta = (rand() - 0.5) * 16;
      ctx.fillStyle =
        delta > 0
          ? `rgba(255,250,242,${(delta / 255).toFixed(3)})`
          : `rgba(55,50,44,${(-delta / 255).toFixed(3)})`;
      ctx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
    }
  }

  // Expansion joint lines
  ctx.strokeStyle = "rgba(68, 62, 54, 0.28)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= grid; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(512, i * cell);
    ctx.stroke();
  }

  // Terrazzo mineral speckles
  for (let i = 0; i < 5000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle =
      rand() > 0.45 ? "rgba(75,70,62,0.06)" : "rgba(255,252,245,0.07)";
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Síntesis de las Artes polychrome ceramic mosaic mural inspired by
 * Mateo Manaure & Carlos Raúl Villanueva at the Ciudad Universitaria de Caracas.
 */
export function createSintesisMuralTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(1024, 384);
  const ctx = canvas.getContext("2d")!;

  // Warm ivory ceramic background
  ctx.fillStyle = "#ebe4d6";
  ctx.fillRect(0, 0, 1024, 384);

  // Bold geometric modernist blocks (UCV blue, terracotta, ochre, charcoal, teal)
  const blocks: Array<[number, number, number, number, string]> = [
    [0, 0, 190, 384, "#0d4c92"], // UCV cobalt blue
    [190, 0, 110, 210, "#c85630"], // Terracotta
    [190, 210, 230, 174, "#1e242b"], // Charcoal
    [300, 0, 160, 130, "#d8a32e"], // Tropical ochre
    [300, 130, 120, 80, "#ebe4d6"], // Ivory
    [420, 130, 180, 254, "#0d4c92"], // UCV cobalt
    [460, 0, 220, 130, "#1c6b66"], // Deep tropical teal
    [600, 130, 140, 130, "#c85630"], // Terracotta
    [600, 260, 240, 124, "#d8a32e"], // Ochre
    [680, 0, 160, 130, "#1e242b"], // Charcoal
    [740, 130, 140, 130, "#ebe4d6"], // Ivory
    [840, 0, 184, 240, "#0d4c92"], // UCV blue
    [840, 240, 184, 144, "#c85630"], // Terracotta
  ];

  for (const [x, y, w, h, color] of blocks) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // Diagonal modernist accent triangles
  ctx.fillStyle = "#d8a32e";
  ctx.beginPath();
  ctx.moveTo(420, 130);
  ctx.lineTo(540, 130);
  ctx.lineTo(420, 250);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ebe4d6";
  ctx.beginPath();
  ctx.arc(110, 192, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e242b";
  ctx.beginPath();
  ctx.arc(790, 195, 36, 0, Math.PI * 2);
  ctx.fill();

  // Fine Venetian ceramic mosaic tile grid overlay
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 0; y <= 384; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Clean architectural signage plaque: "EECA · UCV / Escuela de Estadística y Ciencias Actuariales"
 */
export function createSignageTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(1536, 320);
  const ctx = canvas.getContext("2d")!;

  // Dark architectural bronze-slate plaque
  const grad = ctx.createLinearGradient(0, 0, 1536, 320);
  grad.addColorStop(0, "#151a22");
  grad.addColorStop(1, "#1f2632");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1536, 320);

  // Subtle top UCV-blue & terracotta accent bar (Síntesis de las Artes nod)
  ctx.fillStyle = "#0d4c92";
  ctx.fillRect(0, 0, 1180, 14);
  ctx.fillStyle = "#c85630";
  ctx.fillRect(1180, 0, 220, 14);
  ctx.fillStyle = "#d8a32e";
  ctx.fillRect(1400, 0, 136, 14);

  // Crisp architectural border
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 22, 1516, 288);

  // Left emblem: clean stylized bell curve icon
  ctx.strokeStyle = "#6bb5ff";
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const z = -2.8 + t * 5.6;
    const px = 66 + t * 140;
    const py = 215 - (gaussianPdf(z) / gaussianPdf(0)) * 115;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(58, 218);
  ctx.lineTo(214, 218);
  ctx.stroke();

  // Main title
  ctx.fillStyle = "#f7f5f0";
  ctx.font = "700 92px system-ui, -apple-system, sans-serif";
  ctx.fillText("EECA · UCV", 252, 148);

  // Subtitle
  ctx.fillStyle = "#c7d2e0";
  ctx.font = "500 40px system-ui, -apple-system, sans-serif";
  ctx.fillText("ESCUELA DE ESTADÍSTICA Y CIENCIAS ACTUARIALES", 254, 214);

  ctx.fillStyle = "#8aa2be";
  ctx.font = "500 28px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "FACES · UNIVERSIDAD CENTRAL DE VENEZUELA · CIUDAD UNIVERSITARIA",
    254,
    264
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * High-resolution classroom slate chalkboard texture with Gaussian normal distribution
 * formula, confidence intervals, and an actuarial mortality / annuity table.
 */
export function createBlackboardTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(1536, 768);
  const ctx = canvas.getContext("2d")!;

  // Deep university slate green-charcoal board
  const grad = ctx.createLinearGradient(0, 0, 1536, 768);
  grad.addColorStop(0, "#10201d");
  grad.addColorStop(0.5, "#152925");
  grad.addColorStop(1, "#0f1e1b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1536, 768);

  // Subtle chalk dust clouds
  const rand = mulberry32(204);
  for (let i = 0; i < 60; i++) {
    const x = rand() * 1536;
    const y = rand() * 768;
    const r = 30 + rand() * 90;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, "rgba(255,255,255,0.025)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Header
  ctx.fillStyle = "#e8f3ee";
  ctx.font = "600 34px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("EECA · FACES · UCV — PROBABILIDAD Y MATEMÁTICA ACTUARIAL", 56, 78);

  ctx.strokeStyle = "rgba(232, 243, 238, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 102);
  ctx.lineTo(1480, 102);
  ctx.stroke();

  // Left half: Gaussian bell curve diagram + formulas
  ctx.fillStyle = "#8fd4ff";
  ctx.font = "600 30px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("Distribución Normal  X ~ N(μ, σ²)", 56, 162);

  ctx.fillStyle = "#f1f6f4";
  ctx.font = "500 32px Georgia, serif";
  ctx.fillText("f(x) = (1 / σ√2π) · exp( −(x − μ)² / 2σ² )", 56, 218);

  // Shaded ±1σ area under chalk curve
  const baseX = 80;
  const baseY = 530;
  const curveW = 620;
  const curveH = 225;

  ctx.fillStyle = "rgba(107, 181, 255, 0.22)";
  ctx.beginPath();
  ctx.moveTo(baseX + curveW * (2 / 6), baseY);
  for (let i = 0; i <= 40; i++) {
    const z = -1 + (i / 40) * 2;
    const px = baseX + ((z + 3) / 6) * curveW;
    const py = baseY - (gaussianPdf(z) / gaussianPdf(0)) * curveH;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(baseX + curveW * (4 / 6), baseY);
  ctx.closePath();
  ctx.fill();

  // Chalk axes
  ctx.strokeStyle = "rgba(241, 246, 244, 0.6)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(baseX + curveW, baseY);
  ctx.moveTo(baseX + curveW / 2, baseY + 12);
  ctx.lineTo(baseX + curveW / 2, baseY - curveH - 28);
  ctx.stroke();

  // Chalk bell curve
  ctx.strokeStyle = "#9fe0ff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const z = -3 + t * 6;
    const px = baseX + t * curveW;
    const py = baseY - (gaussianPdf(z) / gaussianPdf(0)) * curveH;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Sigma ticks
  ctx.fillStyle = "#d9ebe4";
  ctx.font = "500 24px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("μ−2σ", baseX + curveW * (1 / 6) - 28, baseY + 34);
  ctx.fillText("μ−σ", baseX + curveW * (2 / 6) - 20, baseY + 34);
  ctx.fillText("μ", baseX + curveW * 0.5 - 8, baseY + 34);
  ctx.fillText("μ+σ", baseX + curveW * (4 / 6) - 20, baseY + 34);
  ctx.fillText("μ+2σ", baseX + curveW * (5 / 6) - 28, baseY + 34);

  ctx.fillStyle = "#f7d070";
  ctx.font = "500 25px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("P(|X − μ| ≤ σ) = 68.27%   ·   P(|X − μ| ≤ 2σ) = 95.45%", 68, 622);
  ctx.fillStyle = "#cbe2da";
  ctx.fillText("E[X] = μ    Var(X) = σ²    Z = (X − μ)/σ ~ N(0,1)", 68, 672);

  // Vertical divider
  ctx.strokeStyle = "rgba(232, 243, 238, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(768, 132);
  ctx.lineTo(768, 706);
  ctx.stroke();

  // Right half: Actuarial Mortality & Life Annuity Table
  ctx.fillStyle = "#f7d070";
  ctx.font = "600 30px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("Tabla Actuarial de Mortalidad (i = 4%)", 810, 162);

  ctx.fillStyle = "#f1f6f4";
  ctx.font = "500 28px Georgia, serif";
  ctx.fillText("äₓ = Σ vᵗ · ₜpₓ      Aₓ = 1 − d · äₓ", 810, 214);

  // Table headers
  const cols = [810, 910, 1060, 1220, 1358];
  const headers = ["x", "lₓ", "qₓ", "äₓ", "eₓ"];
  ctx.fillStyle = "#8fd4ff";
  ctx.font = "700 27px ui-monospace, SFMono-Regular, monospace";
  headers.forEach((h, idx) => ctx.fillText(h, cols[idx], 284));

  ctx.strokeStyle = "rgba(232, 243, 238, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(806, 300);
  ctx.lineTo(1468, 300);
  ctx.stroke();

  // Table rows
  ctx.font = "500 26px ui-monospace, SFMono-Regular, monospace";
  ACTUARIAL_SAMPLE_ROWS.forEach((row, rIdx) => {
    const ry = 352 + rIdx * 62;
    if (rIdx % 2 === 1) {
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fillRect(806, ry - 34, 662, 48);
    }
    ctx.fillStyle = "#eef6f2";
    ctx.fillText(String(row.age), cols[0], ry);
    ctx.fillText(row.lx, cols[1], ry);
    ctx.fillStyle = "#f7d070";
    ctx.fillText(row.qx, cols[2], ry);
    ctx.fillStyle = "#9fe0ff";
    ctx.fillText(row.ax, cols[3], ry);
    ctx.fillStyle = "#eef6f2";
    ctx.fillText(row.ex, cols[4], ry);
  });

  ctx.fillStyle = "#9fc0b5";
  ctx.font = "500 23px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("Reserva Matemática:  ₜVₓ = Aₓ₊ₜ − Pₓ · äₓ₊ₜ", 810, 672);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
