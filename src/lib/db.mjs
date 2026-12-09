// Conexión a la base (Supabase / Postgres).
import postgres from "postgres";

/** @type {import("postgres").Sql | undefined} */
let instancia;

export function db() {
  if (!instancia) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url) throw new Error("Falta DATABASE_URL");
    // En Vercel se usa el pooler de Supabase en modo sesión (puerto 5432); el modo transacción (6543) se colgaba con consultas en paralelo.
    // idle_timeout libera las conexiones que quedan sin uso.
    instancia = postgres(url, { prepare: false, max: 3, idle_timeout: 20, max_lifetime: 60 * 10, connect_timeout: 15, onnotice: () => {} });
  }
  return instancia;
}

export async function cerrarDb() {
  if (instancia) await instancia.end();
  instancia = undefined;
}
