"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle, Search, ShoppingBag, X } from "lucide-react";
import type { Venta } from "@/lib/ingresos";
import { verVentas } from "@/app/(tablero)/ingresos/acciones";

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const fecha = (f: string) => `${DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()]} ${f.slice(8, 10)}/${f.slice(5, 7)}`;

type Filtro = "todas" | "Factura" | "Nota de crédito";
type Orden = "recientes" | "mayor";

/** Envuelve una tarjeta: al tocarla abre la lista de ventas una por una. */
export function DetalleVentas({ desde, hasta, periodo, children }: { desde: string; hasta: string; periodo: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="group block h-full w-full text-left">
        {children}
      </button>
      {abierto && <Modal desde={desde} hasta={hasta} periodo={periodo} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

function Modal({ desde, hasta, periodo, onCerrar }: { desde: string; hasta: string; periodo: string; onCerrar: () => void }) {
  const [ventas, setVentas] = useState<Venta[] | null>(null);
  const [error, setError] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [orden, setOrden] = useState<Orden>("recientes");

  useEffect(() => {
    let vigente = true;
    verVentas(desde, hasta)
      .then((v) => vigente && setVentas(v))
      .catch(() => vigente && setError(true));
    return () => {
      vigente = false;
    };
  }, [desde, hasta]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onCerrar]);

  const lista = useMemo(() => {
    if (!ventas) return [];
    const q = busqueda.trim().toLowerCase().replace(/[$.\s]/g, "");
    let r = ventas.filter((v) => filtro === "todas" || v.tipo === filtro);
    if (q) r = r.filter((v) => v.comprobante.toLowerCase().includes(q) || String(Math.round(v.importe)).includes(q) || v.fecha.includes(q));
    if (orden === "mayor") r = [...r].sort((a, b) => b.importe - a.importe);
    return r;
  }, [ventas, busqueda, filtro, orden]);

  const facturas = ventas?.filter((v) => v.tipo === "Factura").length ?? 0;
  const notas = ventas?.filter((v) => v.tipo === "Nota de crédito").length ?? 0;
  const total = lista.reduce((s, v) => s + v.importe, 0);

  const chip = (activo: boolean) =>
    `rounded-full px-4 py-2 text-[13px] font-bold transition ${activo ? "bg-tinta text-white" : "bg-pill hover:bg-[#e6e9ee]"}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ventas una por una"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[900px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between gap-4 bg-lavanda px-7 py-7 sm:px-10 sm:py-9">
          <div className="flex items-center gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] bg-white shadow-sm">
              <ShoppingBag size={28} strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-black/45">Ventas · {periodo}</p>
              <p className="mt-1 text-[34px] font-extrabold leading-tight tracking-tight">
                {ventas ? `${facturas.toLocaleString("es-AR")} ventas` : "Cargando…"}
              </p>
              {ventas && (
                <p className="mt-1 text-[15px] font-semibold text-[#4a5361]">
                  {notas > 0 ? `y ${notas} ${notas === 1 ? "devolución" : "devoluciones"} · ` : ""}cada factura con su fecha, hora e importe
                </p>
              )}
            </div>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-full bg-white/70 p-2 transition hover:bg-white">
            <X size={18} />
          </button>
        </div>

        {error ? (
          <p className="px-10 py-16 text-center text-[15px] font-semibold text-pierde">No se pudieron cargar las ventas. Probá de nuevo.</p>
        ) : !ventas ? (
          <p className="flex items-center justify-center gap-2 px-10 py-16 text-[15px] font-semibold text-gris">
            <LoaderCircle size={18} className="animate-spin" /> Trayendo las ventas…
          </p>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Buscador y filtros */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#f0f1f4] px-7 py-5 sm:px-10">
              <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-full bg-pill px-4 py-2">
                <Search size={16} className="text-gris" />
                <input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar comprobante o importe"
                  className="w-full bg-transparent text-[13px] font-semibold outline-none placeholder:text-gris"
                />
              </label>
              <button type="button" onClick={() => setFiltro("todas")} className={chip(filtro === "todas")}>Todas</button>
              <button type="button" onClick={() => setFiltro("Factura")} className={chip(filtro === "Factura")}>Facturas</button>
              {notas > 0 && (
                <button type="button" onClick={() => setFiltro("Nota de crédito")} className={chip(filtro === "Nota de crédito")}>Devoluciones</button>
              )}
              <select
                value={orden}
                onChange={(e) => setOrden(e.target.value as Orden)}
                aria-label="Ordenar"
                className="rounded-full bg-pill px-4 py-2 text-[13px] font-bold outline-none"
              >
                <option value="recientes">Más recientes</option>
                <option value="mayor">Mayor importe</option>
              </select>
            </div>

            <div className="barra-moderna min-h-0 flex-1 overflow-y-auto" style={lista.length > 10 ? { maxHeight: 10 * 57 + 46 } : undefined}>
              {lista.length === 0 ? (
                <p className="px-10 py-12 text-center text-[15px] font-semibold text-gris">No hay ventas que coincidan.</p>
              ) : (
                <table className="w-full text-[15px]">
                  <thead className="sticky top-0 z-10 bg-white">
                    <tr className="text-left text-xs font-semibold text-gris">
                      <th className="px-7 py-4 font-semibold sm:px-10">Fecha</th>
                      <th className="py-4 font-semibold">Hora</th>
                      <th className="hidden py-4 font-semibold sm:table-cell">Comprobante</th>
                      <th className="hidden py-4 font-semibold md:table-cell">Tipo</th>
                      <th className="px-7 py-4 text-right font-semibold sm:px-10">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((v) => (
                      <tr key={v.id} className="border-t border-[#f5f6f8]">
                        <td className="whitespace-nowrap px-7 py-4 font-semibold text-[#4a5361] sm:px-10">
                          {fecha(v.fecha)}
                          <span className="block text-xs text-gris sm:hidden">{v.comprobante}</span>
                        </td>
                        <td className="py-4 font-semibold tabular-nums text-[#4a5361]">{v.hora}</td>
                        <td className="hidden py-4 font-medium tabular-nums text-gris sm:table-cell">{v.comprobante}</td>
                        <td className="hidden py-4 md:table-cell">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${v.tipo === "Factura" ? "bg-pill" : "bg-pierde/10 text-pierde"}`}>
                            {v.tipo === "Nota de crédito" ? "Devolución" : v.tipo}
                          </span>
                        </td>
                        <td className={`whitespace-nowrap px-7 py-4 text-right font-bold tabular-nums sm:px-10 ${v.importe < 0 ? "text-pierde" : ""}`}>{pesos(v.importe)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#eceef2] px-7 py-4 text-[15px] sm:px-10">
              <span className="font-extrabold">
                Total{lista.length !== ventas.length ? " filtrado" : ""} · <span className="font-semibold text-gris">{lista.length.toLocaleString("es-AR")} comprobantes</span>
              </span>
              <span className="font-extrabold tabular-nums">{pesos(total)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
