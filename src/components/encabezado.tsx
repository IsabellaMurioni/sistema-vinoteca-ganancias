import type { ReactNode } from "react";

export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[32px] font-extrabold tracking-tight md:text-[40px]">{titulo}</h1>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </header>
  );
}
