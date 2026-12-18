import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeftRight } from "lucide-react";
import { Encabezado } from "@/components/encabezado";
import { SelectorPeriodo } from "@/components/selector-periodo";
import { Variacion } from "@/components/variacion";
import { GraficoMargen } from "@/components/grafico-margen";
import { Luces } from "@/components/luces";
import { estadoDeResultados, movimientos, GRUPOS, type Mes, type Movimiento, egresosDe, comisionesVendedores, ajustesStock } from "@/lib/resultados";
import { resumenVentas } from "@/lib/ingresos";
import { ESTILO_GRUPO, type Grupo } from "@/lib/grupos";
import { PRIMER_ANIO, PRIMER_MES, resolverPeriodo, type Periodo } from "@/lib/periodo";
import { nombreMes, pesos, porcentaje } from "@/lib/formato";
import { periodoElegido } from "@/lib/periodo-elegido";
import { RESTAR_COMISIONES_VENDEDORES, RESTAR_VINOS_USADOS } from "@/lib/config";

export default function ComparativosPage({ searchParams }: PageProps<"/comparativos">) {
  return (
    <Suspense
      fallback={
        <>
          <Encabezado titulo="Comparativos" />
          <div className="grid animate-pulse gap-4 md:grid-cols-2">
            <div className="h-[260px] rounded-[24px] bg-pill" />
            <div className="h-[260px] rounded-[24px] bg-pill" />
          </div>
        </>
      }
    >
      <Comparativos searchParams={searchParams} />
    </Suspense>
  );
}

type Datos = {
  ventas: number;
  cantidad: number;
  dias: number;
  egresos: number;
  grupos: Record<Grupo, number>;
  ganancia: number;
  margen: number;
};

async function datosDe(desde: string, hasta: string): Promise<Datos> {
  const [v, movs, com, ajustes] = await Promise.all([resumenVentas(desde, hasta), movimientos(desde, hasta), comisionesVendedores(desde, hasta), ajustesStock(desde, hasta)]);
  const grupos = Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<Grupo, number>;
  for (const m of movs as Movimiento[]) if (m.grupo in grupos) grupos[m.grupo as Grupo] += m.importe;
  const egresos = movs.reduce((s, m) => s + m.importe, 0) + (RESTAR_COMISIONES_VENDEDORES ? com.total : 0) +
    (RESTAR_VINOS_USADOS ? ajustes.reduce((s, a) => s + (a.valor ?? 0), 0) : 0);
  const ganancia = v.total - egresos;
  return { ventas: v.total, cantidad: v.cantidad, dias: v.dias, egresos, grupos, ganancia, margen: v.total ? ganancia / v.total : 0 };
}


