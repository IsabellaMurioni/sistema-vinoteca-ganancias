// Prueba de conexión con la base de datos (Supabase). No crea ni modifica nada.
// Uso: node --env-file=.env.local scripts/probar-db.mjs
import postgres from "postgres";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Falta DATABASE_URL en .env.local");
  process.exit(1);
}

const sql = postgres(url, { prepare: false, max: 1, connect_timeout: 15 });
try {
  const [r] = await sql`select version() as v, current_database() as db`;
  console.log("CONECTADO:", r.v.split(" on ")[0], "| base:", r.db);
  const [t] = await sql`select count(*)::int as n from information_schema.tables where table_schema = 'public'`;
  console.log("Tablas en el esquema public:", t.n);
} catch (e) {
  // Nunca mostrar la URL (tiene la contraseña).
  console.log("ERROR:", e.code ?? "", String(e.message).replace(/postgres(ql)?:\/\/\S+/g, "<url>"));
  process.exitCode = 1;
} finally {
  await sql.end();
}
