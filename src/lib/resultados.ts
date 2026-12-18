import "server-only";
import { db } from "./db.mjs";

import { GRUPOS, type Grupo } from "./grupos";
import { CONCEPTOS_REVENTA, MERCADERIA_COSTO_DE_LO_VENDIDO, RESTAR_COMISIONES_VENDEDORES, RESTAR_VINOS_USADOS } from "./config";
export { GRUPOS, type Grupo };

export type Mes = {
  mes: string; // "2026-01"
  ventas: number;
  grupos: Record<Grupo, number>;
  sinGrupo: number; // gastos con un concepto que todavía no tiene grupo asignado
  comisionesVendedores: number; // de API.Comision; se restan solo si RESTAR_COMISIONES_VENDEDORES
  vinosUsados: number; // salidas de stock valorizadas al costo; si RESTAR_VINOS_USADOS ya están dentro de Mercadería
  costoVendido: number; // costo de lo vendido (dato; si MERCADERIA_COSTO_DE_LO_VENDIDO ya está dentro de Mercadería)
  ganancia: number;
};

/** Todo lo que se resta de las ventas en un mes. */
export const egresosDe = (m: Mes) =>
  GRUPOS.reduce((s, g) => s + m.grupos[g], 0) + m.sinGrupo + (RESTAR_COMISIONES_VENDEDORES ? m.comisionesVendedores : 0);

