"use client";

import { useEffect, useMemo, useRef } from "react";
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
  createSignageTexture,
  createSintesisMuralTexture,
} from "@/lib/textures";

interface EECABuildingProps {
  timeOfDay: TimeOfDay;
  cutaway: boolean;
}

const BUILDING_CENTER_Z = -4.0;
const BUILDING_WIDTH = 36.0;
const BUILDING_DEPTH = 11.4;
const FLOOR_HEIGHT = 3.4;
const GROUND_HEIGHT = 4.0;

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
    <group position={[6.0, GROUND_HEIGHT + FLOOR_HEIGHT + 0.06, -2.2]}>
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

/**
 * Instanced concrete open-block celosía screen (Villanueva's iconic bloques calados)
 * protecting the exterior circulation/stairwell volumes.
 */
function ConcreteCelosiaScreen({
  position,
  cols,
  rows,
  blockSize = 0.48,
  depth = 0.26,
  material,
}: {
  position: [number, number, number];
  cols: number;
  rows: number;
  blockSize?: number;
  depth?: number;
  material: THREE.Material;
}) {
  const horizRef = useRef<THREE.InstancedMesh>(null);
  const vertRef = useRef<THREE.InstancedMesh>(null);
  const diagRef = useRef<THREE.InstancedMesh>(null);

  const count = cols * rows;

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const totalW = cols * blockSize;
    const totalH = rows * blockSize;

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -totalW / 2 + (c + 0.5) * blockSize;
        const y = -totalH / 2 + (r + 0.5) * blockSize;

        // Horizontal bar of each celosía block
        if (horizRef.current) {
          dummy.position.set(x, y - blockSize * 0.44, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          horizRef.current.setMatrixAt(idx, dummy.matrix);
        }

        // Vertical rib of each celosía block
        if (vertRef.current) {
          dummy.position.set(x - blockSize * 0.44, y, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          vertRef.current.setMatrixAt(idx, dummy.matrix);
        }

        // Inner geometric concrete baffle (alternating diagonal for Villanueva rhythm)
        if (diagRef.current) {
          dummy.position.set(x, y, 0);
          dummy.rotation.set(0, 0, (r + c) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          diagRef.current.setMatrixAt(idx, dummy.matrix);
        }
        idx++;
      }
    }

    if (horizRef.current) horizRef.current.instanceMatrix.needsUpdate = true;
    if (vertRef.current) vertRef.current.instanceMatrix.needsUpdate = true;
    if (diagRef.current) diagRef.current.instanceMatrix.needsUpdate = true;
  }, [cols, rows, blockSize]);

  return (
    <group position={position}>
      <instancedMesh
        ref={horizRef}
        args={[undefined, undefined, count]}
        material={material}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[blockSize, blockSize * 0.14, depth]} />
      </instancedMesh>
      <instancedMesh
        ref={vertRef}
        args={[undefined, undefined, count]}
        material={material}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[blockSize * 0.14, blockSize, depth]} />
      </instancedMesh>
      <instancedMesh
        ref={diagRef}
        args={[undefined, undefined, count]}
        material={material}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[blockSize * 0.72, blockSize * 0.1, depth * 0.85]} />
      </instancedMesh>
    </group>
  );
}

