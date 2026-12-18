/**
 * ¿Se restan las comisiones de vendedores (cubo API.Comision) de la ganancia?
 * Falta confirmar con la dueña si ya se pagan dentro de SUELDOS: si es así, restarlas las contaría dos veces.
 * Para activarlo, cambiar a `true`. Mientras esté en `false` se muestran como dato, sin restarse.
 */
export const RESTAR_COMISIONES_VENDEDORES = false;

/**
 * Mercadería = costo de lo vendido (cubo API.VentasItem): cada unidad vendida al precio de su última compra.
 * Reemplaza a las compras de MATERIA PRIMA, que pasan a ser stock. En `false` vuelve a restar las compras del mes.
 */
export const MERCADERIA_COSTO_DE_LO_VENDIDO = true;

/** Conceptos de compras que son mercadería para reventa (se reemplazan por el costo de lo vendido). */
export const CONCEPTOS_REVENTA = ["MATERIA PRIMA"];

/**
 * ¿Se restan los vinos usados (salidas de API.Ajustes valorizadas al costo) dentro de Mercadería?
 * Solo tiene sentido con el costo de lo vendido: si Mercadería son las compras, ya estarían restados.
 */
export const RESTAR_VINOS_USADOS = MERCADERIA_COSTO_DE_LO_VENDIDO;
