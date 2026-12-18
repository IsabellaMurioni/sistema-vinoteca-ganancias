import { Suspense } from "react";
import { connection } from "next/server";
import { Boxes, Crown, Package, TrendingUp, Trophy, type LucideIcon } from "lucide-react";
import { Encabezado } from "@/components/encabezado";
import { SelectorPeriodo } from "@/components/selector-periodo";
import { Variacion } from "@/components/variacion";
import { TablaRanking } from "@/components/tabla-ranking";
import { Luces, LUCES } from "@/components/luces";
import { ventasPorProducto, type ProductoVendido } from "@/lib/productos";
import { codigosConImagen } from "@/lib/imagenes";
import { Botella } from "@/components/botella";
import { PRIMER_MES, resolverPeriodo } from "@/lib/periodo";
import { periodoElegido } from "@/lib/periodo-elegido";
import { pesos, porcentaje } from "@/lib/formato";

export default function RankingPage({ searchParams }: PageProps<"/ranking">) {
  return (
    <Suspense
      fallback={
        <>
          <Encabezado titulo="Ranking" />
          <div className="grid animate-pulse grid-cols-2 gap-4 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[150px] rounded-[24px] bg-pill" />
            ))}
          </div>
        </>
      }
    >
      <Ranking searchParams={searchParams} />
    </Suspense>
  );
}

const totales = (ps: ProductoVendido[]) => {
  const unidades = ps.reduce((s, p) => s + p.unidades, 0);
  const ventas = ps.reduce((s, p) => s + p.ventas, 0);
  const conCosto = ps.filter((p) => p.costo !== null);
  const costo = conCosto.reduce((s, p) => s + (p.costo ?? 0), 0);
  const ventasConCosto = conCosto.reduce((s, p) => s + p.ventas, 0);
  return { unidades, ventas, costo, ganancia: ventasConCosto - costo, margen: ventasConCosto ? (ventasConCosto - costo) / ventasConCosto : 0 };
};

