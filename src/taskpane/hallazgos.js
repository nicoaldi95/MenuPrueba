/*
 * AuditX — Hallazgos y Planes de acción (M7-01 y M7-03)
 *
 * En el VBA eran dos formularios (UserForm9: agregar hallazgo; UserForm8: plan de acción) que escribían en tres hojas ocultas,
 * una por etapa, desde la fila 11 (hasta la 85):
 *   · «P-AZ - Hallazgos Planif»   (GP-AZ-PL)    · «P-AZ - Hallazgos Precierre» (GP-AZ-PC)    · «P-AZ - Hallazgos Cierre» (GP-AZ-C)
 * Aquí los dos formularios viven dentro del complemento: los hallazgos y sus planes se guardan en el libro y las tres hojas se
 * generan o actualizan desde el complemento con la plantilla del original. Los tableros de hallazgos son del paquete Informes.
 * Evento: «auditx:hallazgos-cambio»  (detail: { accion, id, etapa, numero, por })
 */

import { vestirHoja } from "./logo.js";
import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";
import proyecto from "./proyecto.js";
import sincronia from "./sincronia.js";
import { serialExcel } from "./sumarias-hojas.js";
import { ESCALA } from "./riesgos.js";
import { hojaSegura } from "./texto-seguro.js";

/* global document, Excel */

export const ETAPAS = [
  { id: "Planificación", hoja: "P-AZ - Hallazgos Planif", ref: "GP-AZ-PL", sinc: "HZ-PL", visita: "Visita de Planificación", titulo: "PLANILLA DE HALLAZGOS Y RECOMENDACIONES CONSTRUCTIVAS - PLANIFICACIÓN" },
  { id: "Precierre", hoja: "P-AZ - Hallazgos Precierre", ref: "GP-AZ-PC", sinc: "HZ-PC", visita: "Visita de Pre-cierre", titulo: "PLANILLA DE HALLAZGOS Y RECOMENDACIONES CONSTRUCTIVAS - PRECIERRE" },
  { id: "Cierre", hoja: "P-AZ - Hallazgos Cierre", ref: "GP-AZ-C", sinc: "HZ-C", visita: "Visita Final", titulo: "PLANILLA DE HALLAZGOS Y RECOMENDACIONES CONSTRUCTIVAS - CIERRE" },
];
export const NOMBRES_ETAPAS = ETAPAS.map((e) => e.id);
export const etapaDe = (id) => ETAPAS.find((e) => e.id === id) || null;
export const MAX_POR_ETAPA = 75; // filas 11–85 del original
export const FILA_1 = 11;
export const NIVELES = [...ESCALA].reverse(); // CRÍTICO … MÍNIMO
export const INFORMADO = ["SI", "NO"];
export const ESTADOS_INFORMADO = ["Evaluado", "Aceptado", "Rechazado"];
export const ESTADO_NO_INFORMADO = "No informado";
export const TIPOS = ["Contables", "Controles"];
export const ESTADOS_PLAN = ["Pendiente", "Implementado", "En proceso de implementación", "En proceso de revisión", "No considerado"];
export const DIAS_REVISION = 90;
export const LARGO = { texto: 1500, corto: 150 };

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/hallazgos/v1", claveLocal: "auditx.hallazgos.v1", raiz: "hallazgos" });

let datos = { lista: [], limpiar: {} };
let borrador = null; // lo que deja «Riesgos» para empezar un hallazgo
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = (detail) => document.dispatchEvent(new CustomEvent("auditx:hallazgos-cambio", { detail }));

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = { lista: g && Array.isArray(g.lista) ? g.lista : [], limpiar: g && g.limpiar && typeof g.limpiar === "object" ? g.limpiar : {} };
}

