/*
 * AuditX — Hojas de las sumarias
 *
 *   «Balance para Sumarias»   hoja donde se pega el balance de prueba (Cuenta | Descripción | Saldo)
 *   «Sum A… Sum Z»            una hoja por sumaria, con la plantilla del original: encabezado, fechas en la fila 11 y las cuentas desde la fila 13
 *   «EEFF- Paquete de Estados Fros»  balance del año anterior (A17:C) y balance auditado del cierre (E17:G), como lo copiaba «Configuración de Sumarias»
 *
 * Las hojas «Sum» se crean si no existen y, si ya existen, solo se tocan las cuentas y los saldos de los cortes cargados:
 * lo que el auditor escribió en Ref. y en Ajustes/Reclasificaciones no se borra. Una cuenta que ya está se actualiza en su fila;
 * una nueva va en la primera fila libre (igual que el original). Máximo 188 cuentas por sumaria (filas 13 a 200).
 */

import { vestirHoja } from "./logo.js";
import sumarias, { SUMARIAS, CORTES, MAX_FILAS_BALANCE, MAX_FILAS_SUMARIA, textoCuenta, planificarFilas } from "./sumarias.js";
import proyecto from "./proyecto.js";
import sincronia from "./sincronia.js";
import { CAMPOS_NOTA, canonico, notaCanonica } from "./sumarias-sinc.js";
import { hojaSegura } from "./texto-seguro.js";

/* global Excel */

export const HOJA_BALANCE = "Balance para Sumarias";
export const HOJA_EEFF = "EEFF- Paquete de Estados Fros";
const ULTIMA_EEFF = 5000; // el original copiaba hasta la fila 4000 del balance (fila 17 + 4000)
const PRIMERA = 13;
const ULTIMA = PRIMERA + MAX_FILAS_SUMARIA - 1; // 200
const COLOR = "#0F1A2C";
const sinExcel = () => typeof Excel === "undefined" || !Excel.run;

/* Fecha AAAA-MM-DD → número de serie de Excel (así no depende de cómo interprete Excel el texto). */
export function serialExcel(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return "";
  return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000);
}
const letraACol = (l) => l.charCodeAt(0) - 65; // A=0

/* ===================================================================== Balance para Sumarias */

