import "server-only";
import { cookies } from "next/headers";
import { COOKIE_PERIODO } from "./periodo-cookie";

/** El período pedido en la dirección; si no hay, el último elegido en cualquier pantalla (cookie). */
export async function periodoElegido(param: string | string[] | undefined) {
  if (typeof param === "string" && param) return param;
  return (await cookies()).get(COOKIE_PERIODO)?.value;
}
