"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  LIGHTING_THEMES,
  TimeOfDay,
  generateAvilaRidgePoints,
} from "@/lib/sceneConfig";
import { createPlazaTexture } from "@/lib/textures";

interface CampusEnvironmentProps {
  timeOfDay: TimeOfDay;
}

/**
 * Caracas Chaguaramo / Palma Real (Roystonea oleracea):
 * iconic tall smooth grey trunk, emerald crownshaft, and gently swaying arched fronds.
 */
function RoyalPalm({
  position,
  height = 11.5,
  phase = 0,
}: {
  position: [number, number, number];
  height?: number;
  phase?: number;
}) {
  const crownRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (crownRef.current) {
      const t = state.clock.elapsedTime;
      crownRef.current.rotation.z = Math.sin(t * 0.75 + phase) * 0.035;
      crownRef.current.rotation.x = Math.cos(t * 0.6 + phase) * 0.025;
    }
  });

  const frondAngles = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

  // Graceful curved botanical frond geometry (shared per palm)
  const frondGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.42, 1.1, 0.26, 2.55);
    shape.quadraticCurveTo(0.1, 3.35, 0, 3.85);
    shape.quadraticCurveTo(-0.1, 3.35, -0.26, 2.55);
    shape.quadraticCurveTo(-0.42, 1.1, 0, 0);

    const geo = new THREE.ShapeGeometry(shape, 10);
    // Arch the frond organically downward along its length
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = y / 3.85;
      const archZ = y;
      const archY = Math.sin(t * Math.PI * 0.78) * 0.85 - t * t * 1.35;
      const vFold = -Math.abs(pos.getX(i)) * 0.22;
      pos.setXYZ(i, pos.getX(i), archY + vFold, archZ);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      frondGeo.dispose();
    };
  }, [frondGeo]);

  return (
    <group position={position}>
      {/* Smooth ringed grey chaguaramo trunk */}
      <mesh position={[0, height * 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.34, height * 0.88, 12]} />
        <meshStandardMaterial color="#8f8b83" roughness={0.9} />
      </mesh>
      {/* Characteristic emerald-green crownshaft */}
      <mesh position={[0, height * 0.92, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.23, height * 0.16, 10]} />
        <meshStandardMaterial color="#2f6e3f" roughness={0.72} />
      </mesh>
      {/* Swaying arched palm frond canopy */}
      <group ref={crownRef} position={[0, height, 0]}>
        {frondAngles.map((angle, idx) => {
          const tilt = idx % 2 === 0 ? -0.18 : 0.16;
          const sc = idx % 2 === 0 ? 1.05 : 0.88;
          return (
            <mesh
              key={idx}
              geometry={frondGeo}
              rotation={[tilt, angle, 0]}
              scale={sc}
              castShadow
            >
              <meshStandardMaterial
                color={idx % 3 === 0 ? "#276436" : idx % 3 === 1 ? "#357a41" : "#2e6d3b"}
                roughness={0.76}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Stylized Venezuelan Samán tree (Samanea saman) with broad layered umbrella canopy.
 */
function SamanTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Sculpted dark bark trunk */}
      <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.62, 4.6, 10]} />
        <meshStandardMaterial color="#594a3c" roughness={0.94} />
      </mesh>
      {/* Main forked limbs */}
      <mesh position={[-1.1, 4.3, 0.3]} rotation={[0.1, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.8, 8]} />
        <meshStandardMaterial color="#594a3c" roughness={0.94} />
      </mesh>
      <mesh position={[1.15, 4.2, -0.35]} rotation={[-0.15, 0, -0.52]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.7, 8]} />
        <meshStandardMaterial color="#594a3c" roughness={0.94} />
      </mesh>
      {/* Broad layered tropical umbrella canopy */}
      <mesh position={[0, 6.2, 0]} scale={[1.65, 0.62, 1.55]} castShadow receiveShadow>
        <dodecahedronGeometry args={[3.1, 1]} />
        <meshStandardMaterial color="#2d6339" roughness={0.85} />
      </mesh>
      <mesh position={[-2.2, 5.6, 0.9]} scale={[1.2, 0.55, 1.15]} castShadow>
        <dodecahedronGeometry args={[2.3, 1]} />
        <meshStandardMaterial color="#387543" roughness={0.84} />
      </mesh>
      <mesh position={[2.3, 5.5, -0.8]} scale={[1.25, 0.52, 1.2]} castShadow>
        <dodecahedronGeometry args={[2.4, 1]} />
        <meshStandardMaterial color="#255530" roughness={0.86} />
      </mesh>
    </group>
  );
}

