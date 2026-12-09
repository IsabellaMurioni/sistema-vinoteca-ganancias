import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Ingresar · Sistema Vinoteca Florio" };

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#1c1c1e] px-5 py-12">
      {/* Brillos suaves en las esquinas, como en la referencia */}
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.22),transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-52 -left-44 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.2),transparent_65%)]" />

      <div className="relative w-full max-w-[340px] text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#2a2a2d] shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
          <Logo size={40} />
        </div>
        <h1 className="mt-7 text-[26px] font-medium tracking-tight text-white">Sistema Vinoteca Florio</h1>
        <p className="mt-2 text-sm text-white/50">Ingresá con tu usuario y contraseña</p>

        <FormLogin />

        <p className="mt-8 text-xs leading-relaxed text-white/35">
          Acceso privado. Los datos vienen de Pangea en modo solo lectura.
        </p>
      </div>
    </main>
  );
}
