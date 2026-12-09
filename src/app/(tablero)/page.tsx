import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { estadoDeResultados, movimientos, ultimaSincronizacion, GRUPOS, type Mes } from "@/lib/resultados";
import { ESTILO_GRUPO } from "@/lib/grupos";
import { calcularAvisos } from "@/lib/avisos";
import { nombreMes, pesos, porcentaje } from "@/lib/formato";
import { Encabezado } from "@/components/encabezado";
import { GraficoResultado } from "@/components/grafico-resultado";
import { SelectorPeriodo, type OpcionPeriodo } from "@/components/selector-periodo";
import { Avisos } from "@/components/avisos";
import { GastosPorGrupo } from "@/components/gastos-por-grupo";

const ANIO = 2026;
const ZONA = "America/Argentina/Buenos_Aires";

export default function ResumenPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Resumen searchParams={searchParams} />
    </Suspense>
  );
}

function Cargando() {
  return (
    <>
      <Encabezado titulo="Resumen" />
      <div className="grid animate-pulse gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="h-[300px] rounded-[24px] bg-azul" />
        <div className="h-[300px] rounded-[24px] bg-pill" />
      </div>
    </>
  );
}

/** "2026-11" → "2026-11-30" */
const ultimoDia = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

const egresosDe = (m: Mes) => GRUPOS.reduce((s, g) => s + m.grupos[g], 0) + m.sinGrupo;

function sumar(meses: Mes[]): Mes {
  return {
    mes: "anual",
    ventas: meses.reduce((s, m) => s + m.ventas, 0),
    grupos: Object.fromEntries(GRUPOS.map((g) => [g, meses.reduce((s, m) => s + m.grupos[g], 0)])) as Mes["grupos"],
    sinGrupo: meses.reduce((s, m) => s + m.sinGrupo, 0),
    ganancia: meses.reduce((s, m) => s + m.ganancia, 0),
  };
}

