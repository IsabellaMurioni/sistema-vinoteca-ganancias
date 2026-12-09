"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

export type Barra = { etiqueta: string; valor: number; detalle?: string };

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const corto = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`
    : Math.abs(n) >= 1_000
      ? `${Math.round(n / 1_000).toLocaleString("es-AR")} mil`
      : String(Math.round(n));

function Globito({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as Barra;
  return (
    <div className="rounded-2xl bg-tinta px-4 py-2.5 text-center text-white shadow-lg">
      <p className="text-[15px] font-bold leading-tight">{pesos(d.valor)}</p>
      <p className="text-[11px] font-semibold text-white/60">{d.detalle ?? d.etiqueta}</p>
    </div>
  );
}

/** Barras redondeadas; la más alta va en color oscuro. */
export function GraficoBarras({
  datos,
  alto = 240,
  color = "#b9d6f2",
  conEje = true,
}: {
  datos: Barra[];
  alto?: number;
  color?: string;
  conEje?: boolean;
}) {
  const max = Math.max(...datos.map((d) => d.valor));
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <BarChart data={datos} margin={{ top: 10, right: 0, bottom: 0, left: 0 }} barCategoryGap="22%">
        <XAxis dataKey="etiqueta" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} interval="preserveStartEnd" />
        <YAxis hide={!conEje} axisLine={false} tickLine={false} width={54} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} tickFormatter={corto} />
        <Tooltip content={Globito} cursor={{ fill: "rgba(0,0,0,0.04)", radius: 10 }} />
        <Bar dataKey="valor" radius={[10, 10, 10, 10]} isAnimationActive={false}>
          {datos.map((d) => (
            <Cell key={d.etiqueta} fill={d.valor === max && max > 0 ? "#1e1e1e" : color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
