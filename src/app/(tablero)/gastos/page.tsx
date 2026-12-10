import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AlertTriangle, ChevronRight, Layers, Percent, ReceiptText, Trophy, type LucideIcon } from "lucide-react";
import { Encabezado } from "@/components/encabezado";
import { SelectorPeriodo } from "@/components/selector-periodo";
import { Variacion } from "@/components/variacion";
import { GastosPorGrupo } from "@/components/gastos-por-grupo";
import { GraficoApilado } from "@/components/grafico-apilado";
import { ListaGastos } from "@/components/lista-gastos";
import { DetalleGastos } from "@/components/detalle-gastos";
import { estadoDeResultados, movimientos, type Movimiento } from "@/lib/resultados";
import { resumenVentas } from "@/lib/ingresos";
import { ESTILO_GRUPO, GRUPOS, type Grupo } from "@/lib/grupos";
import { PRIMER_MES, resolverPeriodo } from "@/lib/periodo";
import { nombreMes, pesos, porcentaje } from "@/lib/formato";
import { Luces, LUCES } from "@/components/luces";
import { periodoElegido } from "@/lib/periodo-elegido";

/** Desde qué mes Comisiones e Impuestos se anotan completos en Pangea. */
const MES_GASTOS_COMPLETOS = "2026-11";

export default function GastosPage({ searchParams }: PageProps<"/gastos">) {
  return (
    <Suspense
      fallback={
        <>
          <Encabezado titulo="Gastos" />
          <div className="grid animate-pulse grid-cols-2 gap-4 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[150px] rounded-[24px] bg-pill" />
            ))}
          </div>
        </>
      }
    >
      <Gastos searchParams={searchParams} />
    </Suspense>
  );
}

const sumaPorGrupo = (movs: Movimiento[]) => {
  const r = Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<Grupo, number>;
  for (const m of movs) if (m.grupo in r) r[m.grupo as Grupo] += m.importe;
  return r;
};
const suma = (movs: Movimiento[]) => movs.reduce((s, m) => s + m.importe, 0);