async function Resumen({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection(); // datos siempre frescos
  const [meses, sync, params] = await Promise.all([estadoDeResultados(ANIO), ultimaSincronizacion(), searchParams]);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: ZONA }).slice(0, 7);

  // Período elegido: un mes ("2026-11") o el año ("anual"). Por defecto, el último mes cerrado.
  const pedido = typeof params.periodo === "string" ? params.periodo : undefined;
  const ultimoCerrado = meses.filter((m) => m.mes < hoy).at(-1)?.mes ?? meses.at(-1)?.mes ?? "anual";
  const periodo = pedido === "anual" || meses.some((m) => m.mes === pedido) ? pedido! : ultimoCerrado;
  const esAnual = periodo === "anual";

  const datos = esAnual ? sumar(meses) : meses.find((m) => m.mes === periodo)!;
  const nombrePeriodo = esAnual ? `Año ${ANIO}` : `${nombreMes(periodo, true)} ${ANIO}`;
  const desde = esAnual ? `${ANIO}-01-01` : `${periodo}-01`;
  const hasta = esAnual ? `${ANIO}-12-31` : ultimoDia(periodo);
  const movs = await movimientos(desde, hasta);
  const avisos = calcularAvisos(meses, periodo, hoy);
  const egresos = egresosDe(datos);
  const gano = datos.ganancia >= 0;

  const opciones: OpcionPeriodo[] = [
    { valor: "anual", nombre: `Año ${ANIO}` },
    ...[...meses].reverse().map((m) => ({
      valor: m.mes,
      nombre: `${nombreMes(m.mes, true)} ${ANIO}`,
      detalle: m.mes === hoy ? "en curso" : undefined,
    })),
  ];

  return (
    <>
      <Encabezado titulo="Resumen">
        <SelectorPeriodo opciones={opciones} actual={periodo} />
        <Avisos avisos={avisos} periodo={nombrePeriodo} />
      </Encabezado>

      {/* Fila 1: gráfico del año + resultado del período */}
      <div className="grid gap-x-6 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
        <section className="flex flex-col">
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Resultado {ANIO}</h2>
          <div className="flex-1">
            <GraficoResultado
              destacado={esAnual ? undefined : nombreMes(periodo, true)}
              datos={meses.map((m) => ({
                mes: nombreMes(m.mes, true),
                ganancia: m.ganancia,
                ventas: m.ventas,
                egresos: egresosDe(m),
              }))}
            />
          </div>
        </section>

        <section className="flex flex-col">
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">{nombrePeriodo}</h2>
          <div className="relative flex-1">
            <div className="absolute inset-x-6 -bottom-3 h-full rounded-[28px] bg-[#ececec]" aria-hidden />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[28px] bg-[#222] px-7 pb-7 pt-7 text-white">
              <TarjetasDecorativas />
              <p className="relative text-[15px] font-semibold text-white/60">
                {esAnual ? "En lo que va del año" : periodo === hoy ? "En lo que va del mes" : "En el mes"}
              </p>
              <p className="relative mt-2 text-[30px] font-bold leading-[1.2] tracking-tight">
                <span className={`inline-block -rotate-2 rounded-xl border-2 px-2 text-[26px] font-extrabold italic ${gano ? "border-[#8fe0ad] text-[#8fe0ad]" : "border-[#ff9a92] text-[#ff9a92]"}`}>
                  {gano ? "ganamos" : "perdimos"}
                </span>{" "}
                <span className="whitespace-nowrap">{pesos(Math.abs(datos.ganancia))}</span>
              </p>
              <dl className="relative mt-6 grid max-w-[340px] grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-white/50">Ventas</dt>
                  <dd className="mt-0.5 font-bold">{pesos(datos.ventas)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-white/50">Egresos</dt>
                  <dd className="mt-0.5 font-bold">{pesos(egresos)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-white/50">Margen</dt>
                  <dd className={`mt-0.5 font-bold ${gano ? "text-[#8fe0ad]" : "text-[#ff9a92]"}`}>{porcentaje(datos.ganancia / datos.ventas)}</dd>
                </div>
              </dl>
              <a
                href="#estado"
                className="relative mt-auto inline-block self-start rounded-full bg-[#bfdcf7] px-6 py-3 text-sm font-bold text-tinta shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition hover:bg-[#d3e7fa]"
                style={{ marginTop: "max(1.75rem, auto)" }}
              >
                Ver estado de resultados
              </a>
            </div>
          </div>
        </section>
      </div>

      {/* Fila 2: gastos por grupo del período */}
      <section className="mt-12">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Gastos por grupo · {nombrePeriodo}</h2>
        <GastosPorGrupo movimientos={movs} ventas={datos.ventas} periodo={nombrePeriodo} />
      </section>

      {/* Fila 3: mes a mes (tocá un mes para elegirlo) */}
      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[22px] font-extrabold tracking-tight">Mes a mes</h2>
          <span className="text-xs font-bold text-gris">Tocá un mes para verlo en detalle</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold text-gris">
                <th className="pb-3 pl-2 font-semibold">Mes</th>
                <th className="pb-3 text-right font-semibold">Ventas</th>
                <th className="pb-3 text-right font-semibold">Egresos</th>
                <th className="pb-3 text-right font-semibold">Ganancia</th>
                <th className="pb-3 pr-2 text-right font-semibold">Margen</th>
              </tr>
            </thead>
            <tbody>
              {meses.map((m) => {
                const color = m.ganancia >= 0 ? "text-gana" : "text-pierde";
                const activo = m.mes === periodo;
                const href = `/?periodo=${m.mes}`;
                return (
                  <tr key={m.mes} className={`transition ${activo ? "bg-pill" : "hover:bg-[#fafbfc]"}`}>
                    <td className="rounded-l-2xl py-2 pl-2">
                      <Link href={href} scroll={false} className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tinta text-[11px] font-extrabold uppercase text-white">
                          {nombreMes(m.mes)}
                        </span>
                        <span>
                          <span className="block font-bold">{nombreMes(m.mes, true)}</span>
                          <span className="block text-xs font-semibold text-gris">{m.mes === hoy ? "en curso" : ANIO}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-2 text-right font-bold tabular-nums"><Link href={href} scroll={false} className="block">{pesos(m.ventas)}</Link></td>
                    <td className="py-2 text-right font-semibold tabular-nums text-[#4a5361]"><Link href={href} scroll={false} className="block">{pesos(egresosDe(m))}</Link></td>
                    <td className={`py-2 text-right font-bold tabular-nums ${color}`}><Link href={href} scroll={false} className="block">{pesos(m.ganancia)}</Link></td>
                    <td className={`rounded-r-2xl py-2 pr-2 text-right font-semibold tabular-nums ${color}`}><Link href={href} scroll={false} className="block">{porcentaje(m.ganancia / m.ventas)}</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Estado de resultados completo */}
      <section id="estado" className="mt-14 scroll-mt-6">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Estado de resultados {ANIO}</h2>
        <div className="overflow-x-auto rounded-[24px] bg-pill p-2">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 rounded-[18px] bg-white text-sm tabular-nums">
            <thead>
              <tr className="text-xs font-semibold text-gris">
                <th className="sticky left-0 rounded-tl-[18px] bg-white px-4 py-3 text-left font-semibold">Concepto</th>
                {meses.map((m) => (
                  <th key={m.mes} className={`px-3 py-3 text-right font-semibold ${m.mes === periodo ? "text-tinta" : ""}`}>{nombreMes(m.mes)}</th>
                ))}
                <th className="rounded-tr-[18px] px-4 py-3 text-right font-bold text-tinta">Total</th>
              </tr>
            </thead>
            <tbody>
              <FilaEstado etiqueta="Ventas" valores={meses.map((m) => m.ventas)} fuerte />
              {GRUPOS.map((g) => (
                <FilaEstado key={g} etiqueta={g} punto={ESTILO_GRUPO[g].fondo} valores={meses.map((m) => -m.grupos[g])} />
              ))}
              {meses.some((m) => m.sinGrupo) && <FilaEstado etiqueta="Sin grupo" valores={meses.map((m) => -m.sinGrupo)} />}
              <FilaEstado etiqueta="Ganancia neta" valores={meses.map((m) => m.ganancia)} fuerte color />
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs font-semibold text-gris">
          Datos de Pangea (solo lectura).{" "}
          {sync
            ? `Última actualización: ${sync.toLocaleString("es-AR", { timeZone: ZONA, dateStyle: "short", timeStyle: "short" })}.`
            : "Todavía no hubo ninguna actualización."}{" "}
          Ventas con IVA incluido; el IVA pagado está dentro de Impuestos.
        </p>
      </section>
    </>
  );
}

function FilaEstado({
  etiqueta, valores, fuerte, color, punto,
}: { etiqueta: string; valores: number[]; fuerte?: boolean; color?: boolean; punto?: string }) {
  const todos = [...valores, valores.reduce((s, v) => s + v, 0)];
  return (
    <tr>
      <td className={`sticky left-0 whitespace-nowrap border-t border-[#f0f1f4] bg-white px-4 py-3 ${fuerte ? "font-extrabold" : "font-semibold text-[#4a5361]"}`}>
        <span className="flex items-center gap-2">
          {punto && <span className={`h-3 w-3 rounded-full ${punto}`} />}
          {etiqueta}
        </span>
      </td>
      {todos.map((v, i) => (
        <td
          key={i}
          className={`whitespace-nowrap border-t border-[#f0f1f4] px-3 py-3 text-right ${fuerte ? "font-bold" : "font-medium text-[#4a5361]"} ${i === todos.length - 1 ? "px-4 font-extrabold" : ""} ${color ? (v >= 0 ? "text-gana" : "text-pierde") : ""}`}
        >
          {pesos(v)}
        </td>
      ))}
    </tr>
  );
}

function TarjetasDecorativas() {
  return (
    <svg className="pointer-events-none absolute -bottom-6 -right-10 h-[230px] w-[250px]" viewBox="0 0 250 230" fill="none" aria-hidden>
      <rect x="70" y="30" width="190" height="130" rx="14" transform="rotate(-14 70 30)" stroke="white" strokeOpacity="0.55" strokeWidth="1.2" />
      <rect x="60" y="60" width="190" height="130" rx="14" transform="rotate(-10 60 60)" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
      <rect x="55" y="92" width="190" height="130" rx="14" transform="rotate(-6 55 92)" stroke="white" strokeOpacity="0.3" strokeWidth="1.2" />
    </svg>
  );
}
