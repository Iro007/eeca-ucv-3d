"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Compass, Eye, EyeOff, Info, Layers, Moon, Pause, Play, Sun, Sunset, X } from "lucide-react";
import { CAMERA_PRESETS, LIGHTING_THEMES, type CameraPresetId, type TimeOfDay } from "@/lib/sceneConfig";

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
  onOpenFilm: () => void;
}

const times = [
  { id: "morning", key: "M", icon: Sun },
  { id: "sunset", key: "A", icon: Sunset },
  { id: "night", key: "N", icon: Moon },
] as const;

const glass = "border border-white/15 bg-zinc-950/65 text-zinc-100 shadow-lg backdrop-blur-xl";
const mode = `hud-button rounded-full ${glass}`;

function Identity() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={panel} className="pointer-events-auto relative z-10">
      <header className={`flex items-center justify-between gap-3 rounded-2xl py-2 pr-2.5 pl-4 sm:py-2.5 ${glass}`}>
        <div>
          <h1 className="text-sm font-semibold tracking-[0.14em] sm:text-base">EECA · UCV</h1>
          <p className="text-[11px] text-zinc-200 sm:text-xs">Escuela de Estadística y Ciencias Actuariales</p>
        </div>
        <button
          ref={toggle}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={open ? "architecture" : undefined}
          aria-label="Información arquitectónica de la EECA"
          className="grid size-9 shrink-0 place-items-center rounded-full text-zinc-200 hover:bg-white/15 hover:text-white"
        >
          {open ? <X size={17} /> : <Info size={17} />}
        </button>
      </header>
      {open && (
        <aside id="architecture" className="absolute top-full mt-2 max-h-[calc(100dvh-7rem)] w-full overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950/90 p-4 text-xs leading-relaxed text-zinc-300 shadow-xl backdrop-blur-xl">
          <h2 className="text-sm font-medium text-white">Residencia Estudiantil III</h2>
          <p className="mt-1">Sector H · Ciudad Universitaria de Caracas</p>
          <p className="mt-3">
            La EECA, adscrita a FACES, comparte con la Escuela de Artes este edificio de Carlos Raúl Villanueva.
            Sus seis módulos tienen cuatro niveles. La celosía de concreto marca el acceso norte de la EECA;
            las galerías con malla y parasoles dan al sur.
          </p>
          <p className="mt-2">
            Reconstrucción aproximada. Las dimensiones de las fachadas y el entorno son estimaciones.
            El aula y su contenido son ilustrativos.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-white">
            <a className="inline-flex items-center gap-1 hover:underline" target="_blank" rel="noreferrer"
              href="https://saber.ucv.ve/bitstream/10872/11145/1/TEG_Luis-Reigadas.pdf#page=44">
              Estudio UCV, 2006 <ArrowUpRight size={13} />
            </a>
            <a className="inline-flex items-center gap-1 hover:underline" target="_blank" rel="noreferrer"
              href="https://www.integrateucv.com/">
              Fotos de Intégrate <ArrowUpRight size={13} />
            </a>
          </div>
          <p className="mt-4 border-t border-white/15 pt-3 text-[11px]">
            Arrastra para girar. Usa la rueda o dos dedos para acercarte.
          </p>
          <p className="mt-1 hidden text-[11px] sm:block">
            1–5 Cámaras · M/A/N Luz · C Aula · T Tour · H Grabación
          </p>
          <p className="mt-3 flex justify-between gap-2 text-[11px] text-zinc-400">
            <span>@IrIrosales</span>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:text-white">
              © OpenStreetMap contributors
            </a>
          </p>
        </aside>
      )}
    </div>
  );
}