/**
 * Mid-century modern UCV campus pole lamp that illuminates smoothly at sunset & night.
 */
function CampusLamp({
  position,
  lampIntensity,
}: {
  position: [number, number, number];
  lampIntensity: number;
}) {
  return (
    <group position={position}>
      {/* Concrete pedestal base */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 0.5, 12]} />
        <meshStandardMaterial color="#b5aea2" roughness={0.85} />
      </mesh>
      {/* Sleek dark anodized pole */}
      <mesh position={[0, 2.45, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 4.1, 12]} />
        <meshStandardMaterial color="#262c34" roughness={0.45} metalness={0.6} />
      </mesh>
      {/* Minimalist cap */}
      <mesh position={[0, 4.66, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 0.07, 16]} />
        <meshStandardMaterial color="#262c34" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* Warm opal globe */}
      <mesh position={[0, 4.46, 0]}>
        <sphereGeometry args={[0.21, 16, 16]} />
        <meshStandardMaterial
          color="#fff4dd"
          emissive="#ffca7a"
          emissiveIntensity={lampIntensity > 0.1 ? 2.4 : 0.08}
          toneMapped={false}
        />
      </mesh>
      {lampIntensity > 0.15 && (
        <pointLight
          position={[0, 4.1, 0]}
          color="#ffd188"
          intensity={lampIntensity * 3.8}
          distance={15}
          decay={2}
        />
      )}
    </group>
  );
}

/**
 * Iconic Cerro El Ávila (Waraira Repano) mountain range spanning the northern horizon.
 */
function CerroElAvila({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const matFrontRef = useRef<THREE.MeshStandardMaterial>(null);
  const matBackRef = useRef<THREE.MeshStandardMaterial>(null);

  const { frontGeo, backGeo } = useMemo(() => {
    const buildRidgeMesh = (
      spanX: number,
      maxHeight: number,
      depth: number,
      seedOffset: number
    ) => {
      const profile = generateAvilaRidgePoints(96, spanX, maxHeight);
      const shape = new THREE.Shape();
      shape.moveTo(profile[0][0], -6);
      for (const [x, y] of profile) {
        shape.lineTo(x, y + Math.sin(x * 0.05 + seedOffset) * 1.4);
      }
      shape.lineTo(profile[profile.length - 1][0], -6);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 5.5,
        bevelSize: 3.5,
        bevelSegments: 2,
      });
      geo.computeVertexNormals();
      return geo;
    };

    return {
      frontGeo: buildRidgeMesh(300, 56, 18, 0),
      backGeo: buildRidgeMesh(360, 68, 22, 1.7),
    };
  }, []);

  useEffect(() => {
    return () => {
      frontGeo.dispose();
      backGeo.dispose();
    };
  }, [frontGeo, backGeo]);

  const targetColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const step = Math.min(1, delta * 2.5);
    targetColor.set(LIGHTING_THEMES[timeOfDay].avilaTint);
    if (matFrontRef.current) {
      matFrontRef.current.color.lerp(targetColor, step);
    }
    if (matBackRef.current) {
      const darker = targetColor.clone().multiplyScalar(0.78);
      matBackRef.current.color.lerp(darker, step);
    }
  });

  return (
    <group name="cerro-el-avila">
      {/* Main northern ridge (Silla de Caracas / Pico Oriental / Pico Naiguatá) */}
      <mesh geometry={frontGeo} position={[8, -2, -112]} receiveShadow>
        <meshStandardMaterial
          ref={matFrontRef}
          color={LIGHTING_THEMES[timeOfDay].avilaTint}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>
      {/* Deeper misty background massif */}
      <mesh geometry={backGeo} position={[-12, -1, -142]}>
        <meshStandardMaterial
          ref={matBackRef}
          color={LIGHTING_THEMES[timeOfDay].avilaTint}
          roughness={0.97}
          metalness={0.0}
        />
      </mesh>
    </group>
  );
}

/**
 * Subtle soaring Caracas birds + delicate floating atmospheric light particles.
 */
