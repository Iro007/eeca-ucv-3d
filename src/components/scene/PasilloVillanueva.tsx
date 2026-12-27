"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { LIGHTING_THEMES, TimeOfDay } from "@/lib/sceneConfig";
import { createConcreteTexture } from "@/lib/textures";

interface PasilloVillanuevaProps {
  timeOfDay: TimeOfDay;
}

/**
 * Iconic Carlos Raúl Villanueva Covered Walkway (Pasillo Cubierto) of the UCV:
 * sweeping curved concrete shell canopy, slender tapered pilotis, filtered light slats,
 * and warm soffit downlights.
 */
export function PasilloVillanueva({ timeOfDay }: PasilloVillanuevaProps) {
  const concreteTex = useMemo(() => createConcreteTexture("#ded7ca", 8, 2), []);

  const canopyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: "#efeae0",
        roughness: 0.78,
        metalness: 0.04,
      }),
    [concreteTex]
  );

  const pilotiMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: "#d4ccc0",
        roughness: 0.84,
      }),
    [concreteTex]
  );

  useEffect(() => {
    return () => {
      concreteTex.dispose();
      canopyMat.dispose();
      pilotiMat.dispose();
    };
  }, [concreteTex, canopyMat, pilotiMat]);

  // Smooth CatmullRom curve sweeping across the UCV plaza in front of the EECA building
  const { segments, columns, lamps } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-26, 0, 16.5),
      new THREE.Vector3(-15, 0, 12.2),
      new THREE.Vector3(-5, 0, 9.6),
      new THREE.Vector3(6, 0, 8.9),
      new THREE.Vector3(17, 0, 10.4),
      new THREE.Vector3(27, 0, 13.8),
    ]);

    const segCount = 34;
    const segList: Array<{
      pos: [number, number, number];
      rotY: number;
      len: number;
      isPergola: boolean;
    }> = [];

    for (let i = 0; i < segCount; i++) {
      const t0 = i / segCount;
      const t1 = (i + 1) / segCount;
      const p0 = curve.getPoint(t0);
      const p1 = curve.getPoint(t1);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const dir = p1.clone().sub(p0);
      const len = dir.length();
      const rotY = Math.atan2(dir.x, dir.z);

      // Alternating sculpted pergola light-slots in the central plaza stretch
      const isPergola = i >= 10 && i <= 23 && i % 3 === 1;
      segList.push({
        pos: [mid.x, 0, mid.z],
        rotY,
        len: len + 0.08,
        isPergola,
      });
    }

    // Slender tapered Villanueva pilotis placed rhythmically along alternating edges
    const colList: Array<[number, number, number]> = [];
    const lampList: Array<[number, number, number]> = [];
    const colCount = 13;
    for (let i = 0; i <= colCount; i++) {
      const t = i / colCount;
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);

      // Dual offset columns for structural elegance
      const offset = i % 2 === 0 ? 1.55 : -1.55;
      colList.push([p.x + normal.x * offset, 0, p.z + normal.z * offset]);
      if (i % 2 === 0) {
        lampList.push([p.x, 3.22, p.z]);
      }
    }

    return { segments: segList, columns: colList, lamps: lampList };
  }, []);

  const lampIntensity = LIGHTING_THEMES[timeOfDay].lampIntensity;

  return (
    <group name="pasillo-villanueva">
      {/* Curved walkway concrete deck + cantilevered canopy segments */}
      {segments.map((seg, idx) => (
        <group
          key={`seg-${idx}`}
          position={seg.pos}
          rotation={[0, seg.rotY, 0]}
        >
          {/* Elevated smooth concrete walkway deck */}
          <mesh position={[0, 0.06, 0]} material={pilotiMat} receiveShadow>
            <boxGeometry args={[4.2, 0.12, seg.len]} />
          </mesh>

          {/* Sculpted thin concrete canopy slab (folded/tapered profile) */}
          {seg.isPergola ? (
            <group position={[0, 3.42, 0]}>
              {/* Outer structural edge ribs */}
              <mesh position={[-1.85, 0, 0]} material={canopyMat} castShadow>
                <boxGeometry args={[0.55, 0.22, seg.len]} />
              </mesh>
              <mesh position={[1.85, 0, 0]} material={canopyMat} castShadow>
                <boxGeometry args={[0.55, 0.22, seg.len]} />
              </mesh>
              {/* Light-filtering concrete slats casting tropical stripes */}
              {[-0.45, 0, 0.45].map((sz) => (
                <mesh
                  key={sz}
                  position={[0, 0.02, sz]}
                  material={canopyMat}
                  castShadow
                >
                  <boxGeometry args={[3.2, 0.14, 0.14]} />
                </mesh>
              ))}
            </group>
          ) : (
            <group position={[0, 3.42, 0]}>
              <mesh material={canopyMat} castShadow receiveShadow>
                <boxGeometry args={[4.3, 0.2, seg.len]} />
              </mesh>
              {/* Crisp cantilevered edge fascia */}
              <mesh position={[-2.12, 0.06, 0]} material={canopyMat} castShadow>
                <boxGeometry args={[0.14, 0.28, seg.len]} />
              </mesh>
              <mesh position={[2.12, 0.06, 0]} material={canopyMat} castShadow>
                <boxGeometry args={[0.14, 0.28, seg.len]} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Connecting covered spur from Pasillo directly to EECA Entrance Marquee */}
      <group position={[-5.0, 0, 6.2]}>
        <mesh position={[0, 0.06, 0]} material={pilotiMat} receiveShadow>
          <boxGeometry args={[4.0, 0.12, 6.8]} />
        </mesh>
        <mesh position={[0, 3.42, 0]} material={canopyMat} castShadow receiveShadow>
          <boxGeometry args={[4.2, 0.2, 6.6]} />
        </mesh>
        {[-1.7, 1.7].map((cx) => (
          <mesh
            key={`spur-col-${cx}`}
            position={[cx, 1.74, 0.2]}
            material={pilotiMat}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.16, 0.22, 3.32, 16]} />
          </mesh>
        ))}
      </group>

      {/* Slender tapered Villanueva concrete pilotis */}
      {columns.map((pos, idx) => (
        <mesh
          key={`pcol-${idx}`}
          position={[pos[0], 1.74, pos[2]]}
          material={pilotiMat}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.15, 0.21, 3.32, 16]} />
        </mesh>
      ))}

      {/* Integrated warm soffit luminarias along the curved walkway */}
      {lamps.map((pos, idx) => (
        <group key={`plamp-${idx}`} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.22, 0.08, 16]} />
            <meshStandardMaterial
              color="#fff1d6"
              emissive="#ffca7a"
              emissiveIntensity={lampIntensity > 0.1 ? 2.2 : 0.08}
              toneMapped={false}
            />
          </mesh>
          {lampIntensity > 0.15 && idx % 2 === 0 && (
            <pointLight
              position={[0, -0.35, 0]}
              color="#ffd28a"
              intensity={lampIntensity * 2.4}
              distance={12}
              decay={2}
            />
          )}
        </group>
      ))}
    </group>
  );
}
