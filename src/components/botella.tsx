import Image from "next/image";
import { Wine } from "lucide-react";

/** Foto de la botella de un producto, o un ícono si todavía no hay foto. */
export function Botella({ codigo, nombre, conImagen, alto, oscuro = false }: { codigo: string; nombre: string; conImagen: boolean; alto: number; oscuro?: boolean }) {
  if (!conImagen) {
    return (
      <span className={`flex items-center justify-center ${oscuro ? "text-white/25" : "text-black/20"}`} style={{ height: alto, width: Math.round(alto * 0.42) }} aria-hidden>
        <Wine size={Math.min(28, Math.round(alto * 0.45))} strokeWidth={1.6} />
      </span>
    );
  }
  return (
    <Image
      src={`/vinos/${encodeURIComponent(codigo)}.webp`}
      alt={nombre}
      width={Math.round(alto * 0.3)}
      height={alto}
      className="relative object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.22)]"
      style={{ height: alto, width: "auto" }}
    />
  );
}