function LivingAtmosphere({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const birdsRef = useRef<THREE.Group>(null);
  const motesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const motes = useMemo(() => {
    const arr: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const radius = 8 + ((i * 19) % 24);
      const y = 1.5 + ((i * 7) % 14);
      arr.push([Math.cos(angle) * radius, y, Math.sin(angle) * radius + 4, i]);
    }
    return arr;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, idx) => {
        const a = t * 0.14 + idx * 0.85;
        bird.position.set(
          Math.cos(a) * (28 + idx * 3.5),
          22 + Math.sin(a * 2 + idx) * 2.2 + idx * 0.9,
          -18 + Math.sin(a) * 18
        );
        bird.rotation.y = -a + Math.PI;
        const flap = Math.sin(t * 5.2 + idx * 1.4) * 0.28;
        if (bird.children[0]) bird.children[0].rotation.z = flap;
        if (bird.children[1]) bird.children[1].rotation.z = -flap;
      });
    }

    if (motesRef.current) {
      motes.forEach(([x, y, z, seed], idx) => {
        dummy.position.set(
          x + Math.sin(t * 0.35 + seed) * 0.8,
          y + Math.cos(t * 0.45 + seed) * 0.55,
          z + Math.sin(t * 0.28 + seed * 1.3) * 0.8
        );
        const s = 0.7 + Math.sin(t * 1.5 + seed) * 0.3;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        motesRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      motesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const moteColor =
    timeOfDay === "sunset"
      ? "#ffd39b"
      : timeOfDay === "night"
        ? "#9ecaff"
        : "#fff8e8";

  return (
    <group>
      {/* Soaring birds (subtle silhouettes high over the campus) */}
      <group ref={birdsRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <group key={`bird-${idx}`}>
            <mesh position={[-0.24, 0, 0]} rotation={[0, 0.2, 0]}>
              <boxGeometry args={[0.52, 0.03, 0.14]} />
              <meshStandardMaterial color="#1f252e" roughness={0.9} />
            </mesh>
            <mesh position={[0.24, 0, 0]} rotation={[0, -0.2, 0]}>
              <boxGeometry args={[0.52, 0.03, 0.14]} />
              <meshStandardMaterial color="#1f252e" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Subtle atmospheric dust motes / fireflies */}
      <instancedMesh ref={motesRef} args={[undefined, undefined, motes.length]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshStandardMaterial
          color={moteColor}
          emissive={moteColor}
          emissiveIntensity={timeOfDay === "night" ? 1.5 : 0.65}
          transparent
          opacity={timeOfDay === "morning" ? 0.35 : 0.6}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}

export function CampusEnvironment({ timeOfDay }: CampusEnvironmentProps) {
  const plazaTex = useMemo(() => createPlazaTexture(), []);

  useEffect(() => {
    return () => {
      plazaTex.dispose();
    };
  }, [plazaTex]);

  const lampIntensity = LIGHTING_THEMES[timeOfDay].lampIntensity;

  const palmPositions: Array<{ pos: [number, number, number]; h: number; phase: number }> = [
    { pos: [-23.5, 0, 6.2], h: 13.0, phase: 0.2 },
    { pos: [-26.0, 0, -4.5], h: 14.5, phase: 1.4 },
    { pos: [-19.5, 0, -15.5], h: 12.2, phase: 2.3 },
    { pos: [23.8, 0, 4.8], h: 13.8, phase: 0.8 },
    { pos: [26.8, 0, -6.0], h: 15.0, phase: 1.9 },
    { pos: [19.0, 0, -16.5], h: 12.6, phase: 3.1 },
    { pos: [21.5, 0, 18.5], h: 11.8, phase: 2.7 },
    { pos: [-16.5, 0, 21.5], h: 12.4, phase: 0.5 },
  ];

  const lampPositions: Array<[number, number, number]> = [
    [-14.5, 0, 17.2],
    [-2.5, 0, 14.5],
    [10.5, 0, 14.2],
    [22.5, 0, 16.5],
    [-22.0, 0, 1.5],
    [22.5, 0, 0.5],
  ];

  return (
    <group name="campus-environment">
      {/* Expansive campus lawn ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, -18]} receiveShadow>
        <planeGeometry args={[380, 380]} />
        <meshStandardMaterial color="#3c5e3a" roughness={0.96} />
      </mesh>

      {/* Main UCV Concrete Plaza around the EECA building */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 3.5]} receiveShadow>
        <planeGeometry args={[68, 44]} />
        <meshStandardMaterial map={plazaTex} color="#d9d3c7" roughness={0.86} />
      </mesh>

      {/* Secondary North-South Campus Caminería */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.0, 0.01, 36]} receiveShadow>
        <planeGeometry args={[8.5, 34]} />
        <meshStandardMaterial map={plazaTex} color="#cfc9bc" roughness={0.88} />
      </mesh>

      {/* Minimalist UCV concrete planters with tropical foliage along plaza front */}
      {[
        [-14.0, 0, 4.5, 7.2, 2.2],
        [14.5, 0, 4.2, 8.0, 2.2],
      ].map(([x, y, z, w, d], idx) => (
        <group key={`planter-${idx}`} position={[x, y, z]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.56, d]} />
            <meshStandardMaterial color="#c9c2b5" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.52, 0]} receiveShadow>
            <boxGeometry args={[w - 0.36, 0.14, d - 0.36]} />
            <meshStandardMaterial color="#2a4c2b" roughness={0.95} />
          </mesh>
          {/* Stylized tropical shrubs */}
          {[-w * 0.3, 0, w * 0.3].map((sx, sIdx) => (
            <mesh
              key={sIdx}
              position={[sx, 0.85, 0]}
              scale={[1.15, 0.72, 0.95]}
              castShadow
            >
              <dodecahedronGeometry args={[0.68, 1]} />
              <meshStandardMaterial
                color={sIdx === 1 ? "#367340" : "#285a32"}
                roughness={0.84}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Subtle architectural reflecting pool on the east plaza edge */}
      <group position={[15.5, 0.02, 16.0]}>
        <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
          <boxGeometry args={[9.4, 0.24, 4.6]} />
          <meshStandardMaterial color="#bfb8aa" roughness={0.82} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.21, 0]}>
          <planeGeometry args={[8.7, 3.9]} />
          <meshPhysicalMaterial
            color="#20495e"
            roughness={0.07}
            metalness={0.18}
            reflectivity={0.95}
          />
        </mesh>
      </group>

      {/* Low concrete UCV campus benches */}
      {[
        [-11.5, 0, 15.8],
        [4.5, 0, 14.5],
      ].map((pos, idx) => (
        <group key={`bench-${idx}`} position={pos as [number, number, number]}>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 0.12, 0.65]} />
            <meshStandardMaterial color="#ddd6c8" roughness={0.78} />
          </mesh>
          <mesh position={[-1.0, 0.21, 0]} castShadow>
            <boxGeometry args={[0.24, 0.42, 0.56]} />
            <meshStandardMaterial color="#b9b2a4" roughness={0.85} />
          </mesh>
          <mesh position={[1.0, 0.21, 0]} castShadow>
            <boxGeometry args={[0.24, 0.42, 0.56]} />
            <meshStandardMaterial color="#b9b2a4" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Caracas Royal Palms (Chaguaramos) */}
      {palmPositions.map((p, idx) => (
        <RoyalPalm key={`palm-${idx}`} position={p.pos} height={p.h} phase={p.phase} />
      ))}

      {/* Broad Stylized Samanes framing the campus */}
      <SamanTree position={[-33, 0, -14]} scale={1.25} />
      <SamanTree position={[34, 0, -12]} scale={1.32} />
      <SamanTree position={[-29, 0, 22]} scale={1.08} />
      <SamanTree position={[31, 0, 20]} scale={1.15} />
      <SamanTree position={[-6, 0, -28]} scale={1.4} />
      <SamanTree position={[14, 0, -30]} scale={1.2} />

      {/* Campus Luminarias */}
      {lampPositions.map((pos, idx) => (
        <CampusLamp key={`lamp-${idx}`} position={pos} lampIntensity={lampIntensity} />
      ))}

      {/* Cerro El Ávila (Waraira Repano) Northern Horizon Backdrop */}
      <CerroElAvila timeOfDay={timeOfDay} />

      {/* Soaring Caracas birds & subtle light particles */}
      <LivingAtmosphere timeOfDay={timeOfDay} />
    </group>
  );
}
