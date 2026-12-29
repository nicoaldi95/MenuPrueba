/*
 * AuditX — Mapas de calor «MC-RN» (riesgos de negocio) y «MC-TS» (transacciones significativas).
 * No guardan datos propios: se arman con lo que hay en las matrices «MR-RN» y «MR-TS» (riesgos.js), igual que en el original.
 * Si la hoja del mapa ya existe, se vuelve a dibujar sola cuando cambia la matriz.
 */
import flujo, { ESTADO } from "./flujo.js";
import { ESCALA, encabezadoEntidad } from "./riesgos.js";
import { MATRICES } from "./matriz-riesgos.js";
import { vestirHoja } from "./logo.js";
import { hojaSegura } from "./texto-seguro.js";

/* global document, Excel */

const VERDE = "#00B050";
const AMARILLO = "#FFFF00";
const ROJO = "#FF0000";
/* Colores del original: filas = impacto (de MÍNIMO a CRÍTICO), columnas = probabilidad (de MÍNIMO a CRÍTICO). */
export const COLORES = [
  [VERDE, VERDE, VERDE, AMARILLO, AMARILLO],
  [VERDE, VERDE, AMARILLO, AMARILLO, AMARILLO],
  [VERDE, AMARILLO, AMARILLO, AMARILLO, ROJO],
  [AMARILLO, AMARILLO, AMARILLO, ROJO, ROJO],
  [AMARILLO, AMARILLO, ROJO, ROJO, ROJO],
];
const TINTA = "#0F1A2C";

const juntar = (xs) => xs.join(" | ");

export const MAPAS = {
  "MC-RN": {
    matriz: "MR-RN",
    hoja: "MC-RN Mapa Riesgos Negocio",
    titulo: "MAPA DE CALOR - RIESGOS DE NEGOCIO",
    banda: 25, // fila «Resumen Mapa de Calor»; los encabezados van en la siguiente
    corto: (r) => String(r.numero),
    largo: (r) => String(r.numero),
    une: ", ",
    columnas: ["Riesgo", "Ciclo de Negocio", "Factores de Riesgo Inherente", "Evaluación del Riesgo"],
    renglon: (r) => [r.numero, r.ciclo, juntar(r.factores), r.resultado],
    nombre: (r) => "N.º " + r.numero + " · " + (r.riesgo || r.descripcion.slice(0, 80)),
    anchos: [["A:A", 98], ["B:B", 93], ["C:G", 118]],
  },
  "MC-TS": {
    matriz: "MR-TS",
    hoja: "MC-TS Mapa Transac. Signific",
    titulo: "MAPA DE CALOR - TRANSACCIONES SIGNIFICATIVAS",
    banda: 23,
    corto: (r) => r.cuenta,
    largo: (r) => r.cuenta + " - " + (r.cuentaNombre || ""),
    une: "\n",
    columnas: ["Cuenta", "Aseveraciones", "Procedimientos Sustantivos", "Factores de Riesgo Inherente Relevante", "Evaluación del Riesgo"],
    renglon: (r) => [r.cuenta + " - " + (r.cuentaNombre || ""), juntar(r.aseveraciones), r.pruebas, juntar(r.factores), r.resultado],
    nombre: (r) => r.cuenta + " · " + (r.cuentaNombre || ""),
    anchos: [["A:A", 98], ["B:B", 120], ["C:G", 118]],
  },
};

export const registros = (id) => MATRICES[MAPAS[id].matriz].lista().filter((r) => r.prob && r.impacto);
export const enCelda = (rs, impacto, prob) => rs.filter((r) => r.impacto === impacto && r.prob === prob);
export const colorDe = (impacto, prob) => COLORES[ESCALA.indexOf(impacto)][ESCALA.indexOf(prob)];

/* Lo que muestra el mapa, en una línea: sirve para saber si de verdad cambió. */
const huella = (id) => JSON.stringify(registros(id).map((r) => [r.prob, r.impacto, MAPAS[id].largo(r), MAPAS[id].renglon(r)]));

const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
const ULTIMA = 400; // hasta dónde se limpia el resumen anterior

