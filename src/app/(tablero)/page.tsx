import { Suspense } from "react";
import { connection } from "next/server";
import {
  Building2, CreditCard, Landmark, MoreVertical, Package, Users, type LucideIcon,
} from "lucide-react";
import { estadoDeResultados, ultimaSincronizacion, GRUPOS, type Grupo, type Mes } from "@/lib/resultados";
import { nombreMes, pesos, pesosCorto, porcentaje } from "@/lib/formato";
import { Encabezado } from "@/components/encabezado";
import { GraficoResultado } from "@/components/grafico-resultado";

const ANIO = 2026;
const ZONA = "America/Argentina/Buenos_Aires";

const ESTILO_GRUPO: Record<Grupo, { fondo: string; texto: string; icono: LucideIcon }> = {
  Mercadería: { fondo: "bg-lavanda", texto: "text-[#8b6fc9]", icono: Package },
  Personal: { fondo: "bg-menta", texto: "text-gana", icono: Users },
  Estructura: { fondo: "bg-amarillo", texto: "text-[#c9a227]", icono: Building2 },
  Comisiones: { fondo: "bg-celeste", texto: "text-[#4a8fcf]", icono: CreditCard },
  Impuestos: { fondo: "bg-durazno", texto: "text-[#d98250]", icono: Landmark },
};

export default function ResumenPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Resumen />
    </Suspense>
  );
}

function Cargando() {
  return (
    <>
      <Encabezado titulo="Resumen" />
      <div className="grid animate-pulse gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="h-[300px] rounded-[24px] bg-azul" />
        <div className="h-[300px] rounded-[24px] bg-pill" />
      </div>
    </>
  );
}

