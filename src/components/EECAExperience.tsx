"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useReducer, useRef, useState } from "react";
import { initialScene, sceneState } from "@/lib/rendering";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";
import { EditorialHUD } from "./hud/EditorialHUD";
import { HolidayFilm } from "./hud/HolidayFilm";

const EECACanvas = dynamic(
  () => import("./scene/EECACanvas").then((mod) => mod.EECACanvas),
  { ssr: false }
);

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function EECAExperience() {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("morning");
  const [activePreset, setActivePreset] = useState<CameraPresetId>("aerial");
  const [transitionTrigger, setTransitionTrigger] = useState(0);
  const [autoTour, setAutoTour] = useState(false);
  const [cutaway, setCutaway] = useState(false);
  const [recordingMode, setRecordingMode] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const ownsFullscreen = useRef(false);
  const [{ status, retries }, dispatch] = useReducer(sceneState, initialScene);
  const onReady = useCallback(() => dispatch("ready"), []);
  const onLost = useCallback(() => dispatch("lost"), []);
  const [outside, setOutside] = useState<CameraPresetId>("aerial");

  useEffect(() => {
    if (status !== "recovering") return;
    const timer = window.setTimeout(() => dispatch("retry"), 1000);
    return () => window.clearTimeout(timer);
  }, [status]);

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
        filmOpen || e.ctrlKey || e.metaKey || e.altKey || e.repeat ||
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
  }, [filmOpen, handlePresetSelect, toggleCutaway, toggleTour, toggleRecording, exitRecording]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#090b10]"
      aria-busy={status === "loading" || status === "recovering"}>
      {(status === "loading" || status === "ready") && (
        <SceneBoundary onError={() => dispatch("failed")}>
          <EECACanvas
            timeOfDay={timeOfDay}
            activePreset={activePreset}
            transitionTrigger={transitionTrigger}
            autoTour={autoTour}
            cutaway={cutaway}
            paused={filmOpen}
            reduced={retries > 0}
            onUserInteract={handleUserInteract}
            onReady={onReady}
            onLost={onLost}
          />
        </SceneBoundary>
      )}
      <div className={`scene-loading ${status === "ready" ? "is-ready" : ""}`} role="status">
        {status === "failed" || status === "exhausted" ? (
          <div className="grid justify-items-center gap-4 px-5 text-center text-sm">
            <p>{status === "failed"
              ? "No se pudo cargar la escena 3D. Comprueba tu conexión y la disponibilidad de WebGL 2."
              : "Se perdió la conexión con el sistema gráfico."}</p>
            <button type="button" className="hud-button pointer-events-auto rounded-full bg-white/15"
              onClick={() => status === "failed" ? window.location.reload() : dispatch("retry")}>
              {status === "failed" ? "Recargar la página" : "Reintentar"}
            </button>
          </div>
        ) : status !== "ready" && (
          <span>{status === "recovering" || retries ? "Restableciendo la vista 3D…" : "Cargando EECA · UCV"}</span>
        )}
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
        onOpenFilm={() => setFilmOpen(true)}
      />
      {filmOpen && <HolidayFilm onClose={() => setFilmOpen(false)} />}
    </main>
  );
}
