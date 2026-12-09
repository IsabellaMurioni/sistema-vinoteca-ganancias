import type { ReactNode } from "react";

/** Título de la pantalla. `etiqueta` muestra el período elegido en una pastilla verde al lado. */
export function Encabezado({ titulo, etiqueta, children }: { titulo: string; etiqueta?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[32px] font-extrabold tracking-tight md:text-[40px]">{titulo}</h1>
        {etiqueta && (
          <span className="rounded-full bg-gana px-3.5 py-1.5 text-sm font-extrabold text-white shadow-[0_6px_16px_rgba(58,157,104,0.35)]">
            {etiqueta}
          </span>
        )}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}
