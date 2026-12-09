"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

export type Serie = { clave: string; nombre: string; color: string };

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;
const corto = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M` : `${Math.round(n / 1_000)} mil`;

function Globito({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + Number(p.value ?? 0), 0);
  return (
    <div className="min-w-[200px] rounded-2xl bg-tinta px-4 py-3 text-white shadow-lg">
      <p className="text-[11px] font-semibold text-white/60">{label}</p>
      <p className="text-[15px] font-bold">{pesos(total)}</p>
      <ul className="mt-2 space-y-1 text-xs">
        {[...payload].reverse().map((p) => (
          <li key={String(p.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-white/75">
              <span className="h-2 w-2 rounded-full" style={{ background: String(p.color) }} />
              {p.name}
            </span>
            <span className="font-bold tabular-nums">{pesos(Number(p.value))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras apiladas por grupo de gasto, una por mes. */
export function GraficoApilado({ datos, series, alto = 280 }: { datos: Record<string, string | number>[]; series: Serie[]; alto?: number }) {
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <BarChart data={datos} margin={{ top: 10, right: 0, bottom: 0, left: 0 }} barCategoryGap="24%">
        <XAxis dataKey="etiqueta" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} />
        <YAxis axisLine={false} tickLine={false} width={54} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} tickFormatter={corto} />
        <Tooltip content={Globito} cursor={{ fill: "rgba(0,0,0,0.04)", radius: 10 }} />
        {series.map((s, i) => (
          <Bar
            key={s.clave}
            dataKey={s.clave}
            name={s.nombre}
            stackId="g"
            fill={s.color}
            isAnimationActive={false}
            radius={i === series.length - 1 ? [8, 8, 0, 0] : [0, 0, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
