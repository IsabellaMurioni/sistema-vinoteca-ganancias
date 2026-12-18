// Cliente de Pangea. REGLA ABSOLUTA: SOLO LECTURA.
// Este es el único lugar del sistema que habla con Pangea, y solo sabe hacer
// una cosa: un GET al reporte de exportación (cmd=export_jsont).
// No agregar acá ningún otro método, endpoint ni comando.

const URL_EXPORTACION = "https://vinotecaflorio.pangea.ar/adlw/reporte_export_v1";
const CUBOS_PERMITIDOS = new Set(["API.Ventas", "API.Compras", "API.Gastos", "API.CajaMovs", "API.ComprasItem", "API.Comision", "API.Ajustes", "API.VentasItem"]);
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Exporta un cubo de Pangea entre dos fechas (inclusive) y devuelve las filas
 * como objetos { columna: valor }.
 * @param {string} cubo   ej. "API.Ventas"
 * @param {string} desde  "YYYY-MM-DD"
 * @param {string} hasta  "YYYY-MM-DD"
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function exportarCubo(cubo, desde, hasta) {
  if (!CUBOS_PERMITIDOS.has(cubo)) throw new Error(`Cubo no permitido: ${cubo}`);
  if (!FECHA.test(desde) || !FECHA.test(hasta)) throw new Error("Fechas inválidas");

  const token = process.env.PANGEA_TOKEN?.trim();
  if (!token) throw new Error("Falta PANGEA_TOKEN");

  const url = new URL(URL_EXPORTACION);
  url.searchParams.set("cmd", "export_jsont");
  url.searchParams.set("cubo_id", cubo);
  url.searchParams.set("p_d", desde);
  url.searchParams.set("p_h", hasta);

  const res = await fetch(url, {
    method: "GET", // siempre GET: solo lectura
    headers: { Authorization: `Bearer api1:${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const detalle = (await res.text().catch(() => "")).replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
    throw new Error(`Pangea respondió ${res.status} para ${cubo}${detalle ? `: ${detalle}` : ""}`);
  }

  const datos = await res.json();
  if (!Array.isArray(datos?.columns) || !Array.isArray(datos?.rows)) {
    throw new Error(`Respuesta inesperada de Pangea para ${cubo}`);
  }
  return datos.rows.map((fila) =>
    Object.fromEntries(datos.columns.map((col, i) => [col, fila[i]])),
  );
}
