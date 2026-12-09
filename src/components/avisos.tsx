"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CircleCheck, Info, TrendingDown, X } from "lucide-react";
import type { Aviso } from "@/lib/avisos";

const ICONO = { peligro: TrendingDown, atencion: AlertTriangle, info: Info };
const COLOR = { peligro: "text-[#ff9a92]", atencion: "text-[#f5d37a]", info: "text-[#a9d2f7]" };

export function Avisos({ avisos, periodo }: { avisos: Aviso[]; periodo: string }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("mousedown", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, [abierto]);

  const hayPeligro = avisos.some((a) => a.tipo === "peligro");

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-label={`Avisos (${avisos.length})`}
        aria-expanded={abierto}
        className="relative flex h-12 w-12 items-center justify-center rounded-full bg-pill transition hover:bg-[#e6e9ee]"
      >
        <Bell size={20} strokeWidth={1.8} />
        {avisos.length > 0 && (
          <span className={`absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-extrabold text-white ring-2 ring-white ${hayPeligro ? "bg-pierde" : "bg-[#e0a43a]"}`}>
            {avisos.length}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed inset-x-4 top-24 z-40 md:absolute md:inset-x-auto md:right-0 md:top-auto md:mt-3 md:w-[360px] overflow-hidden rounded-[24px] bg-[#222] p-6 text-white shadow-[0_25px_60px_rgba(0,0,0,0.35)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-white/50">Avisos</p>
              <p className="mt-1 text-lg font-extrabold leading-tight">{periodo}</p>
            </div>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
              <X size={18} />
            </button>
          </div>

          {avisos.length === 0 ? (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-white/[0.06] p-4">
              <CircleCheck size={20} className="mt-0.5 shrink-0 text-[#8fe0ad]" />
              <div>
                <p className="text-sm font-bold">Todo en orden</p>
                <p className="mt-1 text-sm text-white/65">No hay avisos para este período.</p>
              </div>
            </div>
          ) : (
            <ul className="mt-5 space-y-2.5">
              {avisos.map((a) => {
                const Icono = ICONO[a.tipo];
                return (
                  <li key={a.titulo} className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-4">
                    <Icono size={19} className={`mt-0.5 shrink-0 ${COLOR[a.tipo]}`} />
                    <div>
                      <p className="text-sm font-bold">{a.titulo}</p>
                      <p className="mt-1 text-sm leading-relaxed text-white/65">{a.texto}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
