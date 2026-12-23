/*
 * AuditX — Marcas de Auditoría (M1-02)
 *
 * En el VBA eran dos formularios (UserForm22: lista de marcas, doble clic para poner la marca en la celda; UserForm14: editar una marca)
 * sobre la lista «tickmark» de «Hoja Control» (B380:D405: símbolo, nombre y veces usada) y la hoja oculta «Resumen Marcas Auditoría»,
 * donde cada marca tiene una columna con las celdas (hoja y dirección) en las que se usó.
 * Aquí la lista de marcas y sus ubicaciones viven en el complemento; la marca se escribe en la celda seleccionada (negrita, roja,
 * Calibri 12, igual que el original) y se registra sola su ubicación. La hoja de resumen se crea o actualiza desde el complemento.
 * Evento: «auditx:marcas-cambio»
 */

import { vestirHoja } from "./logo.js";
import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";
import proyecto from "./proyecto.js";
import sincronia from "./sincronia.js";
import { hojaSegura } from "./texto-seguro.js";

/* global document, Excel */

export const HOJA_RESUMEN = "Resumen Marcas Auditoría";
export const MAX_MARCAS = 26; // B380:D405 en el original (columnas B–AA del resumen)
export const MAX_UBICACIONES = 192; // filas 9–200 del resumen
export const FILA_1 = 9;
export const LARGO_NOMBRE = 60;

/* Las 19 marcas que trae el original; las otras 7 posiciones quedan libres para marcas propias. */
export const PREDEFINIDAS = [
  ["ǂ", "Diferencias"], ["ǁ", "Por indagar"], ["∫", "Pendiente Registro"], ["∑", "Sumado"], ["∆", "Conciliado"], ["∏", "Solicitud Inspección Física"], ["ℓ", "Sin documentos soportes"],
  ["₼", "Inspecionado"], ["₸", "Cruzado contabilidad"], ["Ʊ", "Circularizado"], ["˥", "Sin confirmación de circularización"], ["✓", "Cumple"], ["Ɵ", "No aplica"], ["✗", "No cumple"],
  ["ȸ", "Indagado a administración"], ["±", "Cálculo verificado"], ["⍻", "Segregacion de funciones"], ["‼", "Revisado"], ["҂", "Valor aproximado"],
];

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/marcas/v1", claveLocal: "auditx.marcas.v1", raiz: "marcas" });

const sembrar = () =>
  Array.from({ length: MAX_MARCAS }, (_, i) => {
    const p = PREDEFINIDAS[i];
    return { id: "M" + String(i + 1).padStart(2, "0"), simbolo: p ? p[0] : "", nombre: p ? p[1] : "", predefinida: !!p, usos: 0, ubicaciones: [] };
  });

let datos = { marcas: sembrar() };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = (detail = {}) => document.dispatchEvent(new CustomEvent("auditx:marcas-cambio", { detail }));

export async function iniciar() {
  const g = await Almacen.cargar();
  const base = sembrar();
  if (g && Array.isArray(g.marcas)) {
    g.marcas.forEach((m) => {
      const b = base.find((x) => x.id === m.id);
      if (b) Object.assign(b, { simbolo: String(m.simbolo || ""), nombre: String(m.nombre || ""), usos: Number(m.usos) || 0, ubicaciones: Array.isArray(m.ubicaciones) ? m.ubicaciones : [] });
    });
  }
  datos = { marcas: base };
}

const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const norm = (s) => String(s || "").trim().toLowerCase();
const largo = (s) => Array.from(String(s || "")).length;

/* ---------- consultas ---------- */
export const lista = () => copia(datos.marcas);
export const definidas = () => copia(datos.marcas.filter((m) => m.simbolo));
export const obtener = (id) => copia(datos.marcas.find((m) => m.id === id) || null);
export const porSimbolo = (s) => copia(datos.marcas.find((m) => m.simbolo && m.simbolo === s) || null);
export const libres = () => datos.marcas.filter((m) => !m.simbolo).length;
export const totalUbicaciones = () => datos.marcas.reduce((n, m) => n + m.ubicaciones.length, 0);
export const clave = (hoja, celda) => hoja + "\n" + celda;

/* ---------- editar la lista ---------- */
function validar(c, id) {
  const simbolo = String(c.simbolo == null ? "" : c.simbolo).trim();
  const nombre = String(c.nombre == null ? "" : c.nombre).trim();
  if (!simbolo) return { error: "Escriba el símbolo de la marca." };
  if (largo(simbolo) > 1) return { error: "La marca de auditoría solo puede contener un caractér." };
  if (!nombre) return { error: "Escriba el nombre de la marca." };
  if (largo(nombre) > LARGO_NOMBRE) return { error: "El nombre admite hasta " + LARGO_NOMBRE + " caracteres." };
  if (datos.marcas.some((m) => m.id !== id && m.simbolo && (m.simbolo === simbolo || norm(m.nombre) === norm(nombre)))) return { error: "Ya existe una marca con ese símbolo o con ese nombre, por favor verifique." };
  return { simbolo, nombre };
}

