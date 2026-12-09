// Crea las tablas de db/schema.sql en la base (se puede correr varias veces).
// Uso: node --env-file=.env.local scripts/aplicar-schema.mjs
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Falta DATABASE_URL en .env.local");
  process.exit(1);
}

const sql = postgres(url, { prepare: false, max: 1, connect_timeout: 15, onnotice: () => {} });
try {
  const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  await sql.begin((tx) => tx.unsafe(schema));
  const tablas = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' order by table_name`;
  console.log("Tablas:", tablas.map((t) => t.table_name).join(", "));
} catch (e) {
  console.log("ERROR:", e.code ?? "", String(e.message).replace(/postgres(ql)?:\/\/\S+/g, "<url>"));
  process.exitCode = 1;
} finally {
  await sql.end();
}
