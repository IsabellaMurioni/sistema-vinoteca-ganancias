"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { iniciarSesion, type EstadoLogin } from "../acciones";

const campo =
  "campo-vidrio w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white caret-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] outline-none backdrop-blur-md transition placeholder:text-white/45 focus:border-white/35 focus:bg-white/[0.1]";

export function FormLogin() {
  const [estado, enviar, enviando] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});
  const [verClave, setVerClave] = useState(false);

  return (
    // Formulario estándar con autocomplete: así el navegador ofrece guardar la contraseña.
    <form action={enviar} method="post" className="mt-9 space-y-3 text-left">
      <input
        name="usuario"
        type="text"
        aria-label="Usuario"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        placeholder="Tu usuario"
        defaultValue={estado.usuario}
        key={estado.usuario ?? ""}
        className={campo}
      />

      <div className="relative">
        <input
          name="clave"
          type={verClave ? "text" : "password"}
          aria-label="Contraseña"
          autoComplete="current-password"
          required
          placeholder="Tu contraseña"
          className={`${campo} pr-12`}
        />
        <button
          type="button"
          onClick={() => setVerClave((v) => !v)}
          aria-label={verClave ? "Ocultar contraseña" : "Ver contraseña"}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/5 hover:text-white"
        >
          {verClave ? <EyeOff size={17} strokeWidth={1.7} /> : <Eye size={17} strokeWidth={1.7} />}
        </button>
      </div>

      {estado.error && (
        <p role="alert" className="rounded-xl border border-[#e0645c]/30 bg-[#e0645c]/10 px-4 py-2.5 text-center text-sm text-[#f3a29c]">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-semibold text-[#111] transition hover:bg-white/90 disabled:opacity-70"
      >
        {enviando && <LoaderCircle size={16} className="animate-spin" />}
        {enviando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
