/*
 * AuditX — Registro de comunicaciones (hoja «Registro Comunicaciones», referencia RC; UserForm55 del VBA)
 *
 * En el VBA: un formulario pedía fecha, remitente, destinatario, asunto, observaciones y un archivo; copiaba el archivo a
 * «Documentos Adjuntos\\Comunicaciones» y agregaba una fila a la hoja RC con un enlace al archivo.
 * Aquí el registro vive en el complemento (formulario, búsqueda, corrección) y se puede llevar a la hoja de Excel
 * «Registro Comunicaciones» —la del papel RC, para imprimir o firmar— con «Actualizar hoja».
 * El archivo no se copia desde el complemento: se registra su enlace o nombre (copiarlo es parte del backend).
 * Evento emitido: «auditx:comunicaciones-cambio»
 */

import { vestirHoja } from "./logo.js";
import flujo from "./flujo.js";
import proyecto from "./proyecto.js";
import { crearAlmacen } from "./almacen.js";
import sincronia from "./sincronia.js";
import { leerFilasRC, firmaFilas, firmaDatosRC, planificar, escrituraRC } from "./comunicaciones-hoja.js";
import { hojaSegura } from "./texto-seguro.js";

/* global document, Excel */

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/comunicaciones/v1", claveLocal: "auditx.comunicaciones.v1", raiz: "comunicaciones" });

export const HOJA_RC = "Registro Comunicaciones";
export const FILA_TITULOS = 14;
export const FILA_1 = 15;
export const MAX_FILAS = 144; // filas 15–158 de la plantilla original
export const LARGOS = { texto: 120, observaciones: 1000, enlace: 500 };
const ID_ENLACE = "rc";
const TEXTO_BLOQUEO = "La hoja «Registro Comunicaciones» tiene cambios que el complemento todavía no trae. Tráigalos primero (botón «Traer cambios de la hoja»).";

let datos = { comunicaciones: [], firmaHoja: null };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = () => document.dispatchEvent(new CustomEvent("auditx:comunicaciones-cambio"));

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = {
    comunicaciones: g && Array.isArray(g.comunicaciones) ? g.comunicaciones : [],
    firmaHoja: g && typeof g.firmaHoja === "string" ? g.firmaHoja : null,
  };
  sincronia.registrar({
    id: ID_ENLACE,
    etiqueta: "Registro de comunicaciones",
    hoja: HOJA_RC,
    leer: leerParaEnlace,
    firmar: firmaDatosRC,
    ultima: () => datos.firmaHoja,
    fijarUltima: (f) => {
      datos.firmaHoja = f;
      persistir();
    },
    vacio: (d) => !d.filas.length,
    aplicar: (d, op) => importar(d, op),
  });
}

const esFecha = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(a, mes - 1, d);
  return f.getFullYear() === a && f.getMonth() === mes - 1 && f.getDate() === d;
};
const quien = (pid) => {
  const x = flujo.persona(pid);
  return x ? { id: x.id, nombre: x.nombre, cargo: x.cargo } : { id: pid, nombre: "Desconocido", cargo: "" };
};

/* Lista ordenada por fecha de la comunicación (la más reciente primero). Filtros: texto, desde, hasta. */
export function lista({ texto = "", desde = "", hasta = "" } = {}) {
  const t = texto.trim().toLowerCase();
  return copia(datos.comunicaciones)
    .filter((c) => (!desde || c.fecha >= desde) && (!hasta || c.fecha <= hasta))
    .filter((c) => !t || [c.remitente, c.destinatario, c.asunto, c.observaciones, c.enlace].join(" ").toLowerCase().includes(t))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.no - a.no);
}
export const total = () => datos.comunicaciones.length;

function validar(c) {
  const v = {
    fecha: String(c.fecha || "").trim(),
    remitente: String(c.remitente || "").trim(),
    destinatario: String(c.destinatario || "").trim(),
    asunto: String(c.asunto || "").trim(),
    observaciones: String(c.observaciones || "").trim(),
    enlace: String(c.enlace || "").trim(),
  };
  if (!v.fecha) return { error: "Escriba la fecha de la comunicación." };
  if (!esFecha(v.fecha)) return { error: "Por favor ingrese una fecha válida." };
  if (!v.remitente) return { error: "Escriba el remitente." };
  if (!v.destinatario) return { error: "Escriba el destinatario." };
  if (!v.asunto) return { error: "Escriba el asunto." };
  if (v.remitente.length > LARGOS.texto || v.destinatario.length > LARGOS.texto || v.asunto.length > LARGOS.texto) return { error: "Remitente, destinatario y asunto admiten hasta " + LARGOS.texto + " caracteres." };
  if (v.observaciones.length > LARGOS.observaciones) return { error: "Las observaciones admiten hasta " + LARGOS.observaciones + " caracteres." };
  if (v.enlace.length > LARGOS.enlace) return { error: "El enlace admite hasta " + LARGOS.enlace + " caracteres." };
  return { v };
}
const activo = (por) => {
  const p = flujo.persona(por);
  return p && p.activo !== false;
};

