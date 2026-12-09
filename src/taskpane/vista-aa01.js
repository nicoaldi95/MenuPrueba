/*
 * AuditX — AA-01 Cuestionario de aceptación del cliente, conectado al flujo (M3-01)
 * Arriba la ficha del flujo (quién elabora / revisa / firma, cuándo y cómo); debajo, el cuestionario y, al final,
 * el bloque que lleva las respuestas a la hoja «AA-01 Cuestionario Acept.» (con la plantilla del original).
 */

import { montarFicha } from "./flujo-ficha.js";
import aa01 from "./aa01.js";
import { llevarAHojaAA01, abrirHojaAA01, HOJA_AA01 } from "./aa01-hoja.js";
import { bloqueHoja } from "./bloque-hoja.js";
import { el } from "./ui.js";

export function montarAA01(c) {
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "aa-contenedor");
  const hoja = el("div", "pl");
  c.append(arriba, abajo, hoja);
  const f = montarFicha(arriba, "AA-01", { simularContenido: false });
  const q = aa01.montar(abajo);
  hoja.append(bloqueHoja({ hoja: HOJA_AA01, llevar: llevarAHojaAA01, abrir: abrirHojaAA01 }));
  return { destruir: () => (f.destruir && f.destruir(), q.destruir()) };
}
