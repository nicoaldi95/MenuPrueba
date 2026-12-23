/*
 * AuditX — Hoja «AA-01 Cuestionario Acept.»
 *
 * El cuestionario se contesta en el complemento; esta hoja es el «papel» que se imprime o se entrega. Se crea con la plantilla del original
 * (objetivo, alcance, procedimiento, las 10 secciones con sus 36 requerimientos en las mismas filas, riesgos a nivel de estados financieros,
 * clasificación del cliente, riesgos identificados, comentarios finales del socio y conclusión) y cada vez que se «lleva a la hoja» se
 * reescriben las respuestas. Las firmas del encabezado (B6:F7) las escribe la firma del flujo; no se tocan aquí.
 */

import { vestirHoja } from "./logo.js";
import aa01 from "./aa01.js";
import proyecto from "./proyecto.js";
import { AYUDAS } from "./papel-lista-hojas.js";
import { TEXTOS } from "./aa01-hoja-textos.js";
import sincronia from "./sincronia.js";
import { hojaSegura } from "./texto-seguro.js";

/* global Excel, document */

const { unir, banda, texto, lista, bordes, encabezadoPapel, datosEncargo, tablaRiesgos, llenarRiesgos, fmt, COLOR, NIVELES_LISTA, sinExcel } = AYUDAS;

export const HOJA_AA01 = "AA-01 Cuestionario Acept.";
const ID = "AA-01";
const RESP = { SI: "SI", NO: "NO", NA: "N/A" };
const AMENAZAS = "Extremo,Alto,Tolerable,Aceptable";

/* Filas fijas de la parte de abajo (las mismas del original). */
export const FILAS = {
  eeff: { band: 177, label: 178, ini: 179, n: 5, ctrl: 184, estrLabel: 185, estr: 186, enfLabel: 187, enf: "188:189", clasif: 190 },
  registro: { band: 193, cab: 195, ini: 196, n: 12 },
  conclusion: { band: 209, com: "210:211", decl: 213, opinion: 218, decision: 219, siguiente: 221 },
};

const nombreResp = (r) => RESP[r] || "";
const alto = (t, ancho) => Math.max(30, Math.ceil(String(t || "").length / ancho) * 15 + 8);

/* Une el texto del requerimiento con su nota o ayuda, como se veía en el original. */
export const textoItem = (it) => [it.texto, it.nota, it.ayuda].filter(Boolean).join("\n");

/* ---------------------------------------------------------------- datos (puro) */
export function construirDatos(estado, calculo, secciones) {
  const filas = [];
  secciones.forEach((s) =>
    s.reqs.forEach((rq) =>
      [rq].concat(rq.hijos || []).forEach((it) => {
        const r = (estado.r && estado.r[it.id]) || {};
        filas.push({
          id: it.id,
          fila: it.fila,
          resp: !!it.resp,
          respuesta: nombreResp(r.r),
          nivel: it.amenaza ? r.amenaza || "" : r.riesgo || "",
          ref: r.ref || "",
          hecho: r.hecho || "",
          com: r.com || "",
        });
      })
    )
  );
  return {
    meta: estado.meta || {},
    filas,
    eeff: estado.eeff || { riesgos: [], estrategia: "", enfoque: "" },
    registro: (estado.registro || []).filter((x) => x && (x.descripcion || "").trim()),
    conclusion: estado.conclusion || { comentarios: "", decl: [], decision: "" },
    clasificacion: calculo && calculo.etiqueta ? calculo.etiqueta : "",
  };
}