const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const quien = (pid) => {
  const x = flujo.persona(pid);
  return x ? { id: x.id, nombre: x.nombre, cargo: x.cargo } : { id: pid, nombre: "Desconocido", cargo: "" };
};
const txt = (v, max = LARGO.texto) => String(v == null ? "" : v).trim().slice(0, max);
const en = (v, lista) => (lista.includes(v) ? v : "");
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const fechaValida = (s) => {
  if (!ISO.test(String(s || ""))) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
};
/* Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(iso, dias) {
  if (!fechaValida(iso)) return "";
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
export const hoy = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};

/* ---------- consultas ---------- */
export const todos = () => copia(datos.lista);
export const deEtapa = (etapa) => copia(datos.lista.filter((h) => h.etapa === etapa).sort((a, b) => a.numero - b.numero));
export const obtener = (id) => copia(datos.lista.find((h) => h.id === id) || null);
export const porNumero = (etapa, numero) => copia(datos.lista.find((h) => h.etapa === etapa && h.numero === Number(numero)) || null);
export const numeroLibre = (etapa) => {
  const usados = new Set(datos.lista.filter((h) => h.etapa === etapa).map((h) => h.numero));
  for (let n = 1; n <= MAX_POR_ETAPA; n++) if (!usados.has(n)) return n;
  return 0;
};
export function resumen() {
  const por = {};
  ETAPAS.forEach((e) => (por[e.id] = datos.lista.filter((h) => h.etapa === e.id).length));
  return { total: datos.lista.length, porEtapa: por, conPlan: datos.lista.filter((h) => h.plan && h.plan.accion).length };
}
export const puedeQuitar = (h, pid) => !!h && activo(pid) && (h.registro.por.id === pid || flujo.puedeAdministrar(pid));
export const estadosPara = (informado) => (informado === "NO" ? [ESTADO_NO_INFORMADO] : informado === "SI" ? ESTADOS_INFORMADO : []);

/* Desde «Riesgos»: deja datos para empezar el hallazgo (el original abría el formulario de hallazgos al evaluar un riesgo significativo). */
export function prepararDesde(d) {
  borrador = d ? copia(d) : null;
}
export function tomarBorrador() {
  const b = borrador;
  borrador = null;
  return b;
}

/* ---------- validación ---------- */
function validarHallazgo(c, previo) {
  const etapa = en(c.etapa, NOMBRES_ETAPAS);
  const v = {
    etapa,
    fecha: txt(c.fecha, 10),
    area: txt(c.area, LARGO.corto),
    descripcion: txt(c.descripcion),
    causa: txt(c.causa),
    efecto: txt(c.efecto),
    recomendacion: txt(c.recomendacion),
    nivel: en(c.nivel, NIVELES),
    informado: en(c.informado, INFORMADO),
    refPT: txt(c.refPT, LARGO.corto),
    estado: txt(c.estado, 40),
    tipo: c.tipo === "Controles" ? "Controles" : "Contables",
  };
  const falta = !v.etapa || !v.fecha || !v.area || !v.descripcion || !v.causa || !v.efecto || !v.recomendacion || !v.nivel || !v.informado || !v.refPT || !v.estado;
  if (falta) return { error: "Por favor complete todos los campos antes de continuar." };
  if (!fechaValida(v.fecha)) return { error: "La fecha del hallazgo no es válida." };
  if (!estadosPara(v.informado).includes(v.estado)) return { error: v.informado === "NO" ? "Si no se informó a la administración, el estado es «No informado»." : "Elija el estado: Evaluado, Aceptado o Rechazado." };
  if (previo && previo.etapa !== v.etapa) return { error: "La etapa de un hallazgo no se puede cambiar; quítelo y agréguelo en la otra etapa." };
  return { v };
}

