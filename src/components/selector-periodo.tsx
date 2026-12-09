"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, LoaderCircle } from "lucide-react";

export type OpcionPeriodo = { valor: string; nombre: string; detalle?: string };

export function SelectorPeriodo({ opciones, actual }: { opciones: OpcionPeriodo[]; actual: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [cargando, startTransition] = useTransition();
  const caja = useRef<HTMLDivElement>(null);
  const elegida = opciones.find((o) => o.valor === actual) ?? opciones[0];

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
    startTransition(() => router.push(valor === "anual" ? "/?periodo=anual" : `/?periodo=${valor}`, { scroll: false }));
  };

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        className="flex h-12 items-center gap-2 rounded-full bg-pill pl-4 pr-3 text-sm font-bold transition hover:bg-[#e6e9ee]"
      >
        {cargando ? <LoaderCircle size={18} className="animate-spin" /> : <CalendarDays size={18} strokeWidth={1.8} />}
        {elegida.nombre}
        <ChevronDown size={16} className={`transition ${abierto ? "rotate-180" : ""}`} />
      </button>

      {abierto && (
        <ul
          role="listbox"
          className="absolute left-0 z-40 mt-2 max-h-[70vh] w-56 md:left-auto md:right-0 overflow-y-auto rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        >
          {opciones.map((o, i) => (
            <li key={o.valor}>
              {i === 1 && <div className="mx-3 my-1 border-t border-[#f0f1f4]" />}
              <button
                type="button"
                role="option"
                aria-selected={o.valor === actual}
                onClick={() => elegir(o.valor)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-pill ${o.valor === actual ? "bg-pill" : ""}`}
              >
                <span>
                  {o.nombre}
                  {o.detalle && <span className="ml-2 text-xs font-semibold text-gris">{o.detalle}</span>}
                </span>
                {o.valor === actual && <Check size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