/** Estado de resultados mes a mes de un año. */
export async function estadoDeResultados(anio: number): Promise<Mes[]> {
  const sql = db();
  const desde = `${anio}-01-01`;
  const hasta = `${anio}-12-31`;

  const ventas = await sql<{ mes: string; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, sum(importe)::float as total
    from ventas where fecha between ${desde} and ${hasta}
    group by 1`;

  // Compras, gastos y renglones calculados (costo de lo vendido, vinos usados), por grupo.
  const egresos = await sql<{ mes: string; grupo: string | null; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, grupo, sum(importe)::float as total
    from (${fuenteEgresos(desde, hasta)}) m
    group by 1, 2`;

  const vendido = await sql<{ mes: string; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, coalesce(sum(cantidad * costo), 0)::float as total
    from (${ventasItemsConCosto(desde, hasta)}) v group by 1`;

  const comisiones = await sql<{ mes: string; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, sum(comision)::float as total
    from comisiones_vendedores where fecha between ${desde} and ${hasta}
    group by 1`;

  const usados = await sql<{ mes: string; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, coalesce(sum(-cantidad * costo), 0)::float as total
    from (${ajustesConCosto(desde, hasta)}) a where cantidad < 0
    group by 1`;

  const meses = new Map<string, Mes>();
  const mesDe = (mes: string) => {
    if (!meses.has(mes)) {
      meses.set(mes, {
        mes,
        ventas: 0,
        grupos: Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<Grupo, number>,
        sinGrupo: 0,
        comisionesVendedores: 0,
        vinosUsados: 0,
        costoVendido: 0,
        ganancia: 0,
      });
    }
    return meses.get(mes)!;
  };

  for (const v of ventas) mesDe(v.mes).ventas = v.total;
  for (const e of egresos) {
    const m = mesDe(e.mes);
    if (e.grupo && (GRUPOS as readonly string[]).includes(e.grupo)) m.grupos[e.grupo as Grupo] += e.total;
    else m.sinGrupo += e.total;
  }
  for (const x of comisiones) mesDe(x.mes).comisionesVendedores = x.total;
  for (const x of usados) mesDe(x.mes).vinosUsados = x.total;
  for (const x of vendido) mesDe(x.mes).costoVendido = x.total;
  for (const m of meses.values()) m.ganancia = m.ventas - egresosDe(m);
  return [...meses.values()].sort((a, b) => a.mes.localeCompare(b.mes));
}

/** Última sincronización exitosa con Pangea. */
export async function ultimaSincronizacion(): Promise<Date | null> {
  const [r] = await db()<{ fin: Date }[]>`
    select fin from sincronizaciones where ok order by fin desc limit 1`;
  return r?.fin ?? null;
}

export type Movimiento = {
  id: string;
  origen: "compra" | "gasto" | "calculado";
  fecha: string; // YYYY-MM-DD
  comprobante: string;
  concepto: string;
  notas: string | null; // detalle anotado en Pangea
  grupo: string; // grupo del estado de resultados, o "Sin grupo"
  importe: number;
};

/** Todas las compras y gastos de un rango, con su grupo. */
export async function movimientos(desde: string, hasta: string): Promise<Movimiento[]> {
  return db()<Movimiento[]>`
    select id, origen, to_char(fecha, 'YYYY-MM-DD') as fecha, comprobante, concepto, notas, grupo, importe
    from (${fuenteEgresos(desde, hasta)}) m
    order by fecha desc, importe desc`;
}

/**
 * Todos los egresos del estado de resultados: gastos, compras (sin la mercadería para reventa si se usa
 * el costo de lo vendido) y renglones calculados por mes: costo de lo vendido y vinos usados.
 * Ya sin los conceptos del grupo "No cuenta".
 */
function fuenteEgresos(desde: string, hasta: string) {
  const sql = db();
  return sql`
    select * from (
      select 'compra-' || c.id as id, 'compra' as origen, c.fecha, c.comprobante, c.concepto,
             nullif(trim(c.notas), '') as notas, coalesce(g.grupo, 'Sin grupo') as grupo, c.importe::float as importe
      from compras c left join grupos_gastos g using (concepto)
      where c.fecha between ${desde} and ${hasta}
        ${MERCADERIA_COSTO_DE_LO_VENDIDO ? sql`and c.concepto not in ${sql(CONCEPTOS_REVENTA)}` : sql``}
      union all
      select 'gasto-' || x.id, 'gasto', x.fecha, x.comprobante, x.concepto,
             nullif(trim(x.notas), ''), coalesce(g.grupo, 'Sin grupo'), x.importe::float
      from gastos x left join grupos_gastos g using (concepto)
      where x.fecha between ${desde} and ${hasta}
      ${MERCADERIA_COSTO_DE_LO_VENDIDO
        ? sql`union all
      select 'cmv-' || to_char(fecha, 'YYYY-MM'), 'calculado', max(fecha), 'Calculado', 'Costo de la mercadería vendida',
             trim(to_char(sum(cantidad), '999G999G990')) || ' unidades vendidas, cada una al precio de su última compra',
             'Mercadería', coalesce(sum(cantidad * costo), 0)::float
      from (${ventasItemsConCosto(desde, hasta)}) v group by to_char(fecha, 'YYYY-MM')`
        : sql``}
      ${RESTAR_VINOS_USADOS
        ? sql`union all
      select 'usados-' || to_char(fecha, 'YYYY-MM'), 'calculado', max(fecha), 'Calculado', 'Vinos usados (degustaciones y roturas)',
             trim(to_char(sum(-cantidad), '999G999G990')) || ' botellas descontadas del stock, al precio de su última compra',
             'Mercadería', sum(-cantidad * costo)::float
      from (${ajustesConCosto(desde, hasta)}) a where cantidad < 0 and costo is not null group by to_char(fecha, 'YYYY-MM')`
        : sql``}
    ) e
    where grupo <> 'No cuenta'`;
}

/**
 * Cada renglón vendido con su importe neto (el descuento de la venta prorrateado entre sus renglones,
 * así el total cierra con lo cobrado) y el costo unitario de su última compra hasta esa fecha.
 */
export function ventasItemsConCosto(desde: string, hasta: string) {
  return db()`
    select i.fecha, i.comprobante, i.codigo, i.descripcion, i.cantidad::float as cantidad,
           (i.cantidad * i.precio * coalesce(v.importe / nullif(t.lista, 0), 1))::float as neto,
           coalesce(antes.precio, despues.precio)::float as costo
    from ventas_items i
    join (
      select comprobante, sum(cantidad * precio) as lista from ventas_items
      where fecha between ${desde} and ${hasta} group by 1
    ) t using (comprobante)
    left join (
      select comprobante, sum(importe) as importe from ventas
      where fecha between ${desde} and ${hasta} group by 1
    ) v using (comprobante)
    left join lateral (
      select precio from compras_items c where c.codigo = i.codigo and c.fecha <= i.fecha order by c.fecha desc, c.id desc limit 1
    ) antes on true
    left join lateral (
      select precio from compras_items c where c.codigo = i.codigo order by c.fecha, c.id limit 1
    ) despues on antes.precio is null
    where i.fecha between ${desde} and ${hasta}`;
}

/** Comisiones de vendedores de un período (sin nombres). */
export async function comisionesVendedores(desde: string, hasta: string) {
  const [r] = await db()<{ total: number; base: number; cantidad: number }[]>`
    select coalesce(sum(comision), 0)::float as total, coalesce(sum(base), 0)::float as base, count(*)::int as cantidad
    from comisiones_vendedores where fecha between ${desde} and ${hasta}`;
  return { ...r, porcentaje: r.base ? r.total / r.base : 0 };
}

/**
 * Cada renglón de ajuste con el costo unitario de ese vino: el precio de su última compra hasta esa fecha.
 * Si todavía no se había comprado en 2026, usa la primera compra posterior. Sin compras (envíos, cajas,
 * combos), el costo queda vacío.
 */
function ajustesConCosto(desde: string, hasta: string) {
  return db()`
    select a.fecha, a.sku, a.producto, a.cantidad, coalesce(antes.precio, despues.precio)::float as costo
    from ajustes_stock a
    left join lateral (
      select precio from compras_items i where i.codigo = a.sku and i.fecha <= a.fecha order by i.fecha desc, i.id desc limit 1
    ) antes on true
    left join lateral (
      select precio from compras_items i where i.codigo = a.sku order by i.fecha, i.id limit 1
    ) despues on antes.precio is null
    where a.fecha between ${desde} and ${hasta}`;
}

export type AjusteProducto = {
  sku: string;
  producto: string;
  salidas: number;
  entradas: number;
  costo: number | null; // costo unitario de la última salida
  valor: number | null; // botellas descontadas × costo
};

/** Ajustes de stock de un período, por vino. Salidas = botellas que se descontaron (degustación, rotura). */
export async function ajustesStock(desde: string, hasta: string): Promise<AjusteProducto[]> {
  return db()<AjusteProducto[]>`
    select sku, max(producto) as producto,
           coalesce(-sum(cantidad) filter (where cantidad < 0), 0)::float as salidas,
           coalesce(sum(cantidad) filter (where cantidad > 0), 0)::float as entradas,
           (array_agg(costo order by fecha desc))[1]::float as costo,
           (case when count(costo) > 0 then coalesce(sum(-cantidad * costo) filter (where cantidad < 0), 0) end)::float as valor
    from (${ajustesConCosto(desde, hasta)}) a
    group by sku order by valor desc nulls last, salidas desc, entradas desc`;
}

export type CostoVino = { codigo: string; vino: string; costo: number; fecha: string; proveedor: string; compras: number };

/** Costo actual de cada vino: el precio de su última compra hasta `hasta`. */
export async function costosVinos(hasta: string): Promise<CostoVino[]> {
  return db()<CostoVino[]>`
    select * from (
    select distinct on (codigo) codigo, descripcion as vino, precio::float as costo,
           to_char(fecha, 'YYYY-MM-DD') as fecha, proveedor,
           count(*) over (partition by codigo)::int as compras
    from compras_items where fecha <= ${hasta}
    order by codigo, fecha desc, id desc
    ) u order by lower(vino)`;
}
