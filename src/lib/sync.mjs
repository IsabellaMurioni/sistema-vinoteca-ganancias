// Sincronización Pangea → base de datos.
// Trae ventas, compras, gastos, caja, comisiones de vendedores y ajustes de stock de un rango de fechas y REEMPLAZA ese rango en la base.
// Así, si algo se corrige o se borra en Pangea, también se corrige acá.
// Si falla cualquier descarga, no se toca la base.
import { exportarCubo } from "./pangea.mjs";
import { db } from "./db.mjs";

/** Fecha desde la que se guardan datos (decisión de isa: enero 2026). */
export const FECHA_INICIO = "2026-01-01";

const num = (v) => Math.round(Number(v) * 100) / 100;
const hora = (v) => (v ? String(v) : null);
const texto = (v) => String(v ?? "").trim();

function aVentas(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    hora: hora(f.Hora),
    comprobante: texto(f.Comprobante),
    punto_venta: texto(f.Comprobante).split("-")[0],
    tipo_afip: f.AFIPCbteCod == null ? null : Number(f.AFIPCbteCod),
    importe: num(f.Importe),
  }));
}

function aMovimientos(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    hora: hora(f.Hora),
    comprobante: texto(f.Comprobante),
    concepto: texto(f.Concepto),
    notas: texto(f.Notas) || null,
    importe: num(f.Importe),
  }));
}

function aComisiones(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    comprobante: texto(f.Comprobante),
    base: num(f["Base de Comisión"]),
    porcentaje: num(f.ComisPct),
    comision: num(f["Comisión"]),
  }));
}

function aComprasItems(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    comprobante: texto(f.Comprobante),
    proveedor: texto(f.Proveedor),
    codigo: texto(f["Código"]),
    descripcion: texto(f["Descripción"]),
    cantidad: num(f.Cantidad),
    precio: num(f.PUnit),
  }));
}

function aVentasItems(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    comprobante: texto(f.Comprobante),
    codigo: texto(f["Código"]),
    descripcion: texto(f["Descripción"]),
    cantidad: num(f.Cantidad),
    precio: num(f.PUnit),
  }));
}

function aAjustes(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    comprobante: texto(f.Comprobante),
    sku: texto(f.SKU),
    producto: texto(f.Producto),
    cantidad: num(f.Cantidad),
  }));
}

function aCaja(filas) {
  return filas.map((f) => ({
    fecha: f.Fecha,
    medio: texto(f["Descripción"] ?? f.Descripcion),
    importe: num(f.Importe),
  }));
}

/**
 * @param {string} desde "YYYY-MM-DD"
 * @param {string} hasta "YYYY-MM-DD"
 */
export async function sincronizar(desde, hasta) {
  if (desde < FECHA_INICIO) desde = FECHA_INICIO;
  const sql = db();
  const [registro] = await sql`
    insert into sincronizaciones (desde, hasta) values (${desde}, ${hasta}) returning id`;

  try {
    // 1) Descargar todo primero (solo lectura en Pangea).
    const [ventas, compras, gastos, caja, comisiones, ajustes, comprasItems, ventasItems] = await Promise.all([
      exportarCubo("API.Ventas", desde, hasta).then(aVentas),
      exportarCubo("API.Compras", desde, hasta).then(aMovimientos),
      exportarCubo("API.Gastos", desde, hasta).then(aMovimientos),
      exportarCubo("API.CajaMovs", desde, hasta).then(aCaja),
      exportarCubo("API.Comision", desde, hasta).then(aComisiones),
      exportarCubo("API.Ajustes", desde, hasta).then(aAjustes),
      exportarCubo("API.ComprasItem", desde, hasta).then(aComprasItems),
      exportarCubo("API.VentasItem", desde, hasta).then(aVentasItems),
    ]);

    // 2) Reemplazar el rango en la base, todo o nada.
    await sql.begin(async (tx) => {
      for (const [tabla, filas] of [["ventas", ventas], ["compras", compras], ["gastos", gastos], ["caja_movimientos", caja], ["comisiones_vendedores", comisiones], ["ajustes_stock", ajustes], ["compras_items", comprasItems], ["ventas_items", ventasItems]]) {
        await tx`delete from ${tx(tabla)} where fecha between ${desde} and ${hasta}`;
        for (let i = 0; i < filas.length; i += 1000) {
          await tx`insert into ${tx(tabla)} ${tx(filas.slice(i, i + 1000))}`;
        }
      }
    });

    const filas = { ventas: ventas.length, compras: compras.length, gastos: gastos.length, caja: caja.length, comisiones: comisiones.length, ajustes: ajustes.length, comprasItems: comprasItems.length, ventasItems: ventasItems.length };
    await sql`
      update sincronizaciones set fin = now(), ok = true, filas = ${sql.json(filas)}
      where id = ${registro.id}`;
    return { ok: true, desde, hasta, filas };
  } catch (e) {
    const error = String(e?.message ?? e).slice(0, 500);
    await sql`
      update sincronizaciones set fin = now(), ok = false, error = ${error}
      where id = ${registro.id}`;
    throw e;
  }
}
