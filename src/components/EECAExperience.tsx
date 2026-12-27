"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";
import { EditorialHUD } from "./hud/EditorialHUD";

const EECACanvas = dynamic(
  () => import("./scene/EECACanvas").then((mod) => mod.EECACanvas),
  { ssr: false }
);

export function EECAExperience() {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("morning");
  const [activePreset, setActivePreset] = useState<CameraPresetId>("aerial");
  const [transitionTrigger, setTransitionTrigger] = useState(0);
  const [autoTour, setAutoTour] = useState(false);
  const [cutaway, setCutaway] = useState(false);
  const [recordingMode, setRecordingMode] = useState(false);
  const ownsFullscreen = useRef(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const [outside, setOutside] = useState<CameraPresetId>("aerial");

  const handlePresetSelect = useCallback((id: CameraPresetId, source: "preset" | "cutaway" = "preset") => {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    setAutoTour(false);
    setActivePreset(id);
    setTransitionTrigger((n) => n + 1);
    setCutaway(Boolean(preset?.activatesCutaway));
    if (!preset?.activatesCutaway) setOutside(id);
    if (source === "preset" && preset?.suggestedTimeOfDay) {
      setTimeOfDay(preset.suggestedTimeOfDay);
    }
  }, []);

  const handleUserInteract = useCallback(() => {
    setAutoTour(false);
  }, []);

  const toggleCutaway = useCallback(() => {
    handlePresetSelect(cutaway ? outside : "classroom", "cutaway");
  }, [cutaway, outside, handlePresetSelect]);

  const toggleTour = useCallback(() => {
    setAutoTour((prev) => !prev);
    if (cutaway) {
      setCutaway(false);
      setActivePreset(outside);
    }
  }, [cutaway, outside]);

  const exitRecording = useCallback(() => {
    setRecordingMode(false);
    if (ownsFullscreen.current && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    ownsFullscreen.current = false;
  }, []);

  const toggleRecording = useCallback(() => {
    if (recordingMode) return exitRecording();
    setRecordingMode(true);
    // Algunos navegadores móviles y previews en iframe sólo permiten ocultar el HUD.
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      ownsFullscreen.current = true;
      void document.documentElement.requestFullscreen().catch(() => {
        ownsFullscreen.current = false;
      });
    }
  }, [exitRecording, recordingMode]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && ownsFullscreen.current) exitRecording();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.ctrlKey || e.metaKey || e.altKey || e.repeat ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        const preset = CAMERA_PRESETS[idx];
        if (preset) handlePresetSelect(preset.id);
      } else if (e.key === "Escape") {
        exitRecording();
      } else if (e.key.toLowerCase() === "h") {
        toggleRecording();
      } else if (e.key.toLowerCase() === "t") {
        toggleTour();
      } else if (e.key.toLowerCase() === "c") {
        toggleCutaway();
      } else if (e.key.toLowerCase() === "m") {
        setTimeOfDay("morning");
      } else if (e.key.toLowerCase() === "a") {
        setTimeOfDay("sunset");
      } else if (e.key.toLowerCase() === "n") {
        setTimeOfDay("night");
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [handlePresetSelect, toggleCutaway, toggleTour, toggleRecording, exitRecording]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#090b10]" aria-busy={!ready}>
      <EECACanvas
        timeOfDay={timeOfDay}
        activePreset={activePreset}
        transitionTrigger={transitionTrigger}
        autoTour={autoTour}
        cutaway={cutaway}
        onUserInteract={handleUserInteract}
        onReady={onReady}
      />
      <div className={`scene-loading ${ready ? "is-ready" : ""}`} role="status">
        {!ready && <span>Cargando EECA · UCV</span>}
      </div>
      <EditorialHUD
        timeOfDay={timeOfDay}
        onTimeOfDayChange={setTimeOfDay}
        activePreset={activePreset}
        onPresetSelect={handlePresetSelect}
        autoTour={autoTour}
        onToggleAutoTour={toggleTour}
        cutaway={cutaway}
        onToggleCutaway={toggleCutaway}
        recordingMode={recordingMode}
        onToggleRecordingMode={toggleRecording}
      />
    </main>
  );
}
