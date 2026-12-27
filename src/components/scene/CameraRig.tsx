import { useLayoutEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as Controls } from "three-stdlib";
import * as THREE from "three";
import { CAMERA_PRESETS, type CameraPresetId } from "@/lib/sceneConfig";
import { cameraPose, constrainOrbit, crossesResidence, flyTo, orbitAngle, orbitPosition, roundsEnd } from "@/lib/camera";
import { CLASSROOM } from "@/lib/residencia";

const room = new THREE.Vector3(CLASSROOM.x, CLASSROOM.y + 1.5, CLASSROOM.z);

interface CameraRigProps {
  activePreset: CameraPresetId;
  transitionTrigger: number;
  autoTour: boolean;
  cutaway: boolean;
  openingRef: RefObject<boolean>;
  onUserInteract: () => void;
}

export function CameraRig({
  activePreset, transitionTrigger, autoTour, cutaway, openingRef, onUserInteract,
}: CameraRigProps) {
  const get = useThree((state) => state.get);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const orbit = useRef<Controls>(null);
  const flight = useRef<{
    from: ReturnType<typeof cameraPose>;
    to: ReturnType<typeof cameraPose>;
    around: boolean;
    duration: number;
    elapsed: number;
  } | null>(null);
  const angle = useRef(0);
  const manual = useRef(false);
  const previous = useRef<{ trigger: number; touring: boolean } | null>(null);

  useLayoutEffect(() => {
    const camera = get().camera as THREE.PerspectiveCamera;
    const controls = orbit.current;
    if (!controls) return;
    const last = previous.current;
    previous.current = { trigger: transitionTrigger, touring: autoTour };
    if (last?.touring && !autoTour && last.trigger === transitionTrigger) {
      flight.current = null;
      manual.current = true;
      return;
    }
    if (last && last.trigger === transitionTrigger && last.touring === autoTour) {
      if (manual.current || autoTour) return;
    }
    manual.current = false;
    const preset = CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
    const to = cameraPose(preset, aspect);
    if (autoTour) {
      angle.current = orbitAngle(camera.position);
      orbitPosition(to.position, angle.current);
      to.target.set(0, 5.5, 0);
      to.fov = aspect < 1 ? 59 : 45;
    }
    if (!last) {
      controls.target.copy(to.target);
      camera.position.copy(to.position);
      camera.fov = to.fov;
      camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    const from = { position: camera.position.clone(), target: controls.target.clone(), fov: camera.fov };
    // Flush residual drag inertia before animating the next shot.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    const around = roundsEnd(from.position, to.position);
    const direct = THREE.MathUtils.clamp(from.position.distanceTo(to.position) * 0.067, 1.95, 3.2);
    const duration = around ? 4.2 : crossesResidence(from.position, to.position) ? 3.65 : direct;
    flight.current = { from, to, around, duration, elapsed: -1 };
    get().invalidate();
  }, [activePreset, autoTour, get, aspect, transitionTrigger]);

  useFrame((state, dt) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const controls = orbit.current;
    if (!controls) return;
    const move = flight.current;
    if (move) {
      // The first delta after an idle demand frame includes the idle time.
      move.elapsed = move.elapsed < 0 ? 0 : move.elapsed + dt;
      const t = Math.min(1, move.elapsed / move.duration);
      const step = THREE.MathUtils.smootherstep(t, 0, 1);
      flyTo(camera.position, move.from.position, move.to.position, t);
      controls.target.lerpVectors(move.from.target, move.to.target, step);
      camera.fov = THREE.MathUtils.lerp(move.from.fov, move.to.fov, step);
      if (move.around) {
        const arc = Math.sin(Math.PI * t) ** 2;
        camera.fov = THREE.MathUtils.lerp(camera.fov, aspect < 1 ? 71 : 53, arc);
      }
      camera.updateProjectionMatrix();
      if (t === 1) flight.current = null;
      else state.invalidate();
    } else if (autoTour) {
      angle.current += dt * 0.078;
      orbitPosition(camera.position, angle.current);
    }
  }, -2);

  useFrame(({ camera }) => {
    const controls = orbit.current;
    if (!controls) return;
    constrainOrbit(camera.position, controls.target);
    camera.lookAt(controls.target);
    if (openingRef.current === cutaway) return;
    // Open on approach from the south; restore the railing only once clear.
    const nearRoom = camera.position.z > room.z && camera.position.distanceTo(room) < 24;
    if (!flight.current || nearRoom === cutaway) openingRef.current = cutaway;
  }, -0.5);
  return (
    <OrbitControls
      ref={orbit}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.49}
      zoomSpeed={0.76}
      panSpeed={0.67}
      minDistance={1.4}
      maxDistance={126}
      minPolarAngle={0.025}
      maxPolarAngle={Math.PI * 0.73}
      onStart={() => {
        flight.current = null;
        manual.current = true;
        if (autoTour) onUserInteract();
      }}
    />
  );
}
