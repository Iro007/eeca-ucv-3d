import { MathUtils, Vector3 } from "three";
import { CLASSROOM, EDGE, ENTRANCE, HALF_LENGTH, LEVELS } from "./residencia";
import type { CameraPreset } from "./sceneConfig";

const LIMIT_X = HALF_LENGTH + 0.45;
const LIMIT_Z = EDGE + 0.54;
const ROOF = LEVELS[4] + 0.65;
const TOUR_X = HALF_LENGTH + 22;
const TOUR_Z = 51;

export function cameraPose(preset: CameraPreset, aspect: number) {
  const position = new Vector3(...preset.position);
  const target = new Vector3(...preset.target);
  const vertical = MathUtils.clamp((1.36 - aspect) / 0.72, 0, 1);
  let fov = preset.fov;
  if (preset.id === "aerial") {
    target.x = MathUtils.lerp(target.x, ENTRANCE, vertical);
    // Keep the entire frustum in front of Deportes, across the service road.
    position.x -= 5.4 * vertical;
    position.z += 1.2 * vertical;
    fov += 25 * vertical;
  } else if (preset.id === "pasillo") {
    target.x = MathUtils.lerp(target.x, ENTRANCE, vertical);
    position.z -= 3.35 * vertical;
    target.y += 0.75 * vertical;
    fov += 5 * vertical;
  } else if (preset.id === "classroom") {
    const width = 7.92;
    const fovX = 2 * Math.atan(width / (2 * (position.z - CLASSROOM.z + 2.85) * aspect));
    fov = Math.max(fov, MathUtils.radToDeg(fovX));
  } else if (preset.id === "facade") {
    position.lerp(new Vector3(73.2, 1.52, 12.08), vertical);
    target.lerp(new Vector3(49.24, 5.93, 7.4), vertical);
    fov += 3 * vertical;
  } else {
    target.x += 4 * vertical;
    fov += 12 * vertical;
  }
  return { position, target, fov: Math.min(92, fov) };
}

export function orbitPosition(out: Vector3, angle: number) {
  out.set(TOUR_X * Math.sin(angle), 25 + 3.8 * Math.cos(2 * angle), TOUR_Z * Math.cos(angle));
}

export function orbitAngle(position: Vector3) {
  return Math.atan2(position.x / TOUR_X, position.z / TOUR_Z);
}

export function crossesResidence(from: Vector3, to: Vector3) {
  return !(Math.min(from.y, to.y) >= ROOF ||
    Math.min(from.z, to.z) >= LIMIT_Z || Math.max(from.z, to.z) <= -LIMIT_Z ||
    Math.min(from.x, to.x) >= LIMIT_X || Math.max(from.x, to.x) <= -LIMIT_X);
}

export function roundsEnd(from: Vector3, to: Vector3) {
  return from.z * to.z < 0 && Math.abs(from.z) >= LIMIT_Z && Math.abs(to.z) >= LIMIT_Z &&
    crossesResidence(from, to);
}

function alongGallery(out: Vector3, corner: Vector3, other: Vector3, t: number) {
  const u = MathUtils.smoothstep(t, 0, 1);
  const v = 1 - u;
  const away = other.z > 30;
  // Stay on the building side of the trees for the classroom shot. Clear
  // the crowns before pulling back to the distant view of the mountain.
  const a = v * v * v;
  const b = 3 * v * v * u;
  const c = 3 * v * u * u;
  const d = u * u * u;
  return out.set(
    corner.x * (a + b) + (away ? HALF_LENGTH + 8 : other.x) * c + other.x * d,
    corner.y * a + (away ? 24 : 8.5) * (b + c) + other.y * d,
    corner.z * a + (away ? 12 : 10.5) * b + (away ? 39 : 15.5) * c + other.z * d,
  );
}

export function flyTo(out: Vector3, from: Vector3, to: Vector3, t: number) {
  if (Math.min(from.z, to.z) >= LIMIT_Z && Math.min(from.x, to.x) < HALF_LENGTH) {
    if (from.x > HALF_LENGTH) return alongGallery(out, from, to, t);
    if (to.x > HALF_LENGTH) return alongGallery(out, to, from, 1 - t);
  }
  if (!crossesResidence(from, to)) return out.lerpVectors(from, to, MathUtils.smootherstep(t, 0, 1));
  if (roundsEnd(from, to)) {
    // Two cubic arcs meet tangent to the testero. Back out of the classroom
    // straight on before banking; rise earlier on the tree-lined north side.
    const start = t < 0.5 ? from : to;
    const endX = from.x + to.x < 0 ? -TOUR_X : TOUR_X;
    const a = 2 * Math.min(t, 1 - t);
    const u = a * a * (2 - a);
    const v = 1 - u;
    const nearGallery = start.z > 0 && Math.abs(start.x) > HALF_LENGTH;
    const pull = nearGallery ? 12 : Math.max(Math.abs(start.z), start.z > 0 ? 34 : 27);
    const z = v ** 3 * Math.abs(start.z) + 3 * u * v * (v * pull + u * 28);
    const lift = start.z > 0 && !nearGallery ? MathUtils.smoothstep(u, 0, 0.74) : 1 - v ** 3;
    return out.set(
      MathUtils.lerp(start.x, endX, MathUtils.smoothstep(u, 0, 1)),
      MathUtils.lerp(start.y, Math.max(22, from.y, to.y), lift),
      Math.sign(start.z) * z,
    );
  }
  // A free orbit can start directly above the roof or off either end.
  const cross = MathUtils.smootherstep(t, 0.2, 0.8);
  const height = Math.max(25, from.y, to.y);
  out.lerpVectors(from, to, cross);
  const lift = MathUtils.smootherstep(Math.min(t, 1 - t), 0, 0.32);
  out.y = MathUtils.lerp(t < 0.5 ? from.y : to.y, height, lift);
  // An off-axis arc avoids a 180° yaw flip directly over the target.
  const side = from.x + to.x < 0 ? -1 : 1;
  out.x += side * 12 * Math.sin(Math.PI * cross);
  return out;
}

// Keep the sightline when dollying into a façade. The cutaway has its own
// close-up lens; the camera stays clear of the balustrade when it closes.
export function constrainOrbit(position: Vector3, target: Vector3) {
  target.x = MathUtils.clamp(target.x, -HALF_LENGTH, HALF_LENGTH);
  target.y = MathUtils.clamp(target.y, 0.3, 19);
  target.z = MathUtils.clamp(target.z, -19, 19);
  position.y = Math.max(0.38, position.y);
  if (position.y >= ROOF || Math.abs(position.z) >= LIMIT_Z || Math.abs(position.x) >= LIMIT_X) return;

  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  if (target.y >= ROOF) {
    position.y = ROOF;
  } else if (Math.abs(target.z) >= LIMIT_Z) {
    position.z = Math.sign(target.z) * LIMIT_Z;
  } else {
    const travel = Math.min(
      dx ? (Math.sign(dx) * LIMIT_X - position.x) / dx : Infinity,
      dy > 0 ? (ROOF - position.y) / dy : Infinity,
      dz ? (Math.sign(dz) * LIMIT_Z - position.z) / dz : Infinity,
    );
    if (!Number.isFinite(travel)) {
      position.y = ROOF;
      return;
    }
    position.x += dx * travel;
    position.y = Math.max(0.38, position.y + dy * travel);
    position.z += dz * travel;
  }
}
