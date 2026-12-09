import { Suspense } from "react";
import { connection } from "next/server";
import { estadoDeResultados, ultimaSincronizacion, GRUPOS, type Mes } from "@/lib/resultados";

const ANIO = 2026;
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const ZONA = "America/Argentina/Buenos_Aires";

const pesos = (n: number) =>
  n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const porcentaje = (n: number) =>
  Number.isFinite(n) ? `${(n * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%` : "–";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-vino">Vinoteca Florio</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">¿Ganamos o perdemos? · {ANIO}</h1>
        <p className="mt-1 text-sm opacity-70">
          Ventas − Mercadería − Personal − Estructura − Comisiones − Impuestos = Ganancia neta
        </p>
      </header>
      <Suspense fallback={<p className="opacity-60">Cargando números…</p>}>
        <Tablero />
      </Suspense>
    </main>
  );
}

async function Tablero() {
  await connection(); // datos siempre frescos de la base
  const [meses, sync] = await Promise.all([estadoDeResultados(ANIO), ultimaSincronizacion()]);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: ZONA }).slice(0, 7);

  const total: Mes = {
    mes: "total",
    ventas: meses.reduce((s, m) => s + m.ventas, 0),
    grupos: Object.fromEntries(
      GRUPOS.map((g) => [g, meses.reduce((s, m) => s + m.grupos[g], 0)]),
    ) as Mes["grupos"],
    sinGrupo: meses.reduce((s, m) => s + m.sinGrupo, 0),
    ganancia: meses.reduce((s, m) => s + m.ganancia, 0),
  };
  const ultimoCerrado = [...meses].reverse().find((m) => m.mes < hoy);

  return (
    <>
      <section className="mb-6 grid gap-3 sm:grid-cols-3">
        <Tarjeta titulo={`Ganancia neta ${ANIO} (acumulada)`} valor={total.ganancia} detalle={`Margen ${porcentaje(total.ganancia / total.ventas)} sobre ventas`} />
        {ultimoCerrado && (
          <Tarjeta
            titulo={`Último mes cerrado · ${nombreMes(ultimoCerrado.mes)}`}
            valor={ultimoCerrado.ganancia}
            detalle={`Ventas ${pesos(ultimoCerrado.ventas)}`}
          />
        )}
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <p className="text-sm opacity-70">Meses con ganancia</p>
          <p className="mt-1 text-2xl font-semibold">
            {meses.filter((m) => m.mes < hoy && m.ganancia >= 0).length} de {meses.filter((m) => m.mes < hoy).length}
          </p>
          <p className="mt-1 text-sm opacity-70">sin contar el mes en curso</p>
        </div>
      </section>

      <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
        <table className="w-full min-w-[900px] border-collapse text-sm tabular-nums">
          <thead>
            <tr className="bg-black/[.03] dark:bg-white/[.04]">
              <th className="sticky left-0 whitespace-nowrap bg-background px-3 py-2 text-left font-medium">Concepto</th>
              {meses.map((m) => (
                <th key={m.mes} className="px-3 py-2 text-right font-medium">
                  {nombreMes(m.mes)}
                  {m.mes === hoy && <span className="block text-xs font-normal opacity-60">en curso</span>}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            <Fila etiqueta="Ventas" valores={[...meses, total].map((m) => m.ventas)} negrita />
            {GRUPOS.map((g) => (
              <Fila key={g} etiqueta={`− ${g}`} valores={[...meses, total].map((m) => m.grupos[g])} suave />
            ))}
            {total.sinGrupo !== 0 && (
              <Fila etiqueta="− Sin grupo asignado" valores={[...meses, total].map((m) => m.sinGrupo)} suave />
            )}
            <tr className="border-t-2 border-black/20 dark:border-white/20">
              <td className="sticky left-0 whitespace-nowrap bg-background px-3 py-2 font-semibold">= Ganancia neta</td>
              {[...meses, total].map((m) => (
                <td key={m.mes} className={`px-3 py-2 text-right font-semibold ${m.ganancia >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
                  {pesos(m.ganancia)}
                </td>
              ))}
            </tr>
            <Fila etiqueta="Margen" valores={[...meses, total].map((m) => m.ganancia / m.ventas)} formato={porcentaje} suave />
          </tbody>
        </table>
      </div>

      <footer className="mt-4 space-y-1 text-xs opacity-60">
        <p>
          Datos de Pangea (solo lectura).{" "}
          {sync
            ? `Última actualización: ${sync.toLocaleString("es-AR", { timeZone: ZONA, dateStyle: "short", timeStyle: "short" })}.`
            : "Todavía no hubo ninguna actualización."}
        </p>
        <p>Ventas con IVA incluido; el IVA pagado figura dentro de Impuestos. Los gastos se empezaron a anotar completos hace poco, así que los primeros meses pueden mostrar más ganancia de la real.</p>
      </footer>
    </>
  );
}

function nombreMes(mes: string) {
  return MESES[Number(mes.slice(5, 7)) - 1];
}

function Tarjeta({ titulo, valor, detalle }: { titulo: string; valor: number; detalle: string }) {
  return (
    <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
      <p className="text-sm opacity-70">{titulo}</p>
      <p className={`mt-1 text-2xl font-semibold ${valor >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
        {valor >= 0 ? "Ganamos " : "Perdimos "}
        {pesos(Math.abs(valor))}
      </p>
      <p className="mt-1 text-sm opacity-70">{detalle}</p>
    </div>
  );
}

function Fila({
  etiqueta,
  valores,
  negrita,
  suave,
  formato = pesos,
}: {
  etiqueta: string;
  valores: number[];
  negrita?: boolean;
  suave?: boolean;
  formato?: (n: number) => string;
}) {
  return (
    <tr className="border-t border-black/5 dark:border-white/5">
      <td className={`sticky left-0 whitespace-nowrap bg-background px-3 py-2 ${negrita ? "font-semibold" : ""} ${suave ? "opacity-80" : ""}`}>{etiqueta}</td>
      {valores.map((v, i) => (
        <td key={i} className={`px-3 py-2 text-right ${negrita ? "font-semibold" : ""} ${suave ? "opacity-80" : ""} ${i === valores.length - 1 ? "font-semibold" : ""}`}>
          {formato(v)}
        </td>
      ))}
    </tr>
  );
}
