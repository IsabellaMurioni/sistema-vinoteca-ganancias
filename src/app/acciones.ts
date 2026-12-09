"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESION, DURACION_SEGUNDOS, credencialesValidas, crearSesion } from "@/lib/sesion";

export type EstadoLogin = { error?: string; usuario?: string };

export async function iniciarSesion(_previo: EstadoLogin, datos: FormData): Promise<EstadoLogin> {
  const usuario = String(datos.get("usuario") ?? "");
  const clave = String(datos.get("clave") ?? "");

  if (!credencialesValidas(usuario, clave)) {
    // Pequeña espera para que no se puedan probar miles de claves rápido.
    await new Promise((r) => setTimeout(r, 800));
    return { error: "Usuario o contraseña incorrectos.", usuario };
  }

  (await cookies()).set(COOKIE_SESION, await crearSesion(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
  redirect("/");
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
  redirect("/login");
}
