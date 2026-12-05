/*
 * AuditX — Hojas de las sumarias
 *
 *   «Balance para Sumarias»   hoja donde se pega el balance de prueba (Cuenta | Descripción | Saldo)
 *   «Sum A… Sum Z»            una hoja por sumaria, con la plantilla del original: encabezado, fechas en la fila 11 y las cuentas desde la fila 13
 *
 * Las hojas «Sum» se crean si no existen y, si ya existen, solo se tocan las cuentas y los saldos de los cortes cargados:
 * lo que el auditor escribió en Ref. y en Ajustes/Reclasificaciones no se borra. Una cuenta que ya está se actualiza en su fila;
 * una nueva va en la primera fila libre (igual que el original). Máximo 188 cuentas por sumaria (filas 13 a 200).
 */

import sumarias, { SUMARIAS, CORTES, MAX_FILAS_BALANCE, MAX_FILAS_SUMARIA, textoCuenta, planificarFilas } from "./sumarias.js";
import proyecto from "./proyecto.js";

/* global Excel */

export const HOJA_BALANCE = "Balance para Sumarias";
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
      let hoja = ctx.workbook.worksheets.getItemOrNullObject(HOJA_BALANCE);
      await ctx.sync();
      if (hoja.isNullObject) {
        hoja = ctx.workbook.worksheets.add(HOJA_BALANCE);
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
      const hoja = ctx.workbook.worksheets.getItemOrNullObject(HOJA_BALANCE);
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

/* Escribe en las hojas de las sumarias que tengan cuentas asignadas (o solo las de «ids»). */
export async function escribirEnHojas({ ids = null } = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const resultado = [];
  for (const s of SUMARIAS) {
    if (ids && !ids.includes(s.id)) continue;
    const filas = sumarias.filasDeSumaria(s.id);
    if (!filas.length) continue;
    const r = { id: s.id, nombre: s.hoja.trim(), cuentas: filas.length, creada: false, nuevas: 0, actualizadas: 0, sinSitio: [], error: "" };
    try {
      await Excel.run(async (ctx) => {
        let hoja = ctx.workbook.worksheets.getItemOrNullObject(s.hoja);
        await ctx.sync();
        if (hoja.isNullObject) {
          hoja = ctx.workbook.worksheets.add(s.hoja);
          r.creada = true;
          plantilla(hoja, s);
        }
        hoja.visibility = "Visible";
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
        hoja.getRange("A" + PRIMERA + ":A" + ULTIMA).numberFormat = "@"; // la cuenta como texto
        hoja.getRange("C" + PRIMERA + ":K" + ULTIMA).numberFormat = "#,##0.00;-#,##0.00";
        bloque.formulas = f;
        await ctx.sync();
      });
    } catch (e) {
      console.error("AuditX: no se pudo escribir la sumaria " + s.id, e);
      r.error = String(e && e.message ? e.message : e);
    }
    resultado.push(r);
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
        let hoja = ctx.workbook.worksheets.getItemOrNullObject(s.hoja);
        await ctx.sync();
        if (!hoja.isNullObject) {
          yaExistian.push(s.id);
          return;
        }
        hoja = ctx.workbook.worksheets.add(s.hoja);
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
      const h = ctx.workbook.worksheets.getItemOrNullObject(s.hoja);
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
    console.error("AuditX: no se pudo abrir la hoja " + s.hoja, e);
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
        const hoja = ctx.workbook.worksheets.getItemOrNullObject(s.hoja);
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

export default { HOJA_BALANCE, abrirHojaBalance, leerHojaBalance, escribirEnHojas, limpiarCorteEnHojas, serialExcel, hojasExistentes, crearHojas, abrirHoja };
