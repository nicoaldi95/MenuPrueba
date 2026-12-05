/*
 * AuditX — Adjuntar archivo (M2-11, camino «Documentación» de UserForm36)
 *
 * En el VBA: se elegía la carpeta de «Documentos Adjuntos» (Pre-Planificación, Planificación, Controles, Sustantivas, Impuestos,
 * Finalización, Otra Info Cliente, Informes, Especiales, u otra carpeta), se escogía el archivo, se copiaba a esa carpeta y, si se
 * quería, se dejaba en una celda del papel un enlace al archivo con el nombre de una referencia.
 * El camino «Comunicación» abría el registro de comunicaciones (ver comunicaciones.js).
 *
 * Aquí el registro de adjuntos vive en el complemento y el enlace se puede dejar en la celda seleccionada del papel.
 * El archivo NO se copia desde el complemento (Office.js no escribe en el disco): se registra su nombre y su enlace.
 * Si no hay enlace, se usa la ruta relativa «Documentos Adjuntos\<carpeta>\<archivo>» (la copia real queda para el backend).
 * Evento: «auditx:adjuntos-cambio»
 */

import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";

/* global document, Excel */

export const CARPETAS = ["Pre-Planificación", "Planificación", "Controles", "Sustantivas", "Impuestos", "Finalización", "Otra Info Cliente", "Informes", "Especiales"];
export const LARGOS = { nombre: 200, descripcion: 500, enlace: 500, referencia: 120, carpeta: 80 };
export const MAX_ADJUNTOS = 2000;

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/adjuntos/v1", claveLocal: "auditx.adjuntos.v1", raiz: "adjuntos" });

let datos = { adjuntos: [] };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = () => document.dispatchEvent(new CustomEvent("auditx:adjuntos-cambio"));

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = { adjuntos: g && Array.isArray(g.adjuntos) ? g.adjuntos : [] };
}

const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const quien = (pid) => {
  const x = flujo.persona(pid);
  return x ? { id: x.id, nombre: x.nombre, cargo: x.cargo } : { id: pid, nombre: "Desconocido", cargo: "" };
};

/* Ruta relativa al libro, como la dejaba el original dentro de «Documentos Adjuntos». */
export const rutaRelativa = (carpeta, nombre) => "Documentos Adjuntos\\" + carpeta + "\\" + nombre;
/* ¿Es un enlace que Excel puede abrir tal cual? */
export const esEnlace = (s) => /^(https?:\/\/|\\\\|[A-Za-z]:\\|mailto:)/i.test(s || "");

