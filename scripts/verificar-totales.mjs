// Compara los totales por mes de la base contra lo que devuelve Pangea directamente.
// Uso: node --env-file=.env.local scripts/verificar-totales.mjs
import { exportarCubo } from "../src/lib/pangea.mjs";
import { db, cerrarDb } from "../src/lib/db.mjs";
import { FECHA_INICIO } from "../src/lib/sync.mjs";

const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
const sql = db();
const f = (n) => Math.round(n).toLocaleString("es-AR");
let diferencias = 0;

try {
  for (const [tabla, cubo] of [["ventas", "API.Ventas"], ["compras", "API.Compras"], ["gastos", "API.Gastos"]]) {
    const enBase = Object.fromEntries(
      (await sql`
        select to_char(fecha, 'YYYY-MM') as mes, sum(importe)::float as total
        from ${sql(tabla)} group by 1`).map((r) => [r.mes, r.total]),
    );
    const enPangea = {};
    for (const r of await exportarCubo(cubo, FECHA_INICIO, hoy)) {
      const mes = String(r.Fecha).slice(0, 7);
      enPangea[mes] = (enPangea[mes] ?? 0) + Number(r.Importe);
    }
    console.log(`\n${tabla.toUpperCase()}`);
    for (const mes of [...new Set([...Object.keys(enBase), ...Object.keys(enPangea)])].sort()) {
      const b = enBase[mes] ?? 0, p = enPangea[mes] ?? 0;
      const ok = Math.abs(b - p) < 1;
      if (!ok) diferencias++;
      console.log(`${mes}  base ${f(b).padStart(13)}  pangea ${f(p).padStart(13)}  ${ok ? "OK" : "DIFERENCIA"}`);
    }
  }
  console.log(diferencias ? `\n${diferencias} meses con diferencias` : "\nTodo coincide.");
} finally {
  await cerrarDb();
}
