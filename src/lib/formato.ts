export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const MESES_LARGOS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** $ 1.234.567 */
export const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;

/** $ 21,4 M  /  $ 950 mil */
export function pesosCorto(n: number) {
  const a = Math.abs(n);
  const signo = n < 0 ? "−" : "";
  if (a >= 1_000_000) return `${signo}$ ${(a / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
  if (a >= 1_000) return `${signo}$ ${Math.round(a / 1_000).toLocaleString("es-AR")} mil`;
  return `${signo}$ ${Math.round(a)}`;
}

export const porcentaje = (n: number, conSigno = false) =>
  Number.isFinite(n)
    ? `${conSigno && n > 0 ? "+" : ""}${(n * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`
    : "–";

export const nombreMes = (mes: string, largo = false) =>
  (largo ? MESES_LARGOS : MESES_CORTOS)[Number(mes.slice(5, 7)) - 1];