function validar(c) {
  const v = {
    carpeta: String(c.carpeta || "").trim(),
    nombre: String(c.nombre || "").trim(),
    descripcion: String(c.descripcion || "").trim(),
    enlace: String(c.enlace || "").trim(),
    papel: String(c.papel || "").trim(),
    tamano: Number.isFinite(c.tamano) && c.tamano >= 0 ? Math.round(c.tamano) : 0,
  };
  if (!v.carpeta) return { error: "Elija la carpeta donde queda el archivo." };
  if (v.carpeta.length > LARGOS.carpeta) return { error: "El nombre de la carpeta admite hasta " + LARGOS.carpeta + " caracteres." };
  if (/[<>:"|?*]/.test(v.carpeta) || /^[\\/]|\.\./.test(v.carpeta)) return { error: "El nombre de la carpeta no es válido." };
  if (!v.nombre) return { error: "Elija el archivo o escriba su nombre." };
  if (/[\\/<>:"|?*]/.test(v.nombre)) return { error: "El nombre del archivo no puede llevar \\ / : * ? \" < > |." };
  if (v.nombre.length > LARGOS.nombre) return { error: "El nombre del archivo admite hasta " + LARGOS.nombre + " caracteres." };
  if (v.descripcion.length > LARGOS.descripcion) return { error: "La descripción admite hasta " + LARGOS.descripcion + " caracteres." };
  if (v.enlace.length > LARGOS.enlace) return { error: "El enlace admite hasta " + LARGOS.enlace + " caracteres." };
  return { v };
}

export async function crear(campos, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo; no puede adjuntar archivos." };
  const r = validar(campos || {});
  if (r.error) return { ok: false, error: r.error };
  if (datos.adjuntos.length >= MAX_ADJUNTOS) return { ok: false, error: "Ya hay " + MAX_ADJUNTOS + " archivos adjuntos registrados." };
  const dup = datos.adjuntos.find((x) => x.carpeta === r.v.carpeta && x.nombre.toLowerCase() === r.v.nombre.toLowerCase());
  const no = datos.adjuntos.reduce((m, x) => Math.max(m, x.no), 0) + 1;
  const a = { no, ...r.v, enlaceFinal: r.v.enlace || rutaRelativa(r.v.carpeta, r.v.nombre), referencias: [], registro: { por: quien(por), fecha: new Date().toISOString() } };
  datos.adjuntos.push(a);
  await persistir();
  avisar();
  return { ok: true, adjunto: copia(a), repetido: !!dup };
}

export function lista({ texto = "", carpeta = "", papel = "" } = {}) {
  const t = texto.trim().toLowerCase();
  return copia(datos.adjuntos)
    .filter((a) => (!carpeta || a.carpeta === carpeta) && (!papel || a.papel === papel))
    .filter((a) => !t || [a.nombre, a.descripcion, a.enlace, a.papel, a.carpeta].join(" ").toLowerCase().includes(t))
    .sort((a, b) => b.registro.fecha.localeCompare(a.registro.fecha) || b.no - a.no);
}
export const total = () => datos.adjuntos.length;
export const obtener = (no) => {
  const a = datos.adjuntos.find((x) => x.no === no);
  return a ? copia(a) : null;
};
export const porCarpeta = () => {
  const r = {};
  datos.adjuntos.forEach((a) => (r[a.carpeta] = (r[a.carpeta] || 0) + 1));
  return r;
};

/* Quitar del registro (no borra el archivo): quien lo adjuntó o quien aprueba. */
export const puedeQuitar = (a, pid) => !!a && activo(pid) && (a.registro.por.id === pid || flujo.puedeAdministrar(pid));
export async function quitar(no, { por } = {}) {
  const i = datos.adjuntos.findIndex((x) => x.no === no);
  if (i < 0) return { ok: false, error: "No se encontró el adjunto." };
  if (!puedeQuitar(datos.adjuntos[i], por)) return { ok: false, error: "Solo quien adjuntó el archivo o quien aprueba puede quitarlo del registro." };
  datos.adjuntos.splice(i, 1);
  await persistir();
  avisar();
  return { ok: true };
}

/* ------------------------------------------------------------------ referenciar en una celda del papel */

const sinExcel = () => typeof Excel === "undefined" || !Excel.run;

/* Celda seleccionada ahora: { hoja, celda, valor } (si hay varias celdas, la primera). */
export async function celdaSeleccionada() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let r = null;
    await Excel.run(async (ctx) => {
      const sel = ctx.workbook.getSelectedRange();
      const c = sel.getCell(0, 0);
      c.load(["address", "values"]);
      c.worksheet.load("name");
      await ctx.sync();
      const dir = String(c.address).split("!").pop();
      r = { hoja: c.worksheet.name, celda: dir, valor: c.values && c.values[0] ? String(c.values[0][0] == null ? "" : c.values[0][0]) : "" };
    });
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Deja en la celda seleccionada un enlace al archivo con el texto de la referencia. Si la celda ya tiene otra cosa, pide confirmar. */
export async function referenciar(no, { referencia, reemplazar = false, por } = {}) {
  const a = datos.adjuntos.find((x) => x.no === no);
  if (!a) return { ok: false, error: "No se encontró el adjunto." };
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const ref = String(referencia || "").trim();
  if (!ref) return { ok: false, error: "Escriba el nombre de la referencia." };
  if (ref.length > LARGOS.referencia) return { ok: false, error: "La referencia admite hasta " + LARGOS.referencia + " caracteres." };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel", error: "Fuera de Excel no se puede dejar el enlace en una celda." };
  try {
    let res = null;
    await Excel.run(async (ctx) => {
      const sel = ctx.workbook.getSelectedRange();
      const c = sel.getCell(0, 0);
      c.load(["address", "values"]);
      c.worksheet.load("name");
      await ctx.sync();
      const previo = c.values && c.values[0] ? String(c.values[0][0] == null ? "" : c.values[0][0]) : "";
      const hoja = c.worksheet.name;
      const celda = String(c.address).split("!").pop();
      if (previo !== "" && previo !== ref && !reemplazar) {
        res = { ok: false, confirmar: true, hoja, celda, previo, error: "La celda " + celda + " ya tiene «" + previo.slice(0, 60) + "»." };
        return;
      }
      c.hyperlink = { address: a.enlaceFinal, textToDisplay: ref, screenTip: a.nombre };
      await ctx.sync();
      res = { ok: true, hoja, celda };
    });
    if (res.ok) {
      a.referencias.push({ hoja: res.hoja, celda: res.celda, texto: ref, fecha: new Date().toISOString(), por: quien(por) });
      await persistir();
      avisar();
    }
    return res;
  } catch (e) {
    console.error("AuditX: no se pudo dejar el enlace en la celda", e);
    return { ok: false, motivo: "error", error: "No se pudo escribir en la celda (¿la hoja está protegida?)." };
  }
}

export function _reiniciar() {
  datos = { adjuntos: [] };
}

export default { CARPETAS, iniciar, crear, lista, total, obtener, porCarpeta, quitar, puedeQuitar, celdaSeleccionada, referenciar, rutaRelativa, esEnlace };
