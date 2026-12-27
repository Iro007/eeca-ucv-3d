"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Download, TreePine, X } from "lucide-react";

const film = "/navidad/eeca-ucv.mp4";

export function HolidayFilm({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const video = player.current;
    if (!dialog.current?.open) dialog.current?.showModal();
    // Si el navegador bloquea el sonido, quedan disponibles los controles nativos.
    void video?.play().catch(() => {});
    return () => video?.pause();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="film-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto max-h-[96dvh] w-[min(96vw,80rem,calc((100dvh-5rem)*16/9))] max-w-none overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-0 text-white shadow-2xl backdrop:bg-black/85"
    >
      <div className="flex items-center justify-between gap-2 py-2 pr-2 pl-4">
        <h2 id="film-title" className="flex items-center gap-2 text-sm font-medium">
          <TreePine size={17} className="text-amber-200" />
          Navidad en la EECA
        </h2>
        <div className="flex items-center gap-1">
          <a href={film} download="Navidad-EECA-UCV.mp4" aria-label="Descargar video MP4"
            className="hud-button rounded-full text-amber-100">
            <Download size={16} />
            <span className="hidden sm:inline">Descargar</span>
          </a>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar video"
            className="hud-button rounded-full">
            <X size={18} />
          </button>
        </div>
      </div>
      {failed ? (
        <p role="alert" className="p-6 text-center text-sm">
          No se pudo reproducir el video. Prueba a descargarlo para verlo en tu dispositivo.
        </p>
      ) : (
        <video
          ref={player}
          controls
          playsInline
          preload="metadata"
          width={1920}
          height={1080}
          src={film}
          poster="/navidad/portada.webp"
          aria-label="Navidad en la EECA: las luces de la celosía forman un árbol al ritmo de las campanas."
          className="block aspect-video w-full bg-black"
          onError={() => setFailed(true)}
        >
          <track kind="captions" src="/navidad/musica.vtt" srcLang="es" label="Español" />
          Tu navegador no admite video. Usa el enlace de descarga.
        </video>
      )}
    </dialog>
  );
}
