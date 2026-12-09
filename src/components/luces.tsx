/**
 * Luces suaves que se mueven lento dentro de una tarjeta.
 * Va dentro de un contenedor con `relative isolate`: queda detrás del contenido sin tocarlo.
 */
export function Luces({ colores, fuerza = 1, redondeo = "rounded-[inherit]" }: { colores: string[]; fuerza?: number; redondeo?: string }) {
  const posiciones = [
    { top: "-35%", left: "-20%", animacion: "luz-a 14s" },
    { bottom: "-40%", right: "-15%", animacion: "luz-b 17s" },
    { top: "10%", right: "15%", animacion: "luz-c 20s" },
  ];
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${redondeo}`}>
      {colores.slice(0, 3).map((color, i) => {
        const { animacion, ...pos } = posiciones[i];
        return (
          <div
            key={i}
            className="luz absolute h-[85%] w-[70%] rounded-full blur-3xl"
            style={{ ...pos, background: `radial-gradient(circle, ${color}, transparent 68%)`, opacity: fuerza, animation: `${animacion} ease-in-out infinite alternate` }}
          />
        );
      })}
    </div>
  );
}

/** Colores de luces para cada fondo pastel de las tarjetas. */
export const LUCES: Record<string, string[]> = {
  "bg-azul": ["rgba(70,150,235,0.80)", "rgba(120,200,255,0.85)", "rgba(255,255,255,0.75)"],
  "bg-lavanda": ["rgba(140,110,240,0.75)", "rgba(200,160,255,0.85)", "rgba(255,255,255,0.75)"],
  "bg-menta": ["rgba(50,190,120,0.70)", "rgba(140,230,180,0.85)", "rgba(255,255,255,0.75)"],
  "bg-durazno": ["rgba(245,120,80,0.70)", "rgba(255,180,140,0.85)", "rgba(255,255,255,0.75)"],
  "bg-amarillo": ["rgba(235,180,40,0.70)", "rgba(255,220,120,0.85)", "rgba(255,255,255,0.75)"],
  "bg-celeste": ["rgba(60,160,230,0.75)", "rgba(130,210,255,0.85)", "rgba(255,255,255,0.75)"],
};
