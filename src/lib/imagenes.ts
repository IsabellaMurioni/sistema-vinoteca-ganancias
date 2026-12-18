import "server-only";
import fs from "node:fs";
import path from "node:path";

/** Códigos de producto que tienen foto en public/vinos (archivo <CÓDIGO>.webp). */
export function codigosConImagen(): string[] {
  try {
    return fs
      .readdirSync(path.join(process.cwd(), "public", "vinos"))
      .filter((f) => f.endsWith(".webp"))
      .map((f) => f.slice(0, -5));
  } catch {
    return [];
  }
}
