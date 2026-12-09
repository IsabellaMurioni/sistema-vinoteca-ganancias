import "server-only";
import { db } from "./db.mjs";

// Tipos AFIP: 6 = Factura B (venta), 8 = Nota de crédito B (devolución, importe negativo).
const FACTURA = 6;

export type ResumenVentas = {
  total: number; // ventas netas (facturas menos notas de crédito)
  cantidad: number; // cantidad de facturas
  ticket: number; // importe promedio por factura
  devoluciones: number; // monto de notas de crédito (positivo)
  cantDevoluciones: number;
  dias: number; // días con ventas
};

export async function resumenVentas(desde: string, hasta: string): Promise<ResumenVentas> {
  const [r] = await db()<{ total: number; facturado: number; cantidad: number; devoluciones: number; cant_dev: number; dias: number }[]>`
    select coalesce(sum(importe), 0)::float as total,
           coalesce(sum(importe) filter (where tipo_afip = ${FACTURA}), 0)::float as facturado,
           count(*) filter (where tipo_afip = ${FACTURA})::int as cantidad,
           coalesce(-sum(importe) filter (where importe < 0), 0)::float as devoluciones,
           count(*) filter (where importe < 0)::int as cant_dev,
           count(distinct fecha)::int as dias
    from ventas where fecha between ${desde} and ${hasta}`;
  return {
    total: r.total,
    cantidad: r.cantidad,
    ticket: r.cantidad ? r.facturado / r.cantidad : 0,
    devoluciones: r.devoluciones,
    cantDevoluciones: r.cant_dev,
    dias: r.dias,
  };
}

/** Ventas por día ("2026-11-03") o por mes ("2026-11"), según el período. */
export async function serieVentas(desde: string, hasta: string, porMes: boolean) {
  const formato = porMes ? "YYYY-MM" : "YYYY-MM-DD";
  return db()<{ clave: string; total: number; cantidad: number }[]>`
    select to_char(fecha, ${formato}) as clave, sum(importe)::float as total,
           count(*) filter (where tipo_afip = ${FACTURA})::int as cantidad
    from ventas where fecha between ${desde} and ${hasta}
    group by 1 order by 1`;
}

/** Ventas por día de la semana (1 = lunes … 7 = domingo) y hora. */
export async function ventasPorDiaYHora(desde: string, hasta: string) {
  return db()<{ dia: number; hora: number; total: number; cantidad: number }[]>`
    select extract(isodow from fecha)::int as dia, extract(hour from hora)::int as hora,
           sum(importe)::float as total, count(*) filter (where tipo_afip = ${FACTURA})::int as cantidad
    from ventas where fecha between ${desde} and ${hasta}
    group by 1, 2`;
}

/** Cuántas fechas con ventas hubo de cada día de la semana (para promediar). */
export async function diasConVentasPorSemana(desde: string, hasta: string) {
  return db()<{ dia: number; dias: number }[]>`
    select extract(isodow from fecha)::int as dia, count(distinct fecha)::int as dias
    from ventas where fecha between ${desde} and ${hasta}
    group by 1`;
}

/** Los días que más se vendió. */
export async function mejoresDias(desde: string, hasta: string, limite = 5) {
  return db()<{ fecha: string; total: number; cantidad: number }[]>`
    select to_char(fecha, 'YYYY-MM-DD') as fecha, sum(importe)::float as total,
           count(*) filter (where tipo_afip = ${FACTURA})::int as cantidad
    from ventas where fecha between ${desde} and ${hasta}
    group by fecha order by total desc limit ${limite}`;
}

export type Venta = {
  id: number;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM
  comprobante: string;
  tipo: "Factura" | "Nota de crédito" | "Otro";
  importe: number;
};

/** Cada venta del rango, de la más nueva a la más vieja. */
export async function listaVentas(desde: string, hasta: string): Promise<Venta[]> {
  const filas = await db()<{ id: number; fecha: string; hora: string; comprobante: string; tipo_afip: number; importe: number }[]>`
    select id::int, to_char(fecha, 'YYYY-MM-DD') as fecha, coalesce(to_char(hora, 'HH24:MI'), '') as hora,
           comprobante, tipo_afip, importe::float
    from ventas where fecha between ${desde} and ${hasta}
    order by fecha desc, hora desc nulls last`;
  return filas.map((f) => ({
    id: f.id,
    fecha: f.fecha,
    hora: f.hora,
    comprobante: f.comprobante,
    tipo: f.tipo_afip === FACTURA ? "Factura" : f.tipo_afip === 8 ? "Nota de crédito" : "Otro",
    importe: f.importe,
  }));
}

/** Entradas de caja por medio de pago (aproximado: Pangea las carga por día, no por factura). */
export async function cobrosPorMedio(desde: string, hasta: string) {
  return db()<{ medio: string; total: number; dias: number }[]>`
    select medio, sum(importe)::float as total, count(distinct fecha)::int as dias
    from caja_movimientos
    where fecha between ${desde} and ${hasta} and importe > 0
    group by medio having sum(importe) > 0
    order by total desc`;
}
