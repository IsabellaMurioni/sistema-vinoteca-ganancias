// Sesión simple firmada: la cookie guarda "vencimiento.firma".
// La firma usa una clave derivada de TABLERO_USUARIO + TABLERO_CLAVE,
// así que si se cambia la contraseña, todas las sesiones viejas dejan de valer.
// Funciona con Web Crypto, disponible tanto en el proxy como en el servidor.

export const COOKIE_SESION = "sesion_tablero";
export const DURACION_SEGUNDOS = 60 * 60 * 24 * 30; // 30 días

const codificador = new TextEncoder();

function credenciales() {
  const usuario = process.env.TABLERO_USUARIO?.trim();
  const clave = process.env.TABLERO_CLAVE?.trim();
  return usuario && clave ? { usuario, clave } : null;
}

async function llave() {
  const c = credenciales();
  if (!c) return null;
  return crypto.subtle.importKey(
    "raw",
    codificador.encode(`tablero-vinoteca|${c.usuario}|${c.clave}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function firmar(texto: string) {
  const k = await llave();
  if (!k) return null;
  const firma = await crypto.subtle.sign("HMAC", k, codificador.encode(texto));
  return btoa(String.fromCharCode(...new Uint8Array(firma)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** ¿Usuario y contraseña correctos? Si no hay credenciales configuradas, nunca. */
export function credencialesValidas(usuario: string, clave: string) {
  const c = credenciales();
  return !!c && iguales(usuario.trim(), c.usuario) && iguales(clave, c.clave);
}

export async function crearSesion() {
  const vence = String(Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS);
  const firma = await firmar(vence);
  if (!firma) throw new Error("Faltan TABLERO_USUARIO / TABLERO_CLAVE");
  return `${vence}.${firma}`;
}

export async function sesionValida(valor: string | undefined) {
  if (!valor) return false;
  const [vence, firma] = valor.split(".");
  if (!vence || !firma || Number(vence) * 1000 < Date.now()) return false;
  const esperada = await firmar(vence);
  return !!esperada && iguales(firma, esperada);
}
