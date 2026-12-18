/**
 * Códigos de producto que tienen foto en public/vinos (archivo <CÓDIGO>.webp).
 * Al agregar una foto nueva, sumar su código acá (en Vercel no se puede listar la carpeta).
 */
const CODIGOS_CON_FOTO = ["DB", "DR", "ESPF", "ESPM", "GR", "GRT", "JER", "MALF", "MAR", "MIS", "MOS", "NEB", "OPO", "PAT", "RESMAD", "TARGA", "TV"];

export function codigosConImagen(): string[] {
  return CODIGOS_CON_FOTO;
}
