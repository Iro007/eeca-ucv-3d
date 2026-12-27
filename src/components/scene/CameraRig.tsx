"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { CAMERA_PRESETS, CameraPresetId } from "@/lib/sceneConfig";

interface CameraRigProps {
  activePreset: CameraPresetId;
  transitionTrigger: number;
  autoTour: boolean;
  onUserInteract?: () => void;
}

export function CameraRig({
  activePreset,
  transitionTrigger,
  autoTour,
  onUserInteract,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const isTransitioningRef = useRef(false);
  const targetPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS[0].position));
  const targetLookAtRef = useRef(new THREE.Vector3(...CAMERA_PRESETS[0].target));
  const targetFovRef = useRef(CAMERA_PRESETS[0].fov);

  useEffect(() => {
    const preset =
      CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
    targetPosRef.current.set(...preset.position);
    targetLookAtRef.current.set(...preset.target);
    targetFovRef.current = preset.fov;
    isTransitioningRef.current = true;
  }, [activePreset, transitionTrigger]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const cam = state.camera;

    if (isTransitioningRef.current) {
      const step = 1 - Math.exp(-delta * 3.4);
      cam.position.lerp(targetPosRef.current, step);
      controls.target.lerp(targetLookAtRef.current, step);

      if (cam instanceof THREE.PerspectiveCamera) {
        const nextFov = THREE.MathUtils.lerp(cam.fov, targetFovRef.current, step);
        if (Math.abs(nextFov - cam.fov) > 0.02) {
          cam.fov = nextFov;
          cam.updateProjectionMatrix();
        }
      }

      if (
        cam.position.distanceTo(targetPosRef.current) < 0.06 &&
        controls.target.distanceTo(targetLookAtRef.current) < 0.06
      ) {
        isTransitioningRef.current = false;
      }
    }

    controls.autoRotate = autoTour && !isTransitioningRef.current;

    // Clamp target above ground so panning never clips below plaza
    if (controls.target.y < 0.8) {
      controls.target.y = 0.8;
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.68}
      zoomSpeed={0.85}
      panSpeed={0.75}
      minDistance={5.5}
      maxDistance={88}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI / 2 - 0.045}
      autoRotateSpeed={0.55}
      onStart={() => {
        isTransitioningRef.current = false;
        if (autoTour && onUserInteract) {
          onUserInteract();
        }
      }}
    />
  );
}
