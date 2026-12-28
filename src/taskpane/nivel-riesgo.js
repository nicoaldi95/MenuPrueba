/*
 * AuditX — Nivel de riesgo a partir de la probabilidad y el impacto (la matriz «EvaluarValor» del libro original).
 */

export const ESCALA = ["MÍNIMO", "BAJO", "MEDIO", "ALTO", "CRÍTICO"]; // «Hoja Control» J351:L355

/* Tabla de evaluación (Módulo3 «EvaluarValor»): fila = impacto, columna = probabilidad; el número es la posición en ESCALA (1–5). */
export const TABLA = [
  [1, 1, 2, 2, 3], // impacto MÍNIMO
  [2, 2, 3, 3, 3], // BAJO
  [3, 3, 3, 4, 4], // MEDIO
  [3, 3, 4, 4, 5], // ALTO
  [3, 4, 4, 5, 5], // CRÍTICO
];
export const indiceEscala = (v) => ESCALA.indexOf(v) + 1; // 0 si no es válido
export function evaluar(prob, impacto) {
  const p = indiceEscala(prob);
  const i = indiceEscala(impacto);
  return p && i ? ESCALA[TABLA[i - 1][p - 1] - 1] : "";
}
