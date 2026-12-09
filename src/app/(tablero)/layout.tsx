import { BarraLateral } from "@/components/barra-lateral";

// Ocupa toda la pantalla: la barra lateral queda fija y solo se desplaza el contenido.
export default function TableroLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex h-dvh w-full flex-col-reverse overflow-hidden bg-marco p-2 md:flex-row md:p-3">
      <BarraLateral />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-[28px] bg-white px-5 pb-10 pt-7 md:rounded-[34px] md:px-10 md:pt-9 lg:px-12">
        {children}
      </main>
    </div>
  );
}
