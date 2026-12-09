import { Bell, CalendarDays } from "lucide-react";

export function Encabezado({ titulo, avisos = 0 }: { titulo: string; avisos?: number }) {
  return (
    <header className="mb-8 flex items-center justify-between gap-4">
      <h1 className="text-[32px] font-extrabold tracking-tight md:text-[40px]">{titulo}</h1>
      <div className="flex items-center gap-3">
        <span className="hidden h-12 items-center gap-2 rounded-full bg-pill px-4 text-sm font-bold sm:flex">
          <CalendarDays size={18} strokeWidth={1.8} />
          2026
        </span>
        <a
          href="#avisos"
          aria-label={`Avisos (${avisos})`}
          className="relative flex h-12 w-12 items-center justify-center rounded-full bg-pill transition hover:bg-[#e6e9ee]"
        >
          <Bell size={20} strokeWidth={1.8} />
          {avisos > 0 && <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-pierde ring-2 ring-pill" />}
        </a>
        <span className="flex h-12 items-center gap-2 rounded-full bg-pill pl-1.5 pr-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-crema text-xs font-extrabold">VF</span>
          <span className="hidden text-sm font-bold sm:inline">Vinoteca Florio</span>
        </span>
      </div>
    </header>
  );
}
