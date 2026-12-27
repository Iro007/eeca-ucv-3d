"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  LIGHTING_THEMES,
  TimeOfDay,
  generateGaussianPoints,
} from "@/lib/sceneConfig";
import {
  createBlackboardTexture,
  createConcreteTexture,
  createRailMeshTexture,
  createSignageTexture,
} from "@/lib/textures";

interface EECABuildingProps {
  timeOfDay: TimeOfDay;
  cutaway: boolean;
}

const CELL = 2.11;
const CELLS = 20;
const WIDTH = CELL * CELLS;
const X0 = -WIDTH / 2;
const FRONT_Z = 1.0;
const BACK_Z = -8.6;
const BALCONY_DEPTH = 1.9;
const FLOOR_HEIGHT = 3.4;
const GROUND_HEIGHT = 3.6;
const UPPER_FLOORS = 3;
const ROOF_Y = GROUND_HEIGHT + UPPER_FLOORS * FLOOR_HEIGHT;
const CLEAR_HEIGHT = FLOOR_HEIGHT - 0.18;
const CLASSROOM_FLOOR = 1;
const CUT_X0 = 0;
const CUT_X1 = CELL * 4;
const ENTRANCE_X = -CELL * 3;
const GRID_X = -CELL * 4.5;
const GRID_W = CELL * 5;
const GRID_OUT = 1.1;

/**
 * Classroom 204: Showcase Statistics & Actuarial Science room on Floor 2
 * with chalkboard, desks, and a subtle floating 3D Gaussian bell curve.
 */