function validarPlan(c, h) {
  const p = {
    responsable: txt(c.responsable, LARGO.corto),
    cargo: txt(c.cargo, LARGO.corto),
    accion: txt(c.accion),
    fechaImpl: txt(c.fechaImpl, 10),
    fechaRevision: txt(c.fechaRevision, 10),
    observaciones: txt(c.observaciones),
    estadoPlan: en(c.estadoPlan, ESTADOS_PLAN),
    nuevaCalificacion: en(c.nuevaCalificacion, NIVELES),
    redefinir: !!c.redefinir,
    fechaNuevoPlan: "",
    fechaNuevaRevision: "",
  };
  if (!p.accion) return { error: "Escriba el plan de acción." };
  if (p.fechaImpl && !fechaValida(p.fechaImpl)) return { error: "La fecha de implementación no es válida." };
  if (p.fechaImpl && !p.fechaRevision) p.fechaRevision = sumarDias(p.fechaImpl, DIAS_REVISION);
  if (p.fechaRevision && !fechaValida(p.fechaRevision)) return { error: "La fecha de revisión no es válida." };
  if (p.fechaRevision && !p.fechaImpl) return { error: "Escriba primero la fecha de implementación." };
  if (p.fechaRevision && p.fechaRevision < p.fechaImpl) return { error: "La fecha de la revisión no puede ser inferior a la fecha de implementación." };
  if (p.redefinir) {
    p.fechaNuevoPlan = txt(c.fechaNuevoPlan, 10);
    p.fechaNuevaRevision = txt(c.fechaNuevaRevision, 10);
    if (p.fechaNuevoPlan && !fechaValida(p.fechaNuevoPlan)) return { error: "La fecha de la nueva implementación no es válida." };
    if (p.fechaNuevoPlan && p.fechaImpl && p.fechaNuevoPlan < p.fechaImpl) return { error: "La fecha de la nueva implementación no puede ser anterior a la primera fecha, por favor verifique." };
    if (p.fechaNuevoPlan && !p.fechaNuevaRevision) p.fechaNuevaRevision = sumarDias(p.fechaNuevoPlan, DIAS_REVISION);
    if (p.fechaNuevaRevision && !fechaValida(p.fechaNuevaRevision)) return { error: "La fecha de la nueva revisión no es válida." };
    if (p.fechaNuevaRevision && p.fechaRevision && p.fechaNuevaRevision < p.fechaRevision) return { error: "La fecha de la nueva revisión no puede ser anterior a la primera fecha, por favor verifique." };
  }
  if (!h) return { error: "Debe seleccionar un hallazgo, por favor verifique." };
  return { p };
}

