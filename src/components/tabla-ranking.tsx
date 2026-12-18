"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search, Wine } from "lucide-react";
import type { ProductoVendido } from "@/lib/productos";

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const pct = (n: number) => `${(Math.round(n * 1000) / 10).toLocaleString("es-AR")}%`;

const ORDENES = [
  { id: "unidades", nombre: "Unidades" },
  { id: "ventas", nombre: "Ventas" },
  { id: "ganancia", nombre: "Ganancia" },
  { id: "margen", nombre: "Margen" },
] as const;
type Orden = (typeof ORDENES)[number]["id"];

export function TablaRanking({ productos, fotos }: { productos: ProductoVendido[]; fotos: string[] }) {
  const conFoto = useMemo(() => new Set(fotos), [fotos]);
  const [orden, setOrden] = useState<Orden>("unidades");
  const [busqueda, setBusqueda] = useState("");

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const valor = (p: ProductoVendido) => (orden === "unidades" ? p.unidades : orden === "ventas" ? p.ventas : orden === "ganancia" ? p.ganancia : p.margen);
    return productos
      .filter((p) => !q || p.producto.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q))
      .sort((a, b) => (valor(b) ?? -Infinity) - (valor(a) ?? -Infinity));
  }, [productos, orden, busqueda]);

  const puesto = useMemo(() => new Map([...productos].sort((a, b) => b.unidades - a.unidades).map((p, i) => [p.codigo, i + 1])), [productos]);

  return (
    <div className="rounded-[24px] bg-pill p-2">
      <div className="flex flex-wrap items-center gap-3 p-3">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm">
          <Search size={16} className="text-gris" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar vino o código"
            className="w-full bg-transparent font-medium outline-none placeholder:text-gris"
          />
        </label>
        <div className="flex flex-wrap gap-1.5 rounded-full bg-white p-1">
          {ORDENES.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setOrden(o.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${orden === o.id ? "bg-tinta text-white" : "text-[#4a5361] hover:bg-pill"}`}
            >
              {o.nombre}
            </button>
          ))}
        </div>
      </div>
      <div className="barra-moderna max-h-[560px] overflow-auto rounded-[18px] bg-white">
        <table className="w-full min-w-[760px] text-sm tabular-nums">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="text-xs font-semibold text-gris">
              <th className="px-4 py-3 text-left font-semibold">#</th>
              <th className="px-2 py-3 text-left font-semibold">Producto</th>
              <th className="px-3 py-3 text-right font-semibold">Unidades</th>
              <th className="px-3 py-3 text-right font-semibold">Ventas</th>
              <th className="px-3 py-3 text-right font-semibold">Precio prom.</th>
              <th className="px-3 py-3 text-right font-semibold">Costo</th>
              <th className="px-3 py-3 text-right font-semibold">Ganancia</th>
              <th className="px-4 py-3 text-right font-semibold">Margen</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.codigo} className="border-t border-[#f0f1f4]">
                <td className="px-4 py-2.5 font-bold text-gris">{puesto.get(p.codigo)}</td>
                <td className="px-2 py-2 font-bold">
                  <span className="flex items-center gap-3">
                    <span className="flex h-11 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-pill">
                      {conFoto.has(p.codigo) ? (
                        <Image src={`/vinos/${encodeURIComponent(p.codigo)}.webp`} alt="" width={11} height={36} style={{ height: 36, width: "auto" }} className="object-contain" />
                      ) : (
                        <Wine size={16} strokeWidth={1.6} className="text-black/20" />
                      )}
                    </span>
                    <span>
                      {p.producto} <span className="ml-1 text-xs font-semibold text-gris">{p.codigo}</span>
                    </span>
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-extrabold">{p.unidades.toLocaleString("es-AR")}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">{pesos(p.ventas)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium text-[#4a5361]">{pesos(p.precioPromedio)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium text-[#4a5361]">{p.costo === null ? "sin costo" : pesos(p.costo)}</td>
                <td className={`whitespace-nowrap px-3 py-2.5 text-right font-bold ${p.ganancia === null ? "text-gris" : p.ganancia >= 0 ? "text-gana" : "text-pierde"}`}>
                  {p.ganancia === null ? "—" : pesos(p.ganancia)}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold">{p.margen === null ? "—" : pct(p.margen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <p className="py-10 text-center text-sm font-semibold text-gris">No hay productos para mostrar.</p>}
      </div>
    </div>
  );
}