export function EECABuilding({ timeOfDay, cutaway }: EECABuildingProps) {
  const cutawayFinsRef = useRef<THREE.Group>(null);
  const windowEmissiveRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const concreteTex = useMemo(() => createConcreteTexture("#dbd4c7", 6, 3), []);
  const warmConcreteTex = useMemo(
    () => createConcreteTexture("#ccc3b4", 4, 2),
    []
  );
  const muralTex = useMemo(() => createSintesisMuralTexture(), []);
  const signageTex = useMemo(() => createSignageTexture(), []);

  const concreteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: "#ece7dc",
        roughness: 0.82,
        metalness: 0.04,
      }),
    [concreteTex]
  );

  const darkConcreteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: warmConcreteTex,
        color: "#bdb4a5",
        roughness: 0.88,
        metalness: 0.05,
      }),
    [warmConcreteTex]
  );

  const briseSoleilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: "#f2ede4",
        roughness: 0.74,
        metalness: 0.04,
      }),
    [concreteTex]
  );

  useEffect(() => {
    return () => {
      concreteTex.dispose();
      warmConcreteTex.dispose();
      muralTex.dispose();
      signageTex.dispose();
      concreteMat.dispose();
      darkConcreteMat.dispose();
      briseSoleilMat.dispose();
    };
  }, [
    concreteTex,
    warmConcreteTex,
    muralTex,
    signageTex,
    concreteMat,
    darkConcreteMat,
    briseSoleilMat,
  ]);

  // Smoothly animate classroom cutaway brise-soleil retraction + window night glow
  useFrame((_, delta) => {
    const step = Math.min(1, delta * 5.0);
    if (cutawayFinsRef.current) {
      const targetScaleY = cutaway ? 0.02 : 1.0;
      const targetPosY = cutaway ? 1.55 : 0.0;
      cutawayFinsRef.current.scale.y = THREE.MathUtils.lerp(
        cutawayFinsRef.current.scale.y,
        targetScaleY,
        step
      );
      cutawayFinsRef.current.position.y = THREE.MathUtils.lerp(
        cutawayFinsRef.current.position.y,
        targetPosY,
        step
      );
    }

    if (windowEmissiveRef.current) {
      const targetGlow = LIGHTING_THEMES[timeOfDay].windowGlow;
      windowEmissiveRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        windowEmissiveRef.current.emissiveIntensity,
        targetGlow,
        step * 0.7
      );
    }
  });

  // Structural column X coordinates (7 bays across 36m = 6m rhythm)
  const columnXs = [-16.8, -11.2, -5.6, 0.0, 5.6, 11.2, 16.8];
  const upperFloors = [0, 1, 2]; // Floors 1, 2, 3 above Planta Baja

  // Brise-soleil vertical fin X positions across front facade
  const finXs = useMemo(() => {
    const xs: number[] = [];
    for (let x = -16.6; x <= 16.65; x += 1.05) {
      xs.push(Number(x.toFixed(2)));
    }
    return xs;
  }, []);

  const frontZ = BUILDING_CENTER_Z + BUILDING_DEPTH / 2; // +1.7
  const backZ = BUILDING_CENTER_Z - BUILDING_DEPTH / 2; // -9.7

  return (
    <group name="eeca-ucv-building">
      {/* ================================================================= */}
      {/* 1. RAISED CONCRETE PODIUM & ENTRANCE STEPS                        */}
      {/* ================================================================= */}
      <mesh
        position={[0, 0.16, BUILDING_CENTER_Z + 0.4]}
        material={darkConcreteMat}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[BUILDING_WIDTH + 3.2, 0.32, BUILDING_DEPTH + 3.4]} />
      </mesh>
      {/* Front wide entrance steps */}
      <mesh
        position={[0, 0.08, frontZ + 2.55]}
        material={darkConcreteMat}
        receiveShadow
      >
        <boxGeometry args={[14.5, 0.16, 1.3]} />
      </mesh>

      {/* ================================================================= */}
      {/* 2. PLANTA BAJA — VILLANUEVA PILOTIS, LOBBY & SÍNTESIS MURAL       */}
      {/* ================================================================= */}
      {columnXs.map((cx) =>
        [frontZ - 0.65, BUILDING_CENTER_Z, backZ + 0.65].map((cz, rowIdx) => (
          <group key={`piloti-${cx}-${rowIdx}`} position={[cx, 0.32, cz]}>
            {/* Sculpted cylindrical exposed concrete piloti */}
            <mesh
              position={[0, (GROUND_HEIGHT - 0.32) / 2, 0]}
              material={concreteMat}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.38, 0.44, GROUND_HEIGHT - 0.32, 20]} />
            </mesh>
            {/* Subtle structural capital flare */}
            <mesh
              position={[0, GROUND_HEIGHT - 0.48, 0]}
              material={darkConcreteMat}
              castShadow
            >
              <cylinderGeometry args={[0.56, 0.39, 0.32, 20]} />
            </mesh>
          </group>
        ))
      )}

      {/* Recessed ground-floor glazed entrance lobby */}
      <mesh position={[-5.2, 2.05, BUILDING_CENTER_Z - 1.2]} castShadow receiveShadow>
        <boxGeometry args={[12.5, 3.45, 5.4]} />
        <meshPhysicalMaterial
          color="#243a4d"
          roughness={0.14}
          metalness={0.18}
          transmission={0.15}
          reflectivity={0.85}
          emissive="#ffcf8c"
          emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow * 0.65}
        />
      </mesh>

      {/* Iconic Síntesis de las Artes Polychrome Ceramic Mosaic Mural Wall */}
      <group position={[7.4, 2.1, BUILDING_CENTER_Z + 0.65]}>
        {/* Structural backing concrete wall */}
        <mesh material={darkConcreteMat} castShadow receiveShadow>
          <boxGeometry args={[11.4, 3.35, 0.42]} />
        </mesh>
        {/* Front polychrome ceramic mural face */}
        <mesh position={[0, 0, 0.22]} receiveShadow>
          <planeGeometry args={[11.1, 3.12]} />
          <meshStandardMaterial
            map={muralTex}
            roughness={0.34}
            metalness={0.08}
          />
        </mesh>
        {/* Back face mural too so walking behind reveals art */}
        <mesh position={[0, 0, -0.22]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[11.1, 3.12]} />
          <meshStandardMaterial
            map={muralTex}
            roughness={0.34}
            metalness={0.08}
          />
        </mesh>
      </group>

      {/* Cantilevered Entrance Canopy + Architectural Signage "EECA · UCV" */}
      <group position={[-5.0, GROUND_HEIGHT - 0.12, frontZ + 1.45]}>
        {/* Thin cantilevered concrete marquee */}
        <mesh material={concreteMat} castShadow receiveShadow>
          <boxGeometry args={[11.4, 0.26, 3.3]} />
        </mesh>
        {/* UCV Cobalt Blue soffit accent trim */}
        <mesh position={[0, -0.15, 0.2]}>
          <boxGeometry args={[11.1, 0.05, 2.9]} />
          <meshStandardMaterial color="#0d4c92" roughness={0.5} />
        </mesh>
        {/* Crisp mounted architectural plaque */}
        <mesh position={[0, 0.48, 1.66]} castShadow>
          <boxGeometry args={[7.4, 1.48, 0.14]} />
          <meshStandardMaterial color="#181e27" roughness={0.4} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.48, 1.74]}>
          <planeGeometry args={[7.22, 1.38]} />
          <meshStandardMaterial
            map={signageTex}
            emissiveMap={signageTex}
            emissive="#dceeff"
            emissiveIntensity={
              timeOfDay === "night" ? 0.65 : timeOfDay === "sunset" ? 0.22 : 0.06
            }
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 3. UPPER ACADEMIC LEVELS (FLOORS 1, 2, 3) + CANTILEVERED SLABS    */}
      {/* ================================================================= */}
      {upperFloors.map((floorIdx) => {
        const baseY = GROUND_HEIGHT + floorIdx * FLOOR_HEIGHT;
        const midY = baseY + FLOOR_HEIGHT / 2;
        const isClassroomFloor = floorIdx === 1;

        return (
          <group key={`floor-${floorIdx}`}>
            {/* Deep cantilevered horizontal floor slab + balcony sun-ledge */}
            <mesh
              position={[0, baseY, BUILDING_CENTER_Z + 0.35]}
              material={concreteMat}
              castShadow
              receiveShadow
            >
              <boxGeometry
                args={[BUILDING_WIDTH + 0.8, 0.34, BUILDING_DEPTH + 1.5]}
              />
            </mesh>

            {/* Terracotta / UCV-blue subtle modernist spandrel accent strip */}
            <mesh position={[0, baseY + 0.28, frontZ + 0.96]}>
              <boxGeometry args={[BUILDING_WIDTH + 0.72, 0.16, 0.12]} />
              <meshStandardMaterial
                color={floorIdx === 1 ? "#0d4c92" : "#c85630"}
                roughness={0.55}
              />
            </mesh>

            {/* Main recessed academic core massing (leaving open showcase bay on Floor 2!) */}
            {isClassroomFloor ? (
              <>
                {/* Left wing of Floor 2 (X: -17.6 to +1.6) */}
                <mesh
                  position={[-8.0, midY, BUILDING_CENTER_Z - 0.5]}
                  material={concreteMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[19.2, FLOOR_HEIGHT - 0.34, BUILDING_DEPTH - 1.4]} />
                </mesh>
                {/* Right end cap of Floor 2 (X: +10.4 to +17.6) */}
                <mesh
                  position={[14.0, midY, BUILDING_CENTER_Z - 0.5]}
                  material={concreteMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[7.2, FLOOR_HEIGHT - 0.34, BUILDING_DEPTH - 1.4]} />
                </mesh>
                {/* North corridor behind Showcase Classroom */}
                <mesh
                  position={[6.0, midY, backZ + 1.9]}
                  material={concreteMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[9.0, FLOOR_HEIGHT - 0.34, 3.6]} />
                </mesh>
              </>
            ) : (
              <mesh
                position={[0, midY, BUILDING_CENTER_Z - 0.5]}
                material={concreteMat}
                castShadow
                receiveShadow
              >
                <boxGeometry
                  args={[BUILDING_WIDTH - 0.8, FLOOR_HEIGHT - 0.34, BUILDING_DEPTH - 1.4]}
                />
              </mesh>
            )}

            {/* Continuous Ribbon Windows on South (+Z) Facade */}
            {isClassroomFloor ? (
              <>
                {/* Left wing ribbon glass */}
                <mesh position={[-8.0, midY + 0.12, frontZ - 0.18]}>
                  <boxGeometry args={[18.8, 2.05, 0.08]} />
                  <meshPhysicalMaterial
                    ref={windowEmissiveRef}
                    color="#1f3649"
                    roughness={0.12}
                    metalness={0.22}
                    reflectivity={0.9}
                    emissive="#ffcf8a"
                    emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow}
                  />
                </mesh>
                {/* Right wing ribbon glass */}
                <mesh position={[14.0, midY + 0.12, frontZ - 0.18]}>
                  <boxGeometry args={[6.8, 2.05, 0.08]} />
                  <meshPhysicalMaterial
                    color="#1f3649"
                    roughness={0.12}
                    metalness={0.22}
                    reflectivity={0.9}
                    emissive="#ffcf8a"
                    emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow}
                  />
                </mesh>
                {/* Clear frameless showcase glass in front of Aula 204 (fades open in cutaway) */}
                {!cutaway && (
                  <mesh position={[6.0, midY + 0.05, frontZ - 0.15]}>
                    <planeGeometry args={[8.6, 2.85]} />
                    <meshPhysicalMaterial
                      color="#9ec5e6"
                      roughness={0.08}
                      metalness={0.1}
                      transparent
                      opacity={0.22}
                    />
                  </mesh>
                )}
              </>
            ) : (
              <mesh position={[0, midY + 0.12, frontZ - 0.18]}>
                <boxGeometry args={[BUILDING_WIDTH - 1.6, 2.05, 0.08]} />
                <meshPhysicalMaterial
                  color="#1f3649"
                  roughness={0.12}
                  metalness={0.22}
                  reflectivity={0.9}
                  emissive="#ffcf8a"
                  emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow}
                />
              </mesh>
            )}

            {/* North (-Z) Ribbon Windows facing El Ávila */}
            <mesh position={[0, midY + 0.12, backZ + 0.16]}>
              <boxGeometry args={[BUILDING_WIDTH - 2.4, 1.95, 0.08]} />
              <meshPhysicalMaterial
                color="#1f3649"
                roughness={0.14}
                metalness={0.2}
                emissive="#ffcf8a"
                emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow * 0.75}
              />
            </mesh>

            {/* Rhythmic Vertical Concrete Brise-Soleil (Quiebrasoles) */}
            {finXs.map((fx) => {
              const inCutawayZone =
                isClassroomFloor && fx >= 1.65 && fx <= 10.35;
              if (inCutawayZone) return null;
              return (
                <mesh
                  key={`fin-${floorIdx}-${fx}`}
                  position={[fx, midY, frontZ + 0.56]}
                  rotation={[0, 0.24, 0]}
                  material={briseSoleilMat}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.12, FLOOR_HEIGHT - 0.34, 0.92]} />
                </mesh>
              );
            })}

            {/* Retractable Brise-Soleil Fins over Aula 204 for smooth Cutaway toggle */}
            {isClassroomFloor && (
              <group ref={cutawayFinsRef}>
                {finXs
                  .filter((fx) => fx >= 1.65 && fx <= 10.35)
                  .map((fx) => (
                    <mesh
                      key={`cutaway-fin-${fx}`}
                      position={[fx, midY, frontZ + 0.56]}
                      rotation={[0, 0.24, 0]}
                      material={briseSoleilMat}
                      castShadow
                      receiveShadow
                    >
                      <boxGeometry args={[0.12, FLOOR_HEIGHT - 0.34, 0.92]} />
                    </mesh>
                  ))}
              </group>
            )}

            {/* Horizontal Concrete Romanilla Louver Blade mid-window */}
            <mesh
              position={[isClassroomFloor ? -8.0 : 0, midY + 0.55, frontZ + 0.78]}
              material={briseSoleilMat}
              castShadow
            >
              <boxGeometry
                args={[isClassroomFloor ? 18.8 : BUILDING_WIDTH - 1.2, 0.08, 0.42]}
              />
            </mesh>
            {isClassroomFloor && (
              <mesh
                position={[14.0, midY + 0.55, frontZ + 0.78]}
                material={briseSoleilMat}
                castShadow
              >
                <boxGeometry args={[6.6, 0.08, 0.42]} />
              </mesh>
            )}

            {/* Dark anodized expansion-joint reveals articulating the 6 UCV modules */}
            {[-11.2, 0.0, 11.2].map((jx) => (
              <mesh
                key={`joint-${floorIdx}-${jx}`}
                position={[jx, midY, frontZ + 0.98]}
              >
                <boxGeometry args={[0.14, FLOOR_HEIGHT - 0.1, 0.14]} />
                <meshStandardMaterial color="#3c3a37" roughness={0.8} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================================================================= */}
      {/* 4. CANTILEVERED FLAT ROOF, ROOFTOP PERGOLA & MECHANICAL VOLUME    */}
      {/* ================================================================= */}
      {(() => {
        const roofY = GROUND_HEIGHT + upperFloors.length * FLOOR_HEIGHT; // 14.2
        return (
          <group position={[0, roofY, BUILDING_CENTER_Z]}>
            {/* Deep cantilevered flat roof slab */}
            <mesh
              position={[0, 0, 0.45]}
              material={concreteMat}
              castShadow
              receiveShadow
            >
              <boxGeometry
                args={[BUILDING_WIDTH + 1.8, 0.42, BUILDING_DEPTH + 2.4]}
              />
            </mesh>
            {/* Parapet lip */}
            <mesh position={[0, 0.42, 0.45]} material={darkConcreteMat}>
              <boxGeometry
                args={[BUILDING_WIDTH + 1.5, 0.45, BUILDING_DEPTH + 2.0]}
              />
            </mesh>
            {/* Sculpted rooftop circulation / mechanical penthouse volume */}
            <mesh
              position={[-9.5, 1.45, -1.2]}
              material={concreteMat}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[9.2, 2.05, 5.2]} />
            </mesh>
            {/* Ochre modernist accent panel on penthouse */}
            <mesh position={[-9.5, 1.45, 1.43]}>
              <planeGeometry args={[8.4, 1.55]} />
              <meshStandardMaterial color="#d8a32e" roughness={0.62} />
            </mesh>

            {/* Open concrete rooftop shade pergola over east terrace */}
            <group position={[8.5, 1.55, 0.2]}>
              {[-6.5, 0, 6.5].map((px) =>
                [-2.2, 2.2].map((pz) => (
                  <mesh
                    key={`pcol-${px}-${pz}`}
                    position={[px, -0.65, pz]}
                    material={concreteMat}
                    castShadow
                  >
                    <boxGeometry args={[0.26, 1.65, 0.26]} />
                  </mesh>
                ))
              )}
              {/* Longitudinal beams */}
              {[-2.2, 2.2].map((pz) => (
                <mesh
                  key={`pbeam-${pz}`}
                  position={[0, 0.16, pz]}
                  material={concreteMat}
                  castShadow
                >
                  <boxGeometry args={[14.2, 0.24, 0.28]} />
                </mesh>
              ))}
              {/* Transverse sun-shading slats */}
              {Array.from({ length: 15 }, (_, idx) => -6.3 + idx * 0.9).map(
                (sx) => (
                  <mesh
                    key={`pslat-${sx}`}
                    position={[sx, 0.26, 0]}
                    material={briseSoleilMat}
                    castShadow
                  >
                    <boxGeometry args={[0.14, 0.22, 5.4]} />
                  </mesh>
                )
              )}
            </group>
          </group>
        );
      })()}

      {/* ================================================================= */}
      {/* 5. EAST & WEST STAIRWELL TOWERS WITH OPEN CONCRETE CELOSÍAS       */}
      {/* ================================================================= */}
      {/* East Stairwell Tower (with Villanueva open-block celosía + exterior stair) */}
      <group position={[BUILDING_WIDTH / 2 + 1.85, 0, BUILDING_CENTER_Z + 0.1]}>
        <mesh
          position={[0, 7.6, -2.2]}
          material={concreteMat}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[3.6, 15.2, 5.4]} />
        </mesh>
        {/* UCV Cobalt vertical architectural fin */}
        <mesh position={[1.88, 7.7, 0.9]} castShadow>
          <boxGeometry args={[0.22, 14.8, 1.6]} />
          <meshStandardMaterial color="#0d4c92" roughness={0.52} />
        </mesh>
        {/* Open-block Concrete Celosía Screen on South face of Stairwell */}
        <ConcreteCelosiaScreen
          position={[0, 8.9, 2.65]}
          cols={6}
          rows={20}
          blockSize={0.52}
          depth={0.28}
          material={briseSoleilMat}
        />
        {/* Warm interior stairwell glow behind the celosía at night */}
        <mesh position={[0, 8.9, 2.25]}>
          <planeGeometry args={[2.9, 10.0]} />
          <meshStandardMaterial
            color="#ffe0a8"
            emissive="#ffbe66"
            emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow * 0.95}
          />
        </mesh>
      </group>

      {/* West Stairwell & Cantilevered Terrace Tower */}
      <group position={[-BUILDING_WIDTH / 2 - 1.85, 0, BUILDING_CENTER_Z + 0.1]}>
        <mesh
          position={[0, 7.6, -2.2]}
          material={concreteMat}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[3.6, 15.2, 5.4]} />
        </mesh>
        {/* Terracotta vertical architectural fin */}
        <mesh position={[-1.88, 7.7, 0.9]} castShadow>
          <boxGeometry args={[0.22, 14.8, 1.6]} />
          <meshStandardMaterial color="#c85630" roughness={0.55} />
        </mesh>
        <ConcreteCelosiaScreen
          position={[0, 8.9, 2.65]}
          cols={6}
          rows={20}
          blockSize={0.52}
          depth={0.28}
          material={briseSoleilMat}
        />
        <mesh position={[0, 8.9, 2.25]}>
          <planeGeometry args={[2.9, 10.0]} />
          <meshStandardMaterial
            color="#ffe0a8"
            emissive="#ffbe66"
            emissiveIntensity={LIGHTING_THEMES[timeOfDay].windowGlow * 0.95}
          />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 6. SHOWCASE CLASSROOM (AULA 204 — ESTADÍSTICA Y ACTUARÍA)         */}
      {/* ================================================================= */}
      <ShowcaseClassroom timeOfDay={timeOfDay} cutaway={cutaway} />
    </group>
  );
}
