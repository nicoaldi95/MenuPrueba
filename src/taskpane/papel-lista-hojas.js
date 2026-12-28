/*
 * AuditX — Hojas de los papeles tipo «lista de verificación» (AA-04, AA-09)
 *
 * La hoja se crea con la plantilla del original (título, encabezado, objetivo, tabla, riesgos identificados, instrucciones…) si no
 * existe, y cada vez que se «lleva a la hoja» se reescriben los datos del papel: respuestas, documentos, riesgos y observaciones.
 * No se tocan el encabezado de firmas (lo escribe la firma) ni la tabla de comentarios (BA:BE).
 */

import { vestirHoja } from "./logo.js";
import { temasDelPlan, resumenPlan } from "./plan-capacitacion.js";
import { hojaSegura } from "./texto-seguro.js";
import { altoDeRenglon, conDatos, filasDe, CIFRAS } from "./papel-tablas.js";

/* global Excel */

const COLOR = "#0F1A2C";
const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
const NIVELES_LISTA = "CRÍTICO,ALTO,MEDIO,BAJO,MÍNIMO"; // el orden de la lista «riesg» del original
const TIPOS = "Negocio,Fraude,Procesos";
const FRECUENCIAS = "Anual,Mensual,Trimestral,Diario,Por evento";

const fmt = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso || "");

/* ---------------------------------------------------------------- piezas comunes */

function unir(h, rango) {
  h.getRange(rango).merge(false);
}
function banda(h, rango, texto) {
  h.getRange(rango.split(":")[0]).values = [[texto]];
  unir(h, rango);
  const g = h.getRange(rango);
  g.format.fill.color = COLOR;
  g.format.font.color = "#FFFFFF";
  g.format.font.bold = true;
  g.format.verticalAlignment = "Center";
}
function texto(h, rango, valor, { alto = 0, negrita = false } = {}) {
  h.getRange(rango.split(":")[0]).values = [[valor]];
  if (rango.includes(":")) unir(h, rango);
  const g = h.getRange(rango);
  g.format.wrapText = true;
  g.format.verticalAlignment = "Top";
  if (negrita) g.format.font.bold = true;
  if (alto) h.getRange(rango.split(":")[0]).format.rowHeight = alto;
}
function lista(h, rango, opciones) {
  h.getRange(rango).dataValidation.rule = { list: { inCellDropDown: true, source: opciones } };
}
function bordes(h, rango) {
  const b = h.getRange(rango).format.borders;
  ["EdgeTop", "EdgeBottom", "EdgeLeft", "EdgeRight", "InsideHorizontal", "InsideVertical"].forEach((x) => {
    const e = b.getItem(x);
    e.style = "Continuous";
    e.color = "#999999";
  });
}
function encabezadoPapel(h, ref, titulo, rangoTitulo) {
  h.getRange(rangoTitulo.split(":")[0]).values = [[titulo]];
  unir(h, rangoTitulo);
  const t = h.getRange(rangoTitulo);
  t.format.font.bold = true;
  t.format.font.size = 14;
  t.format.horizontalAlignment = "Center";
  t.format.verticalAlignment = "Center";
  h.getRange("A5:A7").values = [["Entidad (o cliente):"], ["Preparado por:"], ["Supervisado por:"]];
  h.getRange("D6:D7").values = [["Revisado por:"], ["Aprobado por:"]];
  h.getRange("G5").values = [["Referencia"]];
  h.getRange("G6").values = [[ref]];
  unir(h, "G6:G7");
  h.getRange("A5:A7").format.font.bold = true;
  h.getRange("D6:D7").format.font.bold = true;
  h.getRange("G5:G6").format.font.bold = true;
}
/* Fondo oscuro detrás del título y del logo (el logo de fábrica tiene letras blancas). */
function fondoEncabezado(h, zona, titulo) {
  h.getRange(zona).format.fill.color = COLOR;
  h.getRange(titulo).format.font.color = "#FFFFFF";
}
function datosEncargo(h, enc) {
  h.getRange("B5:E5").values = [[enc.entidad || "", enc.nit ? "ID. " + enc.nit : "", enc.desde ? "Período de auditoría de: " + fmt(enc.desde) : "", enc.hasta ? "Hasta: " + fmt(enc.hasta) : ""]];
}
function tablaRiesgos(h, { cab, ini, n }) {
  // cab: fila de encabezados; ini: primera fila de datos; n: cuántas filas
  h.getRange("A" + cab).values = [["Descripción del riesgo"]];
  unir(h, "A" + cab + ":B" + cab);
  h.getRange("C" + cab + ":G" + cab).values = [["Tipo de Riesgo", "Nivel de Riesgo", "Control identificado", "Frecuencia del control", "Ref. PT"]];
  const g = h.getRange("A" + cab + ":G" + cab);
  g.format.fill.color = COLOR;
  g.format.font.color = "#FFFFFF";
  g.format.font.bold = true;
  g.format.wrapText = true;
  for (let i = 0; i < n; i++) {
    unir(h, "A" + (ini + i) + ":B" + (ini + i));
    h.getRange("A" + (ini + i)).format.wrapText = true;
  }
  const fin = ini + n - 1;
  h.getRange("A" + ini + ":G" + fin).format.wrapText = true;
  h.getRange("A" + ini + ":G" + fin).format.verticalAlignment = "Top";
  lista(h, "C" + ini + ":C" + fin, TIPOS);
  lista(h, "D" + ini + ":D" + fin, NIVELES_LISTA);
  lista(h, "F" + ini + ":F" + fin, FRECUENCIAS);
  bordes(h, "A" + cab + ":G" + fin);
}
function llenarRiesgos(h, riesgos, { ini, n }) {
  const fin = ini + n - 1;
  h.getRange("A" + ini + ":G" + fin).clear("Contents"); // A:B están combinadas; Excel no deja limpiar solo una parte
  riesgos.slice(0, n).forEach((r, i) => {
    h.getRange("A" + (ini + i)).values = [[r.descripcion]];
    h.getRange("C" + (ini + i) + ":G" + (ini + i)).values = [[r.tipo, r.nivel, r.control, r.frecuencia, r.refPT]];
  });
}

/* ---------------------------------------------------------------- AA-04 */

const AA04 = { req1: 21, riesgos: { cab: 39, ini: 40, n: 12 }, final: "A55:H59" };