async function Comparativos({ searchParams }: { searchParams: PageProps<"/comparativos">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const a = resolverPeriodo(await periodoElegido(params.a));
  const valorAnterior = (p: Periodo) => (p.anterior ? (p.esAnual ? p.anterior.desde.slice(0, 4) : p.anterior.desde.slice(0, 7)) : undefined);
  const b = resolverPeriodo(typeof params.b === "string" ? params.b : valorAnterior(a));

  // Si A está en curso y B es justo el período anterior, se comparan los mismos días.
  const hastaA = a.enCurso ? a.fechaHoy : a.hasta;
  const mismosDias = a.enCurso && a.anterior && b.periodo === valorAnterior(a);
  const hastaB = mismosDias ? a.anterior!.hasta : b.enCurso ? b.fechaHoy : b.hasta;

  const [da, db, meses, mesesPrevios] = await Promise.all([
    datosDe(a.desde, hastaA),
    datosDe(b.desde, hastaB),
    estadoDeResultados(a.anio),
    a.anio - 1 >= PRIMER_ANIO ? estadoDeResultados(a.anio - 1) : Promise.resolve([] as Mes[]),
  ]);
  const hayAnioAnterior = mesesPrevios.length > 0;
  const previoDe = new Map(mesesPrevios.map((m) => [m.mes.slice(5), m]));

  const filas: { nombre: string; a: number; b: number; formato: (n: number) => string; alReves?: boolean; puntos?: boolean }[] = [
    { nombre: "Ventas", a: da.ventas, b: db.ventas, formato: pesos },
    { nombre: "Egresos", a: da.egresos, b: db.egresos, formato: pesos, alReves: true },
    { nombre: "Ganancia neta", a: da.ganancia, b: db.ganancia, formato: pesos },
    { nombre: "Margen", a: da.margen, b: db.margen, formato: (n) => porcentaje(n), puntos: true },
    { nombre: "Cantidad de ventas", a: da.cantidad, b: db.cantidad, formato: (n) => n.toLocaleString("es-AR") },
    { nombre: "Venta promedio por día", a: da.dias ? da.ventas / da.dias : 0, b: db.dias ? db.ventas / db.dias : 0, formato: pesos },
  ];

  const nombreB = `${b.nombre}${mismosDias ? " (mismos días)" : ""}`;
  const tope = Math.max(da.ventas, da.egresos, db.ventas, db.egresos, 1);
  const lado = (p: Periodo, d: Datos, letra: "A" | "B") => {
    const positivo = d.ganancia >= 0;
    const tinte = p.enCurso ? "rgba(224,164,58,0.4)" : positivo ? "rgba(58,190,115,0.42)" : "rgba(235,90,80,0.45)";
    const barras = [
      { nombre: "Ventas", valor: d.ventas, color: "linear-gradient(90deg,rgba(255,255,255,0.35),#ffffff)" },
      { nombre: "Egresos", valor: d.egresos, color: "linear-gradient(90deg,rgba(255,255,255,0.12),rgba(255,255,255,0.45))" },
    ];
    return (
      <div className="relative isolate rounded-[30px] bg-[#111113] p-7 text-white ring-1 ring-white/[0.07] focus-within:z-30 sm:p-9">
        <Luces colores={["rgba(255,255,255,0.16)", tinte, "rgba(255,255,255,0.07)"]} fuerza={1} />
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[30px]">

          <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
        </div>

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.08] text-[16px] font-bold ring-1 ring-white/15 backdrop-blur-md">{letra}</span>
            <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/45">Período</span>
          </div>
          <SelectorPeriodo
            anios={p.anios}
            actual={p.periodo}
            nombre={p.nombre}
            desde={PRIMER_MES}
            hoy={p.hoy}
            parametro={letra.toLowerCase()}
            otros={letra === "A" ? { b: b.periodo } : { a: a.periodo }}
            variante="vidrio"
          />
        </div>

        <p className="relative mt-10 text-[13px] font-medium text-white/50">Ganancia neta{p.enCurso ? " · parcial, en curso" : ""}</p>
        <div className="relative mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-2">
          <p className={`text-[42px] font-bold leading-none tracking-[-0.035em] ${p.enCurso ? "text-white" : positivo ? "text-[#7be3a6]" : "text-[#ff8f86]"}`}>{pesos(d.ganancia)}</p>
          <span className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-semibold text-white/75 ring-1 ring-white/10 backdrop-blur-md">margen {porcentaje(d.margen)}</span>
        </div>

        <div className="relative mt-9 grid grid-cols-2 gap-6 border-t border-white/[0.08] pt-6">
          {barras.map((x) => (
            <div key={x.nombre}>
              <p className="text-[12px] font-medium text-white/45">{x.nombre}</p>
              <p className="mt-1 text-[17px] font-semibold tabular-nums tracking-tight">{pesos(x.valor)}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <div className="h-full rounded-full" style={{ width: `${Math.max(1.5, (x.valor / tope) * 100)}%`, background: x.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      <Encabezado titulo="Comparativos" etiqueta={`${a.nombre} vs ${b.nombre}`} />

      {/* Los dos períodos */}
      <div className="relative grid gap-4 md:grid-cols-2">
        {lado(a, da, "A")}
        {lado(b, db, "B")}
        <Link
          href={`/comparativos?a=${b.periodo}&b=${a.periodo}`}
          scroll={false}
          title="Invertir los períodos"
          aria-label="Invertir los períodos"
          className="group absolute left-1/2 top-1/2 z-10 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1b1b1e] text-[12px] font-bold tracking-[0.12em] text-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.35)] ring-4 ring-white transition hover:scale-105 hover:text-white md:flex"
        >
          <span className="group-hover:hidden">VS</span>
          <ArrowLeftRight size={18} className="hidden group-hover:block" />
        </Link>
      </div>
      {mismosDias && (
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-gris">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#e0a43a]" />
          {a.nombre} está en curso: se compara contra los mismos días de {b.nombre}.
        </p>
      )}

      <div className="mt-12 grid gap-x-6 gap-y-12 xl:grid-cols-2">
        {/* Indicadores */}
        <section className="min-w-0">
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Indicadores</h2>
          <div className="barra-moderna overflow-x-auto rounded-[24px] bg-pill p-2">
            <table className="w-full min-w-[460px] rounded-[18px] bg-white text-[15px]">
              <thead>
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="px-5 py-4 font-semibold" />
                  <th className="py-4 text-right font-semibold">{a.nombre}</th>
                  <th className="py-4 text-right font-semibold">{nombreB}</th>
                  <th className="px-5 py-4 text-right font-semibold">Cambio</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.nombre} className="border-t border-[#f5f6f8]">
                    <td className="px-5 py-4 font-bold">{f.nombre}</td>
                    <td className="whitespace-nowrap py-4 text-right font-bold tabular-nums">{f.formato(f.a)}</td>
                    <td className="whitespace-nowrap py-4 text-right font-semibold tabular-nums text-gris">{f.formato(f.b)}</td>
                    <td className="px-5 py-4">
                      <span className="flex justify-end">
                        {f.puntos ? (
                          <Puntos diferencia={f.a - f.b} />
                        ) : f.nombre === "Ganancia neta" && (f.b <= 0 || f.a < 0) ? (
                          <span className={`whitespace-nowrap text-xs font-bold ${f.a - f.b >= 0 ? "text-gana" : "text-pierde"}`}>
                            {f.a - f.b >= 0 ? "+" : "−"} {pesos(Math.abs(f.a - f.b))}
                          </span>
                        ) : (
                          <Variacion actual={f.a} anterior={f.b} alReves={f.alReves} />
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Grupos */}
        <section className="min-w-0">
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Gastos por grupo</h2>
          <div className="barra-moderna overflow-x-auto rounded-[24px] bg-pill p-2">
            <table className="w-full min-w-[460px] rounded-[18px] bg-white text-[15px]">
              <thead>
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="px-5 py-4 font-semibold">Grupo</th>
                  <th className="py-4 text-right font-semibold">{a.nombre}</th>
                  <th className="py-4 text-right font-semibold">{nombreB}</th>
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
                    <td className="whitespace-nowrap py-4 text-right font-bold tabular-nums">{pesos(da.grupos[g])}</td>
                    <td className="whitespace-nowrap py-4 text-right font-semibold tabular-nums text-gris">{pesos(db.grupos[g])}</td>
                    <td className="px-5 py-4">
                      <span className="flex justify-end">
                        {db.grupos[g] ? <Variacion actual={da.grupos[g]} anterior={db.grupos[g]} alReves /> : <span className="text-xs font-semibold text-gris">–</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Margen */}
      <section className="mt-12">
        <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Margen de ganancia {a.anio}</h2>
        <p className="mb-5 text-sm font-semibold text-gris">De cada $100 vendidos, cuántos quedaron de ganancia. Debajo de la línea roja, el mes dio pérdida.</p>
        <div className="rounded-[24px] bg-pill p-5 sm:p-6">
          <GraficoMargen
            datos={meses.map((m) => ({
              etiqueta: nombreMes(m.mes),
              margen: m.ventas ? m.ganancia / m.ventas : null,
              detalle: `${nombreMes(m.mes, true)}${m.mes === a.hoy ? " (en curso)" : ""} · ganancia ${pesos(m.ganancia)}`,
            }))}
          />
        </div>
      </section>

      {/* Mes a mes */}
      <section className="mt-12">
        <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Cada mes contra el anterior · {a.anio}</h2>
        <p className="mb-5 text-sm font-semibold text-gris">
          {hayAnioAnterior
            ? `También contra el mismo mes de ${a.anio - 1}.`
            : `Desde ${PRIMER_ANIO + 1} se suma la comparación contra el mismo mes del año anterior.`}
        </p>
        <div className="barra-moderna overflow-x-auto rounded-[24px] bg-pill p-2">
          <table className="w-full min-w-[760px] rounded-[18px] bg-white text-[15px]">
            <thead>
              <tr className="text-left text-xs font-semibold text-gris">
                <th className="px-5 py-4 font-semibold">Mes</th>
                <th className="py-4 text-right font-semibold">Ventas</th>
                <th className="py-4 text-right font-semibold">vs mes anterior</th>
                <th className="py-4 text-right font-semibold">Egresos</th>
                <th className="py-4 text-right font-semibold">Ganancia</th>
                <th className="py-4 text-right font-semibold">Margen</th>
                {hayAnioAnterior && <th className="px-5 py-4 text-right font-semibold">Ventas vs {a.anio - 1}</th>}
              </tr>
            </thead>
            <tbody>
              {meses.map((m, i) => {
                const anterior = i > 0 ? meses[i - 1] : undefined;
                const enCurso = m.mes === a.hoy;
                const previo = previoDe.get(m.mes.slice(5));
                return (
                  <tr key={m.mes} className="border-t border-[#f5f6f8]">
                    <td className="px-5 py-3.5 font-bold">
                      <Link href={`/comparativos?a=${m.mes}&b=${anterior?.mes ?? m.mes}`} scroll={false} className="hover:underline">
                        {nombreMes(m.mes, true)}
                      </Link>
                      {enCurso && <span className="ml-2 text-xs font-semibold text-[#b48d14]">en curso</span>}
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right font-bold tabular-nums">{pesos(m.ventas)}</td>
                    <td className="py-3.5">
                      <span className="flex justify-end">
                        {anterior && !enCurso ? <Variacion actual={m.ventas} anterior={anterior.ventas} /> : <span className="text-xs font-semibold text-gris">–</span>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right font-semibold tabular-nums text-[#4a5361]">{pesos(egresosDe(m))}</td>
                    <td className={`whitespace-nowrap py-3.5 text-right font-bold tabular-nums ${enCurso ? "" : m.ganancia >= 0 ? "text-gana" : "text-pierde"}`}>{pesos(m.ganancia)}</td>
                    <td className={`whitespace-nowrap py-3.5 text-right font-semibold tabular-nums ${enCurso ? "" : m.ganancia >= 0 ? "text-gana" : "text-pierde"}`}>
                      {porcentaje(m.ventas ? m.ganancia / m.ventas : NaN)}
                    </td>
                    {hayAnioAnterior && (
                      <td className="px-5 py-3.5">
                        <span className="flex justify-end">
                          {previo && !enCurso ? <Variacion actual={m.ventas} anterior={previo.ventas} /> : <span className="text-xs font-semibold text-gris">–</span>}
                        </span>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs font-semibold text-gris">Tocá un mes para compararlo arriba contra el anterior.</p>
      </section>
    </>
  );
}

/** Diferencia de margen en puntos porcentuales. */
function Puntos({ diferencia }: { diferencia: number }) {
  const p = diferencia * 100;
  const plano = Math.abs(p) < 0.05;
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${plano ? "bg-pill text-gris" : p > 0 ? "bg-gana/10 text-gana" : "bg-pierde/10 text-pierde"}`}>
      {p > 0 ? "+" : ""}
      {p.toLocaleString("es-AR", { maximumFractionDigits: 1 })} pts
    </span>
  );
}
