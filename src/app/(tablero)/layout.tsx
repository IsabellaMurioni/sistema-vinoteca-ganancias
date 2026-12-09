import { BarraLateral } from "@/components/barra-lateral";

export default function TableroLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen md:p-8 lg:p-12">
      <div className="mx-auto flex min-h-screen max-w-[1440px] bg-marco md:min-h-[calc(100vh-4rem)] md:rounded-[44px] md:p-3 md:shadow-[0_40px_90px_rgba(30,60,110,0.28)] lg:min-h-[calc(100vh-6rem)]">
        <BarraLateral />
        <main className="min-w-0 flex-1 bg-white px-5 pb-32 pt-7 md:rounded-[34px] md:px-10 md:pb-10 md:pt-9 lg:px-12">
          {children}
        </main>
      </div>
    </div>
  );
}