export async function crear(campos, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo; no puede registrar comunicaciones." };
  const r = validar(campos || {});
  if (r.error) return { ok: false, error: r.error };
  if (datos.comunicaciones.length >= MAX_FILAS) return { ok: false, error: "El registro ya tiene " + MAX_FILAS + " comunicaciones (el máximo de la hoja RC)." };
  const no = datos.comunicaciones.reduce((m, c) => Math.max(m, c.no), 0) + 1;
  const c = { no, ...r.v, registro: { por: quien(por), fecha: new Date().toISOString() }, modificaciones: [] };
  const w = await cambiar(() => datos.comunicaciones.push(c));
  if (!w.ok) return w;
  return { ok: true, comunicacion: copia(c) };
}

/* Corregir: quien la registró o quien aprueba. */
export const puedeEditar = (c, pid) => !!c && activo(pid) && (c.registro.por.id === pid || flujo.puedeAdministrar(pid));
export const puedeEliminar = (pid) => activo(pid) && flujo.puedeAdministrar(pid);

export async function editar(no, campos, { por } = {}) {
  const c = datos.comunicaciones.find((x) => x.no === no);
  if (!c) return { ok: false, error: "No se encontró la comunicación." };
  if (!puedeEditar(c, por)) return { ok: false, error: "Solo quien registró la comunicación o quien aprueba puede corregirla." };
  const r = validar(campos || {});
  if (r.error) return { ok: false, error: r.error };
  const cambios = Object.keys(r.v).filter((k) => r.v[k] !== c[k]);
  if (!cambios.length) return { ok: false, error: "No hay cambios por guardar." };
  const w = await cambiar(() => {
    c.modificaciones.push({ fecha: new Date().toISOString(), por: quien(por), campos: cambios });
    Object.assign(c, r.v);
  });
  if (!w.ok) return w;
  return { ok: true, comunicacion: copia(c) };
}

export async function eliminar(no, { por } = {}) {
  if (!puedeEliminar(por)) return { ok: false, error: "Solo quien aprueba puede eliminar comunicaciones del registro." };
  const i = datos.comunicaciones.findIndex((x) => x.no === no);
  if (i < 0) return { ok: false, error: "No se encontró la comunicación." };
  const w = await cambiar(() => datos.comunicaciones.splice(i, 1));
  if (!w.ok) return w;
  return { ok: true };
}

/* Aplica un cambio en memoria; si la hoja existe lo escribe ahí y la deja sincronizada (si la hoja falla, se deshace). */
async function cambiar(hacer) {
  const g = await listoParaEscribir();
  if (!g.ok) return g;
  const antes = copia(datos.comunicaciones);
  hacer();
  if (g.existe) {
    try {
      await escribirHoja();
      await sincronia.alinear(ID_ENLACE);
    } catch (e) {
      datos.comunicaciones = antes;
      return { ok: false, error: "No se pudo escribir en la hoja «" + HOJA_RC + "»; no se guardó el cambio." };
    }
  }
  await persistir();
  avisar();
  return { ok: true };
}

/* ------------------------------------------------------------------ hoja de Excel (papel RC) */

const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
const fmt = (iso) => iso.split("-").reverse().join("/");
const esEnlace = (s) => /^(https?:\/\/|\\\\|[A-Za-z]:\\)/.test(s);

export async function existeHoja() {
  if (sinExcel()) return false;
  let existe = false;
  await Excel.run(async (ctx) => {
    const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RC));
    await ctx.sync();
    existe = !h.isNullObject;
  });
  return existe;
}

/* Lee las filas de la hoja (A15:F158). { ok, datos:{filas}, avisos, ilegibles } o { ok:false, motivo }. */
export async function leerHoja() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  let existe = true;
  let valores = [];
  await Excel.run(async (ctx) => {
    const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RC));
    await ctx.sync();
    if (h.isNullObject) {
      existe = false;
      return;
    }
    const r = h.getRange("A" + FILA_1 + ":F" + (FILA_1 + MAX_FILAS - 1));
    r.load("values");
    await ctx.sync();
    valores = r.values;
  });
  if (!existe) return { ok: false, motivo: "no-existe" };
  return { ok: true, ...leerFilasRC(valores) };
}

/* Lectura para el motor de sincronización. La primera vez que se enlaza una hoja ya existente: si está vacía se le lleva
 * el registro; si ya trae exactamente el registro, solo se toma su orden. Si trae otra cosa, queda para «traer cambios». */
