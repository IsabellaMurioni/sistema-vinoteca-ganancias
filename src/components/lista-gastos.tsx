"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ESTILO_GRUPO, GRUPOS, type Grupo } from "@/lib/grupos";
import type { Movimiento } from "@/lib/resultados";

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const fecha = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;

type Orden = "recientes" | "mayor";

/** Todos los gastos del período, con buscador, filtro por grupo y orden. */
export function ListaGastos({ movimientos, ordenInicial = "recientes" }: { movimientos: Movimiento[]; ordenInicial?: Orden }) {
  const [busqueda, setBusqueda] = useState("");
  const [grupo, setGrupo] = useState<Grupo | "todos">("todos");
  const [orden, setOrden] = useState<Orden>(ordenInicial);

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase().replace(/[$.\s]/g, "");
    let r = movimientos.filter((m) => grupo === "todos" || m.grupo === grupo);
    if (q)
      r = r.filter(
        (m) =>
          m.concepto.toLowerCase().replace(/\s/g, "").includes(q) ||
          (m.notas ?? "").toLowerCase().replace(/\s/g, "").includes(q) ||
          m.comprobante.toLowerCase().includes(q) ||
          String(Math.round(m.importe)).includes(q),
      );
    if (orden === "mayor") r = [...r].sort((a, b) => b.importe - a.importe);
    return r;
  }, [movimientos, busqueda, grupo, orden]);

  const total = lista.reduce((s, m) => s + m.importe, 0);
  const chip = (activo: boolean) =>
    `flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition ${activo ? "bg-tinta text-white" : "bg-white hover:bg-[#e6e9ee]"}`;

  return (
    <div className="overflow-hidden rounded-[24px] bg-pill">
      <div className="flex flex-wrap items-center gap-2 px-5 py-5 sm:px-7">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full bg-white px-4 py-2">
          <Search size={16} className="text-gris" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar concepto, detalle, comprobante o importe"
            className="w-full bg-transparent text-[13px] font-semibold outline-none placeholder:text-gris"
          />
        </label>
        <select
          value={orden}
          onChange={(e) => setOrden(e.target.value as Orden)}
          aria-label="Ordenar"
          className="rounded-full bg-white px-4 py-2 text-[13px] font-bold outline-none"
        >
          <option value="recientes">Más recientes</option>
          <option value="mayor">Mayor importe</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2 px-5 pb-5 sm:px-7">
        <button type="button" onClick={() => setGrupo("todos")} className={chip(grupo === "todos")}>
          Todos
        </button>
        {GRUPOS.map((g) => (
          <button key={g} type="button" onClick={() => setGrupo(g)} className={chip(grupo === g)}>
            <span className={`h-2 w-2 rounded-full ${ESTILO_GRUPO[g].punto}`} />
            {g}
          </button>
        ))}
      </div>

      <div className="mx-2 overflow-hidden rounded-[18px] bg-white">
        <div className="barra-moderna overflow-y-auto" style={lista.length > 10 ? { maxHeight: 10 * 57 + 46 } : undefined}>
          {lista.length === 0 ? (
            <p className="px-10 py-12 text-center text-[15px] font-semibold text-gris">No hay gastos que coincidan.</p>
          ) : (
            <table className="w-full text-[15px]">
              <thead className="sticky top-0 z-10 bg-white">
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="px-5 py-4 font-semibold sm:px-7">Fecha</th>
                  <th className="py-4 font-semibold">Concepto y detalle</th>
                  <th className="hidden py-4 font-semibold md:table-cell">Grupo</th>
                  <th className="hidden py-4 font-semibold sm:table-cell">Comprobante</th>
                  <th className="px-5 py-4 text-right font-semibold sm:px-7">Importe</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((m) => (
                  <tr key={m.id} className="border-t border-[#f5f6f8]">
                    <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums text-[#4a5361] sm:px-7">{fecha(m.fecha)}</td>
                    <td className="py-4 pr-4 font-bold">
                      {m.concepto}
                      {m.notas && <span className="mt-0.5 block max-w-[460px] text-[13px] font-medium leading-snug text-[#5b6472]">{m.notas}</span>}
                      <span className="block text-xs font-semibold text-gris sm:hidden">{m.comprobante}</span>
                    </td>
                    <td className="hidden py-4 md:table-cell">
                      <span className="flex items-center gap-1.5 whitespace-nowrap pr-4 text-sm font-semibold text-[#4a5361]">
                        <span className={`h-2 w-2 rounded-full ${m.grupo in ESTILO_GRUPO ? ESTILO_GRUPO[m.grupo as Grupo].punto : "bg-gris"}`} />
                        {m.grupo}
                      </span>
                    </td>
                    <td className="hidden whitespace-nowrap py-4 pr-4 font-medium tabular-nums text-gris sm:table-cell">{m.comprobante}</td>
                    <td className={`whitespace-nowrap px-5 py-4 text-right font-bold tabular-nums sm:px-7 ${m.importe < 0 ? "text-gana" : ""}`}>{pesos(m.importe)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between px-5 py-4 text-[15px] sm:px-7">
        <span className="font-extrabold">
          Total{lista.length !== movimientos.length ? " filtrado" : ""} · <span className="font-semibold text-gris">{lista.length.toLocaleString("es-AR")} gastos</span>
        </span>
        <span className="font-extrabold tabular-nums">{pesos(total)}</span>
      </div>
    </div>
  );
}
