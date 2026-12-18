import { Suspense } from "react";
import { connection } from "next/server";
import { Boxes, Crown, Package, TrendingUp, type LucideIcon } from "lucide-react";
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
  const masGanancia = [...productos].filter((x) => x.ganancia !== null).sort((a, b) => (b.ganancia ?? 0) - (a.ganancia ?? 0)).slice(0, 5);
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
        {kpis.map(({ titulo, valor, actual, previo, fondo, icono: Icono, nota }) => (
          <div key={titulo} className={`relative isolate flex min-h-[170px] flex-col overflow-hidden rounded-[24px] p-6 ${fondo}`}>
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
          <div className="relative isolate overflow-hidden rounded-[30px] bg-[#111113] px-6 pb-8 pt-10 text-white">
            <Luces colores={["rgba(242,215,122,0.45)", "rgba(255,255,255,0.18)", "rgba(156,200,236,0.35)"]} />
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            <div className="grid grid-cols-3 items-end gap-3 sm:gap-6">
              {podio.map((x) => {
                const puesto = productos.indexOf(x) + 1;
                const medalla = puesto === 1 ? "from-[#f7e08f] to-[#c99a2e] text-[#4a3500]" : puesto === 2 ? "from-[#f1f3f6] to-[#a9b0bb] text-[#2c323b]" : "from-[#f3c8a0] to-[#b9733c] text-[#3d2208]";
                const alto = puesto === 1 ? 250 : 200;
                return (
                  <div key={x.codigo} className="flex flex-col items-center text-center">
                    <div className="relative flex items-end justify-center" style={{ height: 260 }}>
                      <div className={`absolute bottom-2 h-10 w-[70%] rounded-[50%] blur-2xl ${puesto === 1 ? "bg-[#f2d77a]/40" : "bg-white/15"}`} />
                      <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={alto} oscuro />
                    </div>
                    <span className={`-mt-3 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b text-sm font-extrabold shadow-lg ${medalla}`}>{puesto}</span>
                    <p className="mt-3 line-clamp-2 text-[15px] font-extrabold leading-tight sm:text-[17px]">{x.producto}</p>
                    <p className="mt-1 text-[26px] font-extrabold leading-none tracking-tight sm:text-[30px]">
                      {x.unidades.toLocaleString("es-AR")}
                      <span className="ml-1 text-xs font-semibold text-white/50">unidades</span>
                    </p>
                    <p className="mt-2 text-xs font-semibold text-white/55">
                      {pesos(x.ventas)}
                      {x.margen !== null ? ` · margen ${porcentaje(x.margen)}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Top 10 */}
        <section>
          <h2 className="mb-1 text-[22px] font-extrabold tracking-tight">Los 10 más vendidos</h2>
          <p className="mb-5 text-sm font-semibold text-gris">Por unidades{p.anterior ? `, con el puesto que tenían en ${p.anterior.nombre}` : ""}.</p>
          <div className="rounded-[24px] bg-pill p-5 sm:p-6">
            {top.length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-gris">No hubo ventas en este período.</p>
            ) : (
              <ol className="space-y-4">
                {top.map((x, i) => {
                  const antes = puestoAnterior.get(x.codigo);
                  return (
                    <li key={x.codigo} className="flex items-center gap-4">
                      <span className="w-5 shrink-0 text-right text-sm font-extrabold text-gris">{i + 1}</span>
                      <span className="flex h-14 w-9 shrink-0 items-center justify-center">
                        <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={54} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate font-bold">{x.producto}</p>
                          <p className="whitespace-nowrap text-sm font-extrabold tabular-nums">
                            {x.unidades.toLocaleString("es-AR")} <span className="text-xs font-semibold text-gris">u.</span>
                          </p>
                        </div>
                        <div className="mt-1.5 flex items-center gap-3">
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white">
                            <div className="h-full rounded-full bg-[#9cc8ec]" style={{ width: `${(x.unidades / maxUnidades) * 100}%` }} />
                          </div>
                          <span className="w-[92px] whitespace-nowrap text-right text-xs font-semibold tabular-nums text-[#5b6472]">{pesos(x.ventas)}</span>
                          {p.anterior && (
                            <span
                              className={`w-[62px] whitespace-nowrap text-right text-[11px] font-bold ${!antes ? "text-[#3f86c9]" : antes > i + 1 ? "text-gana" : antes < i + 1 ? "text-pierde" : "text-gris"}`}
                            >
                              {!antes ? "nuevo" : antes === i + 1 ? "=" : antes > i + 1 ? `▲ ${antes - i - 1}` : `▼ ${i + 1 - antes}`}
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
          <div className="relative isolate overflow-hidden rounded-[24px] bg-[#161618] p-6 text-white">
            <Luces colores={["rgba(88,214,141,0.55)", "rgba(255,255,255,0.25)", "rgba(52,168,108,0.45)"]} />
            <ol className="space-y-5">
              {masGanancia.map((x, i) => (
                <li key={x.codigo} className="flex items-center gap-4">
                  <span className="flex h-14 w-9 shrink-0 items-center justify-center">
                    <Botella codigo={x.codigo} nombre={x.producto} conImagen={fotos.has(x.codigo)} alto={54} oscuro />
                  </span>
                  <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-bold">
                      <span className="mr-2 text-white/40">{i + 1}</span>
                      {x.producto}
                    </p>
                    <p className="whitespace-nowrap font-extrabold tabular-nums text-[#8fe0ad]">{pesos(x.ganancia ?? 0)}</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#58d68d]" style={{ width: `${((x.ganancia ?? 0) / maxGanancia) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-white/50">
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