async function leerParaEnlace() {
  let r = await leerHoja();
  if (!r.ok || datos.firmaHoja != null) return r;
  if (!r.datos.filas.length && !r.ilegibles && datos.comunicaciones.length) {
    await escribirHoja();
    r = await leerHoja();
    if (r.ok) datos.firmaHoja = firmaDatosRC(r.datos);
    await persistir();
    return r;
  }
  const plan = planificar(datos.comunicaciones, r.datos.filas);
  const mismos = !r.ilegibles && !plan.nuevas.length && !plan.editadas.length && !plan.quitadas.length;
  if (mismos) {
    datos.comunicaciones = plan.lista.map((x) => x.previa);
    datos.firmaHoja = firmaDatosRC(r.datos);
    await persistir();
  }
  return r;
}

async function listoParaEscribir() {
  if (sinExcel()) return { ok: true, existe: false };
  if (!(await existeHoja())) return { ok: true, existe: false };
  if (datos.firmaHoja == null) await sincronia.revisar(ID_ENLACE); // hoja que ya existía sin enlazar: se compara antes de escribir
  if (sincronia.bloqueado(ID_ENLACE)) return { ok: false, error: TEXTO_BLOQUEO };
  const r = await leerHoja();
  if (!r.ok) return { ok: true, existe: false };
  if (r.ilegibles) return { ok: false, error: "La hoja «" + HOJA_RC + "» tiene " + r.ilegibles + " fila(s) que el complemento no pudo leer (revise las fechas). Corríjalas en la hoja o bórrelas para poder seguir." };
  if (datos.firmaHoja != null && firmaDatosRC(r.datos) !== datos.firmaHoja) {
    await sincronia.revisar(ID_ENLACE);
    return { ok: false, error: TEXTO_BLOQUEO };
  }
  return { ok: true, existe: true };
}

/* Escribe en la hoja el registro completo, en su orden. No toca encabezado ni plantilla. */
async function escribirHoja() {
  const filas = copia(datos.comunicaciones);
  await Excel.run(async (ctx) => {
    const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RC));
    await ctx.sync();
    if (h.isNullObject) throw new Error("La hoja «" + HOJA_RC + "» no existe.");
    const bloque = "A" + FILA_1 + ":F" + (FILA_1 + MAX_FILAS - 1);
    h.getRange("F" + FILA_1 + ":F" + (FILA_1 + MAX_FILAS - 1)).clear("Hyperlinks");
    h.getRange(bloque).clear("Contents");
    if (filas.length) {
      const fin = FILA_1 + filas.length - 1;
      h.getRange("A" + FILA_1 + ":A" + fin).numberFormat = filas.map(() => ["dd/mm/yyyy"]);
      const datosRC = h.getRange("A" + FILA_1 + ":F" + fin);
      datosRC.values = escrituraRC(filas);
      datosRC.format.wrapText = true;
      datosRC.format.verticalAlignment = "Top";
      filas.forEach((c, i) => {
        if (c.enlace && esEnlace(c.enlace)) h.getRange("F" + (FILA_1 + i)).hyperlink = { address: c.enlace, textToDisplay: c.enlace };
      });
    }
    await ctx.sync();
  });
}

export const cambiosPendientes = () => sincronia.pendiente(ID_ENLACE);
export const vigilar = () => sincronia.vigilar();
export const revisarAhora = () => sincronia.revisar(ID_ENLACE);

/* Aplica al registro lo que dice la hoja: empareja cada fila con su comunicación (ver comunicaciones-hoja.js). */
export async function importar(d, { por } = {}) {
  const quienTrae = por || (flujo.usuarioActual() ? flujo.usuarioActual().id : undefined);
  const plan = planificar(datos.comunicaciones, d.filas);
  const ahora = new Date().toISOString();
  let no = datos.comunicaciones.reduce((m, c) => Math.max(m, c.no), 0);
  const edit = new Map(plan.editadas.map((e) => [e.antes.no, e.campos]));
  datos.comunicaciones = plan.lista.map((x) => {
    const f = x.campos;
    const campos = { fecha: f.fecha, remitente: f.remitente, destinatario: f.destinatario, asunto: f.asunto, observaciones: f.observaciones, enlace: f.enlace };
    if (!x.previa) return { no: ++no, ...campos, registro: { por: quien(quienTrae), fecha: ahora }, modificaciones: [] };
    const c = copia(x.previa);
    if (edit.has(c.no)) c.modificaciones.push({ fecha: ahora, por: quien(quienTrae), campos: edit.get(c.no) });
    return Object.assign(c, campos);
  });
  await persistir();
  avisar();
}

