"use client";

import { Suspense, useLayoutEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";
import { EECABuilding } from "./EECABuilding";
import { Resources } from "./resources";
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
  onReady: () => void;
}

function StaticShadows({ onReady }: Pick<EECACanvasProps, "onReady">) {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    const { gl } = get();
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [get]);
  useLayoutEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onReady); });
    return () => cancelAnimationFrame(frame);
  }, [onReady]);
  return null;
}

export function EECACanvas({
  timeOfDay,
  activePreset,
  transitionTrigger,
  autoTour,
  cutaway,
  onUserInteract,
  onReady,
}: EECACanvasProps) {
  const initialPreset = CAMERA_PRESETS[0];
  const openingRef = useRef(cutaway);

  return (
    <div className="fixed inset-0 h-full w-full bg-[#090b10]">
      <Canvas
        shadows="percentage"
        frameloop={autoTour || cutaway ? "always" : "demand"}
        dpr={[1, 1.5]}
        camera={{
          position: initialPreset.position,
          fov: initialPreset.fov,
          near: 0.09,
          far: 320,
        }}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <Suspense fallback={null}>
          <Resources timeOfDay={timeOfDay}>
            <LightingAndAtmosphere timeOfDay={timeOfDay} />
            <EECABuilding openingRef={openingRef} />
            <CampusEnvironment />
            <CameraRig
              activePreset={activePreset}
              transitionTrigger={transitionTrigger}
              autoTour={autoTour}
              cutaway={cutaway}
              openingRef={openingRef}
              onUserInteract={onUserInteract}
            />
            <StaticShadows onReady={onReady} />
          </Resources>
        </Suspense>
      </Canvas>
    </div>
  );
}
