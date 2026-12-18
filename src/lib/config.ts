/**
 * ¿Se restan las comisiones de vendedores (cubo API.Comision) de la ganancia?
 * Falta confirmar con la dueña si ya se pagan dentro de SUELDOS: si es así, restarlas las contaría dos veces.
 * Para activarlo, cambiar a `true`. Mientras esté en `false` se muestran como dato, sin restarse.
 */
export const RESTAR_COMISIONES_VENDEDORES = false;

/**
 * ¿Se restan de la ganancia los vinos usados (salidas de API.Ajustes valorizadas al costo)?
 * Hoy "Mercadería" son las compras del mes: esos vinos ya se restaron cuando se compraron, así que
 * restarlos otra vez los contaría dos veces. Conviene activarlo cuando Mercadería pase a ser el costo
 * de lo vendido (con el cubo de ventas por renglón). Mientras esté en `false` se muestran como dato.
 */
export const RESTAR_VINOS_USADOS = false;
