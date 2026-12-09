import { nombreMes } from "./formato";

export const PRIMER_ANIO = 2026; // los datos arrancan en enero 2026
export const PRIMER_MES = "2026-01";
export const ZONA = "America/Argentina/Buenos_Aires";

/** "2026-11" → "2026-11-30" */
export const ultimoDia = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

const mesAnteriorA = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
};

export type Rango = { desde: string; hasta: string; nombre: string };

export type Periodo = {
  periodo: string; // "2026" o "2026-11"
  esAnual: boolean;
  anio: number;
  nombre: string; // "Noviembre 2026" / "Año 2026"
  desde: string;
  hasta: string;
  hoy: string; // mes en curso "2026-12"
  fechaHoy: string; // "2026-12-09"
  anios: number[];
  enCurso: boolean;
  /** Período anterior para comparar. Si el actual está en curso, se toman los mismos días. */
  anterior: Rango | null;
};

/** Lee ?periodo= (un año "2026" o un mes "2026-11"). Por defecto, el último mes cerrado. */
export function resolverPeriodo(param: string | string[] | undefined): Periodo {
  const fechaHoy = new Date().toLocaleDateString("en-CA", { timeZone: ZONA });
  const hoy = fechaHoy.slice(0, 7);
  const anioActual = Number(hoy.slice(0, 4));
  const anios = Array.from({ length: anioActual - PRIMER_ANIO + 1 }, (_, i) => PRIMER_ANIO + i);

  const pedido = typeof param === "string" ? param : "";
  const valido = /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(pedido) && pedido.slice(0, 7) >= String(PRIMER_ANIO) && pedido.slice(0, 7) <= hoy;
  const previo = mesAnteriorA(hoy);
  const periodo = valido ? pedido : previo >= PRIMER_MES ? previo : hoy;
  const esAnual = periodo.length === 4;
  const anio = Number(periodo.slice(0, 4));
  const enCurso = esAnual ? anio === anioActual : periodo === hoy;
  const desde = esAnual ? `${anio}-01-01` : `${periodo}-01`;
  const hasta = esAnual ? `${anio}-12-31` : ultimoDia(periodo);

  let anterior: Rango | null = null;
  if (esAnual) {
    if (anio - 1 >= PRIMER_ANIO) {
      anterior = {
        desde: `${anio - 1}-01-01`,
        hasta: enCurso ? `${anio - 1}${fechaHoy.slice(4)}` : `${anio - 1}-12-31`,
        nombre: `Año ${anio - 1}`,
      };
    }
  } else {
    const mes = mesAnteriorA(periodo);
    if (mes >= PRIMER_MES) {
      const fin = ultimoDia(mes);
      const mismoDia = `${mes}-${fechaHoy.slice(8, 10)}`;
      anterior = {
        desde: `${mes}-01`,
        hasta: enCurso && mismoDia < fin ? mismoDia : fin,
        nombre: `${nombreMes(mes, true)} ${mes.slice(0, 4)}`,
      };
    }
  }

  return {
    periodo,
    esAnual,
    anio,
    nombre: esAnual ? `Año ${anio}` : `${nombreMes(periodo, true)} ${anio}`,
    desde,
    hasta,
    hoy,
    fechaHoy,
    anios,
    enCurso,
    anterior,
  };
}
