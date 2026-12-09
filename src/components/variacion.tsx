import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

/**
 * Cambio contra el período anterior: flecha y porcentaje.
 * `alReves` para egresos: que suban es malo (rojo).
 */
export function Variacion({
  actual,
  anterior,
  contra,
  alReves = false,
  oscuro = false,
}: {
  actual: number;
  anterior: number | null | undefined;
  contra?: string;
  alReves?: boolean;
  oscuro?: boolean;
}) {
  if (anterior == null || anterior === 0) {
    return <span className={`text-xs font-semibold ${oscuro ? "text-white/45" : "text-gris"}`}>Sin período anterior para comparar</span>;
  }
  const cambio = actual / anterior - 1;
  const plano = Math.abs(cambio) < 0.005;
  const bueno = alReves ? cambio < 0 : cambio > 0;
  const Icono = plano ? Minus : cambio > 0 ? ArrowUpRight : ArrowDownRight;
  const color = plano
    ? oscuro ? "bg-white/10 text-white/70" : "bg-pill text-gris"
    : bueno
      ? oscuro ? "bg-[#8fe0ad]/15 text-[#8fe0ad]" : "bg-gana/10 text-gana"
      : oscuro ? "bg-[#ff9a92]/15 text-[#ff9a92]" : "bg-pierde/10 text-pierde";
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${color}`}>
        <Icono size={13} strokeWidth={2.4} />
        {(cambio > 0 ? "+" : "") + (cambio * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%
      </span>
      {contra && <span className={`text-xs font-semibold ${oscuro ? "text-white/45" : "text-gris"}`}>vs {contra}</span>}
    </span>
  );
}
