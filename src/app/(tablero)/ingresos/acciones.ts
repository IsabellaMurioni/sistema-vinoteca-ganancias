"use server";

import { cookies } from "next/headers";
import { COOKIE_SESION, sesionValida } from "@/lib/sesion";
import { listaVentas, type Venta } from "@/lib/ingresos";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Lista de ventas para el detalle. Solo con sesión iniciada. */
export async function verVentas(desde: string, hasta: string): Promise<Venta[]> {
  if (!(await sesionValida((await cookies()).get(COOKIE_SESION)?.value))) throw new Error("Sin sesión");
  if (!FECHA.test(desde) || !FECHA.test(hasta)) throw new Error("Fechas inválidas");
  return listaVentas(desde, hasta);
}