/* ---------- guardar / quitar ---------- */
/* Agrega un hallazgo (o, con «id», cambia uno que ya existe). */
export async function guardarHallazgo(campos, { por, id = "" } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const previo = id ? datos.lista.find((h) => h.id === id) : null;
  if (id && !previo) return { ok: false, error: "Ese hallazgo ya no existe." };
  const { v, error } = validarHallazgo(campos || {}, previo);
  if (error) return { ok: false, error };
  const ahora = new Date().toISOString();
  let h;
  if (previo) {
    h = previo;
    Object.assign(h, v, { registro: { ...h.registro, modificado: { por: quien(por), fecha: ahora } } });
  } else {
    const n = numeroLibre(v.etapa);
    if (!n) return { ok: false, error: "La etapa de " + v.etapa + " ya tiene " + MAX_POR_ETAPA + " hallazgos, que es el máximo de la planilla original." };
    h = { id: "H-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), numero: n, usuario: quien(por).nombre, ...v, plan: null, registro: { por: quien(por), fecha: ahora } };
    datos.lista.push(h);
    datos.limpiar[v.etapa] = (datos.limpiar[v.etapa] || []).filter((x) => x !== n);
  }
  await persistir();
  avisar({ accion: previo ? "cambiar" : "agregar", id: h.id, etapa: h.etapa, numero: h.numero, por });
  return { ok: true, hallazgo: copia(h) };
}

export async function guardarPlan(id, campos, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const h = datos.lista.find((x) => x.id === id);
  const { p, error } = validarPlan(campos || {}, h);
  if (error) return { ok: false, error };
  h.plan = p;
  h.registro = { ...h.registro, modificado: { por: quien(por), fecha: new Date().toISOString() } };
  await persistir();
  avisar({ accion: "plan", id: h.id, etapa: h.etapa, numero: h.numero, por });
  return { ok: true, hallazgo: copia(h) };
}

export async function quitarHallazgo(id, { por } = {}) {
  const h = datos.lista.find((x) => x.id === id);
  if (!h) return { ok: false, error: "Ese hallazgo ya no existe." };
  if (!puedeQuitar(h, por)) return { ok: false, error: "Solo quien lo agregó, o quien aprueba, puede quitarlo." };
  datos.lista = datos.lista.filter((x) => x.id !== id);
  datos.limpiar[h.etapa] = [...new Set([...(datos.limpiar[h.etapa] || []), h.numero])];
  await persistir();
  avisar({ accion: "quitar", id, etapa: h.etapa, numero: h.numero, por });
  return { ok: true };
}

/* ---------- lo que viene de la hoja ---------- */
export const revisarHallazgo = (campos, previo) => validarHallazgo(campos, previo);
export const revisarPlan = (campos, h) => validarPlan(campos, h);
export const porQuitar = (etapa) => (datos.limpiar[etapa] || []).slice();

/* Aplica lo que se escribió a mano en una planilla (ya validado). El renglón manda el número, salvo que ya esté ocupado. */
export async function importarFilas(etapa, ops, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const ahora = new Date().toISOString();
  const ocupado = (n) => datos.lista.some((x) => x.etapa === etapa && x.numero === n);
  [...ops]
    .sort((a, b) => ocupado(a.n) - ocupado(b.n))
    .forEach((o) => {
      const h = o.id ? datos.lista.find((x) => x.id === o.id) : null;
      if (h) {
        Object.assign(h, o.campos);
        if (o.cambiaPlan) h.plan = o.plan;
        h.registro = { ...h.registro, modificado: { por: quien(por), fecha: ahora } };
        return;
      }
      const n = ocupado(o.n) ? numeroLibre(etapa) : o.n;
      if (!n) return;
      datos.lista.push({ id: "H-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), numero: n, usuario: o.usuario || quien(por).nombre, ...o.campos, plan: o.plan, registro: { por: quien(por), fecha: ahora } });
      datos.limpiar[etapa] = (datos.limpiar[etapa] || []).filter((x) => x !== n);
    });
  await persistir();
  avisar({ accion: "hoja", etapa, por });
  return { ok: true };
}

/* ---------- hojas ---------- */
const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
const fechaHoja = (iso) => (iso ? serialExcel(iso) : "");

/* Columnas A–W de la planilla (la fila se puede reescribir completa). */
export function filaHoja(h) {
  const p = h.plan || {};
  return [
    fechaHoja(h.fecha), // A fecha
    h.usuario, // B usuario
    h.area, // C área/sumaria
    h.descripcion, // D
    h.causa, // E
    h.efecto, // F
    h.recomendacion, // G
    h.nivel, // H nivel del riesgo
    h.informado, // I informado a la administración
    h.refPT, // J ref. PT
    h.estado, // K estado
    h.tipo, // L tipo de hallazgo
    p.responsable || "", // M
    p.cargo || "", // N
    p.accion || "", // O plan de acción
    fechaHoja(p.fechaImpl), // P fecha implementación
    fechaHoja(p.fechaRevision), // Q revisión del plan implementado
    p.observaciones || "", // R
    p.estadoPlan || "", // S
    p.nuevaCalificacion || "", // T
    p.accion ? (p.redefinir ? "SI" : "NO") : "", // U redefinición del plan
    fechaHoja(p.fechaNuevoPlan), // V
    fechaHoja(p.fechaNuevaRevision), // W
  ];
}
const ENCABEZADOS = [
  "Fecha", "Usuario", "Área/Sumaria", "Descripción", "Causa", "Efecto (Riesgo)", "Recomendaciones", "Nivel del Riesgo", "Informado a la administración", "Ref. PT", "Estado",
  "Tipo de Hallazgo (Contable o  controles)", "Responsable Plan de acción", "Cargo Responsable", "Plan de acción", "Fecha Implementación", "revisión plan de acción implementado",
  "Observaciones del seguimiento", "Estado del plan de acción", "Nueva calificación de riesgo", "Redefinición plan de acción", " Fecha Nuevo Plan de Acción", "Nueva Fecha de Seguimiento Implementación",
];

function plantilla(h, e) {
  const p = proyecto.encabezado();
  h.getRange("A1").values = [[e.titulo]];
  h.getRange("A1").format.font.bold = true;
  h.getRange("A1").format.font.size = 14;
  h.getRange("A5:G5").values = [["Entidad (o cliente):", p.entidad || "", p.nit ? "ID. " + p.nit : "", p.desde ? "Período de auditoría de: " + p.desde : "", p.hasta ? "Hasta: " + p.hasta : "", "", "Referencia"]];
  h.getRange("A6:G6").values = [["Preparado por:", "", "", "Revisado por:", "", "", e.ref]];
  h.getRange("A7:D7").values = [["Supervisado por:", "", "", "Aprobado por:"]];
  h.getRange("A9").values = [[e.visita]];
  h.getRange("A9").format.font.bold = true;
  const c = h.getRange("A10:W10");
  c.values = [ENCABEZADOS];
  c.format.fill.color = "#0F1A2C";
  c.format.font.color = "#FFFFFF";
  c.format.font.bold = true;
  c.format.wrapText = true;
  c.format.verticalAlignment = "Center";
  h.getRange("A:A").format.columnWidth = 80;
  h.getRange("B:C").format.columnWidth = 140;
  h.getRange("D:G").format.columnWidth = 240;
  h.getRange("H:L").format.columnWidth = 100;
  h.getRange("M:O").format.columnWidth = 170;
  h.getRange("P:Q").format.columnWidth = 100;
  h.getRange("R:R").format.columnWidth = 200;
  h.getRange("S:W").format.columnWidth = 120;
}

/* Lleva los hallazgos de una etapa a su planilla: la crea con su plantilla si no existe y reescribe la fila de cada hallazgo.
 * Si la planilla tiene cambios escritos a mano que aún no se han traído, no la toca. */
export async function llevarAHoja(etapaId, opciones = {}) {
  const e = etapaDe(etapaId);
  if (!e) return { ok: false, motivo: "etapa" };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  return sincronia.escribirProtegido(e.sinc, () => escribirHoja(e, opciones), opciones);
}

async function escribirHoja(e, { forzar = false, activar = true } = {}) {
  const lista = deEtapa(e.id);
  const limpiar = porQuitar(e.id);
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(e.hoja));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(e.hoja));
        plantilla(h, e);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      // «Dejar lo del complemento»: también se borran los renglones escritos a mano que no son hallazgos
      if (forzar && !creada) h.getRange("A" + FILA_1 + ":W" + (FILA_1 + MAX_POR_ETAPA - 1)).clear("Contents");
      limpiar.forEach((n) => h.getRange("A" + (FILA_1 + n - 1) + ":W" + (FILA_1 + n - 1)).clear("Contents"));
      lista.forEach((x) => {
        const fila = FILA_1 + x.numero - 1;
        const r = h.getRange("A" + fila + ":W" + fila);
        const f = new Array(23).fill("@");
        [0, 15, 16, 21, 22].forEach((i) => (f[i] = "dd/mm/yyyy"));
        r.numberFormat = [f];
        r.values = [filaHoja(x)];
        r.format.wrapText = true;
        r.format.verticalAlignment = "Top";
      });
      await vestirHoja(ctx, h, e.hoja);
      if (activar) h.activate();
      await ctx.sync();
    });
    if (limpiar.length) {
      datos.limpiar[e.id] = (datos.limpiar[e.id] || []).filter((n) => !limpiar.includes(n));
      await persistir();
    }
    return { ok: true, creada, filas: lista.length, hoja: e.hoja };
  } catch (err) {
    console.error("AuditX: no se pudo escribir la planilla de hallazgos", err);
    return { ok: false, motivo: "error", error: String(err && err.message ? err.message : err) };
  }
}

export function _reiniciar() {
  datos = { lista: [], limpiar: {} };
  borrador = null;
}

export default {
  ETAPAS, NOMBRES_ETAPAS, etapaDe, MAX_POR_ETAPA, NIVELES, INFORMADO, TIPOS, ESTADOS_PLAN, DIAS_REVISION, iniciar, todos, deEtapa, obtener, porNumero, numeroLibre, resumen,
  puedeQuitar, estadosPara, prepararDesde, tomarBorrador, fechaValida, sumarDias, hoy, guardarHallazgo, guardarPlan, quitarHallazgo, filaHoja, llevarAHoja,
  porQuitar, importarFilas, revisarHallazgo, revisarPlan,
};
