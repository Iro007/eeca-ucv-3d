"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";
import { EditorialHUD } from "./hud/EditorialHUD";

const EECACanvas = dynamic(
  () => import("./scene/EECACanvas").then((mod) => mod.EECACanvas),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#090b10] text-zinc-200">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
          <span className="font-mono text-xs tracking-[0.22em] uppercase text-zinc-300">
            Cargando Ciudad Universitaria · EECA UCV
          </span>
        </div>
      </div>
    ),
  }
);

export function EECAExperience() {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("morning");
  const [activePreset, setActivePreset] = useState<CameraPresetId>("aerial");
  const [transitionTrigger, setTransitionTrigger] = useState(0);
  const [autoTour, setAutoTour] = useState(false);
  const [cutaway, setCutaway] = useState(false);
  const [recordingMode, setRecordingMode] = useState(false);

  const handlePresetSelect = useCallback((id: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    setActivePreset(id);
    setTransitionTrigger((n) => n + 1);
    if (preset?.activatesCutaway) {
      setCutaway(true);
    } else if (id !== "classroom") {
      setCutaway(false);
    }
    if (preset?.suggestedTimeOfDay) {
      setTimeOfDay(preset.suggestedTimeOfDay);
    }
  }, []);

  const handleUserInteract = useCallback(() => {
    setAutoTour(false);
  }, []);

  // Keyboard shortcuts for smooth cinema recording
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        const preset = CAMERA_PRESETS[idx];
        if (preset) handlePresetSelect(preset.id);
      } else if (e.key === "Escape") {
        setRecordingMode(false);
      } else if (e.key.toLowerCase() === "h") {
        setRecordingMode((prev) => !prev);
      } else if (e.key.toLowerCase() === "t") {
        setAutoTour((prev) => !prev);
      } else if (e.key.toLowerCase() === "c") {
        setCutaway((prev) => !prev);
      } else if (e.key.toLowerCase() === "m") {
        setTimeOfDay("morning");
      } else if (e.key.toLowerCase() === "a") {
        setTimeOfDay("sunset");
      } else if (e.key.toLowerCase() === "n") {
        setTimeOfDay("night");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePresetSelect]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#090b10]">
      <EECACanvas
        timeOfDay={timeOfDay}
        activePreset={activePreset}
        transitionTrigger={transitionTrigger}
        autoTour={autoTour}
        cutaway={cutaway}
        onUserInteract={handleUserInteract}
      />
      <EditorialHUD
        timeOfDay={timeOfDay}
        onTimeOfDayChange={setTimeOfDay}
        activePreset={activePreset}
        onPresetSelect={handlePresetSelect}
        autoTour={autoTour}
        onToggleAutoTour={() => setAutoTour((prev) => !prev)}
        cutaway={cutaway}
        onToggleCutaway={() => setCutaway((prev) => !prev)}
        recordingMode={recordingMode}
        onToggleRecordingMode={() => setRecordingMode((prev) => !prev)}
      />
    </main>
  );
}
