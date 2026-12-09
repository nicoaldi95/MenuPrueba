/*
 * AuditX — Hojas de los papeles tipo «lista de verificación» (AA-04, AA-09)
 *
 * La hoja se crea con la plantilla del original (título, encabezado, objetivo, tabla, riesgos identificados, instrucciones…) si no
 * existe, y cada vez que se «lleva a la hoja» se reescriben los datos del papel: respuestas, documentos, riesgos y observaciones.
 * No se tocan el encabezado de firmas (lo escribe la firma) ni la tabla de comentarios (BA:BE).
 */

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
  h.getRange("A" + ini + ":A" + fin).clear("Contents");
  h.getRange("C" + ini + ":G" + fin).clear("Contents");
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
  const t = h.getRange("B2:G3");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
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
  h.getRange("A" + AA09.doc1 + ":A" + fin).clear("Contents");
  h.getRange("B" + AA09.doc1 + ":B" + fin).clear("Contents");
  h.getRange("E" + AA09.doc1 + ":E" + fin).clear("Contents");
  h.getRange("G" + AA09.doc1 + ":G" + fin).clear("Contents");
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

const HOJAS = { "AA-04": { plantilla: plantillaAA04, llenar: llenarAA04 }, "AA-05-1": { plantilla: plantillaCumplimiento, llenar: llenarCumplimiento }, "AA-05-2": { plantilla: plantillaCumplimiento, llenar: llenarCumplimiento }, "AA-06": { plantilla: plantillaAA06, llenar: llenarAA06 }, "AA-07": { plantilla: plantillaAA07, llenar: llenarCumplimiento }, "AA-09": { plantilla: plantillaAA09, llenar: llenarAA09 } };

/* ---------------------------------------------------------------- API */

export async function escribirHoja(def, datos, { encabezado = {}, activar = true, silencioso = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const k = HOJAS[def.id];
  if (!k) return { ok: false, motivo: "sin-plantilla" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = ctx.workbook.worksheets.getItemOrNullObject(def.hoja);
      await ctx.sync();
      if (h.isNullObject) {
        h = ctx.workbook.worksheets.add(def.hoja);
        creada = true;
        k.plantilla(h, def);
      }
      h.visibility = "Visible";
      datosEncargo(h, encabezado);
      k.llenar(h, datos, def);
      if (activar && !silencioso) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, hoja: def.hoja };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la hoja «" + def.hoja + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export async function abrirHoja(def) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = ctx.workbook.worksheets.getItemOrNullObject(def.hoja);
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      h.activate();
      await ctx.sync();
    });
    return hallada ? { ok: true } : { ok: false, motivo: "no-existe" };
  } catch (e) {
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Piezas que reutilizan otras hojas de papel (AA-01, AA-02, AA-03…). */
export const AYUDAS = { unir, banda, texto, lista, bordes, encabezadoPapel, datosEncargo, tablaRiesgos, llenarRiesgos, fmt, COLOR, NIVELES_LISTA, sinExcel };
