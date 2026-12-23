/*
 * AuditX — Hoja «Cronograma de Auditoría»: fechas clave (filas 4–6) y visitas e hitos (desde la fila 9).
 * La columna G guarda el identificador de cada evento (no se edita): así se reconoce aunque se mueva o se corrija.
 */

import { vestirHoja } from "./logo.js";
import flujo from "./flujo.js";
import proyecto from "./proyecto.js";
import sincronia from "./sincronia.js";
import { serialExcel } from "./sumarias-hojas.js";
import { HOJA_CRONOGRAMA, FILA_CLAVE_1, FILA_EVENTO_1, MAX_EVENTOS } from "./otras-hojas.js";

/* global Excel */

const COLOR = "#0F1A2C";
export const nombrePersona = (pid) => (flujo.persona(pid) ? flujo.persona(pid).nombre : "");

export async function llevarCronograma(opciones = {}) {
  if (typeof Excel === "undefined" || !Excel.run) return { ok: false, motivo: "fuera-de-excel" };
  return sincronia.escribirProtegido("CRONOGRAMA", () => escribir(opciones), opciones);
}

function titulos(h, rango, filas) {
  const r = h.getRange(rango);
  r.values = filas;
  r.format.fill.color = COLOR;
  r.format.font.color = "#FFFFFF";
  r.format.font.bold = true;
}

async function escribir({ activar = true } = {}) {
  const cr = proyecto.cronograma();
  const fin = FILA_EVENTO_1 + MAX_EVENTOS - 1;
  const fch = (iso) => (iso ? serialExcel(iso) : "");
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = ctx.workbook.worksheets.getItemOrNullObject(HOJA_CRONOGRAMA);
      await ctx.sync();
      if (h.isNullObject) {
        h = ctx.workbook.worksheets.add(HOJA_CRONOGRAMA);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      const e = proyecto.encabezado();
      h.getRange("A1").values = [["CRONOGRAMA DE LA AUDITORÍA" + (e.entidad ? " — " + e.entidad : "")]];
      h.getRange("A1").format.font.bold = true;
      h.getRange("A1").format.font.size = 14;
      titulos(h, "A3:C3", [["Fecha clave", "Fecha", "Aplica (SI/NO)"]]);
      cr.fechasClave.forEach((x, i) => {
        const r = h.getRange("A" + (FILA_CLAVE_1 + i) + ":C" + (FILA_CLAVE_1 + i));
        r.numberFormat = [["@", "dd/mm/yyyy", "@"]];
        r.values = [[x.etiqueta, x.aplica ? fch(x.fecha) : "", x.aplica ? "SI" : "NO"]];
      });
      titulos(h, "A8:G8", [["Título", "Tipo", "Fecha", "Fecha final", "Responsable", "Notas", "Id (no editar)"]]);
      h.getRange("A" + FILA_EVENTO_1 + ":G" + fin).clear("Contents");
      const lista = cr.eventos.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, MAX_EVENTOS);
      lista.forEach((x, i) => {
        const r = h.getRange("A" + (FILA_EVENTO_1 + i) + ":G" + (FILA_EVENTO_1 + i));
        r.numberFormat = [["@", "@", "dd/mm/yyyy", "dd/mm/yyyy", "@", "@", "@"]];
        r.values = [[x.titulo, x.tipo, fch(x.fecha), fch(x.fechaFin), x.responsable ? nombrePersona(x.responsable) : "", x.notas, x.id]];
      });
      h.getRange("A:A").format.columnWidth = 220;
      h.getRange("B:E").format.columnWidth = 110;
      h.getRange("F:F").format.columnWidth = 260;
      h.getRange("G:G").format.columnWidth = 90;
      await vestirHoja(ctx, h, HOJA_CRONOGRAMA);
      if (activar) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, filas: cr.eventos.length, hoja: HOJA_CRONOGRAMA };
  } catch (err) {
    console.error("AuditX: no se pudo escribir el cronograma", err);
    return { ok: false, motivo: "error", error: String(err && err.message ? err.message : err) };
  }
}
