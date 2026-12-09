// Protege todo el sitio con usuario y contraseña (HTTP Basic Auth).
// Los datos vienen de las variables de entorno TABLERO_USUARIO y TABLERO_CLAVE.
// Si no están configuradas, no deja entrar a nadie.
import { NextResponse, type NextRequest } from "next/server";

function iguales(a: string, b: string) {
  // Comparación en tiempo constante para no dar pistas sobre la clave.
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function proxy(request: NextRequest) {
  const usuario = process.env.TABLERO_USUARIO?.trim();
  const clave = process.env.TABLERO_CLAVE?.trim();

  if (usuario && clave) {
    const auth = request.headers.get("authorization") ?? "";
    if (auth.startsWith("Basic ")) {
      try {
        const [u, ...resto] = atob(auth.slice(6)).split(":");
        if (iguales(u, usuario) && iguales(resto.join(":"), clave)) {
          return NextResponse.next();
        }
      } catch {
        // encabezado mal formado: cae al 401
      }
    }
  }

  return new NextResponse("Necesitás usuario y contraseña para ver el tablero.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Tablero Vinoteca", charset="UTF-8"' },
  });
}

export const config = {
  // Todo menos los archivos internos de Next y el ícono.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