async function Ranking({ searchParams }: { searchParams: PageProps<"/ranking">["searchParams"] }) {
  await connection();
  const p = resolverPeriodo(await periodoElegido((await searchParams).periodo));
  const hastaReal = p.enCurso ? p.fechaHoy : p.hasta;
  const [productos, anteriores] = await Promise.all([
    ventasPorProducto(p.desde, hastaReal),
    p.anterior ? ventasPorProducto(p.anterior.desde, p.anterior.hasta) : null,
  ]);
  const t = totales(productos);
  const ta = anteriores ? totales(anteriores) : null;
  const contra = p.anterior ? `${p.anterior.nombre}${p.enCurso ? " (mismos días)" : ""}` : undefined;

  const top = productos.slice(0, 10);
  const maxUnidades = Math.max(1, ...top.map((x) => x.unidades));
  const masGanancia = [...productos].filter((x) => x.ganancia !== null).sort((a, b) => (b.ganancia ?? 0) - (a.ganancia ?? 0)).slice(0, 7);
  const maxGanancia = Math.max(1, ...masGanancia.map((x) => x.ganancia ?? 0));
  const puestoAnterior = new Map((anteriores ?? []).map((x, i) => [x.codigo, i + 1]));
  const lider = productos[0];
  const fotos = new Set(codigosConImagen());
  const podio = [productos[1], productos[0], productos[2]].filter(Boolean);

  const kpis: { titulo: string; valor: string; actual: number; previo: number | null; fondo: string; icono: LucideIcon; nota?: string }[] = [
    { titulo: "Unidades vendidas", valor: t.unidades.toLocaleString("es-AR"), actual: t.unidades, previo: ta?.unidades ?? null, fondo: "bg-azul", icono: Boxes, nota: `${productos.length} productos distintos` },
    {
      titulo: "El más vendido",
      valor: lider?.producto ?? "—",
      actual: lider?.unidades ?? 0,
      previo: null,
      fondo: "bg-amarillo",
      icono: Crown,
      nota: lider ? `${lider.unidades.toLocaleString("es-AR")} unidades · ${porcentaje(lider.unidades / t.unidades)} del total` : undefined,
    },
    { titulo: "Costo de lo vendido", valor: pesos(t.costo), actual: t.costo, previo: ta?.costo ?? null, fondo: "bg-lavanda", icono: Package, nota: t.ventas ? `${porcentaje(t.costo / t.ventas)} de lo vendido` : undefined },
    { titulo: "Ganancia bruta", valor: pesos(t.ganancia), actual: t.ganancia, previo: ta?.ganancia ?? null, fondo: "bg-menta", icono: TrendingUp, nota: `Margen ${porcentaje(t.margen)}, antes de gastos` },
  ];

  return (
    <>
      <Encabezado titulo="Ranking" etiqueta={p.nombre}>
        <SelectorPeriodo anios={p.anios} actual={p.periodo} nombre={p.nombre} desde={PRIMER_MES} hoy={p.hoy} />
      </Encabezado>

      {p.enCurso && (
        <p className="-mt-4 mb-6 flex items-center gap-2 text-sm font-semibold text-gris">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#e0a43a]" />
          {p.esAnual ? "Año en curso" : "Mes en curso"}: los números son hasta hoy{p.anterior ? ` y se comparan contra los mismos días de ${p.anterior.nombre}` : ""}.
        </p>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ titulo, valor, actual, previo, fondo, icono: Icono, nota }, i) => (
          <div key={titulo} className={`anim-aparecer relative isolate flex min-h-[170px] flex-col overflow-hidden rounded-[24px] p-6 ${fondo}`} style={{ animationDelay: `${i * 80}ms` }}>
            {LUCES[fondo] && <Luces colores={LUCES[fondo]} />}
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-[#4a5361]">{titulo}</p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                <Icono size={19} strokeWidth={1.9} />
              </span>
            </div>
            <p className={`mt-2 font-extrabold leading-tight tracking-tight ${valor.length > 16 ? "text-[21px]" : "text-[26px]"}`}>{valor}</p>
            <div className="mt-auto pt-4">
              {previo !== null && <Variacion actual={actual} anterior={previo} contra={contra} alReves={titulo === "Costo de lo vendido"} />}
              {nota && <p className="mt-1.5 text-xs font-semibold text-black/40">{nota}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Podio */}
      {productos.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Podio · {p.nombre}</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Los tres productos más vendidos por unidades.</p>
          <div className="relative isolate overflow-hidden rounded-[30px] bg-[#0f0f12] px-4 pt-10 text-white sm:px-10">
            <Luces colores={["rgba(242,215,122,0.35)", "rgba(255,255,255,0.12)", "rgba(156,200,236,0.28)"]} />
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            <div className="anim-brillo pointer-events-none absolute left-1/2 top-[8%] -z-10 h-[340px] w-[340px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(242,215,122,0.28),transparent_65%)]" />
            <div className="mx-auto grid max-w-[820px] grid-cols-3 items-end">
              {podio.map((x) => {
                const puesto = productos.indexOf(x) + 1;
                const estilo = {
                  1: { botella: 210, bloque: 184, demora: 450, numero: "from-[#fff3c4] via-[#f2d77a] to-[#b8862a]", tapa: "from-[#f7e7a8]/70 to-[#f2d77a]/15" },
                  2: { botella: 170, bloque: 146, demora: 150, numero: "from-white via-[#d9dde4] to-[#8a929e]", tapa: "from-white/45 to-white/10" },
                  3: { botella: 150, bloque: 118, demora: 300, numero: "from-[#ffe1c4] via-[#e9a877] to-[#a35f2b]", tapa: "from-[#f0c9a6]/55 to-[#f0c9a6]/10" },
                }[puesto as 1 | 2 | 3];
                return (
                  <div key={x.codigo} className={`flex min-w-0 flex-col items-center ${puesto === 1 ? "z-10" : ""}`}>
                    <div className="anim-aparecer flex flex-col items-center px-1 text-center" style={{ animationDelay: `${estilo.demora + 250}ms` }}>
                      {puesto === 1 && <Trophy size={26} strokeWidth={1.8} className="mb-2 text-[#f2d77a] drop-shadow-[0_0_12px_rgba(242,215,122,0.6)]" />}
                      <div className="anim-flotar relative flex items-end justify-center" style={{ height: estilo.botella, animationDelay: `${puesto * 0.7}s` }}>
                        <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={estilo.botella} oscuro />
                      </div>
                      <div className="mt-1 h-3 w-[46%] rounded-[50%] bg-black/70 blur-md" />
                      <p className="mt-3 line-clamp-2 min-h-[2.5em] max-w-[200px] text-[14px] font-bold leading-tight sm:text-[16px]">{x.producto}</p>
                      <span className="mt-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1 text-xs font-bold tabular-nums backdrop-blur">
                        {x.unidades.toLocaleString("es-AR")} unidades
                      </span>
                    </div>
                    <div className="anim-subir mt-5 w-full" style={{ animationDelay: `${estilo.demora}ms` }}>
                      <div
                        className={`h-[14px] w-full bg-gradient-to-b ${estilo.tapa}`}
                        style={{ clipPath: "polygon(7% 0, 93% 0, 100% 100%, 0 100%)" }}
                      />
                      <div
                        className={`flex w-full flex-col items-center border-x border-white/[0.06] bg-gradient-to-b ${puesto === 1 ? "from-[#3b3a40] to-[#16161a]" : "from-[#2c2d33] to-[#141418]"} pt-3`}
                        style={{ height: estilo.bloque }}
                      >
                        <span className={`bg-gradient-to-b ${estilo.numero} bg-clip-text text-[52px] font-extrabold leading-none text-transparent sm:text-[64px]`}>{puesto}</span>
                        <span className="mt-1 hidden text-[11px] font-semibold tabular-nums text-white/45 sm:block">
                          {pesos(x.ventas)}
                          {x.margen !== null ? ` · ${porcentaje(x.margen)}` : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#0f0f12] to-transparent" />
          </div>
        </section>
      )}

      <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Top 10 */}
        <section>
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Los 10 más vendidos</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Por unidades{p.anterior ? `, con el cambio de puesto contra ${p.anterior.nombre}` : ""}.</p>
          <div className="rounded-[24px] bg-pill p-2.5">
            {top.length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-gris">No hubo ventas en este período.</p>
            ) : (
              <ol className="space-y-1.5">
                {top.map((x, i) => {
                  const antes = puestoAnterior.get(x.codigo);
                  const cambio = !antes ? null : antes - (i + 1);
                  return (
                    <li
                      key={x.codigo}
                      className="anim-aparecer flex items-center gap-3 rounded-[18px] bg-white px-3 py-2.5 transition hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:gap-4"
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      <span
                        className={`w-6 shrink-0 text-center text-[15px] font-extrabold tabular-nums ${i === 0 ? "text-[#c99a2e]" : i === 1 ? "text-[#8a929e]" : i === 2 ? "text-[#b9733c]" : "text-black/25"}`}
                      >
                        {i + 1}
                      </span>
                      <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-pill">
                        <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={46} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate text-[15px] font-bold">{x.producto}</p>
                          <p className="whitespace-nowrap text-[15px] font-extrabold tabular-nums">
                            {x.unidades.toLocaleString("es-AR")} <span className="text-xs font-semibold text-gris">u.</span>
                          </p>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-pill">
                            <div
                              className="anim-crecer h-full rounded-full bg-gradient-to-r from-[#9cc8ec] to-[#5f9fdb]"
                              style={{ width: `${(x.unidades / maxUnidades) * 100}%`, animationDelay: `${200 + i * 60}ms` }}
                            />
                          </div>
                          <span className="w-[86px] whitespace-nowrap text-right text-xs font-semibold tabular-nums text-[#5b6472]">{pesos(x.ventas)}</span>
                          {p.anterior && (
                            <span
                              className={`flex h-6 w-[46px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${cambio === null ? "bg-[#e8f1fb] text-[#3f86c9]" : cambio > 0 ? "bg-[#e4f5ea] text-gana" : cambio < 0 ? "bg-[#fdeceb] text-pierde" : "bg-pill text-gris"}`}
                            >
                              {cambio === null ? "nuevo" : cambio === 0 ? "=" : cambio > 0 ? `▲ ${cambio}` : `▼ ${-cambio}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        {/* Los que más ganancia dejan */}
        <section>
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Los que más ganancia dejan</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Lo cobrado menos el costo de cada unidad.</p>
          <div className="relative isolate overflow-hidden rounded-[24px] bg-[#111113] p-2.5 text-white">
            <Luces colores={["rgba(88,214,141,0.45)", "rgba(255,255,255,0.18)", "rgba(52,168,108,0.4)"]} />
            <ol className="space-y-1.5">
              {masGanancia.map((x, i) => (
                <li
                  key={x.codigo}
                  className="anim-aparecer flex items-center gap-3 rounded-[18px] border border-white/[0.06] bg-white/[0.04] px-3 py-2.5 backdrop-blur-sm sm:gap-4"
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <span className="w-5 shrink-0 text-center text-[15px] font-extrabold tabular-nums text-white/35">{i + 1}</span>
                  <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/[0.06]">
                    <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={46} oscuro />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-[15px] font-bold">{x.producto}</p>
                      <p className="whitespace-nowrap text-[15px] font-extrabold tabular-nums text-[#8fe0ad]">{pesos(x.ganancia ?? 0)}</p>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="anim-crecer h-full rounded-full bg-gradient-to-r from-[#34a86c] to-[#7fe3a6]"
                        style={{ width: `${((x.ganancia ?? 0) / maxGanancia) * 100}%`, animationDelay: `${250 + i * 70}ms` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-white/50">
                      Margen {x.margen === null ? "—" : porcentaje(x.margen)} · {x.unidades.toLocaleString("es-AR")} unidades
                    </p>
                  </div>
                </li>
              ))}
              {masGanancia.length === 0 && <p className="py-8 text-center text-sm font-semibold text-white/50">Sin datos de costo en este período.</p>}
            </ol>
          </div>
        </section>
      </div>

      {/* Todos */}
      <section className="mt-12">
        <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Todos los productos · {p.nombre}</h2>
        <p className="mb-5 text-sm font-semibold text-gris">
          Ventas con el descuento de cada ticket repartido entre sus productos. Costo al precio de la última compra; las degustaciones vendidas como evento no tienen costo.
        </p>
        <TablaRanking productos={productos} fotos={[...fotos]} />
      </section>
    </>
  );
}