function plantillaAA04(h, def) {
  h.getRange("A:A").format.columnWidth = 80;
  h.getRange("B:B").format.columnWidth = 230;
  h.getRange("C:C").format.columnWidth = 240;
  h.getRange("D:D").format.columnWidth = 110;
  h.getRange("E:E").format.columnWidth = 100;
  h.getRange("F:F").format.columnWidth = 120;
  h.getRange("G:G").format.columnWidth = 150;
  h.getRange("H:H").format.columnWidth = 200;
  h.getRange("I:I").format.columnWidth = 20;
  h.getRange("J:J").format.columnWidth = 340;
  encabezadoPapel(h, "AA-04", def.tituloHoja, "A1:G4");
  fondoEncabezado(h, "A1:G4", "A1:G4");
  banda(h, "A9:H9", "OBJETIVO");
  texto(h, "A10:H10", def.objetivo, { alto: 95 });
  texto(h, "A11:H11", "Ver los siguientes modelos:", { negrita: true });
  def.enlaces.forEach((e, i) => {
    const celda = "A" + (12 + i);
    h.getRange(celda).hyperlink = { address: e.url, textToDisplay: e.texto, screenTip: e.texto };
    unir(h, i === 0 ? "A12:B12" : "A" + (12 + i) + ":C" + (12 + i));
  });
  banda(h, "A16:H16", "ALCANCE");
  texto(h, "A17:H17", def.alcance, { alto: 55 });
  banda(h, "A18:H18", "ACUERDO DE LOS TÉRMINOS DEL ENCARGO DE AUDITORÍA");
  h.getRange("A19:H19").values = [["No.", "REQUERIMIENTO", "", "RESPUESTA", "RIESGO", "REF. de P/T", "HECHO POR Y FECHA ", "COMENTARIOS"]];
  unir(h, "B19:C20");
  ["A", "D", "E", "F", "G", "H"].forEach((c) => unir(h, c + "19:" + c + "20"));
  const cab = h.getRange("A19:H20");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  cab.format.horizontalAlignment = "Center";
  cab.format.verticalAlignment = "Center";
  cab.format.wrapText = true;
  def.requerimientos.forEach((r, i) => {
    const f = AA04.req1 + i;
    h.getRange("A" + f).values = [[r.n]];
    h.getRange("B" + f).values = [[r.texto]];
    unir(h, "B" + f + ":C" + f);
    h.getRange("A" + f).format.rowHeight = r.texto.length > 230 ? 78 : r.texto.length > 120 ? 52 : 36;
  });
  const fin = AA04.req1 + def.requerimientos.length - 1;
  const cuerpo = h.getRange("A" + AA04.req1 + ":H" + fin);
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("D" + AA04.req1 + ":E" + fin).format.horizontalAlignment = "Center";
  lista(h, "D" + AA04.req1 + ":D" + fin, "SI,NO,N/A");
  lista(h, "E" + AA04.req1 + ":E" + fin, NIVELES_LISTA);
  bordes(h, "A19:H" + fin);
  texto(h, "A" + (fin + 1) + ":H" + (fin + 1), def.notaFinal, { alto: 48 });
  banda(h, "A37:G37", "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, AA04.riesgos);
  banda(h, "A54:H54", "OBSERVACIONES FINALES");
  unir(h, AA04.final);
  h.getRange(AA04.final).format.wrapText = true;
  h.getRange(AA04.final).format.verticalAlignment = "Top";
  bordes(h, AA04.final);
  // Panel de la derecha (descripción, instrucciones y preguntas frecuentes)
  banda(h, "J1:J2", "DESCRIPCIÓN");
  texto(h, "J3:J10", def.descripcion);
  banda(h, "J11:J12", "INSTRUCCIONES DE USO");
  texto(h, "J13:J15", def.instrucciones[0]);
  texto(h, "J16:J20", def.instrucciones[1]);
  texto(h, "J21:J23", def.instrucciones[2]);
  texto(h, "J24", def.instrucciones[3]);
  h.getRange("J25").values = [["PREGUNTAS"]];
  h.getRange("J25").format.fill.color = "#D9E1F2";
  h.getRange("J25").format.font.bold = true;
  lista(h, "J25", "=$BG$1:$BG$9");
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("J26").formulas = [["=+VLOOKUP(J25,$BG$1:$BH$9,2,FALSE)"]];
  unir(h, "J26:J35");
  h.getRange("J26:J35").format.wrapText = true;
  h.getRange("J26:J35").format.verticalAlignment = "Top";
}

function llenarAA04(h, d) {
  const n = d.filas.length;
  const r = h.getRange("D" + AA04.req1 + ":H" + (AA04.req1 + n - 1));
  r.values = d.filas.map((f) => [f.respuesta, f.riesgo, f.refPT, f.hechoPor ? f.hechoPor + " · " + fmt(f.fecha) : "", f.comentario]);
  llenarRiesgos(h, d.riesgos, AA04.riesgos);
  h.getRange("A55").values = [[d.final]];
}

/* ---------------------------------------------------------------- Papeles de «cumplimiento» (AA-05-1 y AA-05-2) */
/* Misma hoja: secciones numeradas con sus requerimientos (cumplimiento total/parcial/nulo, riesgo, referencia, hecho por, comentarios),
   riesgos identificados, comentarios finales y panel de ayuda. Las filas exactas de cada papel salen de def.diseno. */

function plantillaCumplimiento(h, def) {
  const dz = def.diseno;
  [["A", 70], ["B", 380], ["C", 130], ["D", 100], ["E", 110], ["F", 150], ["G", 200], ["H", 20], ["I", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, def.id, def.tituloHoja, "B2:G3");
  fondoEncabezado(h, "A1:G4", "B2:G3");
  banda(h, "A9:G9", "OBJETIVO");
  texto(h, "A10:G10", def.objetivo, { alto: 96 });
  banda(h, "A11:G11", "ALCANCE");
  texto(h, "A12:G12", def.alcance, { alto: 46 });
  h.getRange("A13:G13").values = [["No.", "REQUERIMIENTO", def.etiquetaRespuesta, "RIESGO", "REF. de P/T", "HECHO POR Y FECHA", "COMENTARIOS"]];
  const cab = h.getRange("A13:G13");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  cab.format.horizontalAlignment = "Center";
  cab.format.verticalAlignment = "Center";
  cab.format.wrapText = true;
  const reqPorN = Object.fromEntries(def.requerimientos.map((r) => [r.n, r]));
  const secciones = def.filasHoja.filter((x) => x.tipo === "seccion");
  const ultima = def.filasHoja[def.filasHoja.length - 1].fila;
  const altoTexto = (t) => (t.length > 230 ? 82 : t.length > 120 ? 58 : 40);
  def.filasHoja.forEach((x) => {
    const f = x.fila;
    if (x.tipo === "seccion") {
      const sig = secciones.find((y) => y.fila > f);
      const fin = sig ? sig.fila - 1 : ultima;
      h.getRange("A" + f).values = [[x.a]];
      if (fin > f) unir(h, "A" + f + ":A" + fin);
      h.getRange("B" + f).values = [[x.texto]];
      unir(h, "B" + f + ":G" + f);
      const g = h.getRange("B" + f + ":G" + f);
      g.format.fill.color = "#D9E1F2";
      g.format.font.bold = true;
    } else if (x.tipo === "texto") {
      h.getRange("B" + f).values = [[x.texto]];
      unir(h, (x.fusion || "B") + f + ":G" + f);
      h.getRange("B" + f).format.rowHeight = x.texto.length > 230 ? 60 : x.texto.length > 100 ? 40 : 28;
      h.getRange("B" + f).format.font.bold = !x.suelto;
    } else {
      const r = reqPorN[x.n];
      h.getRange("B" + f).values = [[r.texto]];
      h.getRange("B" + f).format.rowHeight = altoTexto(r.texto);
      lista(h, "C" + f, def.respuestas.join(","));
      lista(h, "D" + f, NIVELES_LISTA);
    }
  });
  const cuerpo = h.getRange("A14:G" + ultima);
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("A14:A" + ultima).format.horizontalAlignment = "Center";
  h.getRange("C14:E" + ultima).format.horizontalAlignment = "Center";
  bordes(h, "A13:G" + ultima);
  texto(h, "A" + dz.nota + ":G" + dz.nota, def.notaFinal, { alto: 22 });
  banda(h, "A" + dz.band + ":G" + dz.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, dz.riesgos);
  banda(h, "A" + dz.bandFinal + ":G" + dz.bandFinal, def.bandaFinal);
  unir(h, dz.final);
  h.getRange(dz.final).format.wrapText = true;
  h.getRange(dz.final).format.verticalAlignment = "Top";
  bordes(h, dz.final);
  // Panel de la derecha
  banda(h, dz.descBanda || "I1:I2", "DESCRIPCIÓN");
  texto(h, dz.desc, def.descripcion);
  banda(h, "I11", "INSTRUCCIONES DE USO");
  dz.instr.forEach((rg, i) => texto(h, rg, def.instrucciones[i]));
  const celdaP = dz.preg;
  h.getRange(celdaP).values = [["PREGUNTAS"]];
  h.getRange(celdaP).format.fill.color = "#D9E1F2";
  h.getRange(celdaP).format.font.bold = true;
  const nq = def.preguntas.length + 1;
  lista(h, celdaP, "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange(dz.resp.split(":")[0]).formulas = [["=+VLOOKUP(" + celdaP + ",$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, dz.resp);
  h.getRange(dz.resp).format.wrapText = true;
  h.getRange(dz.resp).format.verticalAlignment = "Top";
}

function llenarCumplimiento(h, d, def) {
  const dz = def.diseno;
  def.requerimientos.forEach((r) => {
    const f = d.filas.find((x) => x.n === r.n);
    h.getRange("C" + r.fila + ":G" + r.fila).values = [[f.respuesta, f.riesgo, f.refPT, f.hechoPor ? f.hechoPor + " · " + fmt(f.fecha) : "", f.comentario]];
  });
  llenarRiesgos(h, d.riesgos, dz.riesgos);
  h.getRange(dz.final.split(":")[0]).values = [[d.final]];
}

/* ---------------------------------------------------------------- AA-07 (revisión de la gestión de calidad) */
/* Igual que los papeles de cumplimiento, pero con el encabezado de columnas repetido en cada sección,
   comentarios en G:H y el panel de ayuda en la columna J. */

function plantillaAA07(h, def) {
  const dz = def.diseno;
  [["A", 70], ["B", 380], ["C", 130], ["D", 90], ["E", 120], ["F", 160], ["G", 100], ["H", 90], ["I", 20], ["J", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, def.id, def.tituloHoja, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, dz.bandas.obj, "OBJETIVO");
  dz.bandas.objTxt.forEach((rg, i) => texto(h, rg, def.objetivoFilas[i], { alto: i === 0 ? 86 : 86 }));
  banda(h, dz.bandas.alc, "ALCANCE");
  texto(h, dz.bandas.alcTxt, def.alcance, { alto: 47 });
  const reqPorN = Object.fromEntries(def.requerimientos.map((r) => [r.n, r]));
  const altoTexto = (t) => (t.length > 330 ? 100 : t.length > 230 ? 82 : t.length > 120 ? 58 : 40);
  const primera = def.filasHoja[0].fila;
  const ultima = def.filasHoja[def.filasHoja.length - 1].fila;
  def.filasHoja.forEach((x) => {
    const f = x.fila;
    if (x.tipo === "seccion") {
      h.getRange("A" + f).values = [[x.texto]];
      unir(h, "A" + f + ":H" + f);
      const g = h.getRange("A" + f + ":H" + f);
      g.format.fill.color = "#D9E1F2";
      g.format.font.bold = true;
      g.format.rowHeight = 24;
    } else if (x.tipo === "cab") {
      h.getRange("A" + f + ":G" + f).values = [["No.", "REQUERIMIENTO", def.etiquetaRespuesta, "RIESGO", "REF. de P/T", "HECHO POR Y FECHA", "COMENTARIOS"]];
      unir(h, "G" + f + ":H" + f);
      const g = h.getRange("A" + f + ":H" + f);
      g.format.fill.color = COLOR;
      g.format.font.color = "#FFFFFF";
      g.format.font.bold = true;
      g.format.horizontalAlignment = "Center";
      g.format.wrapText = true;
      g.format.rowHeight = 24;
    } else if (x.tipo === "texto") {
      if (x.a) h.getRange("A" + f).values = [[x.a]];
      h.getRange("B" + f).values = [[x.texto]];
      unir(h, "B" + f + ":H" + f);
      h.getRange("B" + f).format.rowHeight = x.texto.length > 230 ? 60 : x.texto.length > 100 ? 40 : 28;
    } else {
      const r = reqPorN[x.n];
      if (x.a) h.getRange("A" + f).values = [[x.a]];
      h.getRange("B" + f).values = [[r.texto]];
      h.getRange("B" + f).format.rowHeight = altoTexto(r.texto);
      unir(h, "G" + f + ":H" + f);
      lista(h, "C" + f, def.respuestas.join(","));
      lista(h, "D" + f, NIVELES_LISTA);
    }
  });
  (dz.mergeA || []).forEach((rg) => unir(h, rg));
  const cuerpo = h.getRange("A" + primera + ":H" + ultima);
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("A" + primera + ":A" + ultima).format.horizontalAlignment = "Center";
  h.getRange("C" + primera + ":E" + ultima).format.horizontalAlignment = "Center";
  bordes(h, "A" + primera + ":H" + ultima);
  texto(h, "A" + dz.nota + ":H" + dz.nota, def.notaFinal, { alto: 22 });
  banda(h, "A" + dz.band + ":G" + dz.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, dz.riesgos);
  banda(h, "A" + dz.bandFinal + ":H" + dz.bandFinal, def.bandaFinal);
  unir(h, dz.final);
  h.getRange(dz.final).format.wrapText = true;
  h.getRange(dz.final).format.verticalAlignment = "Top";
  bordes(h, dz.final);
  // Panel de la derecha (columna J)
  banda(h, dz.descBanda, "DESCRIPCIÓN");
  texto(h, dz.desc, def.descripcion);
  banda(h, dz.instrBanda, "INSTRUCCIONES DE USO");
  dz.instr.forEach((rg, i) => texto(h, rg, def.instrucciones[i]));
  const celdaP = dz.preg;
  h.getRange(celdaP).values = [["PREGUNTAS"]];
  h.getRange(celdaP).format.fill.color = "#D9E1F2";
  h.getRange(celdaP).format.font.bold = true;
  const nq = def.preguntas.length + 1;
  lista(h, celdaP, "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange(dz.resp.split(":")[0]).formulas = [["=+VLOOKUP(" + celdaP + ",$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, dz.resp);
  h.getRange(dz.resp).format.wrapText = true;
  h.getRange(dz.resp).format.verticalAlignment = "Top";
}

/* ---------------------------------------------------------------- AA-08 (estructura del equipo y plan de capacitación) */
/* Roles y responsabilidades, revisión de papeles de trabajo y, por cada cargo, el plan de capacitación (32 temas) con un cuadro resumen al final.
   El cuadro de roles sale del propio papel (def.cargos); el plan, de los datos del formulario. */

const AA08 = { roles: 19, resumen: 206, ref: "C14" };
const filasPlan = (def) => {
  // Cada bloque de cargo mide 39 filas: título, 3 de encabezado, título del primer grupo, 16 temas, título del segundo grupo y 16 temas.
  return def.plan.hojaBases.map((b) => {
    let f = b + 5;
    const filas = [];
    def.plan.grupos.forEach((g) => {
      g.temas.forEach(() => filas.push(f++));
      f++; // título del grupo siguiente
    });
    return { base: b, tituloGrupos: def.plan.grupos.map((_, gi) => b + 4 + gi * 17), filas };
  });
};

function plantillaAA08(h, def) {
  const x = def.textos;
  [["A", 165], ["B", 215], ["C", 170], ["D", 140], ["E", 125], ["F", 70], ["G", 100], ["H", 110], ["I", 70], ["J", 130], ["K", 130], ["L", 130], ["M", 140], ["N", 20], ["O", 385], ["P", 115], ["Q", 95]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, def.id, def.tituloHoja, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, "A9:H9", "OBJETIVO");
  texto(h, "A10:H10", x.objetivo, { alto: 70 });
  banda(h, "A11:H11", x.tituloEstructura);
  texto(h, "A12:H12", x.estructura, { alto: 36 });
  h.getRange("A14:B14").values = [["Organigrama:", "Ref. PT"]];
  h.getRange("A14:B14").format.font.bold = true;
  h.getRange("A16").values = [[x.rolesTitulo]];
  h.getRange("A16").format.font.bold = true;
  // Roles y responsabilidades
  h.getRange("A18").values = [["Rol"]];
  h.getRange("B18").values = [["Responsabilidades principales"]];
  h.getRange("D18").values = [["Supervisión y revisión del trabajo"]];
  h.getRange("F18").values = [["Toma de decisiones clave"]];
  ["B18:C18", "D18:E18", "F18:G18"].forEach((r) => unir(h, r));
  const cab = h.getRange("A18:G18");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  cab.format.horizontalAlignment = "Center";
  def.cargos.forEach((c, i) => {
    const f = AA08.roles + 3 * i;
    h.getRange("A" + f).values = [[c.cargo]];
    unir(h, "A" + f + ":A" + (f + 2));
    [["B", "C", c.resp], ["D", "E", c.sup], ["F", "G", c.dec]].forEach(([a, b, lista_]) => {
      for (let k = 0; k < 3; k++) {
        unir(h, a + (f + k) + ":" + b + (f + k));
        if (lista_[k]) h.getRange(a + (f + k)).values = [["- " + lista_[k]]];
      }
    });
  });
  const roles = h.getRange("A18:G30");
  roles.format.wrapText = true;
  roles.format.verticalAlignment = "Center";
  h.getRange("A19:A30").format.font.bold = true;
  h.getRange("A19:A30").format.rowHeight = 34;
  bordes(h, "A18:G30");
  // Revisión de papeles de trabajo
  banda(h, "A32:H32", x.revisionTitulo);
  texto(h, "A33:H33", x.revisionIntro, { alto: 30 });
  texto(h, "A35", x.clavesTitulo, { negrita: true });
  x.claves.forEach((c, i) => texto(h, "A" + (36 + i) + ":H" + (36 + i), c));
  texto(h, "A41", x.tiposTitulo, { negrita: true });
  x.tipos.forEach((c, i) => texto(h, "A" + (43 + i) + ":H" + (43 + i), c, { alto: 30 }));
  banda(h, "A46:H46", x.planTitulo);
  // Un plan por cargo
  const P = def.plan;
  filasPlan(def).forEach((bl, ci) => {
    const b = bl.base;
    h.getRange("A" + b).formulas = [['=CONCATENATE("PLAN DE CAPACITACIÓN PARA EL ",UPPER($A$' + (AA08.roles + 3 * ci) + "))"]];
    unir(h, "A" + b + ":L" + b);
    h.getRange("M" + b).values = [["Riesgo de incumplimiento"]];
    unir(h, "M" + b + ":M" + (b + 3));
    h.getRange("A" + (b + 1)).values = [["No."]];
    h.getRange("B" + (b + 1)).values = [["CAPACITACIÓN"]];
    h.getRange("D" + (b + 1)).values = [["CARGO DENTRO DEL EQUIPO DE AUDITORÍA"]];
    h.getRange("E" + (b + 1)).values = [["PROGRAMADA"]];
    h.getRange("G" + (b + 1)).values = [["ESTADO"]];
    h.getRange("H" + (b + 1)).values = [["EJECUTADA"]];
    h.getRange("J" + (b + 1)).values = [["CERTIFICADO"]];
    h.getRange("D" + (b + 2)).formulas = [["=+A" + (AA08.roles + 3 * ci)]];
    h.getRange("E" + (b + 2) + ":F" + (b + 2)).values = [["Mes", "Año"]];
    h.getRange("H" + (b + 2) + ":I" + (b + 2)).values = [["Mes", "Año"]];
    h.getRange("J" + (b + 2) + ":L" + (b + 2)).values = [["INSTITUCIÓN EDUCATIVA", "FECHA DE CULMINACIÓN", "CERTIFICADO ORIGINAL ENTREGADO"]];
    ["A", "B:C", "G", "D", "J", "K", "L"].forEach((c) => {
      const [c1, c2 = c1] = c.split(":");
      const ini = c1 === "D" || c1 === "J" || c1 === "K" || c1 === "L" ? b + 2 : b + 1;
      unir(h, c1 + ini + ":" + c2 + (b + 3));
    });
    ["E" + (b + 1) + ":F" + (b + 1), "H" + (b + 1) + ":I" + (b + 1), "J" + (b + 1) + ":L" + (b + 1)].forEach((r) => r.includes(":") && unir(h, r));
    ["E" + (b + 2), "F" + (b + 2), "H" + (b + 2), "I" + (b + 2)].forEach((r) => unir(h, r + ":" + r.slice(0, 1) + (b + 3)));
    const g = h.getRange("A" + b + ":M" + (b + 3));
    g.format.fill.color = COLOR;
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
    g.format.horizontalAlignment = "Center";
    g.format.verticalAlignment = "Center";
    g.format.wrapText = true;
    P.grupos.forEach((gr, gi) => {
      const ft = bl.tituloGrupos[gi];
      h.getRange("A" + ft).values = [[gr.nombre.trim()]];
      unir(h, "A" + ft + ":M" + ft);
      const gg = h.getRange("A" + ft + ":M" + ft);
      gg.format.fill.color = "#D9E1F2";
      gg.format.font.bold = true;
    });
    bl.filas.forEach((f, t) => {
      h.getRange("A" + f).values = [[t + 1]];
      h.getRange("B" + f).values = [[temasDelPlan(def)[t].nombre]];
      unir(h, "B" + f + ":C" + f);
    });
    const ini = bl.filas[0];
    const fin = bl.filas[bl.filas.length - 1];
    const cuerpo = h.getRange("A" + ini + ":M" + fin);
    cuerpo.format.wrapText = true;
    cuerpo.format.verticalAlignment = "Center";
    h.getRange("D" + ini + ":M" + fin).format.horizontalAlignment = "Center";
    h.getRange("A" + ini + ":A" + fin).format.horizontalAlignment = "Center";
    bl.filas.forEach((f) => {
      lista(h, "E" + f, P.meses.join(","));
      lista(h, "H" + f, P.meses.join(","));
      lista(h, "G" + f, P.estados.join(","));
      lista(h, "L" + f, "SI,NO");
      lista(h, "M" + f, P.niveles.join(","));
    });
    bordes(h, "A" + b + ":M" + fin);
  });
  // Cuadro resumen (la tabla dinámica del original, ya calculada)
  const r0 = AA08.resumen;
  h.getRange("A" + r0 + ":B" + r0).values = [["Cuenta de Estado", "Riesgo de incumplimiento"]];
  h.getRange("A" + r0 + ":B" + r0).format.font.bold = true;
  h.getRange("A" + (r0 + 2)).values = [["Categoría / estado"]];
  def.plan.cargos.forEach((c, i) => (h.getRange("BCDE"[i] + (r0 + 2)).values = [[c]]));
  const rc = h.getRange("A" + (r0 + 2) + ":E" + (r0 + 2));
  rc.format.fill.color = COLOR;
  rc.format.font.color = "#FFFFFF";
  rc.format.font.bold = true;
  rc.format.wrapText = true;
  rc.format.horizontalAlignment = "Center";
  // Panel de la derecha
  banda(h, "O2", "DESCRIPCIÓN");
  texto(h, "O3:O10", def.descripcion);
  banda(h, "O11", "INSTRUCCIONES DE USO");
  ["O12:O14", "O15:O19", "O20", "O21:O32", "O33:O41"].forEach((rg, i) => texto(h, rg, def.instrucciones[i]));
  h.getRange("O42").values = [["PREGUNTAS"]];
  unir(h, "O42:O43");
  h.getRange("O42").format.fill.color = "#D9E1F2";
  h.getRange("O42").format.font.bold = true;
  const nq = def.preguntas.length + 1;
  lista(h, "O42", "=$P$1:$P$" + nq);
  h.getRange("P1:Q1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("P" + (2 + i) + ":Q" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("O44").formulas = [["=+VLOOKUP(O42,$P$1:$Q$" + nq + ",2,FALSE)"]];
  unir(h, "O44:O47");
  h.getRange("O44:O47").format.wrapText = true;
  h.getRange("O44:O47").format.verticalAlignment = "Top";
}

function llenarAA08(h, d, def) {
  h.getRange(AA08.ref).values = [[d.refOrganigrama || ""]];
  filasPlan(def).forEach((bl, ci) => {
    bl.filas.forEach((f, t) => {
      const x = d.plan[ci][t];
      h.getRange("D" + f + ":M" + f).values = [[x.aplica ? "X" : "", x.mes, x.anio === "" ? "" : Number(x.anio), x.estado, x.ejMes, x.ejAnio === "" ? "" : Number(x.ejAnio), x.institucion, fmt(x.fechaFin), x.certificado, x.riesgo]];
    });
  });
  // Cuadro resumen: todas las capacitaciones, sin filtro de riesgo
  const r = resumenPlan(def, d);
  const r0 = AA08.resumen;
  h.getRange("B" + (r0 + 1)).values = [["(Todos)"]];
  const filas = [];
  r.categorias.forEach((c) => {
    filas.push([c.nombre.trim(), ...c.total]);
    c.estados.forEach((e) => filas.push([e.estado, ...e.valores]));
  });
  filas.push(["Total general", ...r.totales]);
  const ini = r0 + 3;
  h.getRange("A" + ini + ":E" + (ini + filas.length - 1)).values = filas;
  bordes(h, "A" + (r0 + 2) + ":E" + (ini + filas.length - 1));
  h.getRange("A" + (ini + filas.length - 1) + ":E" + (ini + filas.length - 1)).format.font.bold = true;
  r.categorias.forEach((_, i) => (h.getRange("A" + (ini + i * 4) + ":E" + (ini + i * 4)).format.font.bold = true));
}

/* ---------------------------------------------------------------- AA-06 (consulta en bases de datos) */

const AA06 = { riesgos: { cab: 49, ini: 50, n: 12 }, band: 47, finalBand: 63, final: "A64:H68", nota: 36, clasif: { texto: 38, valor: "A39:B39" }, decl: 42, span: { 3: 3, 4: 2 } };

function plantillaAA06(h, def) {
  [["A", 70], ["B", 380], ["C", 130], ["D", 100], ["E", 110], ["F", 150], ["G", 200], ["H", 20], ["I", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, "AA-06", def.tituloHoja, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, "A9:G9", "OBJETIVO");
  texto(h, "A10:G10", def.objetivo, { alto: 50 });
  banda(h, "A11:G11", "ALCANCE");
  texto(h, "A12:G13", def.alcance);
  h.getRange("A12").format.rowHeight = 30;
  const cabecera = (fila) => {
    h.getRange("A" + fila + ":G" + fila).values = [["No.", "REQUERIMIENTO", "RESPUESTA", "RIESGO", "REF. de P/T", "HECHO POR Y FECHA", "COMENTARIOS"]];
    ["A", "B", "C", "D", "E", "F", "G"].forEach((c) => unir(h, c + fila + ":" + c + (fila + 1)));
    const g = h.getRange("A" + fila + ":G" + (fila + 1));
    g.format.fill.color = COLOR;
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
    g.format.horizontalAlignment = "Center";
    g.format.verticalAlignment = "Center";
    g.format.wrapText = true;
  };
  const sub = (fila, titulo) => {
    h.getRange("A" + fila).values = [[titulo]];
    unir(h, "A" + fila + ":G" + fila);
    const g = h.getRange("A" + fila + ":G" + fila);
    g.format.fill.color = "#D9E1F2";
    g.format.font.bold = true;
  };
  cabecera(14);
  sub(16, "PRELIMINARES");
  cabecera(18);
  const ctx = def.requerimientos[1].contexto.split("\n");
  ctx.forEach((linea, i) => {
    const f = 20 + i;
    h.getRange("A" + f).values = [[linea]];
    unir(h, "A" + f + ":G" + f);
    h.getRange("A" + f).format.wrapText = true;
    h.getRange("A" + f).format.rowHeight = linea.length > 100 ? 40 : 24;
  });
  h.getRange("A20").format.font.bold = true;
  sub(25, "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS");
  def.requerimientos.forEach((r) => {
    const f = r.fila;
    const filas = AA06.span[r.n] || 1;
    h.getRange("A" + f + ":B" + f).values = [[String(r.n), r.texto]];
    if (filas > 1) ["A", "B", "C", "D", "E", "F", "G"].forEach((c) => unir(h, c + f + ":" + c + (f + filas - 1)));
    lista(h, "C" + f, "SI,NO,N/A");
    lista(h, "D" + f, NIVELES_LISTA);
    const alto = r.texto.length > 500 ? 135 : r.texto.length > 300 ? 100 : r.texto.length > 200 ? 76 : r.texto.length > 120 ? 58 : 40;
    for (let k = 0; k < filas; k++) h.getRange("A" + (f + k)).format.rowHeight = Math.ceil(alto / filas);
  });
  const cuerpo = h.getRange("A17:G35");
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("A17:A35").format.horizontalAlignment = "Center";
  h.getRange("C17:E35").format.horizontalAlignment = "Center";
  bordes(h, "A14:G35");
  h.getRange("A" + AA06.nota).values = [["Nota:"]];
  h.getRange("A" + AA06.nota).format.font.bold = true;
  h.getRange("B" + AA06.nota).values = [[def.notaFinal]];
  unir(h, "B" + AA06.nota + ":G" + AA06.nota);
  h.getRange("B" + AA06.nota).format.wrapText = true;
  h.getRange("A" + AA06.nota).format.rowHeight = 40;
  texto(h, "A" + AA06.clasif.texto + ":G" + AA06.clasif.texto, def.clasificacion.pregunta, { negrita: true, alto: 30 });
  unir(h, AA06.clasif.valor);
  lista(h, AA06.clasif.valor.split(":")[0], def.clasificacion.opciones.join(","));
  h.getRange(AA06.clasif.valor).format.font.bold = true;
  bordes(h, AA06.clasif.valor);
  def.declaraciones.forEach((d, i) => {
    const f = AA06.decl + i;
    h.getRange("A" + f).values = [["☐ " + (i + 1) + ". " + d]];
    unir(h, "A" + f + ":G" + f);
    h.getRange("A" + f).format.wrapText = true;
    h.getRange("A" + f).format.rowHeight = 32;
  });
  banda(h, "A" + AA06.band + ":G" + AA06.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, AA06.riesgos);
  banda(h, "A" + AA06.finalBand + ":H" + AA06.finalBand, def.bandaFinal);
  unir(h, AA06.final);
  h.getRange(AA06.final).format.wrapText = true;
  h.getRange(AA06.final).format.verticalAlignment = "Top";
  bordes(h, AA06.final);
  // Panel de la derecha
  banda(h, "I2", "DESCRIPCIÓN");
  texto(h, "I3:I10", def.descripcion);
  banda(h, "I11", "INSTRUCCIONES DE USO");
  texto(h, "I12:I14", def.instrucciones[0]);
  texto(h, "I15:I22", def.instrucciones[1]);
  texto(h, "I23:I26", def.instrucciones[2]);
  texto(h, "I27", def.instrucciones[3]);
  h.getRange("I28").values = [["PREGUNTAS"]];
  h.getRange("I28").format.fill.color = "#D9E1F2";
  h.getRange("I28").format.font.bold = true;
  const nq = def.preguntas.length + 1;
  lista(h, "I28", "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("I29").formulas = [["=+VLOOKUP(I28,$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, "I29:I31");
  h.getRange("I29:I31").format.wrapText = true;
  h.getRange("I29:I31").format.verticalAlignment = "Top";
}

function llenarAA06(h, d, def) {
  def.requerimientos.forEach((r) => {
    const f = d.filas.find((x) => x.n === r.n);
    h.getRange("C" + r.fila + ":G" + r.fila).values = [[f.respuesta, f.riesgo, f.refPT, f.hechoPor ? f.hechoPor + " · " + fmt(f.fecha) : "", f.comentario]];
  });
  h.getRange(AA06.clasif.valor.split(":")[0]).values = [[d.clasificacion]];
  def.declaraciones.forEach((t, i) => (h.getRange("A" + (AA06.decl + i)).values = [[(d.decl[i] ? "☑ " : "☐ ") + (i + 1) + ". " + t]]));
  llenarRiesgos(h, d.riesgos, AA06.riesgos);
  h.getRange("A64").values = [[d.final]];
}

/* ---------------------------------------------------------------- AA-09 */

const AA09 = { doc1: 13, nDocs: 5, riesgos: { cab: 21, ini: 22, n: 12 } };

function plantillaAA09(h, def) {
  [["A", 120], ["B", 205], ["C", 150], ["D", 225], ["E", 115], ["F", 120], ["G", 235]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, "AA-09", def.tituloHoja, "B2:G3");
  fondoEncabezado(h, "A1:G4", "B2:G3");
  texto(h, "A10:G10", def.descripcion, { alto: 36 });
  h.getRange("A12:G12").values = [["Referencia", "Nombre del documento", "", "", "Documento Anexo", "", "Fecha"]];
  unir(h, "B12:D12");
  unir(h, "E12:F12");
  const cab = h.getRange("A12:G12");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  for (let i = 0; i < AA09.nDocs; i++) {
    const f = AA09.doc1 + i;
    unir(h, "B" + f + ":D" + f);
    unir(h, "E" + f + ":F" + f);
  }
  const fin = AA09.doc1 + AA09.nDocs - 1;
  h.getRange("A" + AA09.doc1 + ":G" + fin).format.wrapText = true;
  h.getRange("G" + AA09.doc1 + ":G" + fin).numberFormat = Array.from({ length: AA09.nDocs }, () => ["dd/mm/yyyy"]);
  bordes(h, "A12:G" + fin);
  banda(h, "A19:G19", "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, AA09.riesgos);
}

function llenarAA09(h, d) {
  const fin = AA09.doc1 + AA09.nDocs - 1;
  h.getRange("A" + AA09.doc1 + ":G" + fin).clear("Contents"); // B:D y E:F están combinadas
  d.docs.slice(0, AA09.nDocs).forEach((x, i) => {
    const f = AA09.doc1 + i;
    h.getRange("A" + f).values = [[x.referencia]];
    h.getRange("B" + f).values = [[x.nombre]];
    h.getRange("E" + f).values = [[x.anexo]];
    h.getRange("G" + f).values = [[x.fecha ? fmt(x.fecha) : ""]];
  });
  if (d.sinOtros && !d.docs.length) h.getRange("B" + AA09.doc1).values = [["No hay otros requerimientos para este encargo."]];
  llenarRiesgos(h, d.riesgos, AA09.riesgos);
}

/* ---------------------------------------------------------------- «Otros requerimientos» de Planificación (BA-13)
   Las mismas filas que AA-09 (documentos 13–17, riesgos 22–33) con las columnas, colores y altos de su hoja original. */

function plantillaOtros(h, def) {
  const dz = def.diseno;
  const fin = AA09.doc1 + AA09.nDocs - 1;
  const ultima = AA09.riesgos.ini + AA09.riesgos.n - 1;
  h.getRange("A1:G" + ultima).format.font.name = "Arial"; // la letra de las hojas originales
  dz.columnas.forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  Object.entries(dz.altos).forEach(([f, alto]) => (h.getRange("A" + f).format.rowHeight = alto));
  encabezadoPapel(h, def.referencia || def.id, def.tituloHoja, "A1:G4");
  fondoEncabezado(h, "A1:G4", "A1:G4");
  h.getRange("G5:G7").format.horizontalAlignment = "Center";
  h.getRange("G6").format.font.color = "#FF0000";
  h.getRange("G6").format.font.size = 14;
  h.getRange("A9:G" + ultima).format.verticalAlignment = "Center";
  for (let f = AA09.doc1; f <= fin; f++) {
    unir(h, "B" + f + ":D" + f);
    unir(h, "E" + f + ":F" + f);
    h.getRange("A" + f).numberFormat = [["@"]]; // referencias como «1.2» quedan como se escriben
  }
  const docs = h.getRange("A" + AA09.doc1 + ":G" + fin);
  docs.format.wrapText = true;
  docs.format.horizontalAlignment = "Center";
  h.getRange("G" + AA09.doc1 + ":G" + fin).numberFormat = Array.from({ length: AA09.nDocs }, () => ["dd/mm/yyyy"]);
  bordes(h, "A12:G" + fin);
  tablaRiesgos(h, AA09.riesgos);
  celdasFijas(h, dz.celdas); // después de la tabla: los encabezados quedan con el texto y el color del original
}

function llenarOtros(h, d, def) {
  llenarAA09(h, d);
  // el renglón crece si el texto no cabe en el alto del original (Excel no lo ajusta solo en celdas combinadas)
  const ancho = Object.fromEntries(def.diseno.columnas);
  const lineas = (t, w) => String(t || "").split("\n").reduce((s, p) => s + Math.max(1, Math.ceil(p.length / Math.max(8, Math.floor((w - 8) / 5.8)))), 0);
  const crecer = (f, textos) => (h.getRange("A" + f).format.rowHeight = Math.min(400, Math.max(def.diseno.altos[f] || 22, Math.max(...textos.map(([t, w]) => lineas(t, w))) * 14.5 + 6)));
  for (let i = 0; i < AA09.nDocs; i++) {
    const x = d.docs[i] || {};
    crecer(AA09.doc1 + i, [[x.referencia, ancho.A], [x.nombre, ancho.B + ancho.C + ancho.D], [x.anexo, ancho.E + ancho.F]]);
  }
  for (let i = 0; i < AA09.riesgos.n; i++) {
    const r = d.riesgos[i] || {};
    crecer(AA09.riesgos.ini + i, [[r.descripcion, ancho.A + ancho.B], [r.control, ancho.E], [r.refPT, ancho.G]]);
  }
}

const HOJAS = { "AA-04": { plantilla: plantillaAA04, llenar: llenarAA04 }, "AA-05-1": { plantilla: plantillaCumplimiento, llenar: llenarCumplimiento }, "AA-05-2": { plantilla: plantillaCumplimiento, llenar: llenarCumplimiento }, "AA-06": { plantilla: plantillaAA06, llenar: llenarAA06 }, "AA-07": { plantilla: plantillaAA07, llenar: llenarCumplimiento }, "AA-08": { plantilla: plantillaAA08, llenar: llenarAA08 }, "AA-09": { plantilla: plantillaAA09, llenar: llenarAA09 } };

/* ---------------------------------------------------------------- Papeles de Planificación */
/* La hoja sale de la definición del papel (def.diseno: anchos y altos medidos en el original; def.filasHoja: secciones,
   encabezados, subtítulos y procedimientos en su misma fila). Las respuestas van en C:G, como las lee hoja-lectura.js. */

function plantillaPlanificacion(h, def) {
  const dz = def.diseno;
  const centrado = (rango) => (h.getRange(rango).format.horizontalAlignment = "Center");
  const titulo = (rango, t) => {
    banda(h, rango, t);
    centrado(rango);
  };
  h.getRange("A1:I" + dz.nota).format.font.name = "Arial"; // la letra de las hojas originales
  dz.columnas.forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  Object.entries(dz.altos).forEach(([f, alto]) => (h.getRange("A" + f).format.rowHeight = alto));
  encabezadoPapel(h, def.id, def.tituloHoja, "A1:G4");
  fondoEncabezado(h, "A1:G4", "A1:G4");
  centrado("G5:G7");
  h.getRange("G6").format.font.color = "#FF0000";
  h.getRange("G6").format.font.size = 14;
  titulo("A9:G9", "OBJETIVO");
  texto(h, "A10:G10", def.objetivo);
  h.getRange("A10:G10").format.font.bold = false; // Excel le hereda la negrita de la banda de arriba
  titulo("A11:G11", "ALCANCE");
  texto(h, "A12:G12", def.alcance);
  titulo("A13:G13", "CONTENIDO");
  def.contenido.forEach((t, i) => texto(h, "A" + (14 + i) + ":B" + (14 + i), t));
  const reqPorN = Object.fromEntries(def.requerimientos.map((r) => [r.n, r]));
  const escala = (def.respuestas || ["SI", "NO", "N/A"]).join(",");
  const primera = def.filasHoja[0].fila;
  const ultima = def.filasHoja[def.filasHoja.length - 1].fila;
  const cuerpo = h.getRange("A" + primera + ":G" + ultima);
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  centrado("A" + primera + ":A" + ultima);
  centrado("C" + primera + ":E" + ultima);
  def.filasHoja.forEach((x) => {
    const f = x.fila;
    if (x.tipo === "seccion") titulo("A" + f + ":G" + f, x.texto);
    else if (x.tipo === "cab") {
      h.getRange("A" + f + ":G" + f).values = [["No.", "PROCEDIMIENTOS", def.etiquetaRespuesta || "RESPUESTA", "RIESGO", "REF. de P/T", "HECHO POR Y FECHA", "COMENTARIOS"]];
      const g = h.getRange("A" + f + ":G" + f);
      g.format.fill.color = COLOR;
      g.format.font.color = "#FFFFFF";
      g.format.font.bold = true;
      g.format.horizontalAlignment = "Center";
    } else if (x.tipo === "sub") {
      h.getRange("A" + f).values = [[x.texto]];
      unir(h, "A" + f + ":G" + f);
      const g = h.getRange("A" + f + ":G" + f);
      g.format.fill.color = "#F2F2F2";
      g.format.font.bold = true;
      g.format.horizontalAlignment = "Center";
    } else {
      h.getRange("A" + f + ":B" + f).values = [[x.n, reqPorN[x.n].texto]];
      lista(h, "C" + f, escala);
      lista(h, "D" + f, NIVELES_LISTA);
    }
  });
  def.filasHoja.filter((x) => x.tipo !== "req").forEach((x) => (h.getRange("A" + x.fila + ":G" + x.fila).format.font.size = 12));
  bordes(h, "A" + primera + ":G" + ultima);
  titulo("A" + dz.band + ":G" + dz.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, dz.riesgos);
  const cab = h.getRange("A" + dz.riesgos.cab + ":G" + dz.riesgos.cab);
  cab.format.fill.color = "#E7E9EF";
  cab.format.font.color = COLOR;
  cab.format.horizontalAlignment = "Center";
  titulo("A" + dz.bandFinal + ":G" + dz.bandFinal, def.bandaFinal);
  unir(h, dz.final);
  h.getRange(dz.final).format.wrapText = true;
  h.getRange(dz.final).format.verticalAlignment = "Top";
  bordes(h, dz.final);
  texto(h, "A" + dz.nota + ":G" + dz.nota, def.notaFinal, { alto: 30 });
  // Panel de la derecha
  titulo("I1:I2", "DESCRIPCIÓN");
  texto(h, "I3:I10", def.descripcion);
  titulo("I11", "INSTRUCCIONES DE USO");
  ["I12:I13", "I14:I20", "I21:I22", "I23:I24"].forEach((rg, i) => texto(h, rg, def.instrucciones[i]));
  h.getRange("I25").values = [["PREGUNTAS"]];
  h.getRange("I25").format.fill.color = "#D9E1F2";
  h.getRange("I25").format.font.bold = true;
  h.getRange("I25").format.wrapText = true;
  h.getRange("I25").format.verticalAlignment = "Center";
  const nq = def.preguntas.length + 1;
  lista(h, "I25", "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("I26").formulas = [["=+VLOOKUP(I25,$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, "I26:I27");
  h.getRange("I26:I27").format.wrapText = true;
  h.getRange("I26:I27").format.verticalAlignment = "Top";
}

/* ---------------------------------------------------------------- formularios con tablas (BA-02-1) */

const cadaCampo = (def, hacer) => def.tablas.forEach((t) => t.filas.forEach((fila, i) => t.campos.forEach((c) => hacer(t, c, fila, i))));
/* Primera casilla de un campo y el área que ocupa (algunas van combinadas a lo ancho o a lo alto). */
const casillaDe = (t, c, fila) => {
  const [ini, fin] = filasDe(t, c, fila);
  const hasta = c.hasta || c.col;
  return { celda: c.col + ini, rango: c.col + ini + (hasta !== c.col || fin !== ini ? ":" + hasta + fin : "") };
};
/* SI/NO que la hoja original marca en dos columnas: la «X» va en una o en la otra. */
const casillaNo = (t, c, fila) => c.noCol + filasDe(t, c, fila)[0];
const PANEL_DERECHO = { descripcion: ["I1:I2", "I3:I10"], instrucciones: ["I11", ["I12:I22", "I23:I30"]], preguntas: "I31:I32", respuesta: "I33:I39" };

/* Las listas de calificación (1 a 5) quedan como número en la hoja, no como texto. */
const esNota = (c) => c.tipo === "opciones" && c.opciones.every((o) => /^\d+$/.test(o));

/* Bandas, textos y encabezados fijos, con los colores del original. */
function celdasFijas(h, celdas) {
  celdas.forEach(([rango, valor, e]) => {
    // «1.», «2.»… son rótulos: sin formato de texto, Excel los convierte en 1, 2
    if (/^\d+\.$/.test(valor || "")) h.getRange(rango.split(":")[0]).numberFormat = [["@"]];
    if (valor !== null) h.getRange(rango.split(":")[0]).values = [[valor]];
    if (rango.includes(":")) unir(h, rango);
    const g = h.getRange(rango);
    if (e.i) g.format.font.italic = true;
    if (e.f) g.format.fill.color = e.f;
    if (e.c) g.format.font.color = e.c;
    g.format.font.bold = !!e.b;
    if (e.s) g.format.font.size = e.s;
    if (e.h) g.format.horizontalAlignment = e.h;
    if (e.w) g.format.wrapText = true;
    if (e.r) g.format.textOrientation = e.r; // aseveraciones en vertical (BB-1)
  });
}

/* Panel de la derecha: descripción, instrucciones y preguntas de ayuda. */
function panelAyuda(h, def) {
  const dz = def.diseno;
  const color = dz.colorPanel || "#156082";
  const panel = (rango, valor, extra = {}) => {
    texto(h, rango, valor);
    const g = h.getRange(rango);
    g.format.fill.color = color;
    g.format.font.color = "#FFFFFF";
    Object.entries(extra).forEach(([k, v]) => (k === "negrita" ? (g.format.font.bold = v) : k === "tam" ? (g.format.font.size = v) : (g.format[k] = v)));
  };
  const zona = dz.panel || PANEL_DERECHO;
  const [rotuloInstr, textos] = zona.instrucciones;
  panel(zona.descripcion[0], "DESCRIPCIÓN", { negrita: true, tam: 14, horizontalAlignment: "Center", verticalAlignment: "Center" });
  panel(zona.descripcion[1], def.descripcion);
  panel(rotuloInstr, "INSTRUCCIONES DE USO", { negrita: true, tam: 14 });
  textos.forEach((r, i) => panel(r, def.instrucciones[i]));
  if (!def.preguntas.length) return; // BA-02-5 no trae lista de preguntas
  const celdaPregunta = zona.preguntas.split(":")[0];
  panel(zona.preguntas, "PREGUNTAS", { negrita: true, horizontalAlignment: "Center", verticalAlignment: "Center" });
  const nq = def.preguntas.length + 1;
  lista(h, celdaPregunta, "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  def.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange(zona.respuesta.split(":")[0]).formulas = [["=+VLOOKUP(" + celdaPregunta + ",$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, zona.respuesta);
  const r = h.getRange(zona.respuesta);
  r.format.wrapText = true;
  r.format.verticalAlignment = "Center";
  r.format.horizontalAlignment = "Center";
  r.format.fill.color = color;
  r.format.font.color = "#FFFFFF";
}

function plantillaFormulario(h, def) {
  const dz = def.diseno;
  const ultima = dz.ultima || +dz.final.split(":")[1].replace(/\D/g, ""); // BA-08-13 no tiene una sola conclusión
  const ancha = dz.columnas[dz.columnas.length - 1][0];
  h.getRange("A1:" + ancha + ultima).format.font.name = "Arial"; // la letra de las hojas originales
  dz.columnas.forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  Object.entries(dz.altos).forEach(([f, alto]) => (h.getRange("A" + f).format.rowHeight = alto));
  encabezadoPapel(h, def.id, def.tituloHoja, "A1:G4");
  fondoEncabezado(h, "A1:G4", "A1:G4");
  h.getRange("G5:G7").format.horizontalAlignment = "Center";
  h.getRange("G6").format.font.color = "#FF0000";
  h.getRange("G6").format.font.size = 14;
  const cuerpo = h.getRange("A9:" + (dz.cuerpo || (def.compuestos ? "N" : ancha > "I" ? "H" : ancha)) + ultima); // el diagrama ocupa hasta la N
  cuerpo.format.verticalAlignment = "Center";
  celdasFijas(h, dz.celdas);
  (dz.uniones || []).forEach((r) => unir(h, r));
  // cuadros que se llenan con lo de otros papeles (BA-02-5)
  (def.compuestos || []).forEach((x) => {
    unir(h, x.a + ":" + x.hasta);
    const g = h.getRange(x.a + ":" + x.hasta);
    h.getRange(x.a).numberFormat = [["@"]];
    g.format.font.name = "Arial";
    g.format.font.size = 11;
    g.format.wrapText = true;
    g.format.verticalAlignment = "Center";
    g.format.horizontalAlignment = "Center";
  });
  // casillas donde se escribe
  cadaCampo(def, (t, c, fila, i) => {
    const { celda, rango } = casillaDe(t, c, fila);
    if (rango.includes(":")) unir(h, rango);
    // el formato del número va DESPUÉS de combinar (al combinar, Excel lo pierde); en los textos, «@» deja teléfonos y años como se escriben
    if (CIFRAS.includes(c.tipo)) h.getRange(celda).numberFormat = [[c.porFormato ? c.porFormato[i] : c.formato]];
    else if (c.tipo !== "sino" && c.tipo !== "riesgo" && !esNota(c)) h.getRange(celda).numberFormat = [["@"]];
    const g = h.getRange(rango);
    // Excel real devolvía las casillas combinadas a la letra y alineación por defecto: se fijan sobre toda el área
    g.format.font.name = "Arial";
    g.format.font.size = 11;
    g.format.verticalAlignment = "Center";
    g.format.wrapText = true;
    if (c.noCol) {
      const no = h.getRange(casillaNo(t, c, fila));
      no.format.font.name = "Arial";
      no.format.font.size = 11;
      no.format.verticalAlignment = "Center";
      no.format.horizontalAlignment = "Center";
      lista(h, celda, "X");
      lista(h, casillaNo(t, c, fila), "X");
    } else if (c.tipo === "sino") lista(h, celda, "SI,NO");
    if (c.tipo === "casilla") lista(h, celda, "X");
    if (c.tipo === "riesgo") lista(h, celda, NIVELES_LISTA);
    if (c.tipo === "opciones") lista(h, celda, c.opciones.join(","));
    if (c.tipo === "sino" || c.tipo === "riesgo" || c.tipo === "casilla" || c.centro || esNota(c)) g.format.horizontalAlignment = "Center";
  });
  // totales, porcentajes, resultados y textos que la hoja calcula sola
  (dz.formulas || []).forEach((x) => {
    const [, col, fila] = x.a.match(/^([A-Z]+)(\d+)$/);
    const fin = +fila + (x.filas || 1) - 1;
    const rango = x.a + (x.hasta || fin > +fila ? ":" + (x.hasta || col) + fin : "");
    if (rango.includes(":")) unir(h, rango);
    if (x.fmt) h.getRange(x.a).numberFormat = [[x.fmt]];
    h.getRange(x.a).formulas = [[x.f]];
    const g = h.getRange(rango);
    g.format.font.name = x.grafica ? "Segoe UI Symbol" : "Arial";
    g.format.font.size = x.grafica ? 12 : 11;
    g.format.verticalAlignment = "Center";
    if (x.texto) g.format.wrapText = true;
    if (x.grafica) g.format.font.color = COLOR;
    if (x.grafica || x.centro) g.format.horizontalAlignment = "Center";
    const e = x.e || {};
    if (e.f) g.format.fill.color = e.f;
    if (e.c) g.format.font.color = e.c;
    if (e.b) g.format.font.bold = true;
    if (e.h) g.format.horizontalAlignment = e.h;
  });
  (dz.enlaces || []).forEach(([a, texto, url]) => {
    h.getRange(a).hyperlink = { address: url, textToDisplay: texto };
    h.getRange(a).format.font.color = "#0563C1";
    h.getRange(a).format.font.underline = "Single";
  });
  def.tablas.forEach((t) =>
    t.filas.forEach((fila, i) => {
      if (t.numero) {
        h.getRange(t.numero + fila).values = [[i + 1]];
        h.getRange(t.numero + fila).format.horizontalAlignment = "Center";
        h.getRange(t.numero + fila).format.font.bold = true;
      }
      if (t.formula) {
        const { col, hasta, campo, si, no } = t.formula;
        const origen = t.campos.find((c) => c.k === campo).col + fila;
        h.getRange(col + fila).formulas = [["=IF(" + origen + '="","",IF(' + origen + '="SI","' + si + '","' + no + '"))']];
        unir(h, col + fila + ":" + hasta + fila);
        h.getRange(col + fila + ":" + hasta + fila).format.wrapText = true;
      }
    })
  );
  if (dz.riesgos) {
    tablaRiesgos(h, dz.riesgos);
    const cab = h.getRange("A" + dz.riesgos.cab + ":G" + dz.riesgos.cab);
    cab.format.fill.color = "#DCEAF7";
    cab.format.font.color = COLOR;
    cab.format.font.size = 12;
    cab.format.horizontalAlignment = "Center";
    cab.format.verticalAlignment = "Center";
  }
  if (dz.final) {
    unir(h, dz.final);
    h.getRange(dz.final).format.wrapText = true;
    h.getRange(dz.final).format.verticalAlignment = def.compuestos ? "Center" : "Top";
    if (def.compuestos || dz.finalCentro) h.getRange(dz.final).format.horizontalAlignment = "Center"; // como en el original
  }
  dz.cuadros.forEach((rango) => bordes(h, rango));
  (dz.ocultas || []).forEach((c) => (h.getRange(c + ":" + c).columnHidden = true)); // columnas auxiliares ocultas en el original
  (dz.condiciones || []).forEach((x) =>
    x.rangos.forEach((rango) => {
      const formatos = h.getRange(rango).conditionalFormats;
      if (!formatos) return; // Excel antiguo: la hoja queda sin colores, pero se escribe completa
      formatos.clearAll();
      x.reglas.forEach(([texto, color]) => {
        const f = formatos.add("ContainsText").textComparison;
        f.format.font.color = color;
        f.rule = { operator: "Contains", text: texto };
      });
    })
  );
  (dz.listas || []).forEach(([celda, origen]) => lista(h, celda, origen));
  // BB-2: gráfica comparativa del indicador elegido (si la versión de Excel no la admite, la hoja queda sin ella)
  if (dz.grafica && h.charts && h.charts.add) {
    const g = h.charts.add("ColumnClustered", h.getRange(dz.grafica.datos), "Columns");
    g.title.text = dz.grafica.titulo;
    g.legend.visible = false;
    g.setPosition(dz.grafica.desde, dz.grafica.hasta);
  }
  if (!dz.sinPanel) panelAyuda(h, def);
}

/* Organigrama del original: cuadros y líneas que se pueden mover y editar en la hoja. */
async function dibujarOrganigrama(ctx, h, o) {
  try {
    const base = h.getRange("A" + o.fila);
    base.load("top,left");
    await ctx.sync();
    const x0 = base.left || 0;
    const y0 = base.top || 0;
    o.lineas.forEach(([a, b, c, d]) => {
      const l = h.shapes.addLine(x0 + a, y0 + b, x0 + c, y0 + d, "Straight");
      l.lineFormat.color = "#595959";
    });
    o.cajas.forEach((c, i) => {
      const g = h.shapes.addGeometricShape(c.r ? "RoundRectangle" : "Rectangle");
      g.name = "AuditX Organigrama " + (i + 1);
      g.left = x0 + c.x;
      g.top = y0 + c.y;
      g.width = c.w;
      g.height = c.h;
      g.fill.setSolidColor(c.r ? "#DCEAF7" : "#FFFFFF");
      g.lineFormat.color = "#156082";
      g.textFrame.textRange.text = c.t;
      g.textFrame.textRange.font.size = 9;
      g.textFrame.textRange.font.name = "Arial";
      g.textFrame.textRange.font.color = "#000000";
      g.textFrame.textRange.font.bold = !!c.r;
      g.textFrame.horizontalAlignment = "Center";
      g.textFrame.verticalAlignment = "Middle";
    });
    await ctx.sync();
  } catch (e) {
    console.warn("AuditX: no se pudo dibujar el organigrama; se deja como lista", e);
    const celda = h.getRange("A" + o.fila);
    celda.values = [[o.cajas.map((c) => c.t).join(" · ")]];
    celda.format.wrapText = true;
    await ctx.sync();
  }
}

function llenarFormulario(h, datos, def) {
  cadaCampo(def, (t, c, fila, i) => {
    const r = datos.tablas[t.id][i];
    // BS-01: el rótulo («Control 1:») y lo escrito van en la misma casilla
    const v = c.prefijo ? (c.prefijo[i] + " " + r[c.k]).trim() : r[c.k] || (c.marcador ? c.marcador[i] : r[c.k]); // casillas que el original trae con un nombre por reemplazar («Cliente 1»)
    const { celda, rango } = casillaDe(t, c, fila);
    // BA-15: en el cronograma del original la fase de cada actividad es una casilla verde
    if (c.color) {
      const g = h.getRange(rango);
      if (v) g.format.fill.color = c.color;
      else g.format.fill.clear();
      g.format.font.color = v ? c.color : "#000000";
    }
    if (c.noCol) {
      h.getRange(celda).values = [[v === "SI" ? "X" : ""]];
      h.getRange(casillaNo(t, c, fila)).values = [[v === "NO" ? "X" : ""]];
      return;
    }
    // el nivel por defecto no se escribe en los renglones vacíos (al leer una casilla vacía vuelve a ser el mismo)
    const sobra = c.soloConDatos && !conDatos(def, t, r) && v === (def.riesgoPorDefecto || "MEDIO");
    h.getRange(celda).values = [[sobra ? "" : c.tipo === "porcentaje" && v !== "" ? v / 100 : v]];
  });
  const base = (fila) => def.diseno.altos[fila] || def.diseno.altoBase || 27;
  // dos tablas pueden ir lado a lado en las mismas filas (Balanced Scorecard): manda la que más alto pida
  const altos = {};
  def.tablas.forEach((t) => t.filas.forEach((fila, i) => (altos[fila] = Math.max(altos[fila] || 0, altoDeRenglon(def, t, datos.tablas[t.id][i], base(fila))))));
  Object.entries(altos).forEach(([fila, alto]) => (h.getRange("A" + fila).format.rowHeight = alto));
  if (def.diseno.riesgos) llenarRiesgos(h, datos.riesgos, def.diseno.riesgos);
  if (def.diseno.final) h.getRange(def.diseno.final.split(":")[0]).values = [[datos.final]];
  if (def.compuestos) llenarCuadros(h, datos, def);
}

/* ---------------------------------------------------------------- lista de chequeo sin nivel de riesgo (BA-12)
   Columnas del original: A número · B:C requerimiento · D cumplimiento · E hecho por · F ref. de P/T · G comentarios. */

function plantillaChecklist(h, def) {
  const dz = def.diseno;
  const ultima = +dz.final.split(":")[1].replace(/\D/g, "");
  h.getRange("A1:I" + ultima).format.font.name = "Arial"; // la letra de las hojas originales
  dz.columnas.forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  Object.entries(dz.altos).forEach(([f, alto]) => (h.getRange("A" + f).format.rowHeight = alto));
  encabezadoPapel(h, def.referencia || def.id, def.tituloHoja, "A1:G4");
  fondoEncabezado(h, "A1:G4", "A1:G4");
  h.getRange("G5:G7").format.horizontalAlignment = "Center";
  h.getRange("G6").format.font.color = "#FF0000";
  h.getRange("G6").format.font.size = 14;
  h.getRange("A9:G" + ultima).format.verticalAlignment = "Center";
  celdasFijas(h, dz.celdas);
  (dz.uniones || []).forEach((r) => unir(h, r));
  def.requerimientos.forEach((r) => {
    const g = h.getRange("D" + r.fila + ":G" + r.fila);
    h.getRange("E" + r.fila + ":G" + r.fila).numberFormat = [["@", "@", "@"]]; // referencias como «1.2» quedan como se escriben
    g.format.font.name = "Arial";
    g.format.font.size = 11;
    g.format.verticalAlignment = "Center";
    g.format.wrapText = true;
    h.getRange("D" + r.fila + ":E" + r.fila).format.horizontalAlignment = "Center";
    lista(h, "D" + r.fila, def.respuestas.join(","));
  });
  unir(h, dz.final);
  h.getRange(dz.final).format.wrapText = true;
  h.getRange(dz.final).format.verticalAlignment = "Top";
  dz.cuadros.forEach((rango) => bordes(h, rango));
  panelAyuda(h, def);
  const [celda, normas] = dz.normas;
  texto(h, celda, normas);
  h.getRange(celda).format.fill.color = dz.colorPanel;
  h.getRange(celda).format.font.color = "#FFFFFF";
}

function llenarChecklist(h, d, def) {
  const dz = def.diseno;
  const ancho = Object.fromEntries(dz.columnas);
  const lineas = (t, w) => String(t || "").split("\n").reduce((s, p) => s + Math.max(1, Math.ceil(p.length / Math.max(8, Math.floor((w - 8) / 5.8)))), 0);
  def.requerimientos.forEach((r) => {
    const f = d.filas.find((x) => x.n === r.n);
    h.getRange("D" + r.fila + ":G" + r.fila).values = [[f.respuesta, f.hechoPor ? f.hechoPor + " · " + fmt(f.fecha) : "", f.refPT, f.comentario]];
    // el renglón crece si el comentario no cabe en el alto del original
    h.getRange("A" + r.fila).format.rowHeight = Math.min(400, Math.max(dz.altos[r.fila] || 27, lineas(f.comentario, ancho.G) * 14.5 + 6));
  });
  h.getRange("G6").values = [[def.referencia || def.id]];
  h.getRange(dz.final.split(":")[0]).values = [[d.final]];
  const [ini, fin] = dz.final.split(":").map((x) => +x.replace(/\D/g, ""));
  const cuantas = fin - ini + 1;
  const falta = lineas(d.final, dz.columnas.slice(0, 7).reduce((s, [, w]) => s + w, 0)) * 14.5 + 6;
  for (let f = ini; f <= fin; f++) h.getRange("A" + f).format.rowHeight = Math.max(15, Math.ceil(falta / cuantas));
}

/* Cuadros del diagrama (BA-02-5): se escribe lo que hay en los otros papeles y cada fila crece para que se lea completo. */
function llenarCuadros(h, datos, def) {
  const ancho = Object.fromEntries(def.diseno.columnas);
  const letras = def.diseno.columnas.map(([c]) => c);
  const altos = {};
  const base = (f) => def.diseno.altos[f] || def.diseno.altoBase;
  const crecer = (celda, hasta, texto) => {
    const [, c1, f1] = celda.match(/^([A-Z]+)(\d+)$/);
    const [, c2, f2] = hasta.match(/^([A-Z]+)(\d+)$/);
    const w = letras.slice(letras.indexOf(c1), letras.indexOf(c2) + 1).reduce((s, c) => s + ancho[c], 0);
    const porLinea = Math.max(8, Math.floor((w - 8) / 5.8)); // Arial 11
    const lineas = String(texto || "").split("\n").reduce((s, p) => s + Math.max(1, Math.ceil(p.length / porLinea)), 0);
    let tengo = 0;
    for (let f = +f1; f <= +f2; f++) tengo += altos[f] || base(f);
    const falta = lineas * 14.5 + 6 - tengo;
    for (let f = +f1; f <= +f2; f++) altos[f] = Math.min(300, (altos[f] || base(f)) + Math.max(0, falta) / (f2 - f1 + 1));
  };
  def.compuestos.forEach((x) => {
    const v = (datos.compuesto || {})[x.a] || "";
    h.getRange(x.a).values = [[v]];
    crecer(x.a, x.hasta, v);
  });
  crecer(...def.diseno.final.split(":"), datos.final);
  Object.entries(altos).forEach(([f, alto]) => (h.getRange("A" + f).format.rowHeight = alto));
}

const PLANTILLAS = {
  planificacion: { plantilla: plantillaPlanificacion, llenar: llenarCumplimiento },
  formulario: { plantilla: plantillaFormulario, llenar: llenarFormulario },
  checklist: { plantilla: plantillaChecklist, llenar: llenarChecklist },
  otros: { plantilla: plantillaOtros, llenar: llenarOtros },
};

/* ---------------------------------------------------------------- API */

export async function escribirHoja(def, datos, { encabezado = {}, activar = true, silencioso = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const k = HOJAS[def.id] || (def.diseno && PLANTILLAS[def.diseno.plantilla]) || null;
  if (!k) return { ok: false, motivo: "sin-plantilla" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(def.hoja));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(def.hoja));
        creada = true;
        k.plantilla(h, def);
        if (def.diseno && def.diseno.organigrama) await dibujarOrganigrama(ctx, h, def.diseno.organigrama);
      }
      h.visibility = "Visible";
      datosEncargo(h, encabezado);
      k.llenar(h, datos, def);
      await vestirHoja(ctx, h, def.hoja);
      if (activar && !silencioso) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, hoja: def.hoja };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la hoja «" + def.hoja + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export async function hayHoja(nombre) {
  if (sinExcel()) return false;
  let hallada = false;
  await Excel.run(async (ctx) => {
    const h = ctx.workbook.worksheets.getItemOrNullObject(nombre);
    await ctx.sync();
    hallada = !h.isNullObject;
  });
  return hallada;
}

export async function abrirHoja(def) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(def.hoja));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, def.hoja);
      h.activate();
      await ctx.sync();
    });
    return hallada ? { ok: true } : { ok: false, motivo: "no-existe" };
  } catch (e) {
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Piezas que reutilizan otras hojas de papel (AA-01, AA-02, AA-03…). */
/* Filas y columnas de cada hoja: las usa también el lector de «Actualizar información de los papeles». */
export const DISENO_HOJAS = { AA04, AA06, AA08, AA09, filasPlan };

export const AYUDAS = { unir, banda, texto, lista, bordes, encabezadoPapel, datosEncargo, tablaRiesgos, llenarRiesgos, fmt, COLOR, NIVELES_LISTA, sinExcel };