/* Cambia una marca (con «id») o la agrega en la primera posición libre (sin «id»). */
export async function guardarMarca(campos, { por, id = "" } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  let m = id ? datos.marcas.find((x) => x.id === id) : datos.marcas.find((x) => !x.simbolo);
  if (!m) return { ok: false, error: id ? "Esa marca ya no existe." : "Ya están las " + MAX_MARCAS + " marcas; quite una propia para agregar otra." };
  const { simbolo, nombre, error } = validar(campos || {}, m.id);
  if (error) return { ok: false, error };
  const nueva = !m.simbolo;
  m.simbolo = simbolo;
  m.nombre = nombre;
  await persistir();
  avisar({ accion: nueva ? "agregar" : "cambiar", id: m.id });
  return { ok: true, marca: copia(m), nueva };
}

/* Solo se pueden quitar las marcas propias (las 19 del original se pueden cambiar, no quitar). */
export async function quitarMarca(id, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const m = datos.marcas.find((x) => x.id === id);
  if (!m || !m.simbolo) return { ok: false, error: "Esa marca ya no existe." };
  if (m.predefinida) return { ok: false, error: "Las marcas que trae AuditX se pueden cambiar, pero no quitar." };
  m.simbolo = "";
  m.nombre = "";
  m.usos = 0;
  m.ubicaciones = [];
  await persistir();
  avisar({ accion: "quitar", id });
  return { ok: true };
}

/* ---------- ubicaciones ---------- */
/* Anota dónde se usó una marca (si ya está anotada no la repite). Devuelve «llena» si la marca ya tiene las 192 ubicaciones. */
export async function registrarUbicacion(id, hoja, celda, { sumarUso = false } = {}) {
  const m = datos.marcas.find((x) => x.id === id);
  if (!m || !m.simbolo) return { ok: false, error: "Esa marca no existe." };
  const k = clave(hoja, celda);
  let nueva = false;
  let llena = false;
  if (!m.ubicaciones.includes(k)) {
    if (m.ubicaciones.length >= MAX_UBICACIONES) llena = true;
    else {
      m.ubicaciones.push(k);
      nueva = true;
    }
  }
  if (sumarUso) m.usos += 1;
  if (nueva || sumarUso) {
    await persistir();
    avisar({ accion: "ubicacion", id });
  }
  return { ok: true, nueva, llena };
}

const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
async function leerCelda() {
  let r = null;
  await Excel.run(async (ctx) => {
    const c = ctx.workbook.getSelectedRange().getCell(0, 0);
    c.load(["address", "values"]);
    c.worksheet.load("name");
    await ctx.sync();
    r = { hoja: c.worksheet.name, celda: String(c.address).split("!").pop(), valor: c.values && c.values[0] ? String(c.values[0][0] == null ? "" : c.values[0][0]) : "" };
  });
  return r;
}

