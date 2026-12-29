/*
 * AuditX — B-FRI Factores de riesgo inherente: factores identificados, comprobaciones y resumen del panel.
 * Un factor queda identificado en cuanto una de sus preguntas se responde SI (la misma regla de la hoja original).
 */
import { ESCALA, indiceEscala } from "./nivel-riesgo.js";

const factores = (def, tablas) =>
  def.tablas
    .filter((t) => t.factor)
    .map((t) => {
      const filas = tablas[t.id] || [];
      const si = filas.filter((f) => f.aplica === "SI");
      const max = Math.max(0, ...si.map((f) => indiceEscala(f.riesgo)));
      return { nombre: t.factor, id: t.id, si, no: filas.filter((f) => f.aplica === "NO").length, nivel: max ? ESCALA[max - 1] : "" };
    });
const nombres = (xs) => xs.map((x) => x.nombre.toLowerCase()).join(", ");

export function revisarFactores(def, { tablas }) {
  const bloqueos = [];
  const avisos = [];
  if (!tablas.datos[0].valor.trim()) bloqueos.push({ grupo: "Datos generales", texto: "Indique la clase de transacción, saldo o revelación que se evalúa.", destino: { tabla: "datos", n: 1 } });
  const fs = factores(def, tablas).filter((f) => f.si.length);
  const altos = fs.filter((f) => indiceEscala(f.nivel) >= 4);
  if (altos.length) avisos.push("Factores con riesgo alto o crítico: " + nombres(altos) + ". Evalúe si hay un riesgo significativo y regístrelo en los riesgos identificados.");
  if (fs.length >= 4) avisos.push("El rubro reúne " + fs.length + " factores de riesgo a la vez: puede indicar un riesgo significativo.");
  const mudos = fs.flatMap((f) => f.si.filter((x) => !x.comentario.trim() && !x.refPT.trim()));
  if (mudos.length) avisos.push(mudos.length + " respuesta(s) SI sin comentario ni referencia que las respalde.");
  return { bloqueos, avisos, total: 0, hechas: 0 };
}

export function resumenFactores(def, tablas) {
  return [{ titulo: "Factores de riesgo identificados", columnas: ["Factor", "SI", "NO", "Nivel mayor"], filas: factores(def, tablas).map((f) => [f.nombre, String(f.si.length), String(f.no), f.nivel || "—"]) }];
}
