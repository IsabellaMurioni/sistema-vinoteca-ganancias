"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, LoaderCircle } from "lucide-react";
import { COOKIE_PERIODO } from "@/lib/periodo-cookie";

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/**
 * Filtro de período: arriba se elige el año (2026, 2027…) y abajo el año completo o un mes.
 * Valores: "2026" para el año, "2026-11" para un mes.
 */
export function SelectorPeriodo({
  anios,
  actual,
  nombre,
  desde,
  hoy,
  parametro = "periodo",
  otros = {},
  variante = "normal",
}: {
  anios: number[];
  actual: string;
  nombre: string;
  desde: string; // primer mes con datos, "2026-01"
  hoy: string; // mes en curso, "2026-12"
  parametro?: string; // nombre del parámetro en la dirección
  otros?: Record<string, string>; // otros parámetros a conservar
  variante?: "normal" | "oscuro" | "blanco" | "vidrio";
}) {
  const router = useRouter();
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [anio, setAnio] = useState(Number(actual.slice(0, 4)));
  const [cargando, startTransition] = useTransition();
  const caja = useRef<HTMLDivElement>(null);

  // Recordar el período que se está viendo, para que las demás pantallas abran en el mismo.
  useEffect(() => {
    if (parametro === "periodo" || parametro === "a") document.cookie = `${COOKIE_PERIODO}=${actual}; path=/; samesite=lax`;
  }, [actual, parametro]);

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

  const elegir = (valor: string) => {
    setAbierto(false);
    startTransition(() => router.push(`${ruta}?${new URLSearchParams({ ...otros, [parametro]: valor })}`, { scroll: false }));
  };

  const abrir = () => {
    setAnio(Number(actual.slice(0, 4)));
    setAbierto((a) => !a);
  };

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={abrir}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        className={`flex h-12 items-center gap-2 rounded-full pl-4 pr-3 text-sm font-bold transition ${variante === "oscuro" ? "bg-tinta text-white hover:bg-black" : variante === "vidrio" ? "bg-white/[0.07] text-white ring-1 ring-white/15 backdrop-blur-md hover:bg-white/[0.13]" : variante === "blanco" ? "bg-white text-tinta shadow-[0_4px_14px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06] hover:bg-[#fafbfc]" : "bg-pill text-tinta hover:bg-[#e6e9ee]"}`}
      >
        {cargando ? <LoaderCircle size={18} className="animate-spin" /> : <CalendarDays size={18} strokeWidth={1.8} />}
        {nombre}
        <ChevronDown size={16} className={`transition ${abierto ? "rotate-180" : ""}`} />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label="Elegir período"
          className="absolute left-0 z-40 mt-2 w-[300px] rounded-[22px] border border-black/5 bg-white p-4 text-tinta shadow-[0_20px_50px_rgba(0,0,0,0.15)] md:left-auto md:right-0"
        >
          {/* Años */}
          <div className="flex gap-1 rounded-full bg-pill p-1">
            {anios.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAnio(a)}
                className={`flex-1 rounded-full py-2 text-sm font-bold transition ${a === anio ? "bg-white shadow-sm" : "text-gris hover:text-tinta"}`}
              >
                {a}
              </button>
            ))}
          </div>

          {/* Año completo */}
          <button
            type="button"
            onClick={() => elegir(String(anio))}
            className={`mt-3 w-full rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${actual === String(anio) ? "bg-tinta text-white" : "bg-pill text-tinta hover:bg-[#e6e9ee]"}`}
          >
            Año completo {anio}
            {String(anio) === hoy.slice(0, 4) && <span className="ml-2 text-xs font-semibold opacity-60">en curso</span>}
          </button>

          {/* Meses */}
          <p className="mb-2 mt-4 px-1 text-xs font-bold uppercase tracking-wide text-gris">Meses de {anio}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {MESES.map((m, i) => {
              const valor = `${anio}-${String(i + 1).padStart(2, "0")}`;
              const hayDatos = valor >= desde && valor <= hoy;
              const elegido = valor === actual;
              return (
                <button
                  key={valor}
                  type="button"
                  disabled={!hayDatos}
                  onClick={() => elegir(valor)}
                  className={`relative rounded-xl py-2.5 text-sm font-bold transition ${
                    elegido ? "bg-tinta text-white" : hayDatos ? "hover:bg-pill" : "cursor-not-allowed text-[#c9ccd2]"
                  }`}
                >
                  {m}
                  {valor === hoy && (
                    <span className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${elegido ? "bg-white" : "bg-[#e0a43a]"}`} title="En curso" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-gris">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e0a43a]" /> mes en curso
          </p>
        </div>
      )}
    </div>
  );
}
