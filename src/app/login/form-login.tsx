"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle, Lock, User } from "lucide-react";
import { iniciarSesion, type EstadoLogin } from "../acciones";

const campo =
  "w-full rounded-2xl bg-pill py-4 pl-12 pr-4 text-[15px] font-semibold text-tinta outline-none ring-2 ring-transparent transition placeholder:font-medium placeholder:text-gris focus:bg-white focus:ring-[#bcd7f5]";

export function FormLogin() {
  const [estado, enviar, enviando] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});
  const [verClave, setVerClave] = useState(false);

  return (
    // Formulario estándar con autocomplete: así el navegador ofrece guardar la contraseña.
    <form action={enviar} className="space-y-4" method="post">
      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gris">Usuario</span>
        <span className="relative block">
          <User size={18} strokeWidth={1.8} className="absolute left-4 top-1/2 -translate-y-1/2 text-gris" />
          <input
            name="usuario"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            defaultValue={estado.usuario}
            key={estado.usuario ?? ""}
            spellCheck={false}
            required
            placeholder="Tu usuario"
            className={campo}
          />
        </span>
      </label>

      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gris">Contraseña</span>
        <span className="relative block">
          <Lock size={18} strokeWidth={1.8} className="absolute left-4 top-1/2 -translate-y-1/2 text-gris" />
          <input
            name="clave"
            type={verClave ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Tu contraseña"
            className={`${campo} pr-12`}
          />
          <button
            type="button"
            onClick={() => setVerClave((v) => !v)}
            aria-label={verClave ? "Ocultar contraseña" : "Ver contraseña"}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-gris transition hover:bg-white hover:text-tinta"
          >
            {verClave ? <EyeOff size={18} strokeWidth={1.8} /> : <Eye size={18} strokeWidth={1.8} />}
          </button>
        </span>
      </label>

      {estado.error && (
        <p role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm font-semibold text-pierde">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-tinta py-4 text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(0,0,0,0.18)] transition hover:bg-black disabled:opacity-70"
      >
        {enviando && <LoaderCircle size={18} className="animate-spin" />}
        {enviando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
