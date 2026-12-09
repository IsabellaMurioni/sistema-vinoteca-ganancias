import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Ingresar · Vinoteca Florio" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[440px] rounded-[40px] bg-marco p-3 shadow-[0_30px_80px_rgba(30,60,110,0.25)]">
        <div className="rounded-[32px] bg-white px-7 py-10 sm:px-10">
          <div className="mb-8 flex flex-col items-center text-center">
            <Logo />
            <h1 className="mt-6 text-[28px] font-extrabold tracking-tight">Vinoteca Florio</h1>
            <p className="mt-1 text-sm font-medium text-gris">Ingresá para ver cómo viene el negocio</p>
          </div>
          <FormLogin />
        </div>
      </div>
    </main>
  );
}
