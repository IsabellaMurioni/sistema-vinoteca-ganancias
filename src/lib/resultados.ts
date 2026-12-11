import "server-only";
import { db } from "./db.mjs";

import { GRUPOS, type Grupo } from "./grupos";
export { GRUPOS, type Grupo };

export type Mes = {
  mes: string; // "2026-01"
  ventas: number;
  grupos: Record<Grupo, number>;
  sinGrupo: number; // gastos con un concepto que todavía no tiene grupo asignado
  ganancia: number;
};

/** Estado de resultados mes a mes de un año. */
export async function estadoDeResultados(anio: number): Promise<Mes[]> {
  const sql = db();
  const desde = `${anio}-01-01`;
  const hasta = `${anio}-12-31`;

  const ventas = await sql<{ mes: string; total: number }[]>`
    select to_char(fecha, 'YYYY-MM') as mes, sum(importe)::float as total
    from ventas where fecha between ${desde} and ${hasta}
    group by 1`;

  // Compras y gastos juntos, clasificados por el grupo de su concepto.
  const egresos = await sql<{ mes: string; grupo: string | null; total: number }[]>`
    select to_char(m.fecha, 'YYYY-MM') as mes, g.grupo, sum(m.importe)::float as total
    from (
      select fecha, concepto, importe from compras
      union all
      select fecha, concepto, importe from gastos
    ) m
    left join grupos_gastos g using (concepto)
    where m.fecha between ${desde} and ${hasta}
    group by 1, 2`;

  const meses = new Map<string, Mes>();
  const mesDe = (mes: string) => {
    if (!meses.has(mes)) {
      meses.set(mes, {
        mes,
        ventas: 0,
        grupos: Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<Grupo, number>,
        sinGrupo: 0,
        ganancia: 0,
      });
    }
    return meses.get(mes)!;
  };

  for (const v of ventas) mesDe(v.mes).ventas = v.total;
  for (const e of egresos) {
    const m = mesDe(e.mes);
    if (e.grupo === "No cuenta") continue;
    if (e.grupo && (GRUPOS as readonly string[]).includes(e.grupo)) m.grupos[e.grupo as Grupo] += e.total;
    else m.sinGrupo += e.total;
  }
  for (const m of meses.values()) {
    m.ganancia = m.ventas - GRUPOS.reduce((s, g) => s + m.grupos[g], 0) - m.sinGrupo;
  }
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
  origen: "compra" | "gasto";
  fecha: string; // YYYY-MM-DD
  comprobante: string;
  concepto: string;
  notas: string | null; // detalle anotado en Pangea
  grupo: string; // grupo del estado de resultados, o "Sin grupo"
  importe: number;
};

/** Todas las compras y gastos de un rango, con su grupo. */
export async function movimientos(desde: string, hasta: string): Promise<Movimiento[]> {
  const filas = await db()<Movimiento[]>`
    select m.origen || '-' || m.id as id, m.origen, to_char(m.fecha, 'YYYY-MM-DD') as fecha,
           m.comprobante, m.concepto, nullif(trim(m.notas), '') as notas, coalesce(g.grupo, 'Sin grupo') as grupo, m.importe::float as importe
    from (
      select id, 'compra' as origen, fecha, comprobante, concepto, notas, importe from compras
      union all
      select id, 'gasto' as origen, fecha, comprobante, concepto, notas, importe from gastos
    ) m
    left join grupos_gastos g using (concepto)
    where m.fecha between ${desde} and ${hasta} and coalesce(g.grupo, '') <> 'No cuenta'
    order by m.fecha desc, m.importe desc`;
  return filas.map((f) => ({ ...f }));
}
