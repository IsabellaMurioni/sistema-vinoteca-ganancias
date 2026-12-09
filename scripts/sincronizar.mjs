// Corre la sincronización a mano desde la compu.
// Uso: node --env-file=.env.local scripts/sincronizar.mjs [DESDE] [HASTA]
// Sin fechas: desde el 2026-01-01 hasta hoy.
import { sincronizar, FECHA_INICIO } from "../src/lib/sync.mjs";
import { cerrarDb } from "../src/lib/db.mjs";

const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
const [desde = FECHA_INICIO, hasta = hoy] = process.argv.slice(2);

try {
  console.log(`Sincronizando del ${desde} al ${hasta}...`);
  const r = await sincronizar(desde, hasta);
  console.log("Listo:", r.filas);
} catch (e) {
  console.error("ERROR:", String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "<url>"));
  process.exitCode = 1;
} finally {
  await cerrarDb();
}