export async function abrirHojaBalance() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let hoja = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_BALANCE));
      await ctx.sync();
      if (hoja.isNullObject) {
        hoja = hojaSegura(ctx.workbook.worksheets.add(HOJA_BALANCE));
        creada = true;
        const t = hoja.getRange("A1:C1");
        t.values = [["Cuenta", "Descripción", "Saldo"]];
        t.format.fill.color = COLOR;
        t.format.font.color = "#FFFFFF";
        t.format.font.bold = true;
        hoja.getRange("A2:A" + (MAX_FILAS_BALANCE + 1)).numberFormat = "@"; // la cuenta como texto: no pierde ceros a la izquierda
        hoja.getRange("C2:C" + (MAX_FILAS_BALANCE + 1)).numberFormat = "#,##0.00;-#,##0.00";
        hoja.getRange("A:A").format.columnWidth = 90;
        hoja.getRange("B:B").format.columnWidth = 300;
        hoja.getRange("C:C").format.columnWidth = 110;
        hoja.freezePanes.freezeRows(1);
      }
      hoja.visibility = "Visible";
      hoja.activate();
      await ctx.sync();
    });
    return { ok: true, creada };
  } catch (e) {
    console.error("AuditX: no se pudo abrir la hoja «" + HOJA_BALANCE + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Lee Cuenta | Descripción | Saldo desde la fila 2 hasta la última con datos. */
export async function leerHojaBalance() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let valores = null;
    await Excel.run(async (ctx) => {
      const hoja = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_BALANCE));
      await ctx.sync();
      if (hoja.isNullObject) return;
      const r = hoja.getRangeByIndexes(1, 0, MAX_FILAS_BALANCE + 1, 3); // una fila de más para saber si se pasó del límite
      r.load("values");
      await ctx.sync();
      valores = r.values;
    });
    if (!valores) return { ok: false, motivo: "no-existe" };
    let ultima = -1;
    valores.forEach((f, i) => {
      if (f.some((x) => String(x == null ? "" : x).trim() !== "")) ultima = i;
    });
    const filas = valores.slice(0, ultima + 1).map((f) => ({ cuenta: textoCuenta(f[0]), descripcion: String(f[1] == null ? "" : f[1]), saldo: f[2] }));
    return { ok: true, filas };
  } catch (e) {
    console.error("AuditX: no se pudo leer la hoja «" + HOJA_BALANCE + "»", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* ===================================================================== hojas «Sum» */

function plantilla(hoja, s) {
  hoja.getRange("B1").values = [["SUMARIA " + s.nombre.toUpperCase()]];
  hoja.getRange("B1").format.font.bold = true;
  hoja.getRange("B1").format.font.size = 14;
  hoja.getRange("A5:A7").values = [["Entidad (o cliente):"], ["Preparado por:"], ["Supervisado por:"]];
  hoja.getRange("D6:D7").values = [["Revisado por:"], ["Aprobado por:"]];
  hoja.getRange("G5:G6").values = [["Referencia"], ["Sum " + s.id]];
  const t = hoja.getRange("A11:K11");
  t.values = [["Cuenta", "Descripción", "", "", "Ref.", "", "Ref.", "", "Ajustes/Reclasificaciones", "", ""]];
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  t.format.font.bold = true;
  hoja.getRange("I12:J12").values = [["Débitos", "Créditos"]];
  hoja.getRange("A:A").format.columnWidth = 90;
  hoja.getRange("B:B").format.columnWidth = 280;
  hoja.getRange("C:K").format.columnWidth = 105;
}

function encabezadoEntidad(hoja) {
  const py = proyecto.proyecto();
  hoja.getRange("B5:E5").values = [[py.entidad || "", py.nit ? "ID. " + py.nit : "", py.desde ? "Período de auditoría de: " + py.desde : "", py.hasta ? "Hasta: " + py.hasta : ""]];
}

/* Escribe la hoja de una sumaria. */
async function escribirSumaria(s, { activar = true } = {}) {
  const filas = sumarias.filasDeSumaria(s.id);
    const r = { id: s.id, nombre: s.hoja.trim(), cuentas: filas.length, creada: false, nuevas: 0, actualizadas: 0, sinSitio: [], error: "", ok: true };
    try {
      await Excel.run(async (ctx) => {
        let hoja = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(s.hoja));
        await ctx.sync();
        if (hoja.isNullObject) {
          hoja = hojaSegura(ctx.workbook.worksheets.add(s.hoja));
          r.creada = true;
          plantilla(hoja, s);
        }
        if (activar || r.creada) hoja.visibility = "Visible";
        // Datos de la fila 11 (fechas) y entidad
        const fechaCelda = { apertura: "C11", c1: "D11", c2: "F11", c3: "H11" };
        CORTES.forEach((k) => {
          const f = serialExcel(sumarias.fecha(k.id));
          if (f !== "" && filas.some((x) => k.id in x.saldos)) {
            const c = hoja.getRange(fechaCelda[k.id]);
            c.values = [[f]];
            c.numberFormat = [["dd/mm/yyyy"]];
          }
        });
        const fin = serialExcel(sumarias.fecha("c3") || sumarias.fecha("c2") || sumarias.fecha("c1"));
        if (fin !== "") {
          hoja.getRange("K11").values = [[fin]];
          hoja.getRange("K11").numberFormat = [["dd/mm/yyyy"]];
        }
        const b5 = hoja.getRange("B5");
        b5.load("values");
        // Cuentas actuales de la hoja (A13:H200); se leen las fórmulas para no convertirlas en valores al volver a escribir
        const bloque = hoja.getRange("A" + PRIMERA + ":H" + ULTIMA);
        bloque.load("formulas");
        const notas = hoja.getRange("A" + PRIMERA + ":J" + ULTIMA);
        notas.load("formulas, values");
        await ctx.sync();
        if (r.creada || String(b5.values[0][0] || "").trim() === "") encabezadoEntidad(hoja);
        const f = bloque.formulas.map((x) => x.slice());
        const existentes = f.map((x) => textoCuenta(x[0]));
        const { plan, sinSitio } = planificarFilas(existentes, filas);
        plan.forEach((p) => {
          const fila = f[p.indice];
          fila[0] = p.fila.cuenta;
          if (p.fila.descripcion || p.nueva) fila[1] = p.fila.descripcion;
          CORTES.forEach((k) => {
            if (k.id in p.fila.saldos) fila[letraACol(k.col)] = p.fila.saldos[k.id];
          });
          if (p.nueva) r.nuevas++;
          else r.actualizadas++;
        });
        r.sinSitio = sinSitio;
        // Ref. (E, G) y Ajustes (I, J): solo se escribe la celda que difiere de lo guardado, así no se pierden fórmulas
        const ajustes = notas.formulas.map((x) => [x[8] == null ? "" : x[8], x[9] == null ? "" : x[9]]);
        let cambiaAjustes = false;
        plan.forEach((p) => {
          const nota = sumarias.notaDe(p.fila.cuenta);
          const guardado = notaCanonica(nota);
          CAMPOS_NOTA.forEach((c) => {
            const enHoja = canonico(c, (notas.values[p.indice] || [])[c.col]);
            if (enHoja === guardado[c.k] || (p.nueva && guardado[c.k] === "")) return;
            const v = guardado[c.k] === "" ? "" : nota[c.k];
            if (c.col < 8) f[p.indice][c.col] = v;
            else {
              ajustes[p.indice][c.col - 8] = v;
              cambiaAjustes = true;
            }
          });
        });
        hoja.getRange("A" + PRIMERA + ":A" + ULTIMA).numberFormat = "@"; // la cuenta como texto
        hoja.getRange("C" + PRIMERA + ":K" + ULTIMA).numberFormat = "#,##0.00;-#,##0.00";
        bloque.formulas = f;
        if (cambiaAjustes) hoja.getRange("I" + PRIMERA + ":J" + ULTIMA).formulas = ajustes;
        await vestirHoja(ctx, hoja, s.hoja);
        await ctx.sync();
      });
    } catch (e) {
      console.error("AuditX: no se pudo escribir la sumaria " + s.id, e);
      r.error = String(e && e.message ? e.message : e);
      r.ok = false;
      r.motivo = "error";
    }
  return r;
}

/* Como escribirSumaria, pero sin pisar lo escrito a mano que todavía no se ha traído al complemento. */
export async function escribirUna(id, opciones = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const s = SUMARIAS.find((x) => x.id === id);
  if (!s) return { ok: false, motivo: "no-existe" };
  return sincronia.escribirProtegido("SUM-" + s.id, () => escribirSumaria(s, opciones), opciones);
}

/* Escribe en las hojas de las sumarias que tengan cuentas asignadas (o solo las de «ids»). */
export async function escribirEnHojas({ ids = null } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const resultado = [];
  for (const s of SUMARIAS) {
    if (ids && !ids.includes(s.id)) continue;
    const cuentas = sumarias.filasDeSumaria(s.id).length;
    if (!cuentas) continue;
    const r = await escribirUna(s.id);
    resultado.push(r.hoja !== undefined || r.sinSitio ? r : { id: s.id, nombre: s.hoja.trim(), cuentas, creada: false, nuevas: 0, actualizadas: 0, sinSitio: [], error: r.error || "no se pudo escribir" });
  }
  const hechas = resultado.filter((r) => !r.error);
  if (hechas.length) {
    try {
      await Excel.run(async (ctx) => {
        const h = ctx.workbook.worksheets.getItemOrNullObject(SUMARIAS.find((s) => s.id === hechas[0].id).hoja);
        await ctx.sync();
        if (!h.isNullObject) h.activate();
        await ctx.sync();
      });
    } catch (e) {
      /* abrir la primera hoja es solo una comodidad */
    }
  }
  return { ok: true, hojas: resultado };
}

/* Cuáles de las 25 hojas «Sum» existen ya en el libro. */
export async function hojasExistentes() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let nombres = [];
    await Excel.run(async (ctx) => {
      const w = ctx.workbook.worksheets;
      w.load("items/name");
      await ctx.sync();
      nombres = w.items.map((x) => x.name);
    });
    return { ok: true, existentes: SUMARIAS.filter((s) => nombres.includes(s.hoja)).map((s) => s.id) };
  } catch (e) {
    console.error("AuditX: no se pudo consultar las hojas", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Crea (vacías, con su plantilla) las hojas que falten. Las que ya existen no se tocan. ids = null → las 25. */
export async function crearHojas(ids = null) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const creadas = [];
  const yaExistian = [];
  const fallas = [];
  for (const s of SUMARIAS) {
    if (ids && !ids.includes(s.id)) continue;
    try {
      await Excel.run(async (ctx) => {
        let hoja = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(s.hoja));
        await ctx.sync();
        if (!hoja.isNullObject) {
          yaExistian.push(s.id);
          return;
        }
        hoja = hojaSegura(ctx.workbook.worksheets.add(s.hoja));
        plantilla(hoja, s);
        encabezadoEntidad(hoja);
        const celda = { apertura: "C11", c1: "D11", c2: "F11", c3: "H11" };
        CORTES.forEach((k) => {
          const f = serialExcel(sumarias.fecha(k.id));
          if (f !== "") {
            const c = hoja.getRange(celda[k.id]);
            c.values = [[f]];
            c.numberFormat = [["dd/mm/yyyy"]];
          }
        });
        await vestirHoja(ctx, hoja, s.hoja);
        await ctx.sync();
        creadas.push(s.id);
      });
    } catch (e) {
      console.error("AuditX: no se pudo crear la hoja de la sumaria " + s.id, e);
      fallas.push(s.id);
    }
  }
  return { ok: fallas.length === 0, creadas, yaExistian, fallas };
}

