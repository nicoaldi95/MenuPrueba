/*
 * AuditX — Hoja «AA-02 Cuestionario Contin.»
 *
 * Igual que AA-01: la hoja se crea con la plantilla del original (objetivo, alcance, procedimiento previo con los 4 criterios SI/NO,
 * los 24 requerimientos en las mismas filas, riesgos a nivel de estados financieros, clasificación del cliente, riesgos identificados
 * y comentarios finales del socio) y cada «llevar a la hoja» reescribe lo que hay en el complemento. Las firmas del encabezado (B6:F7)
 * las escribe la firma del flujo.
 */

import { vestirHoja } from "./logo.js";
import aa02 from "./aa02.js";
import proyecto from "./proyecto.js";
import { AYUDAS } from "./papel-lista-hojas.js";
import { TEXTOS } from "./aa02-hoja-textos.js";
import sincronia from "./sincronia.js";
import { hojaSegura } from "./texto-seguro.js";

/* global Excel, document */

const { unir, banda, texto, lista, bordes, encabezadoPapel, datosEncargo, tablaRiesgos, llenarRiesgos, COLOR, NIVELES_LISTA, sinExcel } = AYUDAS;

export const HOJA_AA02 = "AA-02 Cuestionario Contin.";
const ID = "AA-02";
const RESP = { SI: "SI", NO: "NO", NA: "N/A" };

/* Filas fijas (las mismas del original). */
export const FILAS = {
  criterios: 17, // 17 a 20, respuesta en E
  recomendacion: 22,
  cuestionario: 24,
  eeff: { band: 52, label: 53, ini: 54, n: 5, efecto: 59, estrLabel: 60, estr: 61, enfLabel: 62, enf: 63, clasif: 65 },
  registro: { band: 67, cab: 69, ini: 70, n: 12 },
  conclusion: { label: 83, com: 84, opinion: 86 },
};

const alto = (t, ancho) => Math.max(30, Math.ceil(String(t || "").length / ancho) * 15 + 8);

/* Texto del requerimiento como se ve en la hoja: el 4 y el 21 llevan su nota en la misma celda; la del 8 va en la fila de abajo. */
export function textoItem(it) {
  if (!it.nota || it.id === "8") return it.texto;
  return it.texto + (it.id === "4" ? "\n\n" : " \n") + it.nota;
}

/* ---------------------------------------------------------------- datos (puro) */
export function construirDatos(estado, calculo, secciones) {
  const filas = [];
  secciones.forEach((s) =>
    s.reqs.forEach((rq) => {
      const r = (estado.r && estado.r[rq.id]) || {};
      filas.push({ id: rq.id, fila: rq.fila, resp: !!rq.resp, respuesta: RESP[r.r] || "", nivel: r.riesgo || "", ref: r.ref || "", com: r.com || "" });
    })
  );
  const p = estado.previo || {};
  return {
    meta: estado.meta || {},
    previo: [p.c1 || "", p.c2 || "", p.c3 || "", p.c4 || ""],
    filas,
    eeff: estado.eeff || { riesgos: [], estrategia: "", enfoque: "" },
    registro: (estado.registro || []).filter((x) => x && (x.descripcion || "").trim()),
    conclusion: estado.conclusion || { comentarios: "", decision: "" },
    clasificacion: calculo && calculo.etiqueta ? calculo.etiqueta : "",
  };
}

