import type { ReactNode } from "react";

/** Título de la pantalla. `etiqueta` muestra el período elegido en una pastilla verde de vidrio al lado. */
export function Encabezado({ titulo, etiqueta, children }: { titulo: string; etiqueta?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="text-[32px] font-extrabold leading-none tracking-tight md:text-[40px]">{titulo}</h1>
        {etiqueta && (
          <span className="inline-flex items-center gap-2 rounded-full border border-[#3a9d68]/25 bg-[#3a9d68]/10 px-4 py-1.5 text-sm font-bold leading-none text-[#2a7d50] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3a9d68]" />
            {etiqueta}
          </span>
        )}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}
