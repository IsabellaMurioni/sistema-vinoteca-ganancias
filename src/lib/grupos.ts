import { Building2, CreditCard, Landmark, Package, Users, type LucideIcon } from "lucide-react";

export const GRUPOS = ["Mercadería", "Personal", "Estructura", "Comisiones", "Impuestos"] as const;
export type Grupo = (typeof GRUPOS)[number];

export const ESTILO_GRUPO: Record<Grupo, { fondo: string; texto: string; punto: string; color: string; icono: LucideIcon; descripcion: string }> = {
  Mercadería: { fondo: "bg-lavanda", texto: "text-[#7b5fc0]", punto: "bg-[#b9a8e6]", color: "#b9a8e6", icono: Package, descripcion: "Costo de lo vendido (cada unidad al precio de su última compra) y vinos usados" },
  Personal: { fondo: "bg-menta", texto: "text-gana", punto: "bg-[#93cfa6]", color: "#93cfa6", icono: Users, descripcion: "Sueldos, cargas sociales, viandas, ropa y seguros" },
  Estructura: { fondo: "bg-amarillo", texto: "text-[#b48d14]", punto: "bg-[#e5d18a]", color: "#e5d18a", icono: Building2, descripcion: "Alquiler, servicios, limpieza, reparaciones y varios" },
  Comisiones: { fondo: "bg-celeste", texto: "text-[#3f86c9]", punto: "bg-[#9cc8ec]", color: "#9cc8ec", icono: CreditCard, descripcion: "Comisiones bancarias, de tarjetas y generales" },
  Impuestos: { fondo: "bg-durazno", texto: "text-[#cf7444]", punto: "bg-[#f2b893]", color: "#f2b893", icono: Landmark, descripcion: "IVA, ingresos brutos y otros impuestos" },
};
