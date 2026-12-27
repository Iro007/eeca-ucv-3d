// Metros. X va de Artes a Estadística; el acceso norte mira hacia -Z.
// Luis Godoy y Reigadas Fernández, UCV (2006), figs. II.3.4–5, IV.1.10–13,
// tabla V.3.33. Dimensiones de fachadas estimadas a partir de las fotos.
export type Vec3 = [number, number, number];
export const BAY = 5.5;
export const MODULE_SPANS = [3, 4, 3, 3, 4, 3] as const;
export const BAYS = MODULE_SPANS.reduce<number>((n, span) => n + span, 0);
export const HALF_LENGTH = BAYS * BAY / 2;
export const EDGE = 8.05;
export const WALL = 6.25;
export const OVERHANG = EDGE - WALL;
export const BEAM = { height: 0.32, haunch: 0.45, drop: 0.15 };
export const LEVELS = [0, 3.4, 6.6, 9.8, 13] as const;
export const SCREEN = { columns: 16, rowsPerFloor: 5, width: 2 * BAY };
export const GATE = { width: 4.94, height: 2.74, pier: 0.46 };
export const MODULES = MODULE_SPANS.map((span, index) => {
  const left = -HALF_LENGTH + MODULE_SPANS.slice(0, index).reduce<number>((a, b) => a + b, 0) * BAY;
  return { number: index + 1, left, span, center: left + span * BAY / 2 };
});
export const ENTRANCE = MODULES[4].center;
export const CORES = [MODULES[1].center, ENTRANCE];
export const CLASSROOM = { x: ENTRANCE, y: LEVELS[2], z: WALL - 3.1 };
const spans = MODULES.flatMap(({ number, left, span }) =>
  Array.from({ length: span }, (_, i) => ({ module: number, i, x: left + (i + 0.5) * BAY })),
);
const SLAB = 0.16; // Losa de 10 cm más terminación y canto.
const WHITE = "#fffefa";
const GRAY = "#c2cbcd";
const DARK = "#444449";
const STEEL = "#e6e5e1";

export interface Block {
  p: Vec3;
  size: Vec3;
  color: string;
  cut: boolean;
}

export interface Detail extends Block {
  kind: "metal" | "glass" | "mesh" | "round" | "lamp" | "tube" | "panel" | "flood" | "beam";
  tilt?: number;
}

