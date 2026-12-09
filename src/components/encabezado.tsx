import type { ReactNode } from "react";

/** Título de la pantalla. `etiqueta` muestra el período elegido al lado, en la misma línea del título. */
export function Encabezado({ titulo, etiqueta, children }: { titulo: string; etiqueta?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-[32px] font-extrabold leading-none tracking-tight md:text-[40px]">{titulo}</h1>
        {etiqueta && (
          <>
            <span aria-hidden className="text-[26px] font-light leading-none text-black/15 md:text-[32px]">
              /
            </span>
            <span className="bg-gradient-to-r from-[#1f8a55] via-[#34a86c] to-[#7fd3a0] bg-clip-text text-[22px] font-bold leading-none tracking-tight text-transparent md:text-[28px]">
              {etiqueta}
            </span>
          </>
        )}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}
