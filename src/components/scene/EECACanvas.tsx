"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";
import { EECABuilding } from "./EECABuilding";
import { PasilloVillanueva } from "./PasilloVillanueva";
import { CampusEnvironment } from "./CampusEnvironment";
import { LightingAndAtmosphere } from "./LightingAndAtmosphere";
import { CameraRig } from "./CameraRig";

interface EECACanvasProps {
  timeOfDay: TimeOfDay;
  activePreset: CameraPresetId;
  transitionTrigger: number;
  autoTour: boolean;
  cutaway: boolean;
  onUserInteract: () => void;
}

export function EECACanvas({
  timeOfDay,
  activePreset,
  transitionTrigger,
  autoTour,
  cutaway,
  onUserInteract,
}: EECACanvasProps) {
  const initialPreset = CAMERA_PRESETS[0];

  return (
    <div className="fixed inset-0 h-full w-full bg-[#090b10]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: initialPreset.position,
          fov: initialPreset.fov,
          near: 0.25,
          far: 450,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <Suspense fallback={null}>
          <LightingAndAtmosphere timeOfDay={timeOfDay} />
          <EECABuilding timeOfDay={timeOfDay} cutaway={cutaway} />
          <PasilloVillanueva timeOfDay={timeOfDay} />
          <CampusEnvironment timeOfDay={timeOfDay} />
          <CameraRig
            activePreset={activePreset}
            transitionTrigger={transitionTrigger}
            autoTour={autoTour}
            onUserInteract={onUserInteract}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