export function buildResidence() {
  const blocks: Block[] = [];
  const details: Detail[] = [];
  let cut = false;
  function wall(x: number, y: number, z: number, w: number, h: number, d: number, color = WHITE) {
    blocks.push({ p: [x, y, z], size: [w, h, d], color, cut });
  }

  function trim(x: number, y: number, z: number, w: number, h: number, d: number,
    color = STEEL, kind: Detail["kind"] = "metal", tilt = 0) {
    details.push({ p: [x, y, z], size: [w, h, d], color, kind, tilt, cut });
  }

  function downlight(x: number, floor: number, z: number) {
    trim(x, floor - 0.008, z, 0.212, 0.016, 0.212, "#979792", "round");
    trim(x, floor - 0.018, z, 0.168, 0.005, 0.168, "#dddcd5", "lamp");
  }

  function cantilever(x: number, top: number, side: number) {
    // La cartela se hace más delgada al acercarse al borde de la losa.
    trim(x, top - BEAM.height / 2, side * (WALL + EDGE) / 2, 0.28, BEAM.height, OVERHANG, "#f5f4ef", "beam");
  }

  // El vidrio va dentro del vano. El enrejado y el alféizar sobresalen.
  function windowFrame(x: number, y: number, z: number, w: number, h: number, panes: number) {
    const s = Math.sign(z);
    const face = z + 0.028 * s;
    const frame = z < 0 ? "#c4c1b7" : y < LEVELS[1] ? "#d3d1ca" : STEEL;
    const southGallery = z > 0 && y > LEVELS[1];
    trim(x, y, z - 0.019 * s, w, h, 0.032, "#fffef8", "glass");
    for (let i = 0; i <= panes; i++) {
      const thickness = i === 0 || i === panes ? 0.047 : 0.031;
      trim(x + (i / panes - 0.5) * (w - 0.045), y, face, thickness, h, 0.068, frame);
    }
    for (const dy of [-h / 2, h / 2, h * (southGallery ? 0.32 : 0.24)]) {
      trim(x, y + dy, face, w, 0.039, 0.072, frame);
    }
    const bars = Math.round(h / 0.205);
    for (let i = 1; i < bars; i++) {
      const dy = (i / bars - 0.5) * h;
      if (southGallery && dy > 0.27 * h) continue;
      trim(x, y + dy, face + 0.068 * s, w, 0.013, 0.019, "#827f76");
    }
    if (southGallery) {
      const sash = h * 0.165;
      const open = Math.sin(x * 12.5 + y) > 0;
      if (open) {
        trim(x, y + h * 0.41, z + 0.115, w - 0.054, sash, 0.018, "#546364", "metal", -0.46);
        trim(x, y + h * 0.335, z + 0.182, w, 0.027, 0.042);
        for (const dx of [-1, 0, 1]) {
          trim(x + dx * (w - 0.035) / 2, y + h * 0.41, z + 0.135, 0.029, sash, 0.027, STEEL, "metal", -0.46);
        }
      }
    }
    trim(x, y - h / 2 - 0.028, face + 0.048 * s, w + 0.08, 0.045, 0.206, "#98958c");
  }

  function windowWall(x: number, base: number, top: number, z: number, color: string, ribbon = false) {
    const north = z < 0;
    const upperSouth = !north && base > 0;
    const bottom = base + (ribbon ? 1.56 : upperSouth ? 0.92 : north ? 1.62 : 0.91);
    const height = ribbon ? 0.93 : north ? 1.06 : upperSouth ? 1.65 : 1.48;
    const width = ribbon ? 5.24 : upperSouth ? 3.78 : north ? 4.84 : 3.08;
    const gap = ribbon ? 0.13 : north ? 0.32 : upperSouth ? 0.142 : 0.26;
    const side = (BAY - width) / 2;
    const mid = bottom + height / 2;
    const lintel = top - bottom - height;
    wall(x, (bottom + base) / 2, z, BAY, bottom - base, 0.21, color);
    wall(x, top - lintel / 2, z, BAY, lintel, 0.21, color);
    if (upperSouth) {
      wall(x, top - 0.162, z + 0.129, BAY, 0.324, 0.105, "#999d9c");
    }
    wall(x, mid, z, gap, height, 0.21, color);
    for (const hand of [-1, 1]) {
      wall(x + hand * (width + side) / 2, mid, z, side, height, 0.21, color);
      const cx = x + hand * (width + gap) / 4;
      const w = (width - gap) / 2;
      windowFrame(cx, mid, z, w, height, north ? 3 : 2);
      if (upperSouth) {
        for (let i = -4; i <= 4; i++) {
          trim(cx + i * w / 10, mid - height * 0.125, z + 0.12, 0.013, height * 0.74, 0.019, "#ababaa");
        }
      }
    }
  }

  function gate(x: number) {
    const { width: w, height: h, pier } = GATE;
    const leaf = (w - pier) / 2;
    const z = -WALL;
    wall(x, (h + LEVELS[1] - SLAB) / 2, z, BAY * 2, LEVELS[1] - SLAB - h, 0.22);
    for (const hand of [-1, 1]) {
      wall(x + hand * (BAY + w / 2) / 2, h / 2, z, BAY - w / 2, h, 0.22);
      const cx = x + hand * (leaf + pier) / 2;
      for (let i = -10; i <= 10; i++) {
        trim(cx + i * (leaf - 0.02) / 20, h / 2, z, 0.023, h, 0.047);
      }
      for (const y of [0.035, 0.76, h - 0.43, h - 0.024]) {
        trim(cx, y, z, leaf, 0.043, 0.074);
      }
      trim(cx + hand * leaf / 4, 0.39, z - 0.036, leaf / 2, 0.76, 0.036, "#eae9e4");
      trim(cx, (h - 0.43) / 2, z - 0.03, 0.054, h - 0.43, 0.07);
      trim(cx, 1.1, z - 0.08, 0.05, 0.21, 0.04, "#595952");
    }
    trim(x, h / 2, z, pier, h, pier, WHITE, "round");
  }

  // Retícula de 16 por 5 huecos por planta, abierta hacia el vestíbulo.
  function screen(x: number, base: number, top: number) {
    const z = -EDGE - 0.13;
    const h = top - base;
    for (let i = 0; i <= SCREEN.columns; i++) {
      const dx = SCREEN.width * (i / SCREEN.columns - 0.5);
      wall(x + dx, base + h / 2, z, i === 0 || i === SCREEN.columns ? 0.14 : 0.074, h, 0.23);
    }
    for (let i = 1; i < SCREEN.rowsPerFloor; i++) {
      wall(x, base + h * i / SCREEN.rowsPerFloor, z, SCREEN.width, 0.068, 0.222);
    }
    wall(x, base - SLAB / 2, z, SCREEN.width + 0.2, SLAB, 0.49);
  }

  function stairHall(x: number, base: number, top: number) {
    wall(x, (base + top) / 2, -0.65, BAY * 4, top - base, 0.18, "#faf9f4");
    wall(x, top - 0.183, -6.21, 2 * BAY, 0.366, 0.26);
    if (base) wall(x, (base + top) / 2, -6.23, 0.32, top - base, 0.32);
    trim(x, top - 0.354, -3.6, 0.16, 0.077, 2.15, "#fffef6", "tube");
    trim(x, base + 0.058, -0.75, 4 * BAY, 0.116, 0.06, "#716d65");
    for (const hand of [-1, 1]) {
      const sx = x + hand * BAY * 1.25;
      const rise = (top + SLAB - base) / 20;
      const lastFloor = base === LEVELS[3];
      for (let run = 0; !lastFloor && run < 2; run++) {
        const cx = sx + hand * (run - 0.5) * 1.22;
        const start = base + run * 10 * rise;
        for (let i = 0; i < 10; i++) {
          const y = start + (i + 0.5) * rise;
          const z = -4.16 + (4.5 - i) * 0.29 * (run ? -1 : 1);
          trim(cx, y - 0.068, z, 1.2, rise + 0.136, 0.3, "#dad7cb");
          if (i % 3 === 0) trim(cx - hand * 0.56, y + 0.51, z, 0.035, 1, 0.035);
        }
        trim(cx - hand * 0.56, start + 5 * rise + 1, -4.16, 0.05, 0.05,
          Math.hypot(2.9, 10 * rise), STEEL, "metal", Math.atan2((run ? -1 : 1) * rise, 0.29));
      }
      if (!lastFloor) wall(sx, base + 10 * rise - 0.08, -6.22, 2.55, 0.16, 1.35);
      wall(x + hand * 8.37, (base + top) / 2, -3.38, 0.16, top - base, 5.45);
      trim(x + hand * 3.98, base + 1.1, -0.77, 1.19, 2.2, 0.08, "#55595a");
      trim(x + hand * 1.52, top - 0.08, -4.61, 1.6, 0.08, 0.14, "#fffbea", "tube");
      if (base > 0) {
        const edge = x + hand * 3.03;
        wall(edge, base + 1.35, -6.23, 0.18, 2.7, 0.24);
        const cx = x + hand * 4.31;
        trim(cx, base + 2.43, -6.23, 2.35, 0.41, 0.08, "#474747");
        for (const s of [-1, 0, 1]) trim(cx + s * 1.17, base + 1.32, -6.31, 0.047, 2.64, 0.064);
        for (const dy of [0.08, 0.94, 2.22, 2.64]) trim(cx, base + dy, -6.31, 2.38, 0.041, 0.064);
        for (let i = 0; i < 18; i++) trim(cx + (i - 8.5) * 0.13, base + 0.5, -6.31, 0.016, 0.86, 0.018);
      } else {
        trim(x + hand * BAY, (top + base) / 2, -5.94, 0.38, top - base, 0.38, WHITE, "round");
      }
    }
    for (const dx of [-BAY / 2, 0, BAY / 2]) {
      wall(x + dx, top - 0.16, -3.45, 0.27, 0.32, 5.6);
      cantilever(x + dx, top, -1);
    }
    for (const dx of [-4.125, 4.125]) downlight(x + dx, top, -7.24);
    if (x === ENTRANCE && base === LEVELS[1]) {
      for (const dx of [0.34, 0.95]) {
        trim(x + dx, base + 0.645, -7.62, 0.405, 0.396, 0.043, "#c3833f", "metal", 0.13);
        trim(x + dx, base + 0.452, -7.4, 0.415, 0.045, 0.43, "#c3833f");
        for (const leg of [-0.17, 0.17]) {
          trim(x + dx + leg, base + 0.225, -7.4, 0.026, 0.45, 0.026, "#5d5548");
        }
      }
    }
  }

  function gallery(x: number, base: number, top: number) {
    const z = EDGE - 0.04;
    for (const y of [base + 0.115, base + 1.02]) {
      trim(x, y, z, BAY, 0.045, 0.052);
    }
    for (let i = 0; i < 4; i++) {
      const sx = x + BAY * (i / 4 - 0.5);
      trim(sx, base + 0.55, z, 0.039, 0.94, 0.051);
      trim(sx + BAY / 8, base + 0.567, z, BAY / 4 - 0.03, 0.87, 1, WHITE, "mesh");
    }
    const partitions = x + BAY / 2 === HALF_LENGTH ? [-BAY / 2, BAY / 2] : [-BAY / 2];
    for (const dx of partitions) {
      const cx = x + dx;
      trim(cx, base + 0.54, z, 0.04, 1.08, 0.043);
      trim(cx, base + 1.54, z + 0.103, 0.037, 1.07, 0.04, STEEL, "metal", 0.197);
      trim(cx, (base + 2.06 + top) / 2, z + 0.205, 0.035, top - base - 2.06, 0.04);
      for (const y of [0.1, 1.02, 2.08]) {
        trim(cx, base + y, y > 2 ? 7.31 : 7.22, 0.04, 0.04, y > 2 ? 1.87 : 1.62);
      }
      trim(cx, base + 0.56, 7.23, 0.035, 0.65, OVERHANG - 0.48, "#d9dfe4");
      trim(cx, base + 1.54, 7.29, 0.034, 0.88, OVERHANG - 0.35, "#dee4ea", "panel");
      for (const [y, depth] of [[0.25, 1.32], [0.866, 1.32], [1.11, 1.39], [1.96, 1.53]]) {
        trim(cx, base + y, y > 1 ? 7.29 : 7.23, 0.043, 0.024, depth, "#c4c7cc");
      }
      trim(cx, base + 1.04, 6.44, 0.037, 2.08, 0.039);
      for (const y of [0.17, 0.95, 1.075, 2.018]) {
        for (const near of [6.77, 7.7]) trim(cx, base + y, near, 0.026, 0.139, 0.022);
      }
    }
  }

  function airConditioner(x: number, y: number) {
    trim(x, y, WALL + 0.37, 0.88, 0.54, 0.57, "#c2c5c3");
    trim(x, y, WALL + 0.66, 0.77, 0.42, 0.02, "#444d51");
    for (let i = -4; i <= 4; i++) {
      trim(x, y + i * 0.045, WALL + 0.68, 0.79, 0.015, 0.022, "#c9c9c4");
    }
    for (const hand of [-1, 1]) {
      trim(x + hand * 0.444, y, WALL + 0.41, 0.015, 0.43, 0.41, "#444d51");
      for (let i = -3; i <= 3; i++) {
        trim(x + hand * 0.456, y, WALL + 0.41 + i * 0.054, 0.015, 0.43, 0.012, "#ced2d4");
      }
    }
    for (const dx of [-0.32, 0.32]) trim(x + dx, y - 0.3, WALL + 0.38, 0.039, 0.06, 0.64, "#77746e");
  }

  // Juntas entre los seis módulos consecutivos, no dos bloques paralelos.
  for (const { left: joint } of MODULES.slice(1)) {
    for (const sign of [-1, 1]) {
      trim(joint, 1.62, sign * (WALL + 0.107), 0.025, 3.24, 0.014, "#877e76");
      for (const level of LEVELS.slice(1)) {
        trim(joint, level - SLAB / 2, sign * EDGE, 0.023, SLAB, 0.012, "#998f83");
      }
    }
    trim(joint, 13.132, 0, 0.075, 0.012, 2 * EDGE, "#acaaa5");
  }
  for (const x of CORES) {
    for (const z of [-EDGE - 0.15, EDGE + 0.15]) {
      const cx = x + Math.sign(z) * 1.61 * BAY;
      trim(cx, 12.99, z, 0.19, 0.08, 0.4, "#50504d");
      trim(cx, 12.97, z + Math.sign(z) * 0.17, 0.37, 0.22, 0.08, "#484946", "metal", 0.58 * Math.sign(z));
      trim(cx, 12.94, z + Math.sign(z) * 0.21, 0.33, 0.18, 0.018, "#fffce6", "flood", 0.58 * Math.sign(z));
    }
  }

  // Testeros continuos: los cantos de las losas no se leen en la pared exterior.
  const roofLevel = LEVELS[LEVELS.length - 1];
  for (const end of [-1, 1]) {
    wall(end * (HALF_LENGTH - 0.044), (roofLevel - 0.13) / 2, 0, 0.204, roofLevel + 0.13, 2 * WALL + 0.27);
  }

  // Dos huecos de escalera en cada núcleo; la cubierta es continua.
  for (let f = 0; f < LEVELS.length; f++) {
    const floor = LEVELS[f];
    const y = floor - SLAB / 2;
    const roof = f === LEVELS.length - 1;
    if (f > 0) {
      for (const end of [-1, 1]) {
        // En el testero el canto se prolonga hasta el borde de ambos volados.
        for (const side of [-1, 1]) {
          wall(end * (HALF_LENGTH - 0.046), y - 0.051, side * (WALL + EDGE) / 2,
            0.206, SLAB + 0.098, OVERHANG - 0.004);
        }
      }
    }
    if (f === 0) {
      wall(0, y, 0, HALF_LENGTH * 2, SLAB, WALL * 2, "#c6c4b8");
    } else if (roof) {
      wall(0, y, 0, HALF_LENGTH * 2, SLAB, EDGE * 2);
    } else {
      wall(0, y, (EDGE - 2.7) / 2, HALF_LENGTH * 2, SLAB, EDGE + 2.7);
      wall(0, y, -(EDGE + 6.9) / 2, HALF_LENGTH * 2, SLAB, EDGE - 6.9);
      let left = -HALF_LENGTH;
      for (const center of CORES) {
        for (const side of [-1, 1]) {
          const gap = center + side * 1.25 * BAY - 1.34;
          wall((left + gap) / 2, y, -4.8, gap - left, SLAB, 4.2);
          left = gap + 2.68;
        }
      }
      wall((left + HALF_LENGTH) / 2, y, -4.8, HALF_LENGTH - left, SLAB, 4.2);
    }
    if (roof) {
      wall(0, floor + 0.065, 0, 2 * HALF_LENGTH + 0.18, 0.13, 2 * EDGE + 0.17, "#e4e4df");
      for (const x of CORES) wall(x, floor, -EDGE - 0.14, SCREEN.width + 0.23, 0.26, 0.51);
      break;
    }

    const top = LEVELS[f + 1] - SLAB;
    const height = top - floor;
    for (const x of CORES) {
      if (f === 0) gate(x);
      else screen(x, floor, top);
      stairHall(x, floor, top);
    }
    for (const end of [-1, 1]) {
      if (f > 0) wall(end * (HALF_LENGTH - 0.09), floor + 0.48, -7.18, 0.18, 0.96, 1.72);
    }
    for (const { module, i, x } of spans) {
      const fromCore = Math.abs(Math.abs(x) - ENTRANCE);
      if (fromCore > BAY) {
        if (f > 0 && fromCore < BAY * 2) {
          windowWall(x, floor, top, -EDGE + 0.12, WHITE, true);
          wall(x, floor + height / 2, -WALL, BAY, height, 0.18, GRAY);
        } else {
          windowWall(x, floor, top, -WALL, f === 0 ? WHITE : "#9a9994");
          if (f > 0) {
            wall(x, floor + 0.46, -EDGE + 0.08, BAY, 0.92, 0.16);
            trim(x, floor + 0.95, -EDGE + 0.08, BAY, 0.062, 0.22);
            if (i === 0 || (i === 1 && module === 4)) {
              wall(x - BAY / 2 + 0.09, floor + height / 2, -7.18, 0.17, height, 1.72);
            }
          }
          downlight(x + BAY / 4, top, -7.17);
        }
        if (f === 0 || fromCore >= BAY * 2) {
          for (const dx of [-BAY / 2, 0]) cantilever(x + dx + 0.1, top, -1);
        }
      }
      cut = floor === CLASSROOM.y && Math.abs(x - CLASSROOM.x) < BAY;
      // Alcance aproximado del zócalo oscuro en la foto del testero este de 2024.
      const darkBase = module >= 4;
      windowWall(x, floor, top, WALL, f === 0 ? (darkBase ? DARK : WHITE) : GRAY);
      if (!f && module >= 5) {
        const outer = x + BAY / 2 === HALF_LENGTH;
        trim(x + BAY / 2 - (outer ? 0.145 : 0.126), height / 2, WALL + (outer ? 0.024 : 0),
          0.4, height, 0.4, outer ? WHITE : DARK, "round");
      }
      if (!f && i === 0 && darkBase && module !== 4) {
        trim(x - BAY / 2, height / 2, WALL + 0.215, 0.051, height, 0.051, "#bcbdbb", "round");
      }
      for (const dx of [-BAY / 2, 0]) cantilever(x + dx + 0.09, top, 1);
      for (const dx of [-BAY / 4, BAY / 4]) downlight(x + dx, top, 7.21);
      if (f > 0) {
        gallery(x, floor, top);
        if (f === 1 && module === 6 && i >= 1) {
          airConditioner(x + (i === 2 ? 0.89 : 0.6), floor + 1.295);
        }
      }
      cut = false;
    }
  }
  return { blocks, details };
}
