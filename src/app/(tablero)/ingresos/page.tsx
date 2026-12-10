import { Suspense } from "react";
import { connection } from "next/server";
import { Banknote, CalendarClock, ChevronRight, CircleDollarSign, CreditCard, Landmark, ShoppingBag, Smartphone, Wallet, TrendingUp, type LucideIcon } from "lucide-react";
import { Encabezado } from "@/components/encabezado";
import { SelectorPeriodo } from "@/components/selector-periodo";
import { GraficoBarras } from "@/components/grafico-barras";
import { Variacion } from "@/components/variacion";
import { DetalleVentas } from "@/components/detalle-ventas";
import { cobrosPorMedio, diasConVentasPorSemana, mejoresDias, resumenVentas, serieVentas, ventasPorDiaYHora } from "@/lib/ingresos";
import { PRIMER_MES, resolverPeriodo, ultimoDia } from "@/lib/periodo";
import { MESES_CORTOS, nombreMes, pesos } from "@/lib/formato";
import { Luces, LUCES } from "@/components/luces";
import { periodoElegido } from "@/lib/periodo-elegido";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export default function IngresosPage({ searchParams }: PageProps<"/ingresos">) {
  return (
    <Suspense
      fallback={
        <>
          <Encabezado titulo="Ingresos" />
          <div className="grid animate-pulse grid-cols-2 gap-4 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[150px] rounded-[24px] bg-pill" />
            ))}
          </div>
        </>
      }
    >
      <Ingresos searchParams={searchParams} />
    </Suspense>
  );
}

/** Nombre e ícono para cada medio de la caja de Pangea. */
function medio(m: string): { nombre: string; icono: LucideIcon; color: string } {
  const t = m.toLowerCase();
  if (t === "mepa") return { nombre: "Mercado Pago", icono: Smartphone, color: "#3f86c9" };
  if (t === "pesos") return { nombre: "Efectivo en pesos", icono: Banknote, color: "#3a9d68" };
  if (t.startsWith("d")&&t.includes("lar")) return { nombre: "Dólares", icono: CircleDollarSign, color: "#7b5fc0" };
  if (t.includes("tarjeta")) return { nombre: m, icono: CreditCard, color: "#cf7444" };
  if (t.startsWith("tranf") || t.includes("transf")) return { nombre: m.replace(/^Tranf/i, "Transferencia"), icono: Landmark, color: "#4a5361" };
  if (t === "cuenta") return { nombre: "Cuenta", icono: Wallet, color: "#b48d14" };
  return { nombre: m, icono: Banknote, color: "#8a8f98" };
}