/* Trae al registro lo que se escribió en la hoja. Respeta quién puede corregir o quitar comunicaciones. */
export async function traerCambios({ por } = {}) {
  const r = await leerHoja();
  if (!r.ok) return { ok: false, error: "No se pudo leer la hoja «" + HOJA_RC + "»." };
  const plan = planificar(datos.comunicaciones, r.datos.filas);
  if (plan.nuevas.length && !activo(por)) return { ok: false, error: "Su usuario no está activo; no puede traer comunicaciones nuevas." };
  const noEdita = plan.editadas.filter((e) => !puedeEditar(e.antes, por));
  if (noEdita.length) return { ok: false, error: "La hoja corrige " + noEdita.length + " comunicación(es) que usted no registró; solo quien las registró o quien aprueba puede traer esos cambios." };
  if (plan.quitadas.length && !puedeEliminar(por)) return { ok: false, error: "La hoja ya no incluye " + plan.quitadas.length + " comunicación(es); solo quien aprueba puede traer un cambio que las quita del registro." };
  if (datos.comunicaciones.length - plan.quitadas.length + plan.nuevas.length > MAX_FILAS) return { ok: false, error: "El registro no admite más de " + MAX_FILAS + " comunicaciones." };
  const t = await sincronia.traer(ID_ENLACE, { por });
  return { ...t, nuevas: plan.nuevas.length, corregidas: plan.editadas.length, quitadas: plan.quitadas.length, ilegibles: r.ilegibles };
}

function plantilla(h) {
  const enc = proyecto.encabezado();
  let f = null;
  try {
    f = flujo.ficha("comunicaciones"); // el papel RC aún no participa del flujo: sin responsables, esas celdas quedan vacías
  } catch (e) {
    f = null;
  }
  const nom = (id) => (id && flujo.persona(id) ? flujo.persona(id).nombre : "");
  h.getRange("B1").values = [["REGISTRO DE COMUNICACIONES"]];
  h.getRange("B1").format.font.bold = true;
  h.getRange("B1").format.font.size = 16;
  h.getRange("A5:A7").values = [["Entidad (o cliente):"], ["Preparado por:"], ["Supervisado por:"]];
  h.getRange("D6:D7").values = [["Revisado por:"], ["Aprobado por:"]];
  h.getRange("G5:G6").values = [["Referencia"], ["RC"]];
  h.getRange("B5:E5").values = [[enc.entidad || "", enc.nit ? "ID. " + enc.nit : "", "Período de auditoría de: " + (enc.desde ? fmt(enc.desde) : ""), "Hasta: " + (enc.hasta ? fmt(enc.hasta) : "")]];
  if (f && f.asignados) {
    h.getRange("B6").values = [[nom(f.asignados.prepara)]];
    h.getRange("E6").values = [[nom(f.asignados.revisa)]];
    h.getRange("B7").values = [[nom(f.asignados.supervisa)]];
    h.getRange("E7").values = [[nom(f.asignados.aprueba)]];
  }
  const t = h.getRange("A" + FILA_TITULOS + ":F" + FILA_TITULOS);
  t.values = [["Fecha Comunicación", "Remitente", "Destinatario", "Asunto", "Observaciones", "Enlace"]];
  t.format.fill.color = "#0F1A2C";
  t.format.font.color = "#FFFFFF";
  t.format.font.bold = true;
  h.getRange("A:A").format.columnWidth = 110;
  h.getRange("B:E").format.columnWidth = 150;
  h.getRange("F:F").format.columnWidth = 220;
}

/* Lleva el registro a la hoja «Registro Comunicaciones» (la crea con la plantilla si no existe). Reemplaza las filas de datos. */
export async function actualizarHoja() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    const g = await listoParaEscribir();
    if (!g.ok) return { ok: false, motivo: "bloqueada", error: g.error };
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RC));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_RC));
        creada = true;
      }
      plantilla(h);
      h.visibility = "Visible";
      await vestirHoja(ctx, h, HOJA_RC);
      h.activate();
      await ctx.sync();
    });
    await escribirHoja();
    await sincronia.alinear(ID_ENLACE);
    sincronia.vigilar().catch(() => {});
    return { ok: true, creada, filas: datos.comunicaciones.length };
  } catch (e) {
    console.error("AuditX: no se pudo actualizar la hoja RC", e);
    return { ok: false, motivo: "error", error: e && e.message ? e.message : String(e) };
  }
}

export default { iniciar, lista, total, crear, editar, eliminar, puedeEditar, puedeEliminar, actualizarHoja, existeHoja, leerHoja, traerCambios, cambiosPendientes, vigilar, revisarAhora, importar, HOJA_RC, MAX_FILAS };
