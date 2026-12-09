"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ReceiptText, X } from "lucide-react";
import type { Movimiento } from "@/lib/resultados";
import { ListaGastos } from "./lista-gastos";

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;

/** Envuelve una tarjeta: al tocarla abre todos los gastos del período. */
export function DetalleGastos({
  movimientos,
  periodo,
  titulo,
  fondo,
  ordenInicial = "recientes",
  children,
}: {
  movimientos: Movimiento[];
  periodo: string;
  titulo: string;
  fondo: string;
  ordenInicial?: "recientes" | "mayor";
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="group block h-full w-full text-left">
        {children}
      </button>
      {abierto && (
        <Modal movimientos={movimientos} periodo={periodo} titulo={titulo} fondo={fondo} ordenInicial={ordenInicial} onCerrar={() => setAbierto(false)} />
      )}
    </>
  );
}

function Modal({
  movimientos,
  periodo,
  titulo,
  fondo,
  ordenInicial,
  onCerrar,
}: {
  movimientos: Movimiento[];
  periodo: string;
  titulo: string;
  fondo: string;
  ordenInicial: "recientes" | "mayor";
  onCerrar: () => void;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onCerrar]);

  const total = movimientos.reduce((s, m) => s + m.importe, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onMouseDown={(e) => e.stopPropagation()}
        className="barra-moderna flex max-h-[92dvh] w-full max-w-[960px] flex-col overflow-y-auto rounded-t-[28px] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:rounded-[28px]"
      >
        <div className={`flex shrink-0 items-start justify-between gap-4 px-7 py-7 sm:px-10 sm:py-9 ${fondo}`}>
          <div className="flex items-center gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] bg-white shadow-sm">
              <ReceiptText size={28} strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-black/45">
                {titulo} · {periodo}
              </p>
              <p className="mt-1 text-[34px] font-extrabold leading-tight tracking-tight">{pesos(total)}</p>
              <p className="mt-1 text-[15px] font-semibold text-[#4a5361]">
                {movimientos.length.toLocaleString("es-AR")} gastos del período{ordenInicial === "mayor" ? ", ordenados de mayor a menor" : ""}
              </p>
            </div>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-full bg-white/70 p-2 transition hover:bg-white">
            <X size={18} />
          </button>
        </div>
        <div className="p-3 sm:p-5">
          <ListaGastos movimientos={movimientos} ordenInicial={ordenInicial} />
        </div>
      </div>
    </div>
  );
}