const fechaCorta = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;
const diaSemana = (f: string) => DIAS_CORTOS[(new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7];

async function Ingresos({ searchParams }: { searchParams: PageProps<"/ingresos">["searchParams"] }) {
  await connection();
  const p = resolverPeriodo(await periodoElegido((await searchParams).periodo));
  const hastaReal = p.enCurso ? p.fechaHoy : p.hasta;

  const [actual, anterior, serie, celdas, diasSemana, mejores, cobros] = await Promise.all([
    resumenVentas(p.desde, hastaReal),
    p.anterior ? resumenVentas(p.anterior.desde, p.anterior.hasta) : null,
    serieVentas(p.desde, hastaReal, p.esAnual),
    ventasPorDiaYHora(p.desde, hastaReal),
    diasConVentasPorSemana(p.desde, hastaReal),
    mejoresDias(p.desde, hastaReal),
    cobrosPorMedio(p.desde, hastaReal),
  ]);
  const totalCobros = cobros.reduce((s, c) => s + c.total, 0);

  const porDia = (r: { total: number; dias: number } | null) => (r && r.dias ? r.total / r.dias : null);
  const contra = p.anterior ? `${p.anterior.nombre}${p.enCurso ? " (mismos días)" : ""}` : undefined;

  // Serie completa: todos los días del mes (o meses del año) hasta hoy, aunque no haya ventas.
  const valores = new Map(serie.map((s) => [s.clave, s]));
  const claves: string[] = [];
  if (p.esAnual) {
    for (let m = 1; m <= 12; m++) {
      const k = `${p.anio}-${String(m).padStart(2, "0")}`;
      if (k >= PRIMER_MES && k <= p.hoy) claves.push(k);
    }
  } else {
    const fin = Number((p.enCurso ? p.fechaHoy : ultimoDia(p.periodo)).slice(8, 10));
    for (let d = 1; d <= fin; d++) claves.push(`${p.periodo}-${String(d).padStart(2, "0")}`);
  }
  const barras = claves.map((k) => ({
    etiqueta: p.esAnual ? nombreMes(k) : String(Number(k.slice(8))),
    valor: valores.get(k)?.total ?? 0,
    detalle: p.esAnual
      ? `${nombreMes(k, true)} · ${valores.get(k)?.cantidad ?? 0} ventas`
      : `${diaSemana(k)} ${fechaCorta(k)} · ${valores.get(k)?.cantidad ?? 0} ventas`,
  }));

  // Por día de la semana: promedio por cada día que se abrió.
  const fechasPorDia = new Map(diasSemana.map((d) => [d.dia, d.dias]));
  const totalPorDia = new Map<number, { total: number; cantidad: number }>();
  for (const c of celdas) {
    const x = totalPorDia.get(c.dia) ?? { total: 0, cantidad: 0 };
    x.total += c.total;
    x.cantidad += c.cantidad;
    totalPorDia.set(c.dia, x);
  }
  const semana = DIAS.map((nombre, i) => {
    const t = totalPorDia.get(i + 1);
    const n = fechasPorDia.get(i + 1) ?? 0;
    return { etiqueta: DIAS_CORTOS[i], valor: n && t ? t.total / n : 0, detalle: `${nombre} · promedio de ${n} ${n === 1 ? "día" : "días"}` };
  });
  const mejorDia = semana.reduce((a, b) => (b.valor > a.valor ? b : a), semana[0]);

  // Mapa de calor día × hora.
  const horas = celdas.length ? [...new Set(celdas.map((c) => c.hora))].sort((a, b) => a - b) : [];
  const desdeHora = horas[0] ?? 9;
  const hastaHora = horas.at(-1) ?? 21;
  const rangoHoras = Array.from({ length: hastaHora - desdeHora + 1 }, (_, i) => desdeHora + i);
  const celda = new Map(celdas.map((c) => [`${c.dia}-${c.hora}`, c]));
  const maxCelda = Math.max(1, ...celdas.map((c) => c.total));
  const totalPorHora = new Map<number, number>();
  for (const c of celdas) totalPorHora.set(c.hora, (totalPorHora.get(c.hora) ?? 0) + c.total);
  const mejorHora = [...totalPorHora.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const mejorCelda = celdas.reduce<(typeof celdas)[number] | null>((a, b) => (!a || b.total > a.total ? b : a), null);

  const kpis: { titulo: string; valor: string; actual: number; previo: number | null; fondo: string; icono: LucideIcon; nota?: string }[] = [
    { titulo: "Ventas", valor: pesos(actual.total), actual: actual.total, previo: anterior?.total ?? null, fondo: "bg-azul", icono: TrendingUp },
    { titulo: "Cantidad de ventas", valor: actual.cantidad.toLocaleString("es-AR"), actual: actual.cantidad, previo: anterior?.cantidad ?? null, fondo: "bg-lavanda", icono: ShoppingBag },
    {
      titulo: "Venta promedio por día",
      valor: pesos(porDia(actual) ?? 0),
      actual: porDia(actual) ?? 0,
      previo: porDia(anterior),
      fondo: "bg-menta",
      icono: CalendarClock,
      nota: `${actual.dias} días con ventas`,
    },
  ];

  return (
    <>
      <Encabezado titulo="Ingresos" etiqueta={p.nombre}>
        <SelectorPeriodo anios={p.anios} actual={p.periodo} nombre={p.nombre} desde={PRIMER_MES} hoy={p.hoy} />
      </Encabezado>

      {p.enCurso && (
        <p className="-mt-4 mb-6 flex items-center gap-2 text-sm font-semibold text-gris">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#e0a43a]" />
          {p.esAnual ? "Año en curso" : "Mes en curso"}: los números son hasta hoy{p.anterior ? ` y se comparan contra los mismos días de ${p.anterior.nombre}` : ""}.
        </p>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map(({ titulo, valor, actual: a, previo, fondo, icono: Icono, nota }) => {
          const conDetalle = titulo === "Cantidad de ventas" || titulo === "Ventas";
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
                <Variacion actual={a} anterior={previo} contra={contra} />
                {nota && <p className="mt-1.5 text-xs font-semibold text-black/40">{nota}</p>}
                {conDetalle && (
                  <p className="mt-2 flex items-center gap-0.5 text-[11px] font-bold text-black/40 group-hover:text-black/70">
                    ver detalle <ChevronRight size={12} />
                  </p>
                )}
              </div>
            </div>
          );
          return conDetalle ? (
            <DetalleVentas key={titulo} desde={p.desde} hasta={hastaReal} periodo={p.nombre}>
              {tarjeta}
            </DetalleVentas>
          ) : (
            <div key={titulo}>{tarjeta}</div>
          );
        })}
      </div>
      {actual.cantDevoluciones > 0 && (
        <p className="mt-3 text-xs font-semibold text-gris">
          Incluye {actual.cantDevoluciones} {actual.cantDevoluciones === 1 ? "devolución" : "devoluciones"} (notas de crédito) por {pesos(actual.devoluciones)}, ya descontadas de las ventas.
        </p>
      )}

      {/* Evolución */}
      <section className="mt-12">
        <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">{p.esAnual ? "Ventas mes a mes" : "Ventas día por día"}</h2>
        <div className="rounded-[24px] bg-pill p-5 sm:p-6">
          <GraficoBarras datos={barras} alto={260} />
        </div>
      </section>

      {/* Medios de pago */}
      <section className="mt-12">
        <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Cobros por medio de pago</h2>
        <p className="mb-5 text-sm font-semibold text-gris">Aproximado: sale de la caja de Pangea, que se carga por día y no por cada venta.</p>
        <div className="rounded-[24px] bg-pill p-5 sm:p-7">
          {cobros.length === 0 ? (
            <p className="py-8 text-center text-sm font-semibold text-gris">No hay movimientos de caja en este período.</p>
          ) : (
            <>
              <ul className="space-y-4">
                {cobros.map((c) => {
                  const { nombre, icono: Icono, color } = medio(c.medio);
                  const parte = c.total / totalCobros;
                  return (
                    <li key={c.medio} className="flex items-center gap-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                        <Icono size={20} strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="truncate font-bold">{nombre}</p>
                          <p className="whitespace-nowrap font-extrabold tabular-nums">
                            {pesos(c.total)} <span className="ml-1 text-sm font-bold text-gris">{(parte * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%</span>
                          </p>
                        </div>
                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white">
                          <div className="h-full rounded-full" style={{ width: `${Math.max(1, parte * 100)}%`, background: color }} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 border-t border-black/5 pt-4 text-xs font-semibold text-gris">
                Entradas de caja: {pesos(totalCobros)} · Ventas facturadas: {pesos(actual.total)}. No coinciden exacto porque en la caja también entran cobros de cuentas, cambios de moneda o días cargados juntos.
              </p>
            </>
          )}
        </div>
      </section>

      <div className="mt-12 grid gap-x-6 gap-y-12 lg:grid-cols-[1fr_1.4fr]">
        {/* Día de la semana */}
        <section>
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Por día de la semana</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Promedio vendido cada día que se abrió</p>
          <div className="rounded-[24px] bg-lavanda/60 p-5 sm:p-6">
            <GraficoBarras datos={semana} alto={230} color="#cfc3ef" conEje={false} />
          </div>
        </section>

        {/* Mapa de calor */}
        <section className="min-w-0">
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Por día y hora</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Más oscuro es más venta. Pasá el mouse por un cuadro para ver el monto.</p>
          <div className="barra-moderna overflow-x-auto rounded-[24px] bg-pill p-5 sm:p-6">
            {celdas.length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-gris">No hay ventas en este período.</p>
            ) : (
              <table className="w-full min-w-[520px] border-separate border-spacing-1 text-[11px] font-bold">
                <thead>
                  <tr>
                    <th />
                    {rangoHoras.map((h) => (
                      <th key={h} className="pb-1 font-bold text-gris">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DIAS_CORTOS.map((d, i) => (
                    <tr key={d}>
                      <th className="pr-2 text-left font-bold text-[#4a5361]">{d}</th>
                      {rangoHoras.map((h) => {
                        const c = celda.get(`${i + 1}-${h}`);
                        const fuerza = c ? Math.max(0.08, c.total / maxCelda) : 0;
                        return (
                          <td
                            key={h}
                            title={c ? `${DIAS[i]} de ${h} a ${h + 1} h: ${pesos(c.total)} en ${c.cantidad} ventas` : `${DIAS[i]} de ${h} a ${h + 1} h: sin ventas`}
                            className="h-8 min-w-6 rounded-md"
                            style={{ background: c ? `rgba(40, 92, 160, ${fuerza})` : "rgba(255,255,255,0.7)" }}
                          />
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Lo más fuerte */}
      <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="relative overflow-hidden rounded-[28px] bg-[#222] p-7 text-white">
          <p className="text-xs font-bold uppercase tracking-wide text-white/50">Lo más fuerte del período</p>
          <ul className="mt-4 space-y-4 text-[15px]">
            <li>
              <p className="text-white/55">Mejor día de la semana</p>
              <p className="text-[20px] font-extrabold">{mejorDia.valor ? `${DIAS[DIAS_CORTOS.indexOf(mejorDia.etiqueta)]} · ${pesos(mejorDia.valor)} promedio` : "–"}</p>
            </li>
            <li>
              <p className="text-white/55">Mejor franja horaria</p>
              <p className="text-[20px] font-extrabold">{mejorHora != null ? `de ${mejorHora} a ${mejorHora + 1} h` : "–"}</p>
            </li>
            <li>
              <p className="text-white/55">Momento pico</p>
              <p className="text-[20px] font-extrabold">{mejorCelda ? `${DIAS[mejorCelda.dia - 1]} de ${mejorCelda.hora} a ${mejorCelda.hora + 1} h` : "–"}</p>
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">Los días que más se vendió</h2>
          <ol className="space-y-2">
            {mejores.map((d, i) => (
              <li key={d.fecha} className="flex items-center gap-4 rounded-2xl bg-pill px-4 py-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${i === 0 ? "bg-tinta text-white" : "bg-white"}`}>
                  {i + 1}
                </span>
                <span className="flex-1">
                  <span className="block font-bold">
                    {DIAS[(new Date(`${d.fecha}T12:00:00Z`).getUTCDay() + 6) % 7]} {Number(d.fecha.slice(8))} de {MESES_CORTOS[Number(d.fecha.slice(5, 7)) - 1].toLowerCase()}
                  </span>
                  <span className="block text-xs font-semibold text-gris">{d.cantidad} ventas</span>
                </span>
                <span className="font-extrabold tabular-nums">{pesos(d.total)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
