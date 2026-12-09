// Conexión a la base (Supabase / Postgres).
import postgres from "postgres";

/** @type {import("postgres").Sql | undefined} */
let instancia;

export function db() {
  if (!instancia) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url) throw new Error("Falta DATABASE_URL");
    // prepare:false es necesario con el pooler de Supabase.
    instancia = postgres(url, { prepare: false, max: 3, connect_timeout: 15, onnotice: () => {} });
  }
  return instancia;
}

export async function cerrarDb() {
  if (instancia) await instancia.end();
  instancia = undefined;
}
