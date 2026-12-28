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

/* La misma matriz escrita como fórmula, para que la hoja calcule sola el nivel (p: casilla de probabilidad, i: de impacto). */
export const LISTA_ESCALA = "{" + ESCALA.map((x) => '"' + x + '"').join(",") + "}";
const MATRIZ = "{" + TABLA.map((fila) => fila.join(",")).join(";") + "}";
export const fNivel = (p, i) => "=IFERROR(INDEX(" + LISTA_ESCALA + ",INDEX(" + MATRIZ + ",MATCH(" + i + "," + LISTA_ESCALA + ",0),MATCH(" + p + "," + LISTA_ESCALA + ',0))),"")';
