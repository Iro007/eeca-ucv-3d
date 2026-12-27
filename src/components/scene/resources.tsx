import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createBlackboardTexture, createRailMeshTexture, createSignageTexture, softDisk } from "@/lib/textures";
import type { Vec3 } from "@/lib/residencia";
import type { TimeOfDay } from "@/lib/sceneConfig";

const maps = [
  "friso", "luz", "reflejos", "grama", "loseta", "vialidad", "corteza",
  "copa", "rama", "manana", "tarde", "relieve-caracas",
] as const;
const urls = maps.map((map) => `/maps/${map}.webp`);
type TextureSet = Record<(typeof maps)[number] | "plaque" | "rail" | "board" | "disk", THREE.Texture>;
const SceneTextures = createContext<TextureSet | null>(null);
const weights = {
  morning: new THREE.Vector3(1, 0, 0),
  sunset: new THREE.Vector3(0, 1, 0),
  night: new THREE.Vector3(0, 0, 1),
};
const Daylight = createContext(weights.morning);
export const useDaylight = () => useContext(Daylight);

export function Resources({ children, timeOfDay }: { children: React.ReactNode; timeOfDay: TimeOfDay }) {
  const [light] = useState(() => weights[timeOfDay].clone());
  const invalidate = useThree((state) => state.invalidate);
  const starting = useRef(false);
  useLayoutEffect(() => {
    starting.current = true;
    invalidate();
  }, [invalidate, timeOfDay]);
  useFrame((_, dt) => {
    const target = weights[timeOfDay];
    if (light.distanceToSquared(target) > 0.000001) {
      light.lerp(target, 1 - Math.exp(-3.6 * (starting.current ? 0 : dt)));
      invalidate();
    } else light.copy(target);
    starting.current = false;
  }, -3);
  const data = useLoader(THREE.TextureLoader, urls);
  const textures = useMemo(() => {
    const textures = {} as TextureSet;
    for (const [i, name] of maps.entries()) {
      const tex = data[i].clone();
      if (name === "luz") {
        tex.channel = 1;
        tex.flipY = false;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
      } else if (name === "manana" || name === "tarde") {
        // Squared in the sky shader to recover linear HDR.
        tex.wrapS = THREE.RepeatWrapping;
      } else {
        tex.colorSpace = THREE.SRGBColorSpace;
        if (name !== "copa" && name !== "rama") tex.wrapS = THREE.RepeatWrapping;
        if (!["reflejos", "copa", "rama", "relieve-caracas"].includes(name)) {
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = 8;
        }
      }
      textures[name] = tex;
    }
    textures.plaque = createSignageTexture();
    textures.rail = createRailMeshTexture();
    textures.board = createBlackboardTexture();
    textures.disk = softDisk();
    return textures;
  }, [data]);
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures]);
  return (
    <Daylight.Provider value={light}>
      <SceneTextures.Provider value={textures}>{children}</SceneTextures.Provider>
    </Daylight.Provider>
  );
}

export function useMaps() {
  const value = useContext(SceneTextures);
  if (!value) throw new Error("Missing scene textures");
  return value;
}

export interface Part {
  p: Vec3;
  size: Vec3;
  color: string | THREE.Color;
  tilt?: number;
  rotation?: THREE.Quaternion;
}

const box = new THREE.BoxGeometry();
export const plane = new THREE.PlaneGeometry();
export const pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
export const floorRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

export function Batch({
  items, geometry = box, shadows = true, receive = true, children,
}: {
  items: Part[];
  geometry?: THREE.BufferGeometry;
  shadows?: boolean;
  receive?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const obj = new THREE.Object3D(), color = new THREE.Color();
    items.forEach((item, i) => {
      obj.position.set(...item.p);
      obj.scale.set(...item.size);
      if (item.rotation) obj.quaternion.copy(item.rotation);
      else obj.rotation.set(item.tilt ?? 0, 0, 0);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={shadows} receiveShadow={receive}>
      {children}
    </instancedMesh>
  );
}
