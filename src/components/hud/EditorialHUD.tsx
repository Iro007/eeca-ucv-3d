"use client";

import { useState } from "react";
import {
  Camera,
  Compass,
  Eye,
  EyeOff,
  Info,
  Layers,
  Moon,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import {
  CAMERA_PRESETS,
  CameraPresetId,
  TimeOfDay,
} from "@/lib/sceneConfig";

interface EditorialHUDProps {
  timeOfDay: TimeOfDay;
  onTimeOfDayChange: (next: TimeOfDay) => void;
  activePreset: CameraPresetId;
  onPresetSelect: (id: CameraPresetId) => void;
  autoTour: boolean;
  onToggleAutoTour: () => void;
  cutaway: boolean;
  onToggleCutaway: () => void;
  recordingMode: boolean;
  onToggleRecordingMode: () => void;
}

const TIME_OPTIONS: Array<{
  id: TimeOfDay;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "morning", label: "Mañana UCV", icon: Sun },
  { id: "sunset", label: "Atardecer", icon: Sunset },
  { id: "night", label: "Noche", icon: Moon },
];

export function EditorialHUD({
  timeOfDay,
  onTimeOfDayChange,
  activePreset,
  onPresetSelect,
  autoTour,
  onToggleAutoTour,
  cutaway,
  onToggleCutaway,
  recordingMode,
  onToggleRecordingMode,
}: EditorialHUDProps) {
  const [infoOpen, setInfoOpen] = useState(false);

  const currentPreset =
    CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];

  if (recordingMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-end p-5">
        <button
          type="button"
          onClick={onToggleRecordingMode}
          aria-label="Salir del modo grabación"
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/35 px-3.5 py-2 text-xs font-medium tracking-wide text-zinc-200/75 backdrop-blur-md transition-all duration-300 hover:border-white/25 hover:bg-zinc-950/75 hover:text-white"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Salir · Esc</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* ================================================================ */}
      {/* TOP BAR: EDITORIAL IDENTITY + LIGHTING & CINEMA CONTROLS         */}
      {/* ================================================================ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Top-left editorial identity badge */}
        <div className="pointer-events-auto relative">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-950/55 px-4 py-3 shadow-2xl backdrop-blur-md">
            {/* Subtle Síntesis de las Artes vertical color accent */}
            <div className="flex h-9 w-1 flex-col overflow-hidden rounded-full">
              <span className="flex-1 bg-[#0d4c92]" />
              <span className="flex-1 bg-[#c85630]" />
              <span className="flex-1 bg-[#d8a32e]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-[0.14em] text-white sm:text-base">
                  EECA · UCV
                </h1>
                <span className="hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300 sm:inline-block">
                  FACES
                </span>
              </div>
              <p className="text-[11px] text-zinc-300/85 sm:text-xs">
                Escuela de Estadística y Ciencias Actuariales
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-label="Información arquitectónica de la EECA"
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/25 hover:bg-white/15 hover:text-white"
            >
              {infoOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Info className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Minimalist architectural & academic info popover */}
          {infoOpen && (
            <div className="mt-2.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-zinc-950/80 p-4 text-xs leading-relaxed text-zinc-300 shadow-2xl backdrop-blur-xl">
              <p className="font-medium text-white">
                Ciudad Universitaria de Caracas · Patrimonio Mundial UNESCO
              </p>
              <p className="mt-1.5 text-zinc-300/90">
                Sede de la EECA (FACES, fundada en 1953) en el Edificio 3 de las
                antiguas Residencias Estudiantiles, diseñado por{" "}
                <span className="text-white">Carlos Raúl Villanueva</span>:
                bloque horizontal blanco de planta baja y tres pisos, con
                balcones corridos en voladizo que actúan como protectores
                solares, frente al Cerro El Ávila.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-400">
                <span className="rounded bg-white/5 px-1.5 py-0.5">
                  1–5 Cámaras
                </span>
                <span className="rounded bg-white/5 px-1.5 py-0.5">
                  C Corte Aula
                </span>
                <span className="rounded bg-white/5 px-1.5 py-0.5">
                  T Tour
                </span>
                <span className="rounded bg-white/5 px-1.5 py-0.5">
                  H Grabación
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Top-right lighting & cinema mode controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Time of day segmented control */}
          <div
            role="group"
            aria-label="Hora del día"
            className="flex items-center rounded-full border border-white/10 bg-zinc-950/55 p-1 shadow-xl backdrop-blur-md"
          >
            {TIME_OPTIONS.map(({ id, label, icon: Icon }) => {
              const active = timeOfDay === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTimeOfDayChange(id)}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Classroom cutaway toggle */}
          <button
            type="button"
            onClick={onToggleCutaway}
            aria-pressed={cutaway}
            title="Abrir / cerrar corte de Aula 204 (C)"
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-md transition-all ${
              cutaway
                ? "border-sky-400/50 bg-sky-500/20 text-sky-100"
                : "border-white/10 bg-zinc-950/55 text-zinc-200 hover:border-white/25 hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Corte Aula</span>
          </button>

          {/* Auto-orbit cinematic tour toggle */}
          <button
            type="button"
            onClick={onToggleAutoTour}
            aria-pressed={autoTour}
            title="Activar / pausar Tour Cinematográfico (T)"
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-md transition-all ${
              autoTour
                ? "border-amber-400/50 bg-amber-500/20 text-amber-100"
                : "border-white/10 bg-zinc-950/55 text-zinc-200 hover:border-white/25 hover:text-white"
            }`}
          >
            <Compass
              className={`h-3.5 w-3.5 ${autoTour ? "animate-spin" : ""}`}
              style={autoTour ? { animationDuration: "6s" } : undefined}
            />
            <span className="hidden sm:inline">Tour</span>
          </button>

          {/* Recording Mode (clean fullscreen for X / Reels) */}
          <button
            type="button"
            onClick={onToggleRecordingMode}
            title="Ocultar interfaz para grabar video (H)"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-950/70 px-3.5 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md transition-all hover:border-white/35 hover:bg-zinc-900/90"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Modo Grabación</span>
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* BOTTOM DOCK: 5 CINEMATIC CAMERA PRESETS                          */}
      {/* ================================================================ */}
      <div className="flex flex-col items-center gap-2.5">
        {/* Discreet caption for active preset */}
        <div className="rounded-full border border-white/10 bg-zinc-950/45 px-3.5 py-1 text-[11px] tracking-wide text-zinc-200/90 backdrop-blur-md">
          {currentPreset.subtitle}
        </div>

        {/* Camera preset pills */}
        <nav
          aria-label="Presets de cámara cinematográficos"
          className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/60 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          {CAMERA_PRESETS.map((preset) => {
            const active = preset.id === activePreset;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onPresetSelect(preset.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                  active
                    ? "bg-white text-zinc-950 shadow-md"
                    : "text-zinc-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-md font-mono text-[10px] ${
                    active
                      ? "bg-zinc-950/15 text-zinc-900"
                      : "bg-white/10 text-zinc-400"
                  }`}
                >
                  {preset.index}
                </span>
                <Camera className="hidden h-3 w-3 opacity-70 lg:inline" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
