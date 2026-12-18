import "server-only";
import { db } from "./db.mjs";
import { ventasItemsConCosto } from "./resultados";

export type ProductoVendido = {
  codigo: string;
  producto: string;
  unidades: number;
  ventas: number; // neto cobrado, con los descuentos prorrateados
  costo: number | null; // unidades × costo de su última compra; null si nunca se compró
  ganancia: number | null;
  margen: number | null; // ganancia / ventas
  tickets: number; // en cuántas ventas aparece
  precioPromedio: number; // ventas / unidades
};

/** Lo vendido en un período, por producto. */
export async function ventasPorProducto(desde: string, hasta: string): Promise<ProductoVendido[]> {
  const filas = await db()<Omit<ProductoVendido, "ganancia" | "margen" | "precioPromedio">[]>`
    select codigo, max(descripcion) as producto, sum(cantidad)::float as unidades, sum(neto)::float as ventas,
           (case when count(costo) > 0 then sum(cantidad * costo) end)::float as costo,
           count(distinct comprobante)::int as tickets
    from (${ventasItemsConCosto(desde, hasta)}) v
    group by codigo
    having sum(cantidad) <> 0
    order by unidades desc, ventas desc`;
  return filas.map((f) => {
    const ganancia = f.costo === null ? null : f.ventas - f.costo;
    return {
      ...f,
      ganancia,
      margen: ganancia === null || !f.ventas ? null : ganancia / f.ventas,
      precioPromedio: f.unidades ? f.ventas / f.unidades : 0,
    };
  });
}