export function EditorialHUD({
  timeOfDay, onTimeOfDayChange, activePreset, onPresetSelect, autoTour, onToggleAutoTour,
  cutaway, onToggleCutaway, recordingMode, onToggleRecordingMode, onOpenFilm,
}: EditorialHUDProps) {
  const current = CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
  if (recordingMode) {
    return (
      <button
        type="button"
        onClick={onToggleRecordingMode}
        aria-label="Salir del modo grabación"
        title="Volver a los controles (Esc)"
        className="fixed right-4 bottom-4 z-20 grid size-10 place-items-center rounded-full border border-white/15 bg-zinc-950/30 text-white/75 transition hover:bg-zinc-950/70 hover:text-white"
      >
        <Eye size={16} />
      </button>
    );
  }

  return (
    <div className="viewer-hud pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 xl:p-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <Identity />
        <div className="pointer-events-auto flex items-center justify-between gap-1.5 sm:gap-2">
          <div role="group" aria-label="Hora del día" className={`flex rounded-full p-1 ${glass}`}>
            {times.map(({ id, key, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={LIGHTING_THEMES[id].label}
                title={`${LIGHTING_THEMES[id].label} (${key})`}
                aria-keyshortcuts={key}
                aria-pressed={timeOfDay === id}
                onClick={() => onTimeOfDayChange(id)}
                className="hud-button rounded-full"
              >
                <Icon size={15} />
                <span className="hidden lg:inline">{id === "morning" ? "Mañana UCV" : LIGHTING_THEMES[id].shortLabel}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={onToggleCutaway} aria-pressed={cutaway} aria-keyshortcuts="C"
            aria-label="Corte Aula" title="Abrir o cerrar el corte del aula (C)" className={mode}>
            <Layers size={16} />
            <span className="hidden md:inline">Corte Aula</span>
          </button>
          <button type="button" onClick={onToggleAutoTour} aria-pressed={autoTour} aria-keyshortcuts="T"
            aria-label="Tour cinematográfico" title="Iniciar o pausar el tour (T)" className={mode}>
            {autoTour ? <Pause size={15} /> : <Compass size={16} />}
            <span className="hidden md:inline">{autoTour ? "Pausa" : "Tour"}</span>
          </button>
          <button type="button" onClick={onToggleRecordingMode} aria-keyshortcuts="H"
            aria-label="Modo Grabación" title="Ocultar controles para grabar (H)" className={mode}>
            <EyeOff size={16} />
            <span className="hidden md:inline">Modo Grabación</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <div className="flex max-w-full items-center gap-2">
          <p aria-live="polite" className={`rounded-full px-3.5 py-1.5 text-center text-[11px] tracking-wide ${glass}`}>
            {autoTour ? "Tour · Residencia Estudiantil III" : current.subtitle}
          </p>
          <button
            type="button"
            onClick={onOpenFilm}
            aria-haspopup="dialog"
            aria-label="Ver video de Navidad en la EECA"
            title="Ver Navidad en la EECA (0:20)"
            className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-amber-200/40 bg-[#511624]/95 px-3.5 py-2 text-xs font-medium text-amber-50 shadow-lg backdrop-blur-xl transition-colors hover:bg-[#762036]"
          >
            <Play size={12} className="fill-current text-amber-200" />
            Navidad
            <span className="hidden font-mono text-[10px] text-amber-100/80 sm:inline">0:20</span>
          </button>
        </div>
        <nav aria-label="Presets de cámara cinematográficos"
          className={`pointer-events-auto flex w-full items-center justify-between gap-0.5 rounded-2xl p-1 sm:w-auto sm:gap-1 sm:p-1.5 ${glass}`}>
          {CAMERA_PRESETS.map(({ id, index, label, shortLabel }) => (
            <button
              key={id}
              type="button"
              onClick={() => onPresetSelect(id)}
              aria-pressed={id === activePreset && !autoTour}
              aria-keyshortcuts={String(index)}
              aria-label={label}
              title={`${index} · ${label}`}
              className="hud-button rounded-xl"
            >
              <span className="hidden font-mono text-[10px] opacity-65 sm:inline">0{index}</span>
              <span className="hidden lg:inline">{label}</span>
              <span className="lg:hidden">{shortLabel}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
