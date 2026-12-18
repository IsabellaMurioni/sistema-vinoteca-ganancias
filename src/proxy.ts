// Protege todo el tablero: sin sesión válida, manda a /login.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, sesionValida } from "@/lib/sesion";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const logueado = await sesionValida(request.cookies.get(COOKIE_SESION)?.value);

  if (pathname === "/login") {
    return logueado ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (!logueado) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo menos los archivos internos de Next, el ícono y el logo.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|logo-florio-blanco.png|vinos/|api/sincronizar).*)"],
};