async function Gastos({ searchParams }: { searchParams: PageProps<"/gastos">["searchParams"] }) {
  await connection();
  const p = resolverPeriodo(await periodoElegido((await searchParams).periodo));
  const hastaReal = p.enCurso ? p.fechaHoy : p.hasta;

  const [movs, movsAnt, ventas, ventasAnt, meses] = await Promise.all([
    movimientos(p.desde, hastaReal),
    p.anterior ? movimientos(p.anterior.desde, p.anterior.hasta) : null,
    resumenVentas(p.desde, hastaReal),
    p.anterior ? resumenVentas(p.anterior.desde, p.anterior.hasta) : null,
    estadoDeResultados(p.anio),
  ]);

  const total = suma(movs);
  const totalAnt = movsAnt ? suma(movsAnt) : null;
  const peso = ventas.total ? total / ventas.total : 0;
  const pesoAnt = ventasAnt?.total && totalAnt != null ? totalAnt / ventasAnt.total : null;
  const grupos = sumaPorGrupo(movs);
  const gruposAnt = movsAnt ? sumaPorGrupo(movsAnt) : null;
  const mayor = movs.reduce<Movimiento | null>((a, b) => (!a || b.importe > a.importe ? b : a), null);
  const contra = p.anterior ? `${p.anterior.nombre}${p.enCurso ? " (mismos días)" : ""}` : undefined;
  const incompleto = p.desde.slice(0, 7) < MES_GASTOS_COMPLETOS;

  // Conceptos que más pesan.
  const porConcepto = new Map<string, { total: number; cantidad: number; grupo: string }>();
  for (const m of movs) {
    const x = porConcepto.get(m.concepto) ?? { total: 0, cantidad: 0, grupo: m.grupo };
    x.total += m.importe;
    x.cantidad++;
    porConcepto.set(m.concepto, x);
  }
  const conceptos = [...porConcepto.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 8);

  // Evolución del año por grupo.
  const evolucion = meses.map((m) => ({ etiqueta: nombreMes(m.mes), ...m.grupos }));
  const series = GRUPOS.map((g) => ({ clave: g, nombre: g, color: ESTILO_GRUPO[g].color }));

  const kpis: { titulo: string; valor: string; pie: ReactNode; fondo: string; icono: LucideIcon }[] = [
    { titulo: "Egresos totales", valor: pesos(total), pie: <Variacion actual={total} anterior={totalAnt} contra={contra} alReves />, fondo: "bg-durazno", icono: ReceiptText },
    {
      titulo: "Peso sobre las ventas",
      valor: porcentaje(peso),
      pie: (
        <span className="text-xs font-semibold text-gris">
          {pesoAnt != null ? `Era ${porcentaje(pesoAnt)} en ${contra}` : "Cuánto de cada $100 vendidos se fue en gastos"}
        </span>
      ),
      fondo: "bg-amarillo",
      icono: Percent,
    },
    {
      titulo: "Cantidad de gastos",
      valor: movs.length.toLocaleString("es-AR"),
      pie: <Variacion actual={movs.length} anterior={movsAnt?.length ?? null} contra={contra} alReves />,
      fondo: "bg-lavanda",
      icono: Layers,
    },
    {
      titulo: "Gasto más grande",
      valor: mayor ? pesos(mayor.importe) : "–",
      pie: <span className="text-xs font-semibold text-gris">{mayor ? `${mayor.concepto} · ${mayor.fecha.slice(8, 10)}/${mayor.fecha.slice(5, 7)}` : "Sin gastos"}</span>,
      fondo: "bg-celeste",
      icono: Trophy,
    },
  ];

  return (
    <>
      <Encabezado titulo="Gastos" etiqueta={p.nombre}>
        <SelectorPeriodo anios={p.anios} actual={p.periodo} nombre={p.nombre} desde={PRIMER_MES} hoy={p.hoy} />
      </Encabezado>

      {(p.enCurso || incompleto) && (
        <div className="-mt-4 mb-6 space-y-1.5">
          {p.enCurso && (
            <p className="flex items-center gap-2 text-sm font-semibold text-gris">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#e0a43a]" />
              {p.esAnual ? "Año en curso" : "Mes en curso"}: los gastos son hasta hoy{p.anterior ? ` y se comparan contra los mismos días de ${p.anterior.nombre}` : ""}.
            </p>
          )}
          {incompleto && (
            <p className="flex items-center gap-2 text-sm font-semibold text-[#b48d14]">
              <AlertTriangle size={15} /> Antes de noviembre 2026 no se anotaban Comisiones ni Impuestos, así que esos meses muestran menos gastos de los reales.
            </p>
          )}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ titulo, valor, pie, fondo, icono: Icono }) => {
          const conDetalle = titulo !== "Peso sobre las ventas";
          const tarjeta = (
            <div className={`relative isolate flex h-full min-h-[170px] flex-col overflow-hidden rounded-[24px] p-6 ${fondo} ${conDetalle ? "transition group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_30px_rgba(0,0,0,0.08)]" : ""}`}>
              {LUCES[fondo] && <Luces colores={LUCES[fondo]} />}
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#4a5361]">{titulo}</p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                  <Icono size={19} strokeWidth={1.9} />
                </span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight">{valor}</p>
              <div className="mt-auto pt-4">
                {pie}
                {conDetalle && (
                  <p className="mt-2 flex items-center gap-0.5 text-[11px] font-bold text-black/40 group-hover:text-black/70">
                    ver detalle <ChevronRight size={12} />
                  </p>
                )}
              </div>
            </div>
          );
          return conDetalle ? (
            <DetalleGastos
              key={titulo}
              movimientos={movs}
              periodo={p.nombre}
              titulo={titulo}
              fondo={fondo}
              ordenInicial={titulo === "Gasto más grande" ? "mayor" : "recientes"}
            >
              {tarjeta}
            </DetalleGastos>
          ) : (
            <div key={titulo}>{tarjeta}</div>
          );
        })}
      </div>

      {/* Grupos */}
      <section className="mt-12">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Por grupo · {p.nombre}</h2>
        <GastosPorGrupo movimientos={movs} ventas={ventas.total} periodo={p.nombre} />
      </section>

      <div className="mt-12 grid gap-x-6 gap-y-12 xl:grid-cols-2">
        {/* Cambio por grupo */}
        <section className="min-w-0">
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Cambio por grupo</h2>
          <p className="mb-5 text-sm font-semibold text-gris">{contra ? `Contra ${contra}` : "No hay un período anterior para comparar"}</p>
          <div className="barra-moderna overflow-x-auto rounded-[24px] bg-pill p-2">
            <table className="w-full min-w-[420px] rounded-[18px] bg-white text-[15px]">
              <thead>
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="px-5 py-4 font-semibold">Grupo</th>
                  <th className="py-4 text-right font-semibold">Ahora</th>
                  <th className="hidden py-4 text-right font-semibold sm:table-cell">Antes</th>
                  <th className="px-5 py-4 text-right font-semibold">Cambio</th>
                </tr>
              </thead>
              <tbody>
                {GRUPOS.map((g) => (
                  <tr key={g} className="border-t border-[#f5f6f8]">
                    <td className="px-5 py-4 font-bold">
                      <span className="flex items-center gap-2">
                        <span className={`h-3 w-3 rounded-full ${ESTILO_GRUPO[g].punto}`} />
                        {g}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-4 text-right font-bold tabular-nums">{pesos(grupos[g])}</td>
                    <td className="hidden whitespace-nowrap py-4 text-right font-semibold tabular-nums text-gris sm:table-cell">{gruposAnt ? pesos(gruposAnt[g]) : "–"}</td>
                    <td className="px-5 py-4">
                      <span className="flex justify-end">
                        {gruposAnt && gruposAnt[g] ? <Variacion actual={grupos[g]} anterior={gruposAnt[g]} alReves /> : <span className="text-xs font-semibold text-gris">–</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Conceptos */}
        <section className="min-w-0">
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Los conceptos que más pesan</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Porcentaje sobre el total de egresos</p>
          <ul className="space-y-4 rounded-[24px] bg-pill p-5 sm:p-6">
            {conceptos.length === 0 && <li className="py-6 text-center text-sm font-semibold text-gris">Sin gastos en este período.</li>}
            {conceptos.map(([concepto, x]) => {
              const parte = total ? x.total / total : 0;
              const color = x.grupo in ESTILO_GRUPO ? ESTILO_GRUPO[x.grupo as Grupo].color : "#c9ced6";
              return (
                <li key={concepto}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-bold">
                      {concepto} <span className="ml-1 text-xs font-semibold text-gris">{x.cantidad} {x.cantidad === 1 ? "gasto" : "gastos"}</span>
                    </p>
                    <p className="whitespace-nowrap font-extrabold tabular-nums">
                      {pesos(x.total)} <span className="ml-1 text-sm font-bold text-gris">{porcentaje(parte)}</span>
                    </p>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(1, parte * 100)}%`, background: color }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Evolución */}
      <section className="mt-12">
        <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Gastos mes a mes {p.anio}</h2>
        <p className="mb-5 text-sm font-semibold text-gris">Cada color es un grupo. Pasá el mouse por un mes para ver el detalle.</p>
        <div className="rounded-[24px] bg-pill p-5 sm:p-6">
          <GraficoApilado datos={evolucion} series={series} />
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {series.map((s) => (
              <span key={s.clave} className="flex items-center gap-1.5 text-xs font-bold text-[#4a5361]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                {s.nombre}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Listado */}
      <section className="mt-12">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Todos los gastos · {p.nombre}</h2>
        <ListaGastos movimientos={movs} />
      </section>
    </>
  );
}
