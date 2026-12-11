"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { ESTILO_GRUPO, GRUPOS, type Grupo } from "@/lib/grupos";
import type { Movimiento } from "@/lib/resultados";

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const pct = (n: number) => (Number.isFinite(n) ? `${(n * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%` : "–");
const fecha = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;

export function GastosPorGrupo({
  movimientos,
  ventas,
  periodo,
}: {
  movimientos: Movimiento[];
  ventas: number;
  periodo: string;
}) {
  const [abierto, setAbierto] = useState<Grupo | null>(null);

  const porGrupo = useMemo(() => {
    const r = Object.fromEntries(GRUPOS.map((g) => [g, [] as Movimiento[]])) as Record<Grupo, Movimiento[]>;
    for (const m of movimientos) if (m.grupo in r) r[m.grupo as Grupo].push(m);
    return r;
  }, [movimientos]);
  const total = (g: Grupo) => porGrupo[g].reduce((s, m) => s + m.importe, 0);
  const totalEgresos = GRUPOS.reduce((s, g) => s + total(g), 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {GRUPOS.map((g) => {
          const { fondo, texto, icono: Icono } = ESTILO_GRUPO[g];
          const t = total(g);
          return (
            <button
              key={g}
              type="button"
              onClick={() => setAbierto(g)}
              className={`group flex min-h-[200px] flex-col rounded-[24px] p-5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.08)] ${fondo}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[21px] font-extrabold leading-tight tracking-tight">{pesos(t)}</p>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#4a5361]">{g}</p>
              <p className="mt-0.5 text-xs font-semibold text-black/40">
                {porGrupo[g].length} {porGrupo[g].length === 1 ? "movimiento" : "movimientos"}
              </p>
              <div className="mt-auto flex items-end justify-between pt-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <Icono size={22} strokeWidth={1.9} />
                </span>
                <span className="text-right">
                  <span className={`block text-sm font-bold ${texto}`}>{pct(t / ventas)}</span>
                  <span className="flex items-center justify-end gap-0.5 text-[11px] font-bold text-black/40 group-hover:text-black/70">
                    ver detalle <ChevronRight size={12} />
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs font-semibold text-gris">
        Total de egresos {pesos(totalEgresos)} · el porcentaje es sobre las ventas de {periodo.toLowerCase()}. Tocá un grupo para ver cada gasto.
      </p>

      {abierto && (
        <DetalleGrupo
          grupo={abierto}
          movimientos={porGrupo[abierto]}
          ventas={ventas}
          periodo={periodo}
          onCerrar={() => setAbierto(null)}
        />
      )}
    </>
  );
}

function DetalleGrupo({
  grupo,
  movimientos,
  ventas,
  periodo,
  onCerrar,
}: {
  grupo: Grupo;
  movimientos: Movimiento[];
  ventas: number;
  periodo: string;
  onCerrar: () => void;
}) {
  const { fondo, texto, punto, icono: Icono, descripcion } = ESTILO_GRUPO[grupo];
  const total = movimientos.reduce((s, m) => s + m.importe, 0);
  const [filtro, setFiltro] = useState<string | null>(null);

  const porConcepto = useMemo(() => {
    const r = new Map<string, { total: number; cantidad: number }>();
    for (const m of movimientos) {
      const x = r.get(m.concepto) ?? { total: 0, cantidad: 0 };
      x.total += m.importe;
      x.cantidad++;
      r.set(m.concepto, x);
    }
    return [...r.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [movimientos]);

  const lista = filtro ? movimientos.filter((m) => m.concepto === filtro) : movimientos;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Gastos de ${grupo}`}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[900px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:rounded-[28px]"
      >
        <div className={`flex items-start justify-between gap-4 px-7 py-7 sm:px-10 sm:py-9 ${fondo}`}>
          <div className="flex items-center gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] bg-white shadow-sm">
              <Icono size={28} strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-black/45">{grupo} · {periodo}</p>
              <p className="mt-1 text-[34px] font-extrabold leading-tight tracking-tight">{pesos(total)}</p>
              <p className="mt-1 text-[15px] font-semibold text-[#4a5361]">
                <span className={texto}>{pct(total / ventas)}</span> de las ventas · {descripcion}
              </p>
            </div>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-full bg-white/70 p-2 transition hover:bg-white">
            <X size={18} />
          </button>
        </div>

        {movimientos.length === 0 ? (
          <p className="px-10 py-16 text-center text-[15px] font-semibold text-gris">No hay gastos de {grupo} en este período.</p>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Resumen por concepto: tocá uno para filtrar */}
            <div className="barra-moderna flex max-h-[132px] shrink-0 flex-wrap gap-2 overflow-y-auto border-b border-[#f0f1f4] px-7 py-5 sm:px-10">
              <button
                type="button"
                onClick={() => setFiltro(null)}
                className={`rounded-full px-4 py-2 text-[13px] font-bold transition ${filtro === null ? "bg-tinta text-white" : "bg-pill hover:bg-[#e6e9ee]"}`}
              >
                Todos · {movimientos.length}
              </button>
              {porConcepto.map(([concepto, x]) => (
                <button
                  key={concepto}
                  type="button"
                  onClick={() => setFiltro(filtro === concepto ? null : concepto)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition ${filtro === concepto ? "bg-tinta text-white" : "bg-pill hover:bg-[#e6e9ee]"}`}
                >
                  <span className={`h-2 w-2 rounded-full ${punto}`} />
                  {concepto} · {pesos(x.total)}
                </button>
              ))}
            </div>

            <div
              className="barra-moderna min-h-0 flex-1 overflow-y-auto"
              style={lista.length > 10 ? { maxHeight: 10 * 57 + 46 } : undefined}
            >
            <table className="w-full text-[15px]">
              <thead className="sticky top-0 z-10 bg-white">
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="px-7 py-4 sm:px-10 font-semibold">Fecha</th>
                  <th className="py-4 font-semibold">Concepto y detalle</th>
                  <th className="hidden py-4 font-semibold sm:table-cell">Comprobante</th>
                  <th className="px-7 py-4 sm:px-10 text-right font-semibold">Importe</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((m) => (
                  <tr key={m.id} className="border-t border-[#f5f6f8]">
                    <td className="whitespace-nowrap px-7 py-4 sm:px-10 font-semibold tabular-nums text-[#4a5361]">{fecha(m.fecha)}</td>
                    <td className="py-4 pr-4 font-bold">
                      {m.concepto}
                      {m.notas && <span className="mt-0.5 block max-w-[460px] text-[13px] font-medium leading-snug text-[#5b6472]">{m.notas}</span>}
                      <span className="block text-xs font-semibold text-gris sm:hidden">{m.comprobante}</span>
                    </td>
                    <td className="hidden py-4 font-medium tabular-nums text-gris sm:table-cell">{m.comprobante}</td>
                    <td className={`whitespace-nowrap px-7 py-4 sm:px-10 text-right font-bold tabular-nums ${m.importe < 0 ? "text-gana" : ""}`}>{pesos(m.importe)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-white">
                <tr className="border-t-2 border-[#eceef2]">
                  <td colSpan={2} className="px-7 py-4 sm:px-10 text-sm font-extrabold sm:hidden">Total</td>
                  <td colSpan={3} className="hidden px-7 py-4 sm:px-10 text-sm font-extrabold sm:table-cell">Total{filtro ? ` de ${filtro}` : ""}</td>
                  <td className="whitespace-nowrap px-7 py-4 sm:px-10 text-right text-sm font-extrabold tabular-nums">{pesos(lista.reduce((s, m) => s + m.importe, 0))}</td>
                </tr>
              </tfoot>
            </table>
            </div>
            {lista.length > 10 && (
              <p className="shrink-0 border-t border-[#f0f1f4] px-7 py-3 text-xs font-bold text-gris sm:px-10">
                {lista.length} gastos · deslizá la lista para ver todos
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
