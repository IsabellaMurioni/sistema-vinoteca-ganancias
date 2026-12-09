import { GRUPOS } from "./grupos";
import type { Mes } from "./resultados";
import { nombreMes, pesos, porcentaje } from "./formato";

export type Aviso = { tipo: "peligro" | "atencion" | "info"; titulo: string; texto: string };

/** Desde qué mes Comisiones e Impuestos se anotan completos en Pangea. */
const MES_GASTOS_COMPLETOS = "2026-11";

/** Avisos para un mes ("2026-11") o para el año ("anual"). */
export function calcularAvisos(meses: Mes[], periodo: string, hoy: string): Aviso[] {
  const avisos: Aviso[] = [];

  if (periodo === "anual") {
    const cerrados = meses.filter((m) => m.mes < hoy);
    const conPerdida = cerrados.filter((m) => m.ganancia < 0);
    for (const m of conPerdida) {
      avisos.push({
        tipo: "peligro",
        titulo: `${nombreMes(m.mes, true)} dio pérdida`,
        texto: `Perdió ${pesos(Math.abs(m.ganancia))} (${porcentaje(m.ganancia / m.ventas)} de las ventas).`,
      });
    }
    const incompletos = meses.filter((m) => m.mes < MES_GASTOS_COMPLETOS);
    if (incompletos.length) {
      avisos.push({
        tipo: "atencion",
        titulo: "Gastos incompletos de enero a octubre",
        texto: "Comisiones e Impuestos se anotan completos recién desde noviembre. Esos meses pueden mostrar más ganancia de la real.",
      });
    }
    if (meses.some((m) => m.mes === hoy)) {
      avisos.push({ tipo: "info", titulo: `${nombreMes(hoy, true)} está en curso`, texto: "Sus números todavía van a cambiar." });
    }
    return avisos;
  }

  const i = meses.findIndex((m) => m.mes === periodo);
  const m = meses[i];
  if (!m) return avisos;
  const anterior = i > 0 ? meses[i - 1] : undefined;

  if (m.ganancia < 0) {
    avisos.push({
      tipo: "peligro",
      titulo: "Este mes dio pérdida",
      texto: `Se perdieron ${pesos(Math.abs(m.ganancia))}: los egresos superaron a las ventas.`,
    });
  }
  if (anterior) {
    for (const g of GRUPOS) {
      const antes = anterior.grupos[g];
      const ahora = m.grupos[g];
      if (antes > 0 && ahora > antes * 1.3 && ahora - antes > 100_000) {
        avisos.push({
          tipo: "atencion",
          titulo: `${g} subió ${porcentaje(ahora / antes - 1)}`,
          texto: `Pasó de ${pesos(antes)} en ${nombreMes(anterior.mes, true)} a ${pesos(ahora)}.`,
        });
      }
    }
    if (anterior.ventas > 0 && m.mes < hoy && m.ventas < anterior.ventas * 0.8) {
      avisos.push({
        tipo: "atencion",
        titulo: `Las ventas bajaron ${porcentaje(1 - m.ventas / anterior.ventas)}`,
        texto: `Contra ${nombreMes(anterior.mes, true)}: ${pesos(anterior.ventas)} → ${pesos(m.ventas)}.`,
      });
    }
  }
  if (m.mes < MES_GASTOS_COMPLETOS) {
    avisos.push({
      tipo: "atencion",
      titulo: "Gastos incompletos",
      texto: "En este mes todavía no se anotaban Comisiones e Impuestos, así que la ganancia real puede ser menor.",
    });
  }
  if (m.sinGrupo) {
    avisos.push({
      tipo: "atencion",
      titulo: "Gastos sin grupo",
      texto: `Hay ${pesos(m.sinGrupo)} en conceptos nuevos que todavía no tienen grupo asignado.`,
    });
  }
  if (m.mes === hoy) {
    avisos.push({ tipo: "info", titulo: "Mes en curso", texto: "Los números todavía van a cambiar hasta que termine el mes." });
  }
  return avisos;
}