/* ---------------------------------------------------------------- plantilla */
function plantilla(h, secciones) {
  [["A", 70], ["B", 340], ["C", 100], ["D", 110], ["E", 120], ["F", 170], ["G", 150], ["H", 20], ["I", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, ID, TEXTOS.titulo, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, "A9:G9", "OBJETIVO");
  texto(h, "A10:G10", TEXTOS.objetivo, { alto: 80 });
  banda(h, "A11:G11", "ALCANCE");
  texto(h, "A12:G12", TEXTOS.alcance, { alto: 56 });
  banda(h, "A13:G13", "PROCEDIMIENTO");
  texto(h, "A14:F15", TEXTOS.procedimiento);
  h.getRange("E16").values = [["SI/NO"]];
  h.getRange("E16").format.font.bold = true;
  h.getRange("E16").format.horizontalAlignment = "Center";
  TEXTOS.criterios.forEach((c, i) => {
    const f = FILAS.criterios + i;
    h.getRange("A" + f).values = [[c]];
    unir(h, "A" + f + ":D" + f);
    h.getRange("A" + f).format.wrapText = true;
    h.getRange("A" + f).format.rowHeight = 24;
  });
  lista(h, "E17:E20", "SI,NO");
  h.getRange("E17:E20").format.horizontalAlignment = "Center";
  bordes(h, "A17:E20");
  h.getRange("A22").formulas = [['=IF(COUNTIF(E17:E20,"SI")>=1,"' + TEXTOS.recomendacion.replace(/"/g, '""') + '","")']];
  unir(h, "A22:G23");
  h.getRange("A22").format.wrapText = true;
  h.getRange("A22").format.font.bold = true;

  banda(h, "A24:G24", TEXTOS.tituloCuestionario);
  h.getRange("A25:F25").values = [TEXTOS.encabezados];
  unir(h, "F25:G25");
  const cab = h.getRange("A25:G25");
  cab.format.fill.color = COLOR;
  cab.format.font.color = "#FFFFFF";
  cab.format.font.bold = true;
  cab.format.horizontalAlignment = "Center";
  cab.format.verticalAlignment = "Center";
  cab.format.wrapText = true;
  h.getRange("A25").format.rowHeight = 56;
  secciones.forEach((s) =>
    s.reqs.forEach((rq) => {
      const f = rq.fila;
      h.getRange("A" + f + ":B" + f).values = [[String(rq.num), textoItem(rq)]];
      h.getRange("A" + f).format.rowHeight = alto(textoItem(rq), 54);
      unir(h, "F" + f + ":G" + f);
      lista(h, "C" + f, "SI,NO,N/A");
      lista(h, "D" + f, NIVELES_LISTA);
      if (rq.id === "8" && rq.nota) {
        h.getRange("B" + (f + 1)).values = [[rq.nota]];
        unir(h, "A" + f + ":A" + (f + 1));
        unir(h, "F" + (f + 1) + ":G" + (f + 1));
        h.getRange("A" + (f + 1)).format.rowHeight = alto(rq.nota, 54);
        h.getRange("B" + (f + 1)).format.font.italic = true;
      }
    })
  );
  const cuerpo = h.getRange("A26:G50");
  cuerpo.format.wrapText = true;
  cuerpo.format.verticalAlignment = "Center";
  h.getRange("A26:A50").format.horizontalAlignment = "Center";
  h.getRange("C26:E50").format.horizontalAlignment = "Center";
  bordes(h, "A25:G50");

  const E = FILAS.eeff;
  banda(h, "A" + E.band + ":G" + E.band, TEXTOS.bandaEEFF);
  h.getRange("A" + E.label).values = [[TEXTOS.etqRiesgo]];
  unir(h, "A" + E.label + ":G" + E.label);
  h.getRange("A" + E.label).format.font.bold = true;
  for (let i = 0; i < E.n; i++) {
    unir(h, "A" + (E.ini + i) + ":G" + (E.ini + i));
    h.getRange("A" + (E.ini + i)).format.wrapText = true;
    h.getRange("A" + (E.ini + i)).format.rowHeight = 32;
  }
  bordes(h, "A" + E.label + ":G" + (E.ini + E.n - 1));
  texto(h, "A" + E.efecto + ":G" + E.efecto, TEXTOS.efectoControles, { negrita: true });
  texto(h, "A" + E.estrLabel + ":G" + E.estrLabel, TEXTOS.etqEstrategia, { negrita: true });
  texto(h, "A" + E.estr + ":G" + E.estr, "", { alto: 60 });
  texto(h, "A" + E.enfLabel + ":G" + E.enfLabel, TEXTOS.etqEnfoque, { negrita: true });
  texto(h, "A" + E.enf + ":G" + E.enf, "", { alto: 60 });
  bordes(h, "A" + E.estr + ":G" + E.enf);
  h.getRange("A" + E.clasif).values = [[TEXTOS.clasificacion]];
  unir(h, "A" + E.clasif + ":F" + E.clasif);
  const cl = h.getRange("A" + E.clasif + ":G" + E.clasif);
  cl.format.fill.color = COLOR;
  cl.format.font.color = "#FFFFFF";
  cl.format.font.bold = true;
  cl.format.wrapText = true;
  cl.format.verticalAlignment = "Center";
  h.getRange("G" + E.clasif).format.horizontalAlignment = "Center";
  h.getRange("A" + E.clasif).format.rowHeight = 34;

  const R = FILAS.registro;
  banda(h, "A" + R.band + ":G" + R.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, R);

  const C = FILAS.conclusion;
  h.getRange("A" + C.label).values = [[TEXTOS.comentariosSocio]];
  unir(h, "A" + C.label + ":G" + C.label);
  h.getRange("A" + C.label).format.font.bold = true;
  unir(h, "A" + C.com + ":G" + C.com);
  h.getRange("A" + C.com).format.wrapText = true;
  h.getRange("A" + C.com).format.verticalAlignment = "Top";
  h.getRange("A" + C.com).format.rowHeight = 80;
  bordes(h, "A" + C.com + ":G" + C.com);
  h.getRange("A" + C.opinion).values = [[TEXTOS.opinion]];
  unir(h, "A" + C.opinion + ":B" + C.opinion);
  h.getRange("A" + C.opinion).format.font.bold = true;
  h.getRange("E" + C.opinion).values = [[TEXTOS.esteEncargo]];
  h.getRange("D" + C.opinion).format.font.bold = true;
  lista(h, "D" + C.opinion, "Aceptar,Declinar");

  // Panel de la derecha
  banda(h, "I2:I3", "DESCRIPCIÓN");
  texto(h, "I4:I10", TEXTOS.descripcion);
  banda(h, "I11", "INSTRUCCIONES DE USO");
  texto(h, "I12:I14", TEXTOS.instrucciones[0]);
  texto(h, "I15:I22", TEXTOS.instrucciones[1]);
  texto(h, "I23:I26", TEXTOS.instrucciones[2]);
  texto(h, "I27", TEXTOS.instrucciones[3]);
  h.getRange("I28").values = [["PREGUNTAS"]];
  h.getRange("I28").format.fill.color = "#D9E1F2";
  h.getRange("I28").format.font.bold = true;
  const nq = TEXTOS.preguntas.length + 1;
  lista(h, "I28", "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  TEXTOS.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("I29").formulas = [["=+VLOOKUP(I28,$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, "I29:I40");
  h.getRange("I29:I40").format.wrapText = true;
  h.getRange("I29:I40").format.verticalAlignment = "Top";
  h.freezePanes.freezeRows(4);
}

/* ---------------------------------------------------------------- datos de la hoja */
function llenar(h, d) {
  d.previo.forEach((v, i) => (h.getRange("E" + (FILAS.criterios + i)).values = [[v]]));
  d.filas.forEach((f) => {
    if (!f.resp) return;
    h.getRange("C" + f.fila + ":F" + f.fila).values = [[f.respuesta, f.nivel, f.ref, f.com]];
  });
  const E = FILAS.eeff;
  h.getRange("A" + E.ini + ":G" + (E.ini + E.n - 1)).clear("Contents"); // cada fila está combinada A:G; Excel no deja limpiar solo una parte
  (d.eeff.riesgos || [])
    .filter((x) => String(x || "").trim())
    .slice(0, E.n)
    .forEach((x, i) => (h.getRange("A" + (E.ini + i)).values = [[x]]));
  h.getRange("A" + E.estr).values = [[d.eeff.estrategia || ""]];
  h.getRange("A" + E.enf).values = [[d.eeff.enfoque || ""]];
  h.getRange("G" + E.clasif).values = [[d.clasificacion]];
  llenarRiesgos(h, d.registro, FILAS.registro);
  const C = FILAS.conclusion;
  h.getRange("A" + C.com).values = [[d.conclusion.comentarios || ""]];
  h.getRange("D" + C.opinion).values = [[d.conclusion.decision || ""]];
}

/* ---------------------------------------------------------------- API */
export async function escribirAA02(datos, secciones, { encabezado = {}, activar = true, silencioso = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA02));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_AA02));
        creada = true;
        plantilla(h, secciones);
      }
      h.visibility = "Visible";
      datosEncargo(h, encabezado);
      llenar(h, datos);
      await vestirHoja(ctx, h, HOJA_AA02);
      if (activar && !silencioso) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, hoja: HOJA_AA02 };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la hoja «" + HOJA_AA02 + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export async function llevarAHojaAA02(opciones = {}) {
  await aa02.cargar();
  // los datos se toman en el momento de escribir (después de comprobar que no se pisa nada en la hoja)
  const escribir = () => {
    const datos = construirDatos(aa02.obtenerEstado(), aa02.calcularRiesgo(), aa02.secciones);
    const encabezado = { ...proyecto.encabezado() };
    ["entidad", "nit", "desde", "hasta"].forEach((k) => String(datos.meta[k] || "").trim() && (encabezado[k] = datos.meta[k]));
    return escribirAA02(datos, aa02.secciones, { encabezado, ...opciones });
  };
  return sincronia.escribirProtegido("AA-02", escribir, opciones);
}

export async function abrirHojaAA02() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA02));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, HOJA_AA02);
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
export function activarHojaAA02() {
  if (activo || typeof document === "undefined") return;
  activo = true;
  document.addEventListener("auditx:flujo-cambio", (e) => {
    const d = e.detail || {};
    if (d.id === ID && d.accion === "firmar") llevarAHojaAA02({ silencioso: true });
  });
}
