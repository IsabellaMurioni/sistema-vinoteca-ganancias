"use client";

import { useState } from "react";
import { Area, AreaChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { MoreVertical } from "lucide-react";
import { Luces, LUCES } from "./luces";

export type PuntoMes = { mes: string; ganancia: number; ventas: number; egresos: number };

const METRICAS = [
  { clave: "ganancia", nombre: "Ganancia neta" },
  { clave: "ventas", nombre: "Ventas" },
  { clave: "egresos", nombre: "Egresos" },
] as const;
type Clave = (typeof METRICAS)[number]["clave"];

const pesos = (n: number) => `$ ${(Math.round(n) || 0).toLocaleString("es-AR")}`;

function Globito({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="-translate-y-3 rounded-2xl bg-tinta px-4 py-2.5 text-center text-white shadow-lg">
      <p className="text-[15px] font-bold leading-tight">{pesos(Number(payload[0].value))}</p>
      <p className="text-[11px] font-semibold text-white/60">{label}</p>
    </div>
  );
}

export function GraficoResultado({ datos, destacado, anio }: { datos: PuntoMes[]; destacado?: string; anio: number }) {
  const [metrica, setMetrica] = useState<Clave>("ganancia");
  const total = datos.reduce((s, d) => s + d[metrica], 0);
  const nombre = `${METRICAS.find((m) => m.clave === metrica)!.nombre} ${anio}`;

  return (
    <div className="relative isolate flex h-full min-h-[280px] flex-col overflow-hidden rounded-[24px] bg-azul">
      <Luces colores={LUCES["bg-azul"]} />
      <div className="flex items-start justify-between px-7 pt-6">
        <div>
          <p className={`text-[28px] font-extrabold tracking-tight ${metrica === "ganancia" && total < 0 ? "text-pierde" : ""}`}>
            {pesos(total)}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#4a5361]">{nombre}</p>
        </div>
        <MoreVertical size={20} className="mt-1 text-[#8a96a8]" />
      </div>

      <div className="relative -mx-px mt-2 flex-1">
        <ResponsiveContainer width="100%" height="100%" minHeight={170}>
          <AreaChart data={datos} margin={{ top: 40, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="relleno" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9cc5ee" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#c9e0f8" stopOpacity={0.2} />
              </linearGradient>
            </defs>
            <XAxis dataKey="mes" hide />
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <Tooltip
              content={Globito}
              cursor={{ stroke: "#6fa6dd", strokeDasharray: "3 3", strokeWidth: 1 }}
              position={{ y: 0 }}
              isAnimationActive={false}
            />
            {destacado && <ReferenceLine x={destacado} stroke="#6fa6dd" strokeDasharray="3 3" />}
            <Area
              type="linear"
              baseValue="dataMin"
              isAnimationActive={false}
              dataKey={metrica}
              stroke="#6fa6dd"
              strokeWidth={1.6}
              fill="url(#relleno)"
              activeDot={{ r: 7, fill: "#6fa6dd", stroke: "#fff", strokeWidth: 3 }}
            />
            {destacado && (
              <ReferenceDot
                x={destacado}
                y={datos.find((d) => d.mes === destacado)?.[metrica] ?? 0}
                r={6}
                fill="#6fa6dd"
                stroke="#fff"
                strokeWidth={3}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>

        <div className="absolute bottom-5 left-7 flex gap-5 text-xs font-bold">
          {METRICAS.map((m) => (
            <button
              key={m.clave}
              type="button"
              onClick={() => setMetrica(m.clave)}
              className={metrica === m.clave ? "text-tinta" : "text-[#8a96a8] hover:text-tinta"}
            >
              {m.nombre.replace(" 2026", "")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