/* Pone la marca en la celda seleccionada (negrita, roja, Calibri 12) y anota su ubicación. Si la celda tiene otra cosa, pide confirmar. */
export async function ponerEnCelda(id, { reemplazar = false, por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const m = datos.marcas.find((x) => x.id === id);
  if (!m || !m.simbolo) return { ok: false, error: "Esa marca no existe." };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel", error: "Fuera de Excel no se puede poner la marca en una celda." };
  try {
    let res = null;
    await Excel.run(async (ctx) => {
      const c = ctx.workbook.getSelectedRange().getCell(0, 0);
      c.load(["address", "values"]);
      c.worksheet.load("name");
      await ctx.sync();
      const previo = c.values && c.values[0] ? String(c.values[0][0] == null ? "" : c.values[0][0]) : "";
      const hoja = c.worksheet.name;
      const celda = String(c.address).split("!").pop();
      const esMarca = datos.marcas.some((x) => x.simbolo && x.simbolo === previo);
      if (previo !== "" && !esMarca && !reemplazar) {
        res = { ok: false, confirmar: true, hoja, celda, previo, error: "La celda " + celda + " ya tiene «" + previo.slice(0, 60) + "»." };
        return;
      }
      c.values = [[m.simbolo]];
      c.format.font.bold = true;
      c.format.font.color = "#FF0000";
      c.format.font.name = "Calibri";
      c.format.font.size = 12;
      await ctx.sync();
      res = { ok: true, hoja, celda };
    });
    if (res.ok) {
      const u = await registrarUbicacion(id, res.hoja, res.celda, { sumarUso: true });
      res.llena = u.llena;
    }
    return res;
  } catch (e) {
    console.error("AuditX: no se pudo poner la marca en la celda", e);
    return { ok: false, motivo: "error", error: "No se pudo escribir en la celda (¿la hoja está protegida?)." };
  }
}

/* Si la celda seleccionada ya tiene una marca (escrita a mano), anota su ubicación en el resumen (como hacía el original al cerrar el formulario). */
export async function registrarCeldaSeleccionada({ por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel", error: "Esto solo funciona dentro de Excel." };
  try {
    const c = await leerCelda();
    const m = datos.marcas.find((x) => x.simbolo && x.simbolo === c.valor);
    if (!m) return { ok: false, error: "La celda " + c.celda + " no tiene ninguna de las marcas de auditoría." };
    const u = await registrarUbicacion(m.id, c.hoja, c.celda);
    return { ok: true, marca: copia(m), hoja: c.hoja, celda: c.celda, nueva: u.nueva, llena: u.llena };
  } catch (e) {
    return { ok: false, motivo: "error", error: "No se pudo leer la celda." };
  }
}

export async function quitarUbicaciones(id, claves) {
  const m = datos.marcas.find((x) => x.id === id);
  if (!m) return { ok: false, error: "Esa marca no existe." };
  m.ubicaciones = m.ubicaciones.filter((u) => !claves.includes(u));
  await persistir();
  avisar({ accion: "ubicacion", id });
  return { ok: true };
}

/* ---------- hoja de resumen ---------- */
export const letraColumna = (n) => {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const colMarca = (i) => letraColumna(i + 2); // M01 → B

function plantilla(h) {
  const e = proyecto.encabezado();
  h.getRange("A1").values = [["RESUMEN MARCAS DE AUDITORÍA"]];
  h.getRange("A1").format.font.bold = true;
  h.getRange("A1").format.font.size = 14;
  h.getRange("B5:E5").values = [[e.entidad || "", e.nit ? "ID. " + e.nit : "", e.desde ? "Período de auditoría de: " + e.desde : "", e.hasta ? "Hasta: " + e.hasta : ""]];
  h.getRange("A7:A9").values = [["Marca"], ["Conteo"], ["Ubicaciones:"]];
  h.getRange("A:A").format.columnWidth = 90;
  h.getRange("B:AA").format.columnWidth = 120;
  const c = h.getRange("B6:AA7");
  c.format.fill.color = "#0F1A2C";
  c.format.font.color = "#FFFFFF";
  c.format.font.bold = true;
  c.format.wrapText = true;
  c.format.horizontalAlignment = "Center";
}

/* Crea (si no existe) y actualiza la hoja de resumen: nombres, símbolos, conteo y ubicaciones. No borra lo que ya hubiera en las ubicaciones. */
export async function llevarAHoja(opciones = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  return sincronia.escribirProtegido("MARCAS", () => escribirResumen(opciones), opciones);
}

async function escribirResumen({ activar = true, sincronizada = false, forzar = false } = {}) {
  const marcas = copia(datos.marcas);
  try {
    let creada = false;
    let agregadas = 0;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RESUMEN));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_RESUMEN));
        plantilla(h);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      h.getRange("B6:AA6").values = [marcas.map((m) => m.nombre)];
      h.getRange("B7:AA7").values = [marcas.map((m) => m.simbolo)];
      h.getRange("B8:AA8").formulas = [marcas.map((_, i) => "=COUNTA(" + colMarca(i) + FILA_1 + ":" + colMarca(i) + (FILA_1 + MAX_UBICACIONES - 1) + ")")];
      const bloque = h.getRange("B" + FILA_1 + ":AA" + (FILA_1 + MAX_UBICACIONES - 1));
      bloque.load("values");
      await ctx.sync();
      const v = bloque.values.map((f) => f.slice());
      marcas.forEach((m, i) => {
        // la hoja ya enlazada refleja el complemento: se quitan las ubicaciones que aquí ya no están
        if (sincronizada || forzar || !m.simbolo) {
          const quedan = v.map((f) => String(f[i] == null ? "" : f[i])).filter((u) => m.ubicaciones.includes(u));
          v.forEach((f, j) => (f[i] = quedan[j] || ""));
        }
        const ya = new Set(v.map((f) => String(f[i] == null ? "" : f[i])).filter(Boolean));
        m.ubicaciones.forEach((u) => {
          if (ya.has(u)) return;
          const fila = v.findIndex((f) => f[i] === "" || f[i] == null);
          if (fila < 0) return;
          v[fila][i] = u;
          ya.add(u);
          agregadas++;
        });
      });
      bloque.values = v;
      bloque.format.wrapText = true;
      bloque.format.verticalAlignment = "Top";
      await vestirHoja(ctx, h, HOJA_RESUMEN);
      if (activar) h.activate();
      await ctx.sync();
    });
    return { ok: true, creada, agregadas, total: totalUbicaciones() };
  } catch (e) {
    console.error("AuditX: no se pudo escribir el resumen de marcas", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export function _reiniciar() {
  datos = { marcas: sembrar() };
}

export default {
  HOJA_RESUMEN, MAX_MARCAS, MAX_UBICACIONES, PREDEFINIDAS, iniciar, lista, definidas, obtener, porSimbolo, libres, totalUbicaciones, clave, guardarMarca, quitarMarca,
  registrarUbicacion, quitarUbicaciones, ponerEnCelda, registrarCeldaSeleccionada, letraColumna, llevarAHoja,
};
