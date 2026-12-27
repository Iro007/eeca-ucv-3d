import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CLASSROOM } from "@/lib/residencia";
import { generateGaussianPoints } from "@/lib/sceneConfig";
import { BOARD } from "@/lib/textures";
import { Batch, floorRotation, plane, useDaylight, useMaps, type Part } from "./resources";

const boardWidth = 6.8, boardHeight = 2.27;
const chartWidth = 6.4 * BOARD.sigma * boardWidth / BOARD.width;
const chartHeight = BOARD.peak * boardHeight / BOARD.height;
const chartX = (BOARD.origin[0] / BOARD.width - 0.5) * boardWidth;
const chartY = 1.71 + (0.5 - BOARD.origin[1] / BOARD.height) * boardHeight;

function furniture() {
  const items: Part[] = [], shadows: Part[] = [];
  function shade(x: number, z: number, width: number, depth: number) {
    shadows.push({ p: [x, 0.039, z], size: [width, depth, 1], color: "#201911", rotation: floorRotation });
  }
  const frame = "#374247", oak = "#b88b55", chair = "#8f5c36";
  for (const z of [-0.28, 0.92, 2.12]) {
    for (const x of [-3.2, -1.45, 1.45, 3.2]) {
      shade(x, z + 0.2, 2.58, 1.87);
      items.push(
        { p: [x, 0.78, z], size: [1.46, 0.046, 0.58], color: oak },
        { p: [x, 0.66, z - 0.21], size: [1.34, 0.2, 0.03], color: chair },
      );
      for (const hand of [-1, 1]) {
        const cx = x + hand * 0.35;
        shade(cx, z + 0.49, 0.9, 0.8);
        items.push(
          { p: [cx, 0.47, z + 0.49], size: [0.43, 0.04, 0.41], color: chair },
          { p: [cx, 0.82, z + 0.69], size: [0.44, 0.23, 0.033], color: chair, tilt: 0.09 },
        );
        for (const foot of [-1, 1]) {
          items.push(
            { p: [x + hand * 0.65, 0.4, z + foot * 0.2], size: [0.034, 0.75, 0.034], color: frame },
            { p: [cx + foot * 0.17, 0.24, z + 0.34], size: [0.024, 0.45, 0.024], color: frame },
            { p: [cx + foot * 0.17, 0.43, z + 0.66], size: [0.024, 0.83, 0.024], color: frame },
          );
        }
      }
    }
  }
  items.push(
    { p: [-3.15, 0.75, -1.78], size: [2.09, 0.06, 0.72], color: oak },
    { p: [-3.15, 0.39, -1.78], size: [1.91, 0.69, 0.46], color: chair },
    { p: [0, 0.53, -2.78], size: [6.92, 0.043, 0.13], color: frame },
  );
  shade(-3.15, -1.78, 3.2, 1.72);
  return { items, shadows };
}

function projection() {
  const points = generateGaussianPoints(96, chartWidth, chartHeight);
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const fill = (sigma: number) => {
    const radius = sigma * 15;
    const shape = new THREE.Shape();
    shape.moveTo(points[48 - radius][0], 0);
    for (const [x, y] of points.slice(48 - radius, 49 + radius)) shape.lineTo(x, y);
    shape.lineTo(points[48 + radius][0], 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  };
  return [new THREE.TubeGeometry(curve, 100, 0.011, 8, false), fill(1), fill(2)];
}

// Corte didáctico: el mobiliario y la proyección no forman parte del levantamiento.
export function Classroom({ ref }: { ref: RefObject<THREE.Group | null> }) {
  const { board, loseta, disk } = useMaps();
  const weights = useDaylight();
  const desks = useMemo(() => furniture(), []);
  const geometries = useMemo(() => projection(), []);
  const samples = useMemo(() => generateGaussianPoints(28, chartWidth, chartHeight), []);
  const particleRef = useRef<THREE.InstancedMesh>(null);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const fill = useRef<THREE.PointLight>(null);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    if (fill.current) fill.current.intensity = 10 + 8 * weights.z;
    const particles = particleRef.current;
    if (!particles) return;
    const t = clock.elapsedTime;
    samples.forEach(([x, y], i) => {
      const phase = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 3.45);
      matrix.makeTranslation(x, y * (0.2 + phase * 0.76), 0.05 + 0.035 * Math.sin(t + i));
      particles.setMatrixAt(i, matrix);
    });
    particles.instanceMatrix.needsUpdate = true;
  });
  return (
    <group ref={ref} name="Corte didáctico" visible={false} position={[CLASSROOM.x, CLASSROOM.y, CLASSROOM.z]}>
      <mesh position-y={0.018} receiveShadow>
        <boxGeometry args={[11, 0.035, 6.2]} />
        <meshLambertMaterial map={loseta} />
      </mesh>
      <mesh position={[0, 1.51, -3.01]} receiveShadow>
        <boxGeometry args={[11, 3.04, 0.16]} />
        <meshLambertMaterial color="#e5e3da" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 5.42, 1.52, 0]} receiveShadow>
            <boxGeometry args={[0.16, 3.04, 6.2]} />
            <meshLambertMaterial color="#e5e3da" />
          </mesh>
          <mesh position={[side * 2.36, 2.965, 0]}>
            <boxGeometry args={[2.35, 0.063, 0.23]} />
            <meshBasicMaterial color={[2.4, 2.23, 1.96]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.71, -2.887]}>
        <boxGeometry args={[6.95, 2.37, 0.08]} />
        <meshLambertMaterial color="#424c51" />
      </mesh>
      <mesh position={[0, 1.71, -2.844]}>
        <planeGeometry args={[boardWidth, boardHeight]} />
        <meshBasicMaterial map={board} />
      </mesh>
      <Batch items={desks.items}><meshLambertMaterial /></Batch>
      <Batch items={desks.shadows} geometry={plane} shadows={false} receive={false}>
        <meshBasicMaterial map={disk} transparent opacity={0.68} depthWrite={false} />
      </Batch>
      <group position={[chartX, chartY, -2.816]}>
        <mesh geometry={geometries[0]}>
          <meshBasicMaterial color={[0.28, 1.1, 1.9]} />
        </mesh>
        <mesh geometry={geometries[1]} position-z={0.001}>
          <meshBasicMaterial color="#57c5f8" transparent opacity={0.36} depthWrite={false} />
        </mesh>
        <mesh geometry={geometries[2]}>
          <meshBasicMaterial color="#f5c263" transparent opacity={0.23} depthWrite={false} />
        </mesh>
        <instancedMesh ref={particleRef} args={[undefined, undefined, samples.length]}>
          <sphereGeometry args={[0.014, 8, 6]} />
          <meshBasicMaterial color={[1.95, 1.18, 0.35]} />
        </instancedMesh>
      </group>
      <pointLight ref={fill} position={[0, 2.15, -0.43]} color="#fff3da" distance={6} />
    </group>
  );
}
