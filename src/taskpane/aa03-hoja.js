/*
 * AuditX — Hoja «AA-03 Verif. Compromisos Equipo»
 *
 * Se crea con la plantilla del original (objetivo, alcance, tabla del equipo con las tres declaraciones —independencia, confidencialidad
 * y conflicto de interés— y su «Ver P/T», riesgos identificados, comentarios finales y panel de ayuda). Cada «llevar a la hoja»
 * reescribe el equipo, los riesgos y los comentarios con lo que hay en el complemento. Las firmas del encabezado (B6:F7) las escribe
 * la firma del flujo.
 */

import { vestirHoja } from "./logo.js";
import aa03 from "./aa03.js";
import proyecto from "./proyecto.js";
import { AYUDAS } from "./papel-lista-hojas.js";
import { TEXTOS } from "./aa03-hoja-textos.js";
import sincronia from "./sincronia.js";
import { hojaSegura } from "./texto-seguro.js";

/* global Excel, document */

const { unir, banda, texto, lista, bordes, encabezadoPapel, datosEncargo, tablaRiesgos, llenarRiesgos, COLOR, sinExcel } = AYUDAS;

export const HOJA_AA03 = "AA-03 Verif. Compromisos Equipo";
const ID = "AA-03";

export const FILAS = {
  equipo: { ini: 16, n: 10 },
  registro: { band: 29, cab: 31, ini: 32, n: 12 },
  final: { band: 44, texto: "A45:J48" },
};

/* ---------------------------------------------------------------- datos (puro) */
export function construirDatos(estado) {
  const vacio = (m) => ![m.cargo, m.nombre, m.ind, m.conf, m.ci, m.indRef, m.confRef, m.ciRef, m.obs].some((x) => String(x || "").trim());
  return {
    meta: estado.meta || {},
    equipo: (estado.equipo || []).filter((m) => m && !vacio(m)).slice(0, FILAS.equipo.n),
    registro: (estado.registro || []).filter((x) => x && (x.descripcion || "").trim()),
    comentarios: (estado.final && estado.final.comentarios) || "",
  };
}

/* ---------------------------------------------------------------- plantilla */
function plantilla(h) {
  [["A", 60], ["B", 150], ["C", 190], ["D", 150], ["E", 110], ["F", 150], ["G", 110], ["H", 150], ["I", 110], ["J", 200], ["K", 20], ["L", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, ID, TEXTOS.titulo, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, "A9:J9", "OBJETIVO");
  texto(h, "A10:J11", TEXTOS.objetivo);
  h.getRange("A10").format.rowHeight = 24;
  banda(h, "A12:J12", "ALCANCE");
  texto(h, "A13:J14", TEXTOS.alcance);
  h.getRange("A13").format.rowHeight = 26;
  h.getRange("A15:J15").values = [TEXTOS.encabezados];
  const cab = h.getRange("A15:J15");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  cab.format.horizontalAlignment = "Center";
  cab.format.verticalAlignment = "Center";
  cab.format.wrapText = true;
  h.getRange("A15").format.rowHeight = 67;
  const E = FILAS.equipo;
  const fin = E.ini + E.n - 1;
  h.getRange("A" + E.ini + ":A" + fin).values = Array.from({ length: E.n }, (_, i) => [i + 1 + "."]);
  const cuerpo = h.getRange("A" + E.ini + ":J" + fin);
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("A" + E.ini + ":A" + fin).format.horizontalAlignment = "Center";
  h.getRange("D" + E.ini + ":I" + fin).format.horizontalAlignment = "Center";
  ["D", "F", "H"].forEach((c) => lista(h, c + E.ini + ":" + c + fin, "CUMPLE,NO CUMPLE"));
  h.getRange("A" + E.ini).format.rowHeight = 24;
  bordes(h, "A15:J" + fin);
  texto(h, "A27:J27", TEXTOS.nota, { alto: 40 });
  const R = FILAS.registro;
  banda(h, "A" + R.band + ":G" + R.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, R);
  banda(h, "A" + FILAS.final.band + ":J" + FILAS.final.band, TEXTOS.bandaFinal);
  unir(h, FILAS.final.texto);
  const f = h.getRange(FILAS.final.texto);
  f.format.wrapText = true;
  f.format.verticalAlignment = "Top";
  bordes(h, FILAS.final.texto);

  // Panel de la derecha
  banda(h, "L2:L3", "DESCRIPCIÓN");
  texto(h, "L4:L11", TEXTOS.descripcion);
  banda(h, "L12", "INSTRUCCIONES DE USO");
  texto(h, "L15:L16", TEXTOS.instrucciones[0]);
  texto(h, "L17:L29", TEXTOS.instrucciones[1]);
  h.getRange("L30").values = [["PREGUNTAS"]];
  h.getRange("L30").format.fill.color = "#D9E1F2";
  h.getRange("L30").format.font.bold = true;
  const nq = TEXTOS.preguntas.length + 1;
  lista(h, "L30", "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  TEXTOS.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("L31").formulas = [["=+VLOOKUP(L30,$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, "L31:L40");
  h.getRange("L31:L40").format.wrapText = true;
  h.getRange("L31:L40").format.verticalAlignment = "Top";
  h.freezePanes.freezeRows(4);
}

/* ---------------------------------------------------------------- datos de la hoja */
function llenar(h, d) {
  const E = FILAS.equipo;
  const filas = Array.from({ length: E.n }, (_, i) => {
    const m = d.equipo[i];
    return m ? [m.cargo, m.nombre, m.ind, m.indRef, m.conf, m.confRef, m.ci, m.ciRef, m.obs] : ["", "", "", "", "", "", "", "", ""];
  });
  h.getRange("B" + E.ini + ":J" + (E.ini + E.n - 1)).values = filas;
  llenarRiesgos(h, d.registro, FILAS.registro);
  h.getRange("A45").values = [[d.comentarios]];
}

/* ---------------------------------------------------------------- API */
export async function escribirAA03(datos, { encabezado = {}, activar = true, silencioso = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA03));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_AA03));
        creada = true;
        plantilla(h);
      }
      h.visibility = "Visible";
      datosEncargo(h, encabezado);
      llenar(h, datos);
      await vestirHoja(ctx, h, HOJA_AA03);
      if (activar && !silencioso) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, hoja: HOJA_AA03 };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la hoja «" + HOJA_AA03 + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export async function llevarAHojaAA03(opciones = {}) {
  await aa03.cargar();
  // los datos se toman en el momento de escribir (después de comprobar que no se pisa nada en la hoja)
  const escribir = () => {
    const datos = construirDatos(aa03.obtenerEstado());
    const encabezado = { ...proyecto.encabezado() };
    ["entidad", "nit", "desde", "hasta"].forEach((k) => String(datos.meta[k] || "").trim() && (encabezado[k] = datos.meta[k]));
    return escribirAA03(datos, { encabezado, ...opciones });
  };
  return sincronia.escribirProtegido("AA-03", escribir, opciones);
}

export async function abrirHojaAA03() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA03));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, HOJA_AA03);
      h.activate();
      await ctx.sync();
    });
    return hallada ? { ok: true } : { ok: false, motivo: "no-existe" };
  } catch (e) {
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Al firmar el papel, la hoja queda con lo último (sin saltar a ella). */
let activo = false;
export function activarHojaAA03() {
  if (activo || typeof document === "undefined") return;
  activo = true;
  document.addEventListener("auditx:flujo-cambio", (e) => {
    const d = e.detail || {};
    if (d.id === ID && d.accion === "firmar") llevarAHojaAA03({ silencioso: true });
  });
}