/* ---------------------------------------------------------------- plantilla */
function plantilla(h, secciones) {
  [["A", 70], ["B", 330], ["C", 90], ["D", 110], ["E", 130], ["F", 130], ["G", 200], ["H", 20], ["I", 340]].forEach(([c, w]) => (h.getRange(c + ":" + c).format.columnWidth = w));
  encabezadoPapel(h, ID, TEXTOS.titulo, "A1:G4");
  const t = h.getRange("A1:G4");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  banda(h, "A9:G9", "OBJETIVO");
  texto(h, "A10:G10", TEXTOS.objetivo, { alto: 62 });
  banda(h, "A11:G11", "ALCANCE");
  texto(h, "A12:G13", TEXTOS.alcance);
  h.getRange("A12").format.rowHeight = 36;
  banda(h, "A14:G14", "PROCEDIMIENTO");
  texto(h, "A15:G18", TEXTOS.procedimiento);
  h.getRange("A15").format.rowHeight = 58;
  h.getRange("A19").values = [[TEXTOS.socioEtiqueta]];
  unir(h, "A19:B19");
  h.getRange("D19").values = [[TEXTOS.interesEtiqueta]];
  unir(h, "D19:F19");
  h.getRange("A19:G19").format.font.bold = true;
  h.getRange("A19:B19").format.wrapText = true;
  h.getRange("A19").format.rowHeight = 34;
  lista(h, "G19", "Sí,No,N/A");
  texto(h, "A20:G21", TEXTOS.nota);

  const cabecera = (fila, doble) => {
    h.getRange("A" + fila + ":G" + fila).values = [["No.", "REQUERIMIENTO", "RESPUESTA", "RIESGO", "REF. de P/T", "HECHO POR Y FECHA", "COMENTARIOS"]];
    if (doble) ["A", "B", "C", "D", "E", "F", "G"].forEach((c) => unir(h, c + fila + ":" + c + (fila + 1)));
    const g = h.getRange("A" + fila + ":G" + (doble ? fila + 1 : fila));
    g.format.fill.color = COLOR;
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
    g.format.horizontalAlignment = "Center";
    g.format.verticalAlignment = "Center";
    g.format.wrapText = true;
  };
  secciones.forEach((s, i) => {
    const primera = s.reqs[0].fila;
    cabecera(primera - 3, i === 0 || i === secciones.length - 1);
    h.getRange("A" + (primera - 1)).values = [[s.titulo.toUpperCase()]];
    unir(h, "A" + (primera - 1) + ":G" + (primera - 1));
    const sb = h.getRange("A" + (primera - 1) + ":G" + (primera - 1));
    sb.format.fill.color = "#D9E1F2";
    sb.format.font.bold = true;
    s.reqs.forEach((rq) =>
      [rq].concat(rq.hijos || []).forEach((it) => {
        const f = it.fila;
        h.getRange("A" + f + ":B" + f).values = [[it.num != null ? String(it.num) : it.etq || "", textoItem(it)]];
        h.getRange("A" + f).format.rowHeight = alto(textoItem(it), 52);
        if (it.resp) {
          lista(h, "C" + f, "SI,NO,N/A");
          lista(h, "D" + f, it.amenaza ? AMENAZAS : NIVELES_LISTA);
        } else {
          h.getRange("B" + f).format.font.bold = true;
        }
      })
    );
    const ultima = s.reqs.reduce((m, rq) => Math.max(m, rq.fila, ...(rq.hijos || []).map((x) => x.fila)), 0);
    const cuerpo = h.getRange("A" + primera + ":G" + ultima);
    cuerpo.format.wrapText = true;
    cuerpo.format.verticalAlignment = "Center";
    h.getRange("A" + primera + ":A" + ultima).format.horizontalAlignment = "Center";
    h.getRange("C" + primera + ":E" + ultima).format.horizontalAlignment = "Center";
    bordes(h, "A" + (primera - 3) + ":G" + ultima);
  });

  const E = FILAS.eeff;
  banda(h, "A" + E.band + ":G" + E.band, "Riesgos identificados a nivel de los estados financieros");
  h.getRange("A" + E.label).values = [["Descripción del riesgo"]];
  unir(h, "A" + E.label + ":G" + E.label);
  h.getRange("A" + E.label).format.font.bold = true;
  for (let i = 0; i < E.n; i++) {
    unir(h, "A" + (E.ini + i) + ":G" + (E.ini + i));
    h.getRange("A" + (E.ini + i)).format.wrapText = true;
    h.getRange("A" + (E.ini + i)).format.rowHeight = 32;
  }
  bordes(h, "A" + E.label + ":G" + (E.ini + E.n - 1));
  texto(h, "A" + E.ctrl + ":G" + E.ctrl, "Efecto de los controles a nivel de entidad y los riesgos a nivel de los estados financieros en nuestra auditoría:", { negrita: true });
  texto(h, "A" + E.estrLabel + ":G" + E.estrLabel, "Efecto en nuestra estrategia de auditoría", { negrita: true });
  unir(h, "A" + E.estr + ":G" + E.estr);
  texto(h, "A" + E.estr + ":G" + E.estr, "", { alto: 60 });
  texto(h, "A" + E.enfLabel + ":G" + E.enfLabel, "Efecto en nuestro enfoque de auditoría planificado para cuentas y divulgaciones significativas", { negrita: true });
  texto(h, "A188:G189", "");
  h.getRange("A188").format.rowHeight = 40;
  bordes(h, "A" + E.estr + ":G189");
  h.getRange("A" + E.clasif).values = [["Con base en mi conocimiento preliminar del posible cliente y de los factores antes señalados, se debe clasificar a este cliente en un nivel de riesgo:"]];
  unir(h, "A" + E.clasif + ":E" + E.clasif);
  unir(h, "F" + E.clasif + ":G" + E.clasif);
  const cl = h.getRange("A" + E.clasif + ":G" + E.clasif);
  cl.format.fill.color = COLOR;
  cl.format.font.color = "#FFFFFF";
  cl.format.font.bold = true;
  cl.format.wrapText = true;
  cl.format.verticalAlignment = "Center";
  h.getRange("F" + E.clasif).format.horizontalAlignment = "Center";

  const R = FILAS.registro;
  banda(h, "A" + R.band + ":G" + R.band, "RIESGOS IDENTIFICADOS");
  tablaRiesgos(h, R);

  const C = FILAS.conclusion;
  banda(h, "A" + C.band + ":G" + C.band, "COMENTARIOS FINALES DEL SOCIO");
  unir(h, "A210:G211");
  h.getRange("A210:G211").format.wrapText = true;
  h.getRange("A210:G211").format.verticalAlignment = "Top";
  h.getRange("A210").format.rowHeight = 66;
  bordes(h, "A210:G211");
  TEXTOS.declaraciones.forEach((d, i) => {
    const f = C.decl + i;
    h.getRange("A" + f).values = [["☐ " + d]];
    unir(h, "A" + f + ":G" + f);
    h.getRange("A" + f).format.wrapText = true;
    h.getRange("A" + f).format.rowHeight = 32;
  });
  h.getRange("A" + C.opinion).values = [[TEXTOS.opinion]];
  h.getRange("A" + C.opinion).format.font.bold = true;
  h.getRange("C" + C.decision).values = [[TEXTOS.recuerde]];
  h.getRange("E" + C.decision).values = [[TEXTOS.esteEncargo]];
  h.getRange("B" + C.decision).format.font.bold = true;
  lista(h, "B" + C.decision, "Aceptar,Declinar");
  h.getRange("A" + C.siguiente).formulas = [['=IF(B' + C.decision + '="Declinar","","' + TEXTOS.siguiente.replace(/"/g, '""') + '")']];
  unir(h, "A" + C.siguiente + ":G" + (C.siguiente + 1));
  h.getRange("A" + C.siguiente).format.wrapText = true;
  h.getRange("A" + C.siguiente).format.rowHeight = 30;

  // Panel de la derecha (descripción, instrucciones y preguntas frecuentes)
  banda(h, "I1:I2", "DESCRIPCIÓN");
  texto(h, "I3:I9", TEXTOS.descripcion);
  banda(h, "I10", "INSTRUCCIONES DE USO");
  texto(h, "I11:I13", TEXTOS.instrucciones[0]);
  texto(h, "I14:I21", TEXTOS.instrucciones[1]);
  texto(h, "I22:I28", TEXTOS.instrucciones[2]);
  texto(h, "I29", TEXTOS.instrucciones[3]);
  h.getRange("I30").values = [["PREGUNTAS"]];
  h.getRange("I30").format.fill.color = "#D9E1F2";
  h.getRange("I30").format.font.bold = true;
  const nq = TEXTOS.preguntas.length + 1;
  lista(h, "I30", "=$BG$1:$BG$" + nq);
  h.getRange("BG1:BH1").values = [["PREGUNTAS", "Seleccione en la lista desplegable dando clic en el botón ubicado en el lateral del texto PREGUNTAS"]];
  TEXTOS.preguntas.forEach((p, i) => (h.getRange("BG" + (2 + i) + ":BH" + (2 + i)).values = [[p.q, p.a]]));
  h.getRange("I31").formulas = [["=+VLOOKUP(I30,$BG$1:$BH$" + nq + ",2,FALSE)"]];
  unir(h, "I31:I40");
  h.getRange("I31:I40").format.wrapText = true;
  h.getRange("I31:I40").format.verticalAlignment = "Top";
  h.freezePanes.freezeRows(4);
}

/* ---------------------------------------------------------------- datos de la hoja */
function llenar(h, d) {
  const m = d.meta || {};
  h.getRange("C19").values = [[m.socio || ""]];
  h.getRange("G19").values = [[m.interesPublico || ""]];

  d.filas.forEach((f) => {
    if (!f.resp) return;
    h.getRange("C" + f.fila + ":G" + f.fila).values = [[f.respuesta, f.nivel, f.ref, f.hecho, f.com]];
  });

  const E = FILAS.eeff;
  h.getRange("A" + E.ini + ":G" + (E.ini + E.n - 1)).clear("Contents"); // cada fila está combinada A:G; Excel no deja limpiar solo una parte
  (d.eeff.riesgos || [])
    .filter((x) => String(x || "").trim())
    .slice(0, E.n)
    .forEach((x, i) => (h.getRange("A" + (E.ini + i)).values = [[x]]));
  h.getRange("A" + E.estr).values = [[d.eeff.estrategia || ""]];
  h.getRange("A188").values = [[d.eeff.enfoque || ""]];
  h.getRange("F" + E.clasif).values = [[d.clasificacion]];

  llenarRiesgos(h, d.registro, FILAS.registro);

  const C = FILAS.conclusion;
  const c = d.conclusion;
  h.getRange("A210").values = [[c.comentarios || ""]];
  TEXTOS.declaraciones.forEach((t, i) => (h.getRange("A" + (C.decl + i)).values = [[(c.decl && c.decl[i] ? "☑ " : "☐ ") + t]]));
  h.getRange("B" + C.decision).values = [[c.decision || ""]];
}

/* ---------------------------------------------------------------- API */
export async function escribirAA01(datos, secciones, { encabezado = {}, activar = true, silencioso = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA01));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_AA01));
        creada = true;
        plantilla(h, secciones);
      }
      h.visibility = "Visible";
      datosEncargo(h, encabezado);
      llenar(h, datos);
      await vestirHoja(ctx, h, HOJA_AA01);
      if (activar && !silencioso) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, hoja: HOJA_AA01 };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la hoja «" + HOJA_AA01 + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Lleva lo que hay en el cuestionario a la hoja. */
export async function llevarAHojaAA01(opciones = {}) {
  await aa01.cargar();
  // los datos se toman en el momento de escribir (después de comprobar que no se pisa nada en la hoja)
  const escribir = () => {
    const datos = construirDatos(aa01.obtenerEstado(), aa01.calcularRiesgo(), aa01.secciones);
    // el encabezado sale de los datos del cuestionario (que parten de la información del proyecto y pueden ajustarse aquí)
    const encabezado = { ...proyecto.encabezado() };
    ["entidad", "nit", "desde", "hasta"].forEach((k) => String(datos.meta[k] || "").trim() && (encabezado[k] = datos.meta[k]));
    return escribirAA01(datos, aa01.secciones, { encabezado, ...opciones });
  };
  return sincronia.escribirProtegido("AA-01", escribir, opciones);
}

export async function abrirHojaAA01() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_AA01));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, HOJA_AA01);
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
export function activarHojaAA01() {
  if (activo || typeof document === "undefined") return;
  activo = true;
  document.addEventListener("auditx:flujo-cambio", (e) => {
    const d = e.detail || {};
    if (d.id === ID && d.accion === "firmar") llevarAHojaAA01({ silencioso: true });
  });
}
