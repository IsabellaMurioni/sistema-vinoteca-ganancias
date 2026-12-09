import { Hammer } from "lucide-react";
import { Encabezado } from "./encabezado";

export function Proximamente({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <>
      <Encabezado titulo={titulo} />
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[24px] bg-azul p-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
          <Hammer size={24} strokeWidth={1.8} />
        </span>
        <p className="mt-5 text-[22px] font-extrabold tracking-tight">En construcción</p>
        <p className="mt-2 max-w-md text-sm font-semibold text-[#4a5361]">{texto}</p>
      </div>
    </>
  );
}