async function Resumen() {
  await connection(); // datos siempre frescos
  const [meses, sync] = await Promise.all([estadoDeResultados(ANIO), ultimaSincronizacion()]);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: ZONA }).slice(0, 7);

  const egresosDe = (m: Mes) => GRUPOS.reduce((s, g) => s + m.grupos[g], 0) + m.sinGrupo;
  const ventasAnio = meses.reduce((s, m) => s + m.ventas, 0);
  const totalGrupo = (g: Grupo) => meses.reduce((s, m) => s + m.grupos[g], 0);
  const cerrados = meses.filter((m) => m.mes < hoy);
  const ultimo = cerrados.at(-1);

  const avisos: { titulo: string; texto: string }[] = [];
  const conPerdida = cerrados.filter((m) => m.ganancia < 0);
  if (conPerdida.length) {
    avisos.push({
      titulo: `${conPerdida.map((m) => nombreMes(m.mes, true)).join(", ")} con pérdida`,
      texto: conPerdida.map((m) => `${nombreMes(m.mes, true)}: ${pesosCorto(m.ganancia)}`).join(" · "),
    });
  }
  avisos.push({
    titulo: "Gastos incompletos",
    texto: "Comisiones e Impuestos se anotan completos recién desde noviembre. Los meses anteriores pueden mostrar más ganancia de la real.",
  });

  return (
    <>
      <Encabezado titulo="Resumen" avisos={avisos.length} />

      {/* Fila de arriba: resultado + grupos */}
      <div className="grid gap-x-6 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
        <section className="flex flex-col">
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Resultado</h2>
          <div className="flex-1">
            <GraficoResultado
              datos={meses.map((m) => ({
                mes: nombreMes(m.mes, true),
                ganancia: m.ganancia,
                ventas: m.ventas,
                egresos: egresosDe(m),
              }))}
            />
          </div>
        </section>

        <section className="min-w-0">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-[22px] font-extrabold tracking-tight">Gastos por grupo</h2>
            <span className="text-xs font-bold text-gris">deslizá →</span>
          </div>
          <div className="sin-barra -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-1">
            {GRUPOS.map((g) => {
              const { fondo, texto, icono: Icono } = ESTILO_GRUPO[g];
              const total = totalGrupo(g);
              return (
                <article key={g} className={`flex h-[260px] w-[170px] shrink-0 snap-start flex-col rounded-[24px] p-5 ${fondo}`}>
                  <div className="flex items-start justify-between">
                    <p className="text-[21px] font-extrabold leading-tight tracking-tight">{pesosCorto(total)}</p>
                    <MoreVertical size={18} className="mt-1 shrink-0 text-black/30" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#4a5361]">{g}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Icono size={22} strokeWidth={1.9} />
                    </span>
                    <span className={`text-sm font-bold ${texto}`}>{porcentaje(total / ventasAnio)}</span>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-3 text-xs font-semibold text-gris">Total 2026 y porcentaje sobre las ventas.</p>
        </section>
      </div>

      {/* Fila de abajo: meses + avisos */}
      <div className="mt-12 grid gap-x-8 gap-y-10 xl:grid-cols-[1.35fr_1fr]">
        <section id="meses" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[22px] font-extrabold tracking-tight">
              {ultimo
                ? <>{nombreMes(ultimo.mes, true)} {ultimo.ganancia >= 0 ? "ganó" : "perdió"} <span className={ultimo.ganancia >= 0 ? "text-gana" : "text-pierde"}>{pesosCorto(Math.abs(ultimo.ganancia))}</span></>
                : "Mes a mes"}
            </h2>
            <span className="rounded-full bg-pill px-4 py-2 text-sm font-bold">Mes a mes · {ANIO}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-gris">
                  <th className="pb-3 font-semibold">Mes</th>
                  <th className="pb-3 text-right font-semibold">Ventas</th>
                  <th className="pb-3 text-right font-semibold">Egresos</th>
                  <th className="pb-3 text-right font-semibold">Ganancia</th>
                  <th className="pb-3 text-right font-semibold">Margen</th>
                </tr>
              </thead>
              <tbody>
                {meses.map((m) => {
                  const enCurso = m.mes === hoy;
                  const color = m.ganancia >= 0 ? "text-gana" : "text-pierde";
                  return (
                    <tr key={m.mes}>
                      <td className="py-2.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tinta text-[11px] font-extrabold uppercase text-white">
                            {nombreMes(m.mes)}
                          </span>
                          <span>
                            <span className="block font-bold">{nombreMes(m.mes, true)}</span>
                            <span className="block text-xs font-semibold text-gris">{enCurso ? "en curso" : ANIO}</span>
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">{pesos(m.ventas)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-[#4a5361]">{pesos(egresosDe(m))}</td>
                      <td className={`py-2.5 text-right font-bold tabular-nums ${color}`}>{pesos(m.ganancia)}</td>
                      <td className={`py-2.5 text-right font-semibold tabular-nums ${color}`}>{porcentaje(m.ganancia / m.ventas, true)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="avisos" className="relative self-start">
          <div className="absolute inset-x-6 -bottom-4 h-full rounded-[28px] bg-[#ececec]" aria-hidden />
          <div className="relative overflow-hidden rounded-[28px] bg-[#222] px-7 pb-8 pt-8 text-white">
            <TarjetasDecorativas />
            <p className="relative text-[28px] font-bold leading-[1.25] tracking-tight">
              Ojo con estos{" "}
              <span className="inline-block -rotate-3 rounded-xl border-2 border-white px-2 text-[24px] font-extrabold italic leading-snug text-[#d9cdf7]">
                {avisos.length}
              </span>{" "}
              avisos del tablero
            </p>
            <ul className="relative mt-5 space-y-4">
              {avisos.map((a) => (
                <li key={a.titulo}>
                  <p className="text-[15px] font-bold">{a.titulo}</p>
                  <p className="mt-1 max-w-[340px] text-sm font-medium leading-relaxed text-white/70">{a.texto}</p>
                </li>
              ))}
            </ul>
            <a
              href="#estado"
              className="relative mt-7 inline-block rounded-full bg-[#bfdcf7] px-6 py-3 text-sm font-bold text-tinta shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition hover:bg-[#d3e7fa]"
            >
              Ver el detalle
            </a>
          </div>
        </section>
      </div>

      {/* Estado de resultados completo */}
      <section id="estado" className="mt-14">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Estado de resultados</h2>
        <div className="overflow-x-auto rounded-[24px] bg-pill p-2">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 rounded-[18px] bg-white text-sm tabular-nums">
            <thead>
              <tr className="text-xs font-semibold text-gris">
                <th className="sticky left-0 rounded-tl-[18px] bg-white px-4 py-3 text-left font-semibold">Concepto</th>
                {meses.map((m) => (
                  <th key={m.mes} className="px-3 py-3 text-right font-semibold">{nombreMes(m.mes)}</th>
                ))}
                <th className="rounded-tr-[18px] px-4 py-3 text-right font-bold text-tinta">Total</th>
              </tr>
            </thead>
            <tbody>
              <FilaEstado etiqueta="Ventas" valores={meses.map((m) => m.ventas)} fuerte />
              {GRUPOS.map((g) => (
                <FilaEstado key={g} etiqueta={g} punto={ESTILO_GRUPO[g].fondo} valores={meses.map((m) => -m.grupos[g])} />
              ))}
              {meses.some((m) => m.sinGrupo) && (
                <FilaEstado etiqueta="Sin grupo" valores={meses.map((m) => -m.sinGrupo)} />
              )}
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