export async function abrirHoja(id) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const s = SUMARIAS.find((x) => x.id === id);
  if (!s) return { ok: false, motivo: "no-existe" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(s.hoja));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, s.hoja);
      h.activate();
      await ctx.sync();
    });
    return hallada ? { ok: true } : { ok: false, motivo: "no-existe" };
  } catch (e) {
    console.error("AuditX: no se pudo abrir la hoja " + s.hoja, e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* ===================================================================== «EEFF- Paquete de Estados Fros» */

const TEXTOS_EEFF = [
  ["M3", "El propósito de este papel de trabajo es documentar  los balances que ha agregado el auditor durante el encargo, para disponer de ellos cuando lo considere necesario."],
  ["M11", '1. En el primer cuadro denominado "Balance Año anterior", se agregará automáticamente el balance del año anterior que usted configure desde el botón "Agregar Sumarias" '],
  ["M15", '2. En el segundo cuadro denominado "Balance Auditado", se agregará automáticamente el balance del corte de cierre del año auditado.'],
  ["M20", '3. En el tercer cuadro denominado "Balance Final EEFF" el auditor debe subir el balance final ajustado del encargo de auditoría realizado.'],
  ["M25", "Nota: Al ingresar a este papel de trabajo, la herramienta abrirá una ventana emergente donde usted debe indicar la fecha prevista de firma de los Estados Financieros; También cuenta con la opción de adjuntar como archivo el balance auditado final que se ubicará en el tercer cuadro (este cuadro debe ser diligenciado por el auditor, no se cargará automáticamente) - Ver paso 3 de estas instrucciones."],
];
const BLOQUES_EEFF = [
  { id: "apertura", cols: "A17:C", ini: "A", fin: "C" },
  { id: "c3", cols: "E17:G", ini: "E", fin: "G" },
];

function plantillaEEFF(h) {
  const unir = (r) => h.getRange(r).merge(false);
  h.getRange("B2").values = [["PAQUETE DE ESTADOS FINANCIEROS"]];
  unir("B2:G3");
  const t = h.getRange("B2:G3");
  t.format.fill.color = COLOR;
  t.format.font.color = "#FFFFFF";
  t.format.font.bold = true;
  t.format.font.size = 14;
  t.format.horizontalAlignment = "Center";
  t.format.verticalAlignment = "Center";
  h.getRange("A5:A7").values = [["Entidad (o cliente):"], ["Preparado por:"], ["Supervisado por:"]];
  h.getRange("D6:D7").values = [["Revisado por:"], ["Aprobado por:"]];
  h.getRange("G5").values = [["Referencia"]];
  h.getRange("G6").values = [["GEEFF"]];
  unir("G6:G7");
  h.getRange("A9").values = [["Fecha de generado Balance Auditado"]];
  unir("A9:B9");
  h.getRange("A10").values = [["Fecha prevista de firma de los EEFF"]];
  unir("A10:B10");
  h.getRange("A11").values = [["Fecha de generado Balance Final EEFF"]];
  unir("A11:B11");
  h.getRange("F9").values = [["Archivos cargados"]];
  unir("F9:G9");
  h.getRange("A9:B11").format.font.bold = true;
  h.getRange("F9:G9").format.font.bold = true;
  h.getRange("C9:C11").numberFormat = [["dd/mm/yyyy"], ["dd/mm/yyyy"], ["dd/mm/yyyy"]];
  [["A15", "A15:C15", "Balance Año Anterior"], ["E15", "E15:G15", "Balance Auditado"], ["I15", "I15:K15", "Balance Final EEFF"]].forEach(([c, r, x]) => {
    h.getRange(c).values = [[x]];
    unir(r);
    const g = h.getRange(r);
    g.format.font.bold = true;
    g.format.horizontalAlignment = "Center";
    g.format.fill.color = "#D9E1F2";
  });
  const enc = h.getRange("A16:K16");
  enc.values = [["Código", "Cuenta", "Saldo", "", "Código", "Cuenta", "Saldo", "", "Código", "Cuenta", "Saldo"]];
  ["A16:C16", "E16:G16", "I16:K16"].forEach((r) => {
    const g = h.getRange(r);
    g.format.fill.color = COLOR;
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
  });
  // Instrucciones (columna M), con los mismos textos del original
  h.getRange("M2").values = [["DESCRIPCIÓN"]];
  h.getRange("M9").values = [["INSTRUCCIONES DE USO"]];
  unir("M9:M10");
  ["M2", "M9"].forEach((c) => {
    const g = h.getRange(c);
    g.format.fill.color = COLOR;
    g.format.font.color = "#FFFFFF";
    g.format.font.bold = true;
    g.format.font.size = 14;
  });
  [["M3", "M3:M8"], ["M11", "M11:M14"], ["M15", "M15:M19"], ["M20", "M20:M24"], ["M25", "M25:M35"]].forEach(([c, r]) => {
    h.getRange(c).values = [[TEXTOS_EEFF.find((x) => x[0] === c)[1]]];
    unir(r);
    const g = h.getRange(r);
    g.format.wrapText = true;
    g.format.verticalAlignment = "Top";
  });
  h.getRange("A:A").format.columnWidth = 105;
  h.getRange("B:B").format.columnWidth = 250;
  h.getRange("C:C").format.columnWidth = 110;
  h.getRange("D:D").format.columnWidth = 24;
  h.getRange("E:E").format.columnWidth = 105;
  h.getRange("F:F").format.columnWidth = 250;
  h.getRange("G:G").format.columnWidth = 110;
  h.getRange("H:H").format.columnWidth = 24;
  h.getRange("I:I").format.columnWidth = 105;
  h.getRange("J:J").format.columnWidth = 250;
  h.getRange("K:K").format.columnWidth = 110;
  h.getRange("L:L").format.columnWidth = 24;
  h.getRange("M:M").format.columnWidth = 360;
  h.freezePanes.freezeRows(16);
}

/* Crea el papel EEFF si no existe y escribe los dos balances: año anterior (A17:C) y auditado (E17:G, con la fecha de generado en C9).
 * Solo toca los cuadros de los que hay balance cargado; el «Balance Final EEFF» (I:K) lo diligencia el auditor y no se toca. */
export async function escribirEEFF({ activar = false } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const d = sumarias.paraEEFF();
  const r = { ok: true, creada: false, anterior: d.anterior.length, auditado: d.auditado.length, faltaAnterior: !d.anterior.length, faltaAuditado: !d.auditado.length };
  if (!d.anterior.length && !d.auditado.length) return { ...r, ok: false, motivo: "sin-datos" };
  try {
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_EEFF));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_EEFF));
        r.creada = true;
        plantillaEEFF(h);
        encabezadoEntidad(h);
      } else {
        const b5 = h.getRange("B5");
        b5.load("values");
        await ctx.sync();
        if (String(b5.values[0][0] || "").trim() === "") encabezadoEntidad(h);
      }
      h.visibility = "Visible";
      const poner = (bloque, filas) => {
        const rango = h.getRange(bloque.cols + ULTIMA_EEFF);
        rango.clear("Contents");
        const n = filas.length;
        if (!n) return;
        const destino = h.getRange(bloque.ini + "17:" + bloque.fin + (16 + n));
        destino.numberFormat = filas.map(() => ["@", "@", "#,##0.00;-#,##0.00"]);
        destino.values = filas.map((f) => [f.cuenta, f.descripcion || "", f.saldo]);
      };
      if (d.anterior.length) poner(BLOQUES_EEFF[0], d.anterior);
      if (d.auditado.length) {
        poner(BLOQUES_EEFF[1], d.auditado);
        const f = serialExcel(d.fecha);
        if (f !== "") {
          h.getRange("C9").values = [[f]];
          h.getRange("C9").numberFormat = [["dd/mm/yyyy"]];
        }
      }
      await vestirHoja(ctx, h, HOJA_EEFF);
      if (activar) h.activate();
      await ctx.sync();
    });
    return r;
  } catch (e) {
    console.error("AuditX: no se pudo escribir el papel «" + HOJA_EEFF + "»", e);
    return { ...r, ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Al borrar un corte: si era el del año anterior o el del cierre, se vacía su cuadro en el papel EEFF (si el papel existe). */
export async function limpiarCorteEEFF(corteId) {
  const b = BLOQUES_EEFF.find((x) => x.id === corteId);
  if (!b) return { ok: true, limpio: false };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let limpio = false;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_EEFF));
      await ctx.sync();
      if (h.isNullObject) return;
      h.getRange(b.cols + ULTIMA_EEFF).clear("Contents");
      if (corteId === "c3") h.getRange("C9").clear("Contents");
      await ctx.sync();
      limpio = true;
    });
    return { ok: true, limpio };
  } catch (e) {
    console.error("AuditX: no se pudo vaciar el papel EEFF", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export async function abrirEEFF() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let hallada = true;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_EEFF));
      await ctx.sync();
      if (h.isNullObject) {
        hallada = false;
        return;
      }
      h.visibility = "Visible";
      await vestirHoja(ctx, h, HOJA_EEFF);
      h.activate();
      await ctx.sync();
    });
    return hallada ? { ok: true } : { ok: false, motivo: "no-existe" };
  } catch (e) {
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Como el botón «eliminar sumarias» del original: vacía la columna del corte en las hojas que existan. */
export async function limpiarCorteEnHojas(corteId) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const k = CORTES.find((c) => c.id === corteId);
  if (!k) return { ok: false, motivo: "corte" };
  let n = 0;
  const fallas = [];
  for (const s of SUMARIAS) {
    try {
      await Excel.run(async (ctx) => {
        const hoja = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(s.hoja));
        await ctx.sync();
        if (hoja.isNullObject) return;
        hoja.getRange(k.col + PRIMERA + ":" + k.col + ULTIMA).clear("Contents");
        await ctx.sync();
        n++;
      });
    } catch (e) {
      console.error("AuditX: no se pudo limpiar " + s.id, e);
      fallas.push(s.id);
    }
  }
  return { ok: fallas.length === 0, hojas: n, fallas };
}

export default { HOJA_BALANCE, HOJA_EEFF, escribirEEFF, limpiarCorteEEFF, abrirEEFF, abrirHojaBalance, leerHojaBalance, escribirEnHojas, escribirUna, limpiarCorteEnHojas, serialExcel, hojasExistentes, crearHojas, abrirHoja };
