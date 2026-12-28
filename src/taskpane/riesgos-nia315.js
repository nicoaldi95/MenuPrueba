/*
 * AuditX — BE-02 Riesgos de incorrección material (NIA 315): reglas del registro de riesgos.
 * El riesgo inherente sale de probabilidad × magnitud (la misma matriz del libro). El riesgo de incorrección material es el inherente,
 * rebajado solo si se van a probar controles: un nivel con riesgo de control MEDIO y dos con BAJO.
 */
import { ESCALA, indiceEscala, evaluar, LISTA_ESCALA } from "./nivel-riesgo.js";
import { COLOR_NIVEL } from "./analitica.js";

export const NIVEL_EF = "Estados financieros";
export const NIVEL_AF = "Afirmación";
export const SIN_PRUEBAS = "MÁXIMO (sin probar controles)";
export const ELUSION = "Elusión de controles por la dirección";
const REBAJA = { MEDIO: 1, BAJO: 2 };

export const inherente = (r) => evaluar(r.prob, r.mag);
export function rim(r) {
  const i = indiceEscala(inherente(r));
  if (!i || (r.nivel !== NIVEL_EF && !r.control)) return "";
  return ESCALA[Math.max(1, i - (REBAJA[r.control] || 0)) - 1];
}
/* La misma regla como fórmula de la hoja (n: nivel, i: riesgo inherente, k: riesgo de control). */
export const fRim = (n, i, k) =>
  "=IF(OR(" + i + '="",AND(' + n + '<>"' + NIVEL_EF + '",' + k + '="")),"",INDEX(' + LISTA_ESCALA + ",MAX(1,MATCH(" + i + "," + LISTA_ESCALA + ",0)-IF(" + k + '="BAJO",2,IF(' + k + '="MEDIO",1,0)))))';

const alto = (r) => indiceEscala(inherente(r)) >= 4;
const filasDe = (tablas) => (tablas.riesgos || []).filter((r) => r.riesgo.trim());
const lista = (rs) => rs.map((r) => "R" + r.n).join(", ");

export function textoRiesgo(r) {
  const i = inherente(r);
  if (!i) return "Riesgo inherente: se calcula con la probabilidad y la magnitud";
  const m = rim(r);
  const s = "Riesgo inherente: " + i + " · Riesgo de incorrección material: " + (m || "falta el riesgo de control");
  return alto(r) && !r.sig ? s + " · Por su nivel, evalúe si es significativo" : s;
}

export function revisarRiesgos({ tablas }) {
  const bloqueos = [];
  const avisos = [];
  const rs = filasDe(tablas);
  const falta = (cond, texto) => {
    const x = rs.filter(cond);
    if (x.length) bloqueos.push({ grupo: "Registro de riesgos", texto: lista(x) + ": " + texto, destino: { tabla: "riesgos", n: x[0].n } });
  };
  falta((r) => r.nivel === NIVEL_AF && (!r.cuenta.trim() || !r.afirmacion), "indique la cuenta o revelación y la afirmación afectada.");
  falta((r) => r.nivel === NIVEL_AF && !r.control, "falta valorar el riesgo de control.");
  falta((r) => r.sig === "SI" && !r.respuesta.trim(), "es significativo y necesita una respuesta planeada.");
  const aviso = (cond, texto) => {
    const x = rs.filter(cond);
    if (x.length) avisos.push(lista(x) + ": " + texto);
  };
  aviso((r) => r.sig === "NO" && alto(r), "el riesgo inherente es alto o crítico y se marcó como no significativo; explique por qué.");
  aviso((r) => r.sig === "NO" && (r.factor === ELUSION || r.factor === "Fraude"), "los riesgos de fraude se tratan como significativos (NIA 240).");
  aviso((r) => r.sig === "SI" && REBAJA[r.control], "es significativo y se apoya en controles: deben probarse en este período (NIA 330).");
  if (rs.length && !rs.some((r) => r.factor === ELUSION)) avisos.push("No se registró el riesgo de elusión de controles por la dirección, presente en toda auditoría (NIA 240).");
  return { bloqueos, avisos, total: 0, hechas: 0 };
}

export function resumenRiesgos(tablas) {
  const rs = filasDe(tablas);
  return [
    {
      titulo: "Riesgos valorados",
      columnas: ["Riesgo", "Inherente", "Material", "Signif."],
      filas: rs.length ? rs.map((r) => ["R" + r.n + " " + (r.riesgo.length > 40 ? r.riesgo.slice(0, 39) + "…" : r.riesgo), inherente(r) || "—", rim(r) || "—", r.sig || "—"]) : [["Aún no hay riesgos registrados", "", "", ""]],
    },
    {
      titulo: "Mapa de riesgo inherente",
      matriz: {
        filas: [...ESCALA].reverse(),
        columnas: ESCALA,
        celda: (mag, prob) => ({ texto: rs.filter((r) => r.prob === prob && r.mag === mag).map((r) => "R" + r.n).join(" "), color: COLOR_NIVEL[evaluar(prob, mag)] }),
        pie: "Filas: magnitud. Columnas: probabilidad.",
      },
    },
  ];
}
