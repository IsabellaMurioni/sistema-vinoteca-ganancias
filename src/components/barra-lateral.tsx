"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, LayoutGrid, LogOut, Package, Trophy, Wallet, type LucideIcon } from "lucide-react";
import { Logo } from "./logo";
import { cerrarSesion } from "@/app/acciones";

const SECCIONES: { href: string; nombre: string; icono: LucideIcon }[] = [
  { href: "/", nombre: "Resumen", icono: LayoutGrid },
  { href: "/ingresos", nombre: "Ingresos", icono: Wallet },
  { href: "/gastos", nombre: "Gastos", icono: Package },
  { href: "/comparativos", nombre: "Comparativos", icono: BarChart3 },
  { href: "/ranking", nombre: "Ranking", icono: Trophy },
];

export function BarraLateral() {
  const ruta = usePathname();

  return (
    <>
      {/* Escritorio: barra vertical fija a la izquierda, siempre visible */}
      <aside className="hidden w-[92px] shrink-0 flex-col items-center py-6 md:flex">
        <Link href="/" aria-label="Sistema Vinoteca Florio">
          <Logo size={52} />
        </Link>
        <nav className="mt-16 flex w-full flex-col items-center gap-9">
          {SECCIONES.map(({ href, nombre, icono: Icono }) => {
            const activa = ruta === href;
            return (
              <Link
                key={href}
                href={href}
                title={nombre}
                aria-label={nombre}
                aria-current={activa ? "page" : undefined}
                className={`relative flex w-full justify-center transition ${activa ? "text-white" : "text-[#8b8b8b] hover:text-white"}`}
              >
                {activa && <span className="absolute -left-3 top-1/2 h-9 w-[3px] -translate-y-1/2 rounded-r bg-white" />}
                <Icono size={24} strokeWidth={1.6} />
              </Link>
            );
          })}
        </nav>
        <form action={cerrarSesion} className="mt-auto">
          <button title="Salir" aria-label="Salir" className="text-[#8b8b8b] transition hover:text-white">
            <LogOut size={24} strokeWidth={1.6} className="-scale-x-100" />
          </button>
        </form>
      </aside>

      {/* Celular: barra fija abajo */}
      <nav className="flex shrink-0 items-center justify-around px-1 pb-1 pt-3 md:hidden">
        {SECCIONES.map(({ href, nombre, icono: Icono }) => {
          const activa = ruta === href;
          return (
            <Link
              key={href}
              href={href}
              aria-label={nombre}
              aria-current={activa ? "page" : undefined}
              className={`flex flex-col items-center gap-1 px-2 text-[10px] font-semibold ${activa ? "text-white" : "text-[#8b8b8b]"}`}
            >
              <Icono size={22} strokeWidth={1.6} />
              {nombre}
              <span className={`h-[3px] w-5 rounded-full ${activa ? "bg-white" : "bg-transparent"}`} />
            </Link>
          );
        })}
        <form action={cerrarSesion}>
          <button aria-label="Salir" className="flex flex-col items-center gap-1 px-2 text-[10px] font-semibold text-[#8b8b8b]">
            <LogOut size={22} strokeWidth={1.6} className="-scale-x-100" />
            Salir
            <span className="h-[3px] w-5" />
          </button>
        </form>
      </nav>
    </>
  );
}
