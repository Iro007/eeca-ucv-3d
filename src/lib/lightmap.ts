import type { Block, Vec3 } from "./residencia";

export const ATLAS = { width: 3072, height: 2048 };

// Runtime and offline baker share the same shelf layout. Each quad has two
// guard texels on all sides to keep neighbouring walls out of the filter.
export function surfaceAtlas(blocks: Block[]) {
  const faces = blocks.flatMap(({ p, size, color, cut }) =>
    [0, 1, 2].flatMap((axis) =>
      [-1, 1].map((sign) => {
        const a = (axis + 1) % 3;
        const b = (axis + 2) % 3;
        const origin: Vec3 = [...p];
        origin[axis] += sign * size[axis] / 2;
        origin[a] -= sign * size[a] / 2;
        origin[b] -= size[b] / 2;
        const u: Vec3 = [0, 0, 0];
        const v: Vec3 = [0, 0, 0];
        u[a] = sign * size[a];
        v[b] = size[b];
        const width = Math.min(384, Math.ceil(size[a] * 12) + 1);
        const height = Math.min(384, Math.ceil(size[b] * 12) + 1);
        return { origin, u, v, color, cut, width, height, x: 0, y: 0 };
      })
    )
  );

  let x = 0;
  let y = 0;
  let shelf = 0;
  faces.sort((a, b) => b.height - a.height || b.width - a.width);
  for (const face of faces) {
    if (x + face.width + 4 > ATLAS.width) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    face.x = x + 2;
    face.y = y + 2;
    x += face.width + 4;
    shelf = Math.max(shelf, face.height + 4);
  }
  if (y + shelf > ATLAS.height) throw new Error("Residence lightmap overflow");
  return faces;
}
