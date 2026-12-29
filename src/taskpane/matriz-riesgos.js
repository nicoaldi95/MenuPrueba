/*
 * AuditX — Matrices de riesgos «MR-RN» (negocio) y «MR-TS» (transacciones significativas) como papeles de trabajo.
 * Los registros se agregan en «Asignar Nuevo Riesgo» (riesgos.js); aquí está lo que hace falta para firmar cada matriz
 * y el aviso al flujo cuando su contenido cambia.
 */
import flujo from "./flujo.js";
import riesgos, { ESCALA, HOJA_RN, HOJA_TS } from "./riesgos.js";

/* global document */

const hay = (v) => !!String(v || "").trim();
const varios = (xs) => xs.slice(0, 6).join(", ") + (xs.length > 6 ? " y " + (xs.length - 6) + " más" : "");

export const MATRICES = {
  "MR-RN": {
    tipo: "negocio",
    hoja: HOJA_RN,
    titulo: "Matriz de riesgos de negocio",
    vacia: "Agregue al menos un riesgo de negocio.",
    lista: () => riesgos.negocio(),
    clave: (r) => r.id,
    nombre: (r) => "N.º " + r.numero,
    guardar: (r, campos, por) => riesgos.guardarNegocio({ ...r, ...campos }, { por, id: r.id }),
    llevar: () => riesgos.llevarANegocio(),
  },
  "MR-TS": {
    tipo: "transaccion",
    hoja: HOJA_TS,
    titulo: "Matriz de transacciones significativas",
    vacia: "Evalúe al menos una transacción significativa.",
    lista: () => riesgos.transacciones(),
    clave: (r) => r.cuenta,
    nombre: (r) => r.cuenta,
    guardar: (r, campos, por) => riesgos.guardarTransaccion({ ...r, ...campos }, { por }),
    llevar: () => riesgos.llevarATransacciones(),
  },
};

export function evaluarMatriz(id) {
  const m = MATRICES[id];
  const rs = m.lista();
  const bloqueos = [];
  const avisos = [];
  if (!rs.length) return { bloqueos: [m.vacia], avisos, total: 0, significativos: 0, niveles: [] };
  const sig = rs.filter((r) => r.evaluacion === "Significativo");
  const nombres = (xs) => varios(xs.map(m.nombre));
  const sinEvaluar = rs.filter((r) => !r.evaluacion);
  if (sinEvaluar.length) bloqueos.push("Sin evaluación del riesgo: " + nombres(sinEvaluar) + ".");
  const sinRespuesta = sig.filter((r) => !hay(r.refPT));
  if (sinRespuesta.length) bloqueos.push("Significativos sin la referencia al papel que les da respuesta: " + nombres(sinRespuesta) + ".");
  const bajados = rs.filter((r) => r.evaluacion === "Normal" && ESCALA.indexOf(r.resultado) >= 3);
  if (bajados.length) avisos.push("Resultado ALTO o CRÍTICO evaluado como «Normal»: " + nombres(bajados) + ". Deje la razón por escrito.");
  if (id === "MR-RN") {
    const sinControl = rs.filter((r) => r.enfoque === "SI" && !hay(r.controles));
    if (sinControl.length) avisos.push("Enfoque basado en controles sin describir los controles de la gerencia: " + nombres(sinControl) + ".");
    const sinConclusion = sig.filter((r) => !hay(r.conclusion));
    if (sinConclusion.length) avisos.push("Significativos sin conclusión: " + nombres(sinConclusion) + ".");
  } else {
    const sinAsev = rs.filter((r) => !r.aseveraciones.length);
    if (sinAsev.length) avisos.push("Cuentas sin aseveraciones marcadas: " + nombres(sinAsev) + ".");
    const sinDespues = rs.filter((r) => r.enfoque === "SI" && !hay(r.riesgoDespues));
    if (sinDespues.length) avisos.push("Enfoque basado en controles sin el riesgo después de probarlos: " + nombres(sinDespues) + ".");
  }
  return { bloqueos, avisos, total: rs.length, significativos: sig.length, niveles: [...ESCALA].reverse().map((n) => [n, rs.filter((r) => r.resultado === n).length]) };
}

const TEXTO = { agregar: "Se agregó un registro a la matriz.", cambiar: "Se cambió un registro de la matriz.", quitar: "Se quitó un registro de la matriz." };
let iniciado = false;
export function iniciar() {
  if (iniciado) return;
  iniciado = true;
  document.addEventListener("auditx:riesgos-cambio", (e) => {
    const d = e.detail || {};
    const id = d.tipo === "transaccion" ? "MR-TS" : "MR-RN";
    flujo.registrarCambio(id, { por: d.por, resumen: TEXTO[d.accion] || "Cambió la matriz." });
  });
  flujo.registrarBloqueo((id, accion) => {
    if (!MATRICES[id] || accion !== "firmar") return null;
    const n = evaluarMatriz(id).bloqueos.length;
    return n ? "La matriz tiene " + n + (n === 1 ? " pendiente." : " pendientes.") + " Ábrala y complételos antes de firmar." : null;
  });
}

export default { iniciar, evaluarMatriz, MATRICES };
