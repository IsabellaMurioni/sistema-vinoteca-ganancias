// Actualización diaria desde Pangea (solo lectura en Pangea). La llama el cron de Vercel.
// Protegida con CRON_SECRET: Vercel manda "Authorization: Bearer <CRON_SECRET>".
import { timingSafeEqual } from "node:crypto";
import { sincronizar } from "@/lib/sync.mjs";
import { ZONA } from "@/lib/periodo";

export const maxDuration = 60;

function autorizado(cabecera: string | null) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !cabecera) return false;
  const a = Buffer.from(cabecera);
  const b = Buffer.from(`Bearer ${secreto}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!autorizado(request.headers.get("authorization"))) {
    return Response.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }
  // Rango: desde el primer día del mes anterior hasta hoy (así toma correcciones recientes).
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
  const [anio, mes] = hoy.split("-").map(Number);
  const previo = mes === 1 ? `${anio - 1}-12-01` : `${anio}-${String(mes - 1).padStart(2, "0")}-01`;
  try {
    const r = await sincronizar(previo, hoy);
    return Response.json(r);
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error)?.message ?? e).slice(0, 300) }, { status: 500 });
  }
}