function ShowcaseClassroom({
  timeOfDay,
  cutaway,
}: {
  timeOfDay: TimeOfDay;
  cutaway: boolean;
}) {
  const holoGroupRef = useRef<THREE.Group>(null);
  const pulseMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const particlesRef = useRef<THREE.InstancedMesh>(null);

  const blackboardTex = useMemo(() => createBlackboardTexture(), []);

  useEffect(() => {
    return () => {
      blackboardTex.dispose();
    };
  }, [blackboardTex]);

  // 3D Gaussian curve tube + shaded ±1σ and ±2σ area meshes
  const { curveTubeGeo, areaOneSigmaGeo, areaTwoSigmaGeo, samplePoints } =
    useMemo(() => {
      const pts = generateGaussianPoints(72, 3.6, 1.12);
      const curve3d = new THREE.CatmullRomCurve3(
        pts.map(([x, y]) => new THREE.Vector3(x, y, 0))
      );
      const tube = new THREE.TubeGeometry(curve3d, 84, 0.022, 10, false);

      // ±2σ translucent area
      const shape2 = new THREE.Shape();
      const s2Pts = pts.filter(([x]) => Math.abs(x) <= 1.15);
      shape2.moveTo(s2Pts[0][0], 0);
      for (const [x, y] of s2Pts) shape2.lineTo(x, y);
      shape2.lineTo(s2Pts[s2Pts.length - 1][0], 0);
      shape2.closePath();
      const geo2 = new THREE.ShapeGeometry(shape2);

      // ±1σ translucent area
      const shape1 = new THREE.Shape();
      const s1Pts = pts.filter(([x]) => Math.abs(x) <= 0.57);
      shape1.moveTo(s1Pts[0][0], 0);
      for (const [x, y] of s1Pts) shape1.lineTo(x, y);
      shape1.lineTo(s1Pts[s1Pts.length - 1][0], 0);
      shape1.closePath();
      const geo1 = new THREE.ShapeGeometry(shape1);

      // Subtle floating sample observations along the bell curve
      const samples: Array<[number, number, number]> = [];
      for (let i = 0; i < 24; i++) {
        const idx = Math.floor((i / 23) * (pts.length - 1));
        const [x, y] = pts[idx];
        const zOff = ((i % 3) - 1) * 0.14;
        samples.push([x, y * (0.45 + ((i * 37) % 10) * 0.055), zOff]);
      }

      return {
        curveTubeGeo: tube,
        areaOneSigmaGeo: geo1,
        areaTwoSigmaGeo: geo2,
        samplePoints: samples,
      };
    }, []);

  useEffect(() => {
    return () => {
      curveTubeGeo.dispose();
      areaOneSigmaGeo.dispose();
      areaTwoSigmaGeo.dispose();
    };
  }, [curveTubeGeo, areaOneSigmaGeo, areaTwoSigmaGeo]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (holoGroupRef.current) {
      holoGroupRef.current.position.y = 1.02 + Math.sin(t * 1.15) * 0.04;
    }
    if (pulseMatRef.current) {
      const baseGlow =
        timeOfDay === "night" ? 1.85 : timeOfDay === "sunset" ? 1.45 : 1.1;
      pulseMatRef.current.emissiveIntensity =
        baseGlow + Math.sin(t * 2.0) * 0.22;
    }
    if (particlesRef.current) {
      samplePoints.forEach(([x, y, z], i) => {
        dummy.position.set(x, y + Math.sin(t * 1.6 + i * 0.7) * 0.035, z);
        const s = 0.75 + Math.sin(t * 2.2 + i) * 0.25;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        particlesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      particlesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const roomLightIntensity =
    timeOfDay === "night"
      ? 11
      : timeOfDay === "sunset"
        ? 7.5
        : cutaway
          ? 5.5
          : 2.5;

  // Floor 2 center-east bay: X centered at +6.0, Y base at 7.45, Z centered at -2.2
  return (
    <group position={[CELL * 2, GROUND_HEIGHT + CLASSROOM_FLOOR * FLOOR_HEIGHT + 0.06, -2.2]}>
      {/* Warm wood-terrazzo classroom floor */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[8.6, 0.06, 6.2]} />
        <meshStandardMaterial color="#b99c74" roughness={0.78} />
      </mesh>

      {/* Back wall (north side of classroom) */}
      <mesh position={[0, 1.65, -2.95]} receiveShadow>
        <boxGeometry args={[8.6, 3.2, 0.16]} />
        <meshStandardMaterial color="#dfd8cb" roughness={0.88} />
      </mesh>

      {/* Side acoustic wood-slat accent walls */}
      <mesh position={[-4.22, 1.65, 0]} receiveShadow>
        <boxGeometry args={[0.16, 3.2, 6.0]} />
        <meshStandardMaterial color="#d2c8b8" roughness={0.86} />
      </mesh>
      <mesh position={[4.22, 1.65, 0]} receiveShadow>
        <boxGeometry args={[0.16, 3.2, 6.0]} />
        <meshStandardMaterial color="#d2c8b8" roughness={0.86} />
      </mesh>

      {/* Slate chalkboard with Normal Distribution & Actuarial Mortality Table */}
      <group position={[0, 1.68, -2.82]}>
        {/* Aluminum chalk frame */}
        <mesh>
          <boxGeometry args={[5.92, 2.38, 0.06]} />
          <meshStandardMaterial
            color="#363c44"
            roughness={0.45}
            metalness={0.5}
          />
        </mesh>
        {/* Chalkboard surface */}
        <mesh position={[0, 0, 0.036]}>
          <planeGeometry args={[5.76, 2.22]} />
          <meshStandardMaterial
            map={blackboardTex}
            emissiveMap={blackboardTex}
            emissive="#c4f0ff"
            emissiveIntensity={
              timeOfDay === "night" ? 0.55 : timeOfDay === "sunset" ? 0.32 : 0.16
            }
            roughness={0.72}
          />
        </mesh>
      </group>

      {/* Subtle floating 3D holographic Gaussian bell curve above the lectern */}
      <group ref={holoGroupRef} position={[0, 1.02, -0.95]} scale={0.86}>
        {/* Horizontal axis line */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3.9, 0.018, 0.018]} />
          <meshStandardMaterial
            color="#8fd4ff"
            emissive="#6bb5ff"
            emissiveIntensity={1.2}
            transparent
            opacity={0.75}
          />
        </mesh>
        {/* Mean vertical axis μ */}
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[0.014, 1.24, 0.014]} />
          <meshStandardMaterial
            color="#f7d070"
            emissive="#f7d070"
            emissiveIntensity={1.1}
            transparent
            opacity={0.65}
          />
        </mesh>
        {/* Glowing Normal PDF curve */}
        <mesh geometry={curveTubeGeo}>
          <meshStandardMaterial
            ref={pulseMatRef}
            color="#9be0ff"
            emissive="#4fb6ff"
            emissiveIntensity={1.4}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
        {/* Translucent ±2σ confidence region (warm gold) */}
        <mesh geometry={areaTwoSigmaGeo} position={[0, 0, -0.01]}>
          <meshStandardMaterial
            color="#f7c95c"
            emissive="#e5a938"
            emissiveIntensity={0.55}
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Translucent ±1σ confidence region (UCV cobalt-cyan) */}
        <mesh geometry={areaOneSigmaGeo} position={[0, 0, 0.01]}>
          <meshStandardMaterial
            color="#3da4ff"
            emissive="#1e80e8"
            emissiveIntensity={0.75}
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Floating observation points */}
        <instancedMesh
          ref={particlesRef}
          args={[undefined, undefined, samplePoints.length]}
        >
          <sphereGeometry args={[0.028, 8, 8]} />
          <meshStandardMaterial
            color="#ffe6a3"
            emissive="#ffc957"
            emissiveIntensity={1.4}
            toneMapped={false}
          />
        </instancedMesh>
      </group>

      {/* Professor lectern */}
      <group position={[0, 0.06, -1.55]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[1.35, 0.92, 0.58]} />
          <meshStandardMaterial color="#6e4b30" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[1.45, 0.05, 0.68]} />
          <meshStandardMaterial color="#4e3522" roughness={0.55} />
        </mesh>
      </group>

      {/* Two rows of university student desks */}
      {[-2.55, -0.85, 0.85, 2.55].map((dx) =>
        [0.45, 1.85].map((dz) => (
          <group key={`${dx}-${dz}`} position={[dx, 0.06, dz]}>
            {/* Desk tabletop */}
            <mesh position={[0, 0.72, 0]} castShadow>
              <boxGeometry args={[1.28, 0.05, 0.56]} />
              <meshStandardMaterial color="#a67a4e" roughness={0.62} />
            </mesh>
            {/* Desk legs */}
            <mesh position={[-0.56, 0.36, 0]}>
              <boxGeometry args={[0.05, 0.72, 0.48]} />
              <meshStandardMaterial
                color="#2c323b"
                roughness={0.5}
                metalness={0.55}
              />
            </mesh>
            <mesh position={[0.56, 0.36, 0]}>
              <boxGeometry args={[0.05, 0.72, 0.48]} />
              <meshStandardMaterial
                color="#2c323b"
                roughness={0.5}
                metalness={0.55}
              />
            </mesh>
            {/* Chair seat */}
            <mesh position={[0, 0.44, 0.42]}>
              <boxGeometry args={[0.48, 0.04, 0.42]} />
              <meshStandardMaterial color="#7d5636" roughness={0.7} />
            </mesh>
          </group>
        ))
      )}

      {/* Recessed warm architectural ceiling light strips */}
      {[-2.2, 2.2].map((lx) => (
        <mesh key={lx} position={[lx, 3.12, -0.4]}>
          <boxGeometry args={[2.6, 0.06, 0.24]} />
          <meshStandardMaterial
            color="#fff4dd"
            emissive="#ffdfa8"
            emissiveIntensity={
              timeOfDay === "night" ? 2.1 : timeOfDay === "sunset" ? 1.3 : 0.7
            }
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Dedicated warm interior fill light for the classroom */}
      <pointLight
        position={[0, 2.65, -0.4]}
        color="#ffe2b5"
        intensity={roomLightIntensity}
        distance={13}
        decay={2}
      />
    </group>
  );
}

type Inst = { p: [number, number, number]; s?: [number, number, number] };

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

function Instances({
  items,
  geometry = UNIT_BOX,
  material,
  castShadow = true,
  children,
}: {
  items: Inst[];
  geometry?: THREE.BufferGeometry;
  material?: THREE.Material;
  castShadow?: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    items.forEach((it, i) => {
      p.set(...it.p);
      s.set(...(it.s ?? [1, 1, 1]));
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow
    >
      {children}
    </instancedMesh>
  );
}

/** Extruded profile in the (depth, height) plane, `thickness` wide along X. */
function profileGeometry(points: [number, number][], thickness: number) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => (i === 0 ? shape.moveTo(z, y) : shape.lineTo(z, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness / 2, 0, 0);
  return geo;
}

/**
 * Sede de la EECA: Edificio 3 de las antiguas Residencias Estudiantiles
 * (Villanueva, 1948-52). Bloque horizontal blanco de planta baja + 3 pisos,
 * testeros ciegos, zócalo oscuro con ventanas de marco blanco y balcones
 * corridos en voladizo (con tabiques inclinados y barandas de malla metálica)
 * que actúan como protectores solares.
 */
export function EECABuilding({ timeOfDay, cutaway }: EECABuildingProps) {
  const cutGroupRef = useRef<THREE.Group>(null);
  const glassRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const kioskLightRef = useRef<THREE.MeshStandardMaterial>(null);
  const soffitLightRef = useRef<THREE.MeshStandardMaterial>(null);

  const pavementTex = useMemo(() => createConcreteTexture("#cfc9bd", 10, 2), []);
  const signageTex = useMemo(() => createSignageTexture(), []);
  const railTex = useMemo(() => createRailMeshTexture(), []);

  const mats = useMemo(
    () => ({
      stucco: new THREE.MeshStandardMaterial({ color: "#e8e5de", roughness: 0.92 }),
      soffit: new THREE.MeshStandardMaterial({ color: "#dedad2", roughness: 0.95 }),
      base: new THREE.MeshStandardMaterial({ color: "#1b1d21", roughness: 0.85 }),
      metal: new THREE.MeshStandardMaterial({
        color: "#eceeee",
        roughness: 0.5,
        metalness: 0.3,
      }),
      wall: new THREE.MeshStandardMaterial({ color: "#c3c9cd", roughness: 0.9 }),
      door: new THREE.MeshStandardMaterial({ color: "#7c8890", roughness: 0.6 }),
      cutGlass: new THREE.MeshPhysicalMaterial({
        color: "#1c2a36",
        roughness: 0.12,
        metalness: 0.5,
      }),
      pavement: new THREE.MeshStandardMaterial({
        map: pavementTex,
        color: "#d9d4c9",
        roughness: 0.9,
      }),
      railMesh: new THREE.MeshStandardMaterial({
        map: railTex,
        color: "#f2f3f3",
        alphaTest: 0.35,
        transparent: false,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.6,
      }),
    }),
    [pavementTex, railTex]
  );

  const finGeo = useMemo(
    () =>
      profileGeometry(
        [
          [0.7, 1.0],
          [BALCONY_DEPTH - 0.1, 1.0],
          [BALCONY_DEPTH - 0.1, CLEAR_HEIGHT - 0.35],
          [0.45, CLEAR_HEIGHT - 0.35],
        ],
        0.06
      ),
    []
  );
  const beamGeo = useMemo(
    () =>
      profileGeometry(
        [
          [0, 0],
          [BALCONY_DEPTH - 0.05, 0],
          [BALCONY_DEPTH - 0.05, -0.1],
          [0, -0.48],
        ],
        0.22
      ),
    []
  );

  useEffect(() => {
    return () => {
      pavementTex.dispose();
      signageTex.dispose();
      railTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      finGeo.dispose();
      beamGeo.dispose();
    };
  }, [pavementTex, signageTex, railTex, mats, finGeo, beamGeo]);

  useFrame((_, delta) => {
    const step = Math.min(1, delta * 5.0);
    if (cutGroupRef.current) {
      cutGroupRef.current.scale.y = THREE.MathUtils.lerp(
        cutGroupRef.current.scale.y,
        cutaway ? 0.012 : 1.0,
        step
      );
    }
    const theme = LIGHTING_THEMES[timeOfDay];
    if (glassRef.current) {
      glassRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        glassRef.current.emissiveIntensity,
        theme.windowGlow > 0.15 ? theme.windowGlow : 0,
        step * 0.7
      );
    }
    if (soffitLightRef.current) {
      soffitLightRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        soffitLightRef.current.emissiveIntensity,
        theme.lampIntensity * 1.6,
        step * 0.7
      );
    }
    if (kioskLightRef.current) {
      kioskLightRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        kioskLightRef.current.emissiveIntensity,
        theme.lampIntensity * 2.2,
        step * 0.7
      );
    }
  });

  const parts = useMemo(() => {
    const stucco: Inst[] = [];
    const glass: Inst[] = [];
    const doors: Inst[] = [];
    const metal: Inst[] = [];
    const mesh: Inst[] = [];
    const fins: Inst[] = [];
    const beams: Inst[] = [];
    const frames: Inst[] = [];
    const walls: Inst[] = [];
    const lights: Inst[] = [];
    const cut = {
      stucco: [] as Inst[],
      walls: [] as Inst[],
      frames: [] as Inst[],
      glass: [] as Inst[],
      doors: [] as Inst[],
      metal: [] as Inst[],
      mesh: [] as Inst[],
      fins: [] as Inst[],
    };

    const railZ = FRONT_Z + BALCONY_DEPTH - 0.07;
    const cutBase = GROUND_HEIGHT + CLASSROOM_FLOOR * FLOOR_HEIGHT;

    for (let f = 0; f < UPPER_FLOORS; f++) {
      const base = GROUND_HEIGHT + f * FLOOR_HEIGHT;

      for (let c = 0; c < CELLS; c++) {
        const x0 = X0 + c * CELL;
        const cx = x0 + CELL / 2;
        const isCut =
          f === CLASSROOM_FLOOR && x0 >= CUT_X0 - 0.01 && x0 < CUT_X1 - 0.01;
        const y = isCut ? 0 : base;
        const t = isCut
          ? cut
          : { stucco, glass, doors, metal, mesh, fins, walls, frames };

        // Balcony back wall (grey) with white-framed windows and doors
        t.walls.push({
          p: [cx, y + FLOOR_HEIGHT / 2, FRONT_Z - 0.12],
          s: [CELL, FLOOR_HEIGHT, 0.24],
        });
        const wz = FRONT_Z + 0.01;
        if (c % 2 === 0) {
          t.frames.push({ p: [cx, y + 1.85, wz], s: [1.66, 1.4, 0.05] });
          t.glass.push({ p: [cx, y + 1.85, wz + 0.02], s: [1.52, 1.26, 0.05] });
          t.frames.push({ p: [cx, y + 1.85, wz + 0.05], s: [0.05, 1.26, 0.03] });
          t.frames.push({ p: [cx, y + 1.85, wz + 0.05], s: [1.52, 0.04, 0.03] });
        } else {
          t.doors.push({ p: [cx - 0.3, y + 1.19, wz], s: [0.9, 2.2, 0.05] });
          t.frames.push({ p: [cx + 0.55, y + 2.05, wz], s: [0.7, 0.9, 0.05] });
          t.glass.push({ p: [cx + 0.55, y + 2.05, wz + 0.02], s: [0.58, 0.78, 0.05] });
        }

        // White railing: metal mesh between top and bottom rails
        t.mesh.push({ p: [cx, y + 0.6, railZ], s: [CELL - 0.06, 0.86, 0.015] });
        t.metal.push({ p: [cx, y + 1.06, railZ], s: [CELL, 0.05, 0.05] });
        t.metal.push({ p: [cx, y + 0.16, railZ], s: [CELL, 0.035, 0.035] });
        t.metal.push({ p: [x0, y + 0.6, railZ], s: [0.04, 0.95, 0.04] });

        // Recessed soffit light
        lights.push({
          p: [cx, base + FLOOR_HEIGHT - 0.1, FRONT_Z + 0.95],
          s: [0.24, 0.03, 0.24],
        });

        // Framed sun-screen panel every structural bay
        if (c > 0 && c % 2 === 0) {
          const finIsCut = isCut && x0 > CUT_X0 + 0.01;
          (finIsCut ? cut.fins : fins).push({
            p: [x0, finIsCut ? 0 : base, FRONT_Z],
          });
        }
      }

      // Framed white panels closing both balcony ends
      for (const ex of [X0 + 0.03, X0 + WIDTH - 0.03]) {
        stucco.push({ p: [ex, base + 0.62, FRONT_Z + 0.95], s: [0.06, 0.78, 1.6] });
        stucco.push({ p: [ex, base + 2.3, FRONT_Z + 0.95], s: [0.06, 1.1, 1.6] });
        metal.push({ p: [ex, base + 1.06, FRONT_Z + 0.95], s: [0.07, 0.05, 1.75] });
        metal.push({ p: [ex, base + 1.6, railZ], s: [0.06, 3.0, 0.06] });
      }
    }

    // Tapered cantilever beams under every balcony slab and the roof eave
    for (let f = 0; f <= UPPER_FLOORS; f++) {
      const base = GROUND_HEIGHT + f * FLOOR_HEIGHT;
      for (let c = 0; c <= CELLS; c += 2) {
        const off = c === 0 ? 0.11 : c === CELLS ? -0.11 : 0;
        beams.push({ p: [X0 + c * CELL + off, base - 0.09, FRONT_Z] });
      }
    }

    // Ground floor: white-framed multi-pane windows on the dark base
    for (let c = 0; c < CELLS; c++) {
      const cx = X0 + c * CELL + CELL / 2;
      if (Math.abs(cx - ENTRANCE_X) < CELL) continue;
      const z = FRONT_Z - 0.1;
      frames.push({ p: [cx, 2.05, z + 0.02], s: [1.5, 1.4, 0.06] });
      glass.push({ p: [cx, 2.05, z + 0.04], s: [1.36, 1.26, 0.05] });
      frames.push({ p: [cx - 0.23, 2.05, z + 0.07], s: [0.04, 1.26, 0.03] });
      frames.push({ p: [cx + 0.23, 2.05, z + 0.07], s: [0.04, 1.26, 0.03] });
      frames.push({ p: [cx, 2.05, z + 0.07], s: [1.36, 0.04, 0.03] });
    }

    // Rear (entrance) façade: ribbon windows on every level
    for (let f = 0; f <= UPPER_FLOORS; f++) {
      const base = f === 0 ? 0.2 : GROUND_HEIGHT + (f - 1) * FLOOR_HEIGHT;
      for (let c = 0; c < CELLS; c++) {
        const cx = X0 + c * CELL + CELL / 2;
        if (Math.abs(cx - GRID_X) < GRID_W / 2) continue;
        frames.push({ p: [cx, base + 2.0, BACK_Z - 0.01], s: [CELL - 0.3, 1.1, 0.05] });
        glass.push({ p: [cx, base + 2.0, BACK_Z - 0.03], s: [CELL - 0.42, 0.98, 0.05] });
        frames.push({ p: [cx, base + 2.0, BACK_Z - 0.06], s: [0.05, 0.98, 0.03] });
      }
    }

    // Concrete celosía grid over the entrance and stair hall
    const gridZ = BACK_Z - GRID_OUT;
    const gridH = ROOF_Y - 0.4 - GROUND_HEIGHT;
    const gridMidY = GROUND_HEIGHT + gridH / 2;
    const cols = 13;
    const rows = 10;
    for (let i = 0; i <= cols; i++) {
      stucco.push({
        p: [GRID_X - GRID_W / 2 + (i * GRID_W) / cols, gridMidY, gridZ],
        s: [0.11, gridH, 0.5],
      });
    }
    for (let j = 0; j <= rows; j++) {
      stucco.push({
        p: [GRID_X, GROUND_HEIGHT + (j * gridH) / rows, gridZ],
        s: [GRID_W + 0.11, 0.11, 0.5],
      });
    }
    glass.push({ p: [GRID_X, gridMidY, BACK_Z - 0.05], s: [GRID_W, gridH, 0.05] });

    // Barred entrance gates under the grid
    for (let i = 0; i <= 44; i++) {
      const gx = GRID_X - 3.3 + i * 0.15;
      metal.push({ p: [gx, 1.65, BACK_Z - 0.06], s: [0.05, 2.9, 0.05] });
    }

    return {
      stucco,
      glass,
      doors,
      metal,
      mesh,
      fins,
      beams,
      frames,
      walls,
      lights,
      cut,
      cutBase,
    };
  }, []);

  const depth = FRONT_Z - BACK_Z;
  const midZ = (FRONT_Z + BACK_Z) / 2;
  const slabDepth = depth + BALCONY_DEPTH;
  const slabZ = BACK_Z + slabDepth / 2;

  return (
    <group name="eeca-ucv-building">
      {/* Concrete walkway along the façade */}
      <mesh position={[0, 0.05, FRONT_Z + 2.3]} material={mats.pavement} receiveShadow>
        <boxGeometry args={[WIDTH + 6, 0.1, 5.4]} />
      </mesh>

      {/* Blank white end walls and rear wall */}
      {[-1, 1].map((side) => (
        <mesh
          key={`end-${side}`}
          position={[side * (WIDTH / 2 - 0.15), ROOF_Y / 2, midZ]}
          material={mats.stucco}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.3, ROOF_Y, depth]} />
        </mesh>
      ))}
      <mesh position={[0, ROOF_Y / 2, BACK_Z + 0.15]} material={mats.stucco} castShadow receiveShadow>
        <boxGeometry args={[WIDTH, ROOF_Y, 0.3]} />
      </mesh>

      {/* Dark ground-floor base, recessed under the first balcony */}
      <mesh position={[0, GROUND_HEIGHT / 2, FRONT_Z - 0.25]} material={mats.base} castShadow receiveShadow>
        <boxGeometry args={[WIDTH - 0.6, GROUND_HEIGHT, 0.3]} />
      </mesh>

      {/* Entrance portal with the school's bronze plaque */}
      <group position={[ENTRANCE_X, 0, FRONT_Z - 0.1]}>
        <mesh position={[0, GROUND_HEIGHT / 2 - 0.1, 0]} material={mats.stucco} receiveShadow>
          <boxGeometry args={[CELL * 2, GROUND_HEIGHT - 0.2, 0.34]} />
        </mesh>
        <mesh position={[-0.75, 1.3, 0.16]} material={mats.cutGlass}>
          <boxGeometry args={[2.1, 2.5, 0.06]} />
        </mesh>
        <mesh position={[-0.75, 1.3, 0.2]} material={mats.metal}>
          <boxGeometry args={[0.05, 2.5, 0.03]} />
        </mesh>
        <mesh position={[0, 0.16, 1.1]} material={mats.pavement} receiveShadow>
          <boxGeometry args={[CELL * 2, 0.12, 2.0]} />
        </mesh>
      </group>

      {/* Large plaque on the blank east end wall */}
      <mesh position={[WIDTH / 2 + 0.02, 2.75, midZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[6.2, 1.292]} />
        <meshStandardMaterial map={signageTex} roughness={0.5} metalness={0.45} />
      </mesh>

      {/* Floor / balcony slabs and thin roof slab with eave */}
      {Array.from({ length: UPPER_FLOORS }, (_, f) => (
        <mesh
          key={`slab-${f}`}
          position={[0, GROUND_HEIGHT + f * FLOOR_HEIGHT, slabZ]}
          material={mats.soffit}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[WIDTH, 0.18, slabDepth]} />
        </mesh>
      ))}
      <mesh position={[0, ROOF_Y + 0.02, slabZ + 0.05]} material={mats.stucco} castShadow receiveShadow>
        <boxGeometry args={[WIDTH + 0.3, 0.22, slabDepth + 0.5]} />
      </mesh>

      {/* Rear entrance: cantilevered slab under the celosía, gate, plaque, steps */}
      <mesh position={[GRID_X, GROUND_HEIGHT, BACK_Z - GRID_OUT / 2 - 0.2]} material={mats.soffit} castShadow receiveShadow>
        <boxGeometry args={[GRID_W + 0.6, 0.2, GRID_OUT + 0.5]} />
      </mesh>
      <mesh position={[GRID_X, 1.65, BACK_Z - 0.02]} material={mats.base}>
        <boxGeometry args={[6.7, 3.0, 0.04]} />
      </mesh>
      <mesh position={[GRID_X - 4.35, 2.2, BACK_Z - 0.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.5, 0.3125]} />
        <meshStandardMaterial map={signageTex} roughness={0.5} metalness={0.45} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={`rear-step-${i}`}
          position={[GRID_X, 0.06 + i * 0.05, BACK_Z - 2.2 - (2 - i) * 0.9]}
          material={mats.pavement}
          receiveShadow
        >
          <boxGeometry args={[GRID_W + 5 - i, 0.12 + i * 0.1, 4.4 - i * 1.8 + 1.8]} />
        </mesh>
      ))}

      <Instances items={parts.stucco} material={mats.stucco} />
      <Instances items={parts.walls} material={mats.wall} />
      <Instances items={parts.lights} castShadow={false}>
        <meshStandardMaterial
          ref={soffitLightRef}
          color="#f3efe6"
          emissive="#ffd9a0"
          emissiveIntensity={0}
        />
      </Instances>
      <Instances items={parts.frames} material={mats.stucco} castShadow={false} />
      <Instances items={parts.doors} material={mats.door} castShadow={false} />
      <Instances items={parts.metal} material={mats.metal} />
      <Instances items={parts.mesh} material={mats.railMesh} />
      <Instances items={parts.fins} geometry={finGeo} material={mats.stucco} />
      <Instances items={parts.beams} geometry={beamGeo} material={mats.soffit} />
      <Instances items={parts.glass} castShadow={false}>
        <meshPhysicalMaterial
          ref={glassRef}
          color="#1c2a36"
          roughness={0.12}
          metalness={0.5}
          emissive="#ffc57d"
          emissiveIntensity={0}
        />
      </Instances>

      {/* Balcony bays in front of Aula 204 — fold away in cutaway mode */}
      <group ref={cutGroupRef} position={[0, parts.cutBase, 0]}>
        <Instances items={parts.cut.walls} material={mats.wall} />
        <Instances items={parts.cut.frames} material={mats.stucco} castShadow={false} />
        <Instances items={parts.cut.doors} material={mats.door} castShadow={false} />
        <Instances items={parts.cut.glass} material={mats.cutGlass} castShadow={false} />
        <Instances items={parts.cut.metal} material={mats.metal} />
        <Instances items={parts.cut.mesh} material={mats.railMesh} />
        <Instances items={parts.cut.fins} geometry={finGeo} material={mats.stucco} />
      </group>

      {/* Campus coffee kiosk with its orange roof beside the east end wall */}
      <group position={[27.5, 0, 6.5]} rotation={[0, -0.25, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 2.4, 2.4]} />
          <meshStandardMaterial color="#b9bdc1" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, 1.22]}>
          <boxGeometry args={[1.9, 1.0, 0.04]} />
          <meshStandardMaterial
            ref={kioskLightRef}
            color="#2a2420"
            emissive="#ffb866"
            emissiveIntensity={0}
          />
        </mesh>
        <mesh position={[0, 0.95, 1.5]} castShadow>
          <boxGeometry args={[2.6, 0.08, 0.6]} />
          <meshStandardMaterial color="#d8d8d6" roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.62, 0.4]} rotation={[0.05, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.0, 0.16, 5.2]} />
          <meshStandardMaterial color="#e06a1e" roughness={0.55} />
        </mesh>
        {[-1.2, -0.4, 0.4, 1.2].map((sx) => (
          <group key={`stool-${sx}`} position={[sx, 0, 2.25]}>
            <mesh position={[0, 0.38, 0]} material={mats.metal}>
              <cylinderGeometry args={[0.03, 0.03, 0.76, 8]} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.05, 16]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>

      <ShowcaseClassroom timeOfDay={timeOfDay} cutaway={cutaway} />
    </group>
  );
}
