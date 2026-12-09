"use client";

import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

export type PuntoMargen = { etiqueta: string; margen: number | null; detalle: string };

const pct = (n: number) => `${(n * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;

function Globito({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as PuntoMargen;
  if (d.margen == null) return null;
  return (
    <div className="rounded-2xl bg-tinta px-4 py-2.5 text-center text-white shadow-lg">
      <p className={`text-[15px] font-bold leading-tight ${d.margen < 0 ? "text-[#ff9a92]" : "text-[#8fe0ad]"}`}>{pct(d.margen)}</p>
      <p className="text-[11px] font-semibold text-white/60">{d.detalle}</p>
    </div>
  );
}

/** Margen de ganancia mes a mes (ganancia ÷ ventas). */
export function GraficoMargen({ datos, alto = 240 }: { datos: PuntoMargen[]; alto?: number }) {
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <LineChart data={datos} margin={{ top: 14, right: 12, bottom: 0, left: 0 }}>
        <XAxis dataKey="etiqueta" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} />
        <YAxis axisLine={false} tickLine={false} width={48} tick={{ fontSize: 11, fontWeight: 600, fill: "#8a8f98" }} tickFormatter={pct} />
        <ReferenceLine y={0} stroke="#e0645c" strokeDasharray="4 4" strokeOpacity={0.6} />
        <Tooltip content={Globito} cursor={{ stroke: "#1e1e1e", strokeDasharray: "3 3", strokeWidth: 1 }} />
        <Line
          type="monotone"
          dataKey="margen"
          stroke="#1e1e1e"
          strokeWidth={2.5}
          dot={{ r: 4, fill: "#fff", stroke: "#1e1e1e", strokeWidth: 2 }}
          activeDot={{ r: 6 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