function rejilla(r, color = "#999999") {
  const b = r.format.borders;
  ["EdgeTop", "EdgeBottom", "EdgeLeft", "EdgeRight", "InsideHorizontal", "InsideVertical"].forEach((x) => {
    const e = b.getItem(x);
    e.style = "Continuous";
    e.color = color;
  });
}
function plantilla(h, id) {
  const m = MAPAS[id];
  h.getRange("B2").values = [[m.titulo]];
  encabezadoEntidad(h, id);
  const letra = (rango, valores, giro) => {
    const g = h.getRange(rango);
    g.values = valores;
    g.format.font.name = "Arial";
    g.format.font.size = 11;
    g.format.font.bold = true;
    g.format.horizontalAlignment = "Center";
    g.format.verticalAlignment = "Center";
    if (giro) g.format.textOrientation = 90;
  };
  letra("B12:B16", [...ESCALA].reverse().map((x) => [x]), true);
  letra("C17:G17", [ESCALA]);
  letra("A12", [["Impacto"]], true);
  h.getRange("A12:A16").merge(false);
  letra("C18", [["Probabilidad"]]);
  h.getRange("C18:G18").merge(false);
  for (let f = 12; f <= 16; f++) h.getRange("A" + f).format.rowHeight = 66;
  const mapa = h.getRange("C12:G16");
  mapa.format.font.name = "Arial";
  mapa.format.font.size = 10;
  mapa.format.font.bold = true;
  mapa.format.font.color = TINTA;
  mapa.format.wrapText = true;
  mapa.format.horizontalAlignment = "Center";
  mapa.format.verticalAlignment = "Center";
  rejilla(mapa);
  ESCALA.forEach((_, i) => ESCALA.forEach((__, p) => (h.getRange("CDEFG"[p] + (16 - i)).format.fill.color = COLORES[i][p])));
  const fin = "BCDEF"[m.columnas.length - 1];
  const banda = h.getRange("B" + m.banda + ":" + fin + m.banda);
  h.getRange("B" + m.banda).values = [["Resumen Mapa de Calor"]];
  banda.merge(false);
  const cab = h.getRange("B" + (m.banda + 1) + ":" + fin + (m.banda + 1));
  cab.values = [m.columnas];
  [banda, cab].forEach((g) => {
    g.format.fill.color = TINTA;
    g.format.font.name = "Arial";
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
    g.format.font.size = 11;
    g.format.wrapText = true;
    g.format.horizontalAlignment = "Center";
    g.format.verticalAlignment = "Center";
    rejilla(g);
  });
  h.getRange("A" + (m.banda + 1)).format.rowHeight = 42;
  m.anchos.forEach(([c, w]) => (h.getRange(c).format.columnWidth = w));
}

/* Dibuja el mapa en su hoja. soloSiExiste: para la actualización automática, que no crea hojas por su cuenta. */
export async function llevarMapa(id, { activar = true, soloSiExiste = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const m = MAPAS[id];
  const rs = registros(id);
  let creada = false;
  try {
    let omitida = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(m.hoja));
      await ctx.sync();
      if (h.isNullObject) {
        if (soloSiExiste) {
          omitida = true;
          return;
        }
        h = hojaSegura(ctx.workbook.worksheets.add(m.hoja));
        plantilla(h, id);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      const mapa = h.getRange("C12:G16");
      mapa.numberFormat = ESCALA.map(() => ESCALA.map(() => "@"));
      mapa.values = [...ESCALA].reverse().map((i) => ESCALA.map((p) => enCelda(rs, i, p).map(m.largo).join(m.une)));
      const fin = "BCDEF"[m.columnas.length - 1];
      const ini = m.banda + 2;
      if (!creada) h.getRange("B" + ini + ":" + fin + ULTIMA).clear();
      if (rs.length) {
        const g = h.getRange("B" + ini + ":" + fin + (ini + rs.length - 1));
        g.values = rs.map(m.renglon);
        g.format.font.name = "Arial";
        g.format.font.size = 10;
        g.format.wrapText = true;
        g.format.verticalAlignment = "Center";
        rejilla(g);
        if (id === "MC-RN") h.getRange("B" + ini + ":B" + (ini + rs.length - 1)).format.horizontalAlignment = "Center";
        rs.forEach((r, k) => {
          const e = h.getRange(fin + (ini + k));
          e.format.fill.color = colorDe(r.impacto, r.prob);
          e.format.font.bold = true;
          e.format.horizontalAlignment = "Center";
        });
      }
      await vestirHoja(ctx, h, m.hoja);
      if (activar) h.activate();
      await ctx.sync();
    });
    return omitida ? { ok: true, omitida } : { ok: true, creada, filas: rs.length };
  } catch (e) {
    console.warn("AuditX: no se pudo dibujar «" + m.hoja + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

let iniciado = false;
export function iniciar() {
  if (iniciado) return;
  iniciado = true;
  const previa = {};
  const espera = {};
  Object.keys(MAPAS).forEach((id) => (previa[id] = huella(id)));
  document.addEventListener("auditx:riesgos-cambio", (e) => {
    const d = e.detail || {};
    const id = d.tipo === "transaccion" ? "MC-TS" : "MC-RN";
    const ahora = huella(id);
    if (ahora === previa[id]) return; // por ejemplo, solo cambió una conclusión
    previa[id] = ahora;
    // un mapa ya enviado o firmado vuelve a elaboración si su dibujo cambia
    if (flujo.ficha(id).estado !== ESTADO.PENDIENTE) flujo.registrarCambio(id, { por: d.por, resumen: "Cambió la matriz «" + MAPAS[id].matriz + "»." });
    clearTimeout(espera[id]);
    espera[id] = setTimeout(() => llevarMapa(id, { activar: false, soloSiExiste: true }), 1500);
  });
  flujo.registrarBloqueo((id, accion) => (MAPAS[id] && accion === "firmar" && !registros(id).length ? "El mapa está vacío: primero agregue registros en la matriz «" + MAPAS[id].matriz + "»." : null));
}

export default { iniciar, MAPAS, registros, enCelda, colorDe, llevarMapa };
