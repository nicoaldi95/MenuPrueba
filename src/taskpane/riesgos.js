/*
 * AuditX — Asignar Nuevo Riesgo o Transacción Significativa (M4-05)
 *
 * En el VBA eran dos formularios encadenados (UserForm17 y UserForm5) que escribían en dos hojas ocultas:
 *   · «MR-RN Matriz Riesgo de Negocio»   (una fila por riesgo, filas 14–93)
 *   · «MR-TS M.Transac. Significativas»   (una fila por cuenta contable, desde la fila 16)
 * y tomaban el riesgo de la «Biblioteca de Riesgos» y la cuenta de las sumarias.
 * Aquí el formulario vive dentro del complemento: los riesgos y las transacciones se guardan en el libro (igual que el
 * flujo) y las dos hojas se generan o actualizan desde el complemento con la plantilla del original.
 * Evento: «auditx:riesgos-cambio»  (detail: { accion, tipo, id, significativo, nuevoSignificativo, marca })
 */

import { vestirHoja } from "./logo.js";
import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";
import sumarias, { SUMARIAS } from "./sumarias.js";
import proyecto from "./proyecto.js";
import sincronia from "./sincronia.js";
import { hojaSegura } from "./texto-seguro.js";
import { ESCALA, indiceEscala, evaluar } from "./nivel-riesgo.js";

/* global document, Excel */

export const HOJA_RN = "MR-RN Matriz Riesgo de Negocio";
export const HOJA_TS = "MR-TS M.Transac. Significativas";
export const MAX_NEGOCIO = 80; // filas 14–93 de la hoja original
export const FILA_RN_1 = 14;
export const FILA_TS_1 = 16;
export const FILA_TS_N = 1261; // última fila con cuentas de la hoja original
/* «MR-TS» tiene un bloque de filas por clase de cuenta (igual que el original): total = fila con el nombre y la suma del bloque. */
export const SECCIONES_TS = [
  { clase: 1, nombre: "Activos", total: 15, ini: 16, fin: 282 },
  { clase: 2, nombre: "Pasivos", total: 283, ini: 284, fin: 544 },
  { clase: 3, nombre: "Patrimonio", total: 545, ini: 546, fin: 585 },
  { clase: 4, nombre: "Ingresos", total: 587, ini: 588, fin: 687 },
  { clase: 5, nombre: "Gastos", total: 688, ini: 689, fin: 1168 },
  { clase: 6, nombre: "Costos", total: 1169, ini: 1170, fin: 1261 },
];
const FILA_RESULTADOS = 586;
const COLUMNA_CORTE = { apertura: "G", c1: "F", c2: "E", c3: "D" }; // igual que el original (bb = 7, 6, 5, 4)

/* Dónde va una cuenta en «MR-TS». vistas = lo que hay en A16:A1261 (texto, "" si está libre). Si la cuenta ya está se queda en su fila;
 * si no, va a la primera fila libre del bloque de su clase. Devuelve { fila, nueva } o { sinSitio: true }. Puro. */
export function ubicarEnMatriz(vistas, clase, cuenta) {
  const i = vistas.indexOf(cuenta);
  if (i >= 0) return { fila: FILA_TS_1 + i, nueva: false };
  const sec = SECCIONES_TS.find((x) => x.clase === clase);
  if (!sec) return { sinSitio: true };
  for (let f = sec.ini; f <= sec.fin; f++) {
    if (!vistas[f - FILA_TS_1]) return { fila: f, nueva: true };
  }
  return { sinSitio: true };
}
/* Clase de una cuenta de «transacción significativa»: la de su sumaria; si no, el primer dígito del plan de cuentas. */
export function claseDeCuenta(cuenta, nombreSumaria) {
  const s = SUMARIAS.find((x) => x.nombre === nombreSumaria);
  if (s) return s.clase;
  const d = Number(String(cuenta || "").charAt(0));
  return d >= 1 && d <= 6 ? d : 0;
}

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/riesgos/v1", claveLocal: "auditx.riesgos.v1", raiz: "riesgos" });

/* ---------- listas del formulario (las mismas del original) ---------- */
export const EVALUACIONES = ["Normal", "Significativo"];
export const PROCEDIMIENTOS = ["Indagaciones ante la dirección y otras personas", "Procedimientos analíticos", "Observación e inspección"];
export const ORIGENES = ["Fraude o error", "Relaciones y transacciones de partes vinculadas", "Dudas sobre la capacidad de la empresa de seguir operando"];
export const FACTORES = ["Complejidad", "Subjetividad", "Cambios", "Incertidumbre", "Susceptibilidad", "Otros factores"];
export const ASEVERACIONES_RN = ["Presentación", "Valuación", "Revelación"];
export const ASEVERACIONES_TS = ["Integridad", "Existencia", "Exactitud", "Valuación", "Derechos y obligaciones", "Presentación", "Propiedad", "Revelaciones"];
export const MARCAS_TS = ["Riesgos de negocio", "Uso de trabajo de terceros", "Riesgo de fraude"];
export const PRUEBAS = ["Pruebas a los controles (Cumplimiento)", "Procedimientos analíticos (Sustantivos)", "Pruebas de detalles (Doble propósito)"];
export const PROCESOS = ["Ventas y Cuentas por Cobrar", "Compras y Cuentas por Pagar", "Nómina", "Inventarios y Costo de Ventas", "Tesorería", "Activos Fijos", "Otros Procesos"];
export const FASES = ["Pre Planificación", "Planificación", "Controles", "Sustantivas", "Finalización"];
export const SI_NO = ["SI", "NO"];
export const DESPUES = ["Alto", "Medio", "Bajo"]; // riesgo después de probar controles (MR-TS)
export const LARGOS = { texto: 1500, refPT: 150, riesgo: 200 };

export { ESCALA, indiceEscala, evaluar }; // viven en nivel-riesgo.js: los usan también los cuestionarios
/* Sugerencia (no estaba en el original, que lo dejaba a criterio del auditor): ALTO y CRÍTICO se proponen como «Significativo». */
export const sugerirEvaluacion = (resultado) => (indiceEscala(resultado) >= 4 ? "Significativo" : "Normal");

/* ---------- estado ---------- */
let datos = { negocio: [], transacciones: [], limpiarRN: [], limpiarTS: [] };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = (detail) => document.dispatchEvent(new CustomEvent("auditx:riesgos-cambio", { detail }));

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = {
    negocio: g && Array.isArray(g.negocio) ? g.negocio : [],
    transacciones: g && Array.isArray(g.transacciones) ? g.transacciones : [],
    limpiarRN: g && Array.isArray(g.limpiarRN) ? g.limpiarRN : [],
    limpiarTS: g && Array.isArray(g.limpiarTS) ? g.limpiarTS : [],
  };
}

const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const quien = (pid) => {
  const x = flujo.persona(pid);
  return x ? { id: x.id, nombre: x.nombre, cargo: x.cargo } : { id: pid, nombre: "Desconocido", cargo: "" };
};
const txt = (v, max = LARGOS.texto) => String(v == null ? "" : v).trim().slice(0, max);
/* Campos que solo cambian si vienen: así quien guarda desde el formulario no borra las conclusiones. */
const siVienen = (c, campos) => Object.fromEntries(Object.entries(campos).filter(([k]) => c[k] !== undefined).map(([k, f]) => [k, f(c[k])]));
const enLista = (v, lista) => (lista.includes(v) ? v : "");
const subconjunto = (v, lista) => (Array.isArray(v) ? lista.filter((x) => v.includes(x)) : []);

/* ---------- consultas ---------- */
export const negocio = () => copia(datos.negocio).sort((a, b) => a.numero - b.numero);
export const obtenerNegocio = (id) => copia(datos.negocio.find((x) => x.id === id || x.numero === id) || null);
export const transacciones = () => copia(datos.transacciones).sort((a, b) => String(a.cuenta).localeCompare(String(b.cuenta), "es", { numeric: true }));
export const obtenerTransaccion = (cuenta) => copia(datos.transacciones.find((x) => x.cuenta === String(cuenta).trim()) || null);
export const numeroLibre = () => {
  const usados = new Set(datos.negocio.map((x) => x.numero));
  for (let n = 1; n <= MAX_NEGOCIO; n++) if (!usados.has(n)) return n;
  return 0;
};
export function resumen() {
  const sig = (x) => x.evaluacion === "Significativo";
  return {
    negocio: datos.negocio.length,
    transacciones: datos.transacciones.length,
    negocioSignificativos: datos.negocio.filter(sig).length,
    transaccionesSignificativas: datos.transacciones.filter(sig).length,
    significativos: datos.negocio.filter(sig).length + datos.transacciones.filter(sig).length,
    libres: MAX_NEGOCIO - datos.negocio.length,
  };
}
export const puedeQuitar = (r, pid) => !!r && activo(pid) && (r.registro.por.id === pid || flujo.puedeAdministrar(pid));

/* Cuentas disponibles para «transacción significativa»: las que se cargaron en Sumarias. */
export const hayCuentas = () => sumarias.cuentas().length > 0;
export function buscarCuenta(codigo) {
  const c = String(codigo || "").trim();
  if (!c) return null;
  const x = sumarias.cuentas().find((k) => k.cuenta === c);
  if (!x) return null;
  const s = x.sumaria ? sumarias.sumariaPorId(x.sumaria) : null;
  return { cuenta: x.cuenta, nombre: x.descripcion || "", sumaria: s ? s.nombre : "" };
}
export function sugerirCuentas(texto, max = 8) {
  const t = String(texto || "").trim();
  if (!t) return [];
  return sumarias.cuentas({ texto: t }).slice(0, max).map((k) => ({ cuenta: k.cuenta, nombre: k.descripcion || "" }));
}

/* ---------- validación ---------- */
function comunes(c) {
  const prob = enLista(c.prob, ESCALA);
  const impacto = enLista(c.impacto, ESCALA);
  const resultado = evaluar(prob, impacto);
  return {
    procedimiento: enLista(c.procedimiento, PROCEDIMIENTOS),
    origen: enLista(c.origen, ORIGENES),
    factores: subconjunto(c.factores, FACTORES),
    consideraciones: txt(c.consideraciones),
    prob,
    impacto,
    resultado,
    evaluacion: enLista(c.evaluacion, EVALUACIONES) || (resultado ? sugerirEvaluacion(resultado) : ""),
    enfoque: enLista(c.enfoque, SI_NO),
    proceso: enLista(c.proceso, PROCESOS),
    fase: enLista(c.fase, FASES),
    refPT: txt(c.refPT, LARGOS.refPT),
  };
}
function validarNegocio(c) {
  const v = {
    ...comunes(c),
    cuenta: txt(c.cuenta, 40),
    riesgo: txt(c.riesgo, LARGOS.riesgo),
    descripcion: txt(c.descripcion),
    categoria: txt(c.categoria, 120),
    ciclo: txt(c.ciclo, 120),
    aseveraciones: subconjunto(c.aseveraciones, ASEVERACIONES_RN),
    controles: txt(c.controles),
    afecta: txt(c.afecta),
    bibliotecaId: txt(c.bibliotecaId, 20),
    ...siVienen(c, { conclusion: (v) => txt(v) }),
  };
  const nombre = v.cuenta ? (buscarCuenta(v.cuenta) || {}).nombre || "" : "";
  v.cuentaNombre = nombre;
  if (!v.descripcion) return { error: "Escriba la descripción del riesgo (o tómela de la biblioteca)." };
  if (!v.prob || !v.impacto) return { error: "Debe asignar una probabilidad de ocurrencia y de impacto para poder agregar el riesgo." };
  return { v };
}
function validarTransaccion(c) {
  const cuenta = txt(c.cuenta, 40);
  if (!cuenta) return { error: "La cuenta contable no puede estar vacía." };
  if (!hayCuentas()) return { error: "Tenga en cuenta que si no se han subido sumarias, no se pueden agregar riesgos de transacciones significativas." };
  const k = buscarCuenta(cuenta);
  if (!k) return { error: "Debe digitar un número de cuenta contable válido que se encuentre en las sumarias, por favor verifique." };
  const v = {
    ...comunes(c),
    cuenta: k.cuenta,
    cuentaNombre: k.nombre,
    sumaria: k.sumaria,
    aseveraciones: subconjunto(c.aseveraciones, ASEVERACIONES_TS),
    marcas: subconjunto(c.marcas, MARCAS_TS),
    pruebas: enLista(c.pruebas, PRUEBAS),
    ...siVienen(c, { refControles: (v) => txt(v, LARGOS.refPT), riesgoDespues: (v) => enLista(v, DESPUES), difNoAjustadas: (v) => txt(v), recomendaciones: (v) => txt(v), salvedades: (v) => txt(v), notas: (v) => txt(v) }),
  };
  if (!v.prob || !v.impacto) return { error: "Debe asignar una probabilidad de ocurrencia y de impacto para poder agregar el riesgo." };
  return { v };
}

/* ---------- guardar / quitar ---------- */
function marca(por, previo) {
  const ahora = new Date().toISOString();
  return previo ? { ...previo, modificado: { por: quien(por), fecha: ahora } } : { por: quien(por), fecha: ahora };
}

/* Agrega un riesgo de negocio (o, con «id», cambia uno que ya existe). */
export async function guardarNegocio(campos, { por, id = "", numero = 0 } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const { v, error } = validarNegocio(campos || {});
  if (error) return { ok: false, error };
  const ahora = new Date().toISOString();
  let r;
  let antes = "";
  if (id) {
    r = datos.negocio.find((x) => x.id === id);
    if (!r) return { ok: false, error: "Ese riesgo ya no existe." };
    antes = r.evaluacion;
    Object.assign(r, v, { registro: marca(por, r.registro) });
  } else {
    const n = numero && !datos.negocio.some((x) => x.numero === numero) ? numero : numeroLibre(); // lo escrito en la hoja conserva su renglón
    if (!n) return { ok: false, error: "La matriz de riesgos de negocio está llena (" + MAX_NEGOCIO + " riesgos, como en la hoja original)." };
    r = { id: "RN-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), numero: n, ...v, registro: { por: quien(por), fecha: ahora } };
    datos.negocio.push(r);
    datos.limpiarRN = datos.limpiarRN.filter((x) => x !== n);
  }
  const nuevoSig = v.evaluacion === "Significativo" && antes !== "Significativo";
  await persistir();
  avisar({ accion: id ? "cambiar" : "agregar", tipo: "negocio", id: r.id, numero: r.numero, significativo: v.evaluacion === "Significativo", nuevoSignificativo: nuevoSig, marca: ahora, descripcion: v.riesgo || v.descripcion, por });
  return { ok: true, riesgo: copia(r), nuevoSignificativo: nuevoSig };
}

export async function quitarNegocio(id, { por } = {}) {
  const r = datos.negocio.find((x) => x.id === id);
  if (!r) return { ok: false, error: "Ese riesgo ya no existe." };
  if (!puedeQuitar(r, por)) return { ok: false, error: "Solo quien lo agregó, o quien aprueba, puede quitarlo." };
  datos.negocio = datos.negocio.filter((x) => x.id !== id);
  datos.limpiarRN = [...new Set([...datos.limpiarRN, r.numero])];
  await persistir();
  avisar({ accion: "quitar", tipo: "negocio", id, numero: r.numero, significativo: false, nuevoSignificativo: false, por });
  return { ok: true };
}

/* Asigna (o cambia) la evaluación de una transacción significativa: una por cuenta contable. */
export async function guardarTransaccion(campos, { por } = {}) {
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  const { v, error } = validarTransaccion(campos || {});
  if (error) return { ok: false, error };
  const ahora = new Date().toISOString();
  let r = datos.transacciones.find((x) => x.cuenta === v.cuenta);
  const antes = r ? r.evaluacion : "";
  const nueva = !r;
  if (r) Object.assign(r, v, { registro: marca(por, r.registro) });
  else {
    r = { id: "TS-" + v.cuenta, ...v, registro: { por: quien(por), fecha: ahora } };
    datos.transacciones.push(r);
  }
  datos.limpiarTS = (datos.limpiarTS || []).filter((x) => x !== v.cuenta);
  const nuevoSig = v.evaluacion === "Significativo" && antes !== "Significativo";
  await persistir();
  avisar({ accion: nueva ? "agregar" : "cambiar", tipo: "transaccion", id: r.id, cuenta: v.cuenta, significativo: v.evaluacion === "Significativo", nuevoSignificativo: nuevoSig, marca: ahora, descripcion: v.cuenta + " " + v.cuentaNombre, por });
  return { ok: true, transaccion: copia(r), nueva, nuevoSignificativo: nuevoSig };
}

export async function quitarTransaccion(cuenta, { por } = {}) {
  const r = datos.transacciones.find((x) => x.cuenta === String(cuenta).trim());
  if (!r) return { ok: false, error: "Esa cuenta no tiene evaluación." };
  if (!puedeQuitar(r, por)) return { ok: false, error: "Solo quien la agregó, o quien aprueba, puede quitarla." };
  datos.transacciones = datos.transacciones.filter((x) => x.cuenta !== r.cuenta);
  datos.limpiarTS = [...new Set([...(datos.limpiarTS || []), r.cuenta])];
  await persistir();
  avisar({ accion: "quitar", tipo: "transaccion", id: r.id, cuenta: r.cuenta, significativo: false, nuevoSignificativo: false, por });
  return { ok: true };
}

/* ---------- lo que viene de la hoja ---------- */
export const revisarNegocio = (campos) => validarNegocio(campos);
export const revisarTransaccion = (campos) => validarTransaccion(campos);
export const porQuitarRN = () => datos.limpiarRN.slice();
export const porQuitarTS = () => (datos.limpiarTS || []).slice();

/* ---------- hojas ---------- */
const X = (b) => (b ? "X" : "");
const sinExcel = () => typeof Excel === "undefined" || !Excel.run;

/* Fila de la hoja «MR-RN» (columnas A–AA); AB «Conclusión» va aparte; AC–AD son los índices para el mapa de calor. */
export function filaNegocio(r) {
  return [
    r.numero,
    r.procedimiento,
    r.origen,
    r.cuenta,
    r.cuentaNombre,
    r.descripcion,
    r.ciclo,
    ...ASEVERACIONES_RN.map((a) => X(r.aseveraciones.includes(a))),
    ...FACTORES.map((f) => X(r.factores.includes(f))),
    r.consideraciones,
    r.prob,
    r.impacto,
    r.resultado,
    r.evaluacion,
    r.controles,
    r.afecta,
    r.refPT,
    r.enfoque,
    r.proceso,
    r.fase,
  ];
}
export const indicesNegocio = (r) => [indiceEscala(r.prob), indiceEscala(r.impacto)];

/* Fila de la hoja «MR-TS» desde la columna H (8) hasta AN (40). */
export function filaTransaccion(r) {
  return [
    ...ASEVERACIONES_TS.map((a) => X(r.aseveraciones.includes(a))), // H–O
    r.procedimiento, // P
    r.origen, // Q
    ...MARCAS_TS.map((m) => X(r.marcas.includes(m))), // R–T
    r.prob, // U
    r.impacto, // V
    r.resultado, // W
    r.evaluacion, // X
    r.enfoque, // Y
    r.proceso, // Z
    r.refControles || "", // AA referencia PT de controles
    r.riesgoDespues || "", // AB riesgo después de probar controles
    X(r.pruebas === PRUEBAS[0]), // AC
    X(r.pruebas === PRUEBAS[1]), // AD
    X(r.pruebas === PRUEBAS[2]), // AE
    r.refPT, // AF
    ...FACTORES.map((f) => X(r.factores.includes(f))), // AG–AL
    r.consideraciones, // AM
    r.fase, // AN
  ];
}

/* Lo que concluye el auditor (en el original se escribía directamente en la hoja; aquí también desde el panel). */
export const filaConclusiones = (r) => [r.difNoAjustadas || "", r.recomendaciones || "", r.salvedades || "", r.notas || ""]; // MR-TS, AO–AR

const COLOR = "#0F1A2C";
export function encabezadoEntidad(h, ref) {
  const e = proyecto.encabezado();
  h.getRange("A5:G5").values = [["Entidad (o cliente):", e.entidad || "", e.nit ? "ID. " + e.nit : "", e.desde ? "Período de auditoría de: " + e.desde : "", e.hasta ? "Hasta: " + e.hasta : "", "", "Referencia"]];
  h.getRange("A6:G6").values = [["Preparado por:", "", "", "Revisado por:", "", "", ref]];
  h.getRange("A7:D7").values = [["Supervisado por:", "", "", "Aprobado por:"]];
}
/* Encabezado de una columna o de un grupo, combinado y con el color del original. giro: texto vertical en columnas angostas. */
function titulo(h, rango, texto, color = COLOR, giro = false) {
  h.getRange(rango.split(":")[0]).values = [[texto]];
  const r = h.getRange(rango);
  if (rango.includes(":") && r.merge) r.merge(false);
  r.format.fill.color = color;
  r.format.font.name = "Arial";
  r.format.font.size = 11;
  r.format.font.color = "#FFFFFF";
  r.format.font.bold = true;
  r.format.wrapText = true;
  r.format.horizontalAlignment = "Center";
  r.format.verticalAlignment = "Center";
  if (giro) r.format.textOrientation = 90;
}
function rejilla(h, rango) {
  const b = h.getRange(rango).format.borders;
  if (!b || !b.getItem) return;
  ["EdgeTop", "EdgeBottom", "EdgeLeft", "EdgeRight", "InsideHorizontal", "InsideVertical"].forEach((x) => {
    const e = b.getItem(x);
    e.style = "Continuous";
    e.color = "#999999";
  });
}
function cuerpo(h, rango) {
  const f = h.getRange(rango).format;
  f.font.name = "Arial";
  f.font.size = 11;
  f.wrapText = true;
  f.verticalAlignment = "Top";
  rejilla(h, rango);
}
/* Listas desplegables: ayudan a escribir en la hoja, pero no impiden escribir de otra forma (al traer se revisa). */
function desplegable(h, rango, opciones) {
  const v = h.getRange(rango).dataValidation;
  if (!v) return;
  v.rule = { list: { inCellDropDown: true, source: opciones.join(",") } };
  v.errorAlert = { showAlert: false, style: "Information", title: "", message: "" };
}
const anchosDe = (h, lista) => lista.forEach(([cols, w]) => (h.getRange(cols).format.columnWidth = w));
const altosDe = (h) => [[10, 48], [11, 16], [12, 17], [13, 104]].forEach(([f, a]) => (h.getRange("A" + f).format.rowHeight = a));
const letra = (n) => (n > 26 ? String.fromCharCode(64 + Math.floor((n - 1) / 26)) : "") + String.fromCharCode(65 + ((n - 1) % 26));
const AZUL = "#2D7FCF";

function plantillaRN(h) {
  h.getRange("B2").values = [["MATRIZ DE RIESGOS DE NEGOCIO"]];
  encabezadoEntidad(h, "MR-RN");
  const fin = FILA_RN_1 + MAX_NEGOCIO - 1;
  [
    ["A", "Riesgo No."],
    ["B", "Procedimiento de identificación del riesgo"],
    ["C", "Origen del Riesgo"],
    ["D", "Cuenta"],
    ["E", "Nombre de la cuenta"],
    ["F", "Descripción del riesgo"],
    ["G", "Ciclo del negocio"],
    ["Q", "Consideraciones de los factores de riesgo inherente"],
    ["R", "Probabilidad de ocurrencia del riesgo de negocio"],
    ["S", "Impacto del riesgo de negocio"],
    ["T", "Resultado de la evaluación del riesgo"],
    ["U", "Evaluación del riesgo"],
    ["V", "Controles de la Gerencia"],
    ["W", "¿Cómo afecta en los Estados Financieros?"],
    ["X", "Evaluación de la respuesta - Referencia a PT"],
    ["Y", "Enfoque basado en controles: SI/NO"],
    ["Z", "Proceso que administra la transacción significativa y/o el riesgo de negocio"],
    ["AA", "Fase de Auditoría"],
    ["AB", "Conclusión"],
  ].forEach(([c, t]) => titulo(h, c + "10:" + c + "13", t));
  titulo(h, "H10:J10", "Riesgo de negocio y/o fraude significativo");
  ASEVERACIONES_RN.forEach((a, i) => titulo(h, letra(8 + i) + "11:" + letra(8 + i) + "13", a, AZUL, true));
  titulo(h, "K10:P12", "FACTORES DE RIESGO INHERENTE RELEVANTE");
  FACTORES.forEach((f, i) => titulo(h, letra(11 + i) + "13", f, AZUL, true));
  rejilla(h, "A10:AB13");
  cuerpo(h, "A" + FILA_RN_1 + ":AB" + fin);
  h.getRange("H" + FILA_RN_1 + ":P" + fin).format.horizontalAlignment = "Center";
  h.getRange("R" + FILA_RN_1 + ":U" + fin).format.horizontalAlignment = "Center";
  const col = (c) => c + FILA_RN_1 + ":" + c + fin;
  [["B", PROCEDIMIENTOS], ["C", ORIGENES], ["R", ESCALA], ["S", ESCALA], ["U", EVALUACIONES], ["Y", SI_NO], ["Z", PROCESOS], ["AA", FASES]].forEach(([c, l]) => desplegable(h, col(c), l));
  anchosDe(h, [["A:A", 113], ["B:D", 113], ["E:E", 150], ["F:F", 220], ["G:G", 140], ["H:J", 44], ["K:P", 30], ["Q:Q", 200], ["R:U", 98], ["V:X", 180], ["Y:Z", 115], ["AA:AA", 100], ["AB:AB", 220]]);
  altosDe(h);
  h.getRange("AC:AD").columnHidden = true; // probabilidad e impacto en número, para el mapa de calor
}

function plantillaTS(h) {
  h.getRange("A1").values = [["MATRIZ DE TRANSACCIONES SIGNIFICATIVAS"]];
  encabezadoEntidad(h, "MR-TS");
  const anio = (sumarias.fecha("apertura") || "").slice(0, 4);
  const [VINO, GRIS, VERDE, VERDE2] = ["#104862", "#3A3A3A", "#3B7D23", "#13501B"];
  [
    ["A10:A13", "Cuenta"],
    ["B10:B13", "Sumaria"],
    ["C10:C13", "Nombre de la cuenta"],
    ["D10:G12", "Período"],
    ["H10:O12", "Aseveraciones en los estados financieros"],
    ["P10:P13", "Procedimiento de identificación del riesgo"],
    ["Q10:Q13", "Origen del riesgo"],
    ["R10:T10", "EVALUACIÓN DE RIESGOS DE NEGOCIO Y FRAUDE"],
    ["U10:X10", "EVALUACIÓN DEL RIESGO DE LA TRANSACCIÓN SIGNIFICATIVA"],
    ["Y10:AB10", "EVALUACIÓN DE CONTROLES"],
    ["AC10:AF10", "PROCEDIMIENTOS SUSTANTIVOS"],
    ["AG10:AL12", "FACTORES DE RIESGO INHERENTE RELEVANTE"],
    ["AM10:AM13", "Consideraciones de los factores de riesgo inherente"],
    ["AN10:AN13", "Etapa de Auditoría"],
    ["AO10:AR10", "CONCLUSIONES"],
    ["R11:R13", "Riesgos de negocio", VINO, true],
    ["S11:S13", "Uso de trabajo de terceros", VINO, true],
    ["T11:T13", "Riesgo de fraude", VINO, true],
    ["U11:U13", "Probabilidad", GRIS, true],
    ["V11:V13", "Impacto", GRIS, true],
    ["W11:W13", "Resultado", GRIS, true],
    ["X11:X13", "Resultado de la evaluación del riesgo", GRIS],
    ["Y11:Y13", "Enfoque basado en controles: SI/NO", VERDE],
    ["Z11:Z13", "Proceso que administra la transacción significativa y/o el riesgo de negocio", VERDE],
    ["AA11:AA13", "Referencia PTs (programas de evaluación de controles)", VERDE],
    ["AB11:AB13", "Riesgo de errores e irregularidades (Alto, Medio, Bajo) después de probar controles", VERDE],
    ["AC11:AC13", "Pruebas de controles (Cumplimiento)", VERDE2, true],
    ["AD11:AD13", "Procedimientos analíticos (Sustantivos)", VERDE2, true],
    ["AE11:AE13", "Pruebas de detalles (Doble propósito)", VERDE2, true],
    ["AF11:AF13", "Referencia PTs (programas de procedimientos sustantivos)", VERDE2],
    ["AO11:AO13", "Diferencias de auditoría no ajustadas"],
    ["AP11:AP13", "Recomendaciones"],
    ["AQ11:AQ13", "Salvedades o notas en la opinión"],
    ["AR11:AR13", "NOTAS DEL AUDITOR"],
    ["D13", "Cierre (Valores en miles de pesos)"],
    ["E13", "Pre-Cierre (Valores en miles de pesos)"],
    ["F13", "Planificación (Valores en miles de pesos)"],
    ["G13", "31 de diciembre " + (anio || "20XX")],
  ].forEach((x) => titulo(h, ...x));
  ASEVERACIONES_TS.forEach((a, i) => titulo(h, letra(8 + i) + "13", a, AZUL, true));
  FACTORES.forEach((f, i) => titulo(h, letra(33 + i) + "13", f, COLOR, true));
  cuerpo(h, "A14:AR" + FILA_TS_N);
  rejilla(h, "A10:AR13");
  const franja = (fila, color) => {
    const g = h.getRange("A" + fila + ":AR" + fila);
    g.format.fill.color = color;
    g.format.font.bold = true;
  };
  // Materialidad (la escribe el auditor) y totales por clase de cuenta
  h.getRange("C14").values = [["Materialidad General"]];
  franja(14, "#D9F2D0");
  SECCIONES_TS.forEach((x) => {
    h.getRange("C" + x.total).values = [[x.nombre]];
    h.getRange("D" + x.total + ":G" + x.total).formulas = [["D", "E", "F", "G"].map((c) => "=SUM(" + c + x.ini + ":" + c + x.fin + ")")];
    franja(x.total, "#8ED973");
    h.getRange("H" + x.ini + ":O" + x.fin).format.horizontalAlignment = "Center";
    h.getRange("R" + x.ini + ":Y" + x.fin).format.horizontalAlignment = "Center";
    h.getRange("AB" + x.ini + ":AE" + x.fin).format.horizontalAlignment = "Center";
    h.getRange("AG" + x.ini + ":AL" + x.fin).format.horizontalAlignment = "Center";
    [["P", PROCEDIMIENTOS], ["Q", ORIGENES], ["U", ESCALA], ["V", ESCALA], ["X", EVALUACIONES], ["Y", SI_NO], ["Z", PROCESOS], ["AB", DESPUES], ["AN", FASES]].forEach(([c, l]) => desplegable(h, c + x.ini + ":" + c + x.fin, l));
    // como en el original: en naranja, los saldos que alcanzan la materialidad de su corte
    ["D", "E", "F"].forEach((c) => {
      const cf = h.getRange(c + x.ini + ":" + c + x.fin).conditionalFormats;
      if (!cf || !cf.add) return;
      const k = cf.add("Custom").custom;
      k.rule.formula = "=AND(ISNUMBER($" + c + "$14),$" + c + "$14>0,ISNUMBER(" + c + x.ini + "),ABS(" + c + x.ini + ")>=$" + c + "$14)";
      k.format.fill.color = "#FFC000";
    });
  });
  h.getRange("C" + FILA_RESULTADOS).values = [["Resultados"]];
  h.getRange("D" + FILA_RESULTADOS + ":G" + FILA_RESULTADOS).formulas = [["D", "E", "F", "G"].map((c) => "=" + c + "587+" + c + "688+" + c + "1169")];
  franja(FILA_RESULTADOS, "#8ED973");
  h.getRange("D14:G" + FILA_TS_N).numberFormat = "#,##0.00;-#,##0.00";
  anchosDe(h, [["A:B", 92], ["C:C", 170], ["D:G", 120], ["H:O", 34], ["P:Q", 130], ["R:T", 50], ["U:W", 64], ["X:X", 92], ["Y:Y", 80], ["Z:Z", 110], ["AA:AB", 110], ["AC:AE", 40], ["AF:AF", 115], ["AG:AL", 32], ["AM:AM", 180], ["AN:AN", 85], ["AO:AQ", 120], ["AR:AR", 160]]);
  altosDe(h);
}

/* Lleva los riesgos de negocio a «MR-RN»: crea la hoja con su plantilla si no existe; reescribe las filas de cada riesgo. */
export async function llevarANegocio(opciones = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  return sincronia.escribirProtegido("MR-RN", () => escribirNegocio(opciones), opciones);
}

async function escribirNegocio({ forzar = false, activar = true } = {}) {
  const lista = negocio();
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_RN));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_RN));
        plantillaRN(h);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      // «Dejar lo del complemento»: se borra lo escrito a mano (una conclusión en un renglón sin riesgo se respeta)
      if (forzar && !creada) ["A" + FILA_RN_1 + ":AA" + (FILA_RN_1 + MAX_NEGOCIO - 1), "AC" + FILA_RN_1 + ":AD" + (FILA_RN_1 + MAX_NEGOCIO - 1)].forEach((x) => h.getRange(x).clear("Contents"));
      datos.limpiarRN.forEach((n) => {
        const fila = FILA_RN_1 + n - 1;
        h.getRange("A" + fila + ":AA" + fila).clear("Contents");
        h.getRange("AB" + fila + ":AD" + fila).clear("Contents"); // la conclusión era de ese riesgo
      });
      lista.forEach((r) => {
        const fila = FILA_RN_1 + r.numero - 1;
        const a = h.getRange("A" + fila + ":AA" + fila);
        a.numberFormat = [["0", ...new Array(26).fill("@")]];
        a.values = [filaNegocio(r)];
        a.format.wrapText = true;
        a.format.verticalAlignment = "Top";
        h.getRange("AC" + fila + ":AD" + fila).values = [indicesNegocio(r)];
        const co = h.getRange("AB" + fila);
        co.values = [[r.conclusion || ""]];
        co.format.wrapText = true;
        co.format.verticalAlignment = "Top";
      });
      await vestirHoja(ctx, h, HOJA_RN);
      if (activar) h.activate();
      await ctx.sync();
    });
    const limpiadas = datos.limpiarRN.length;
    if (limpiadas) {
      datos.limpiarRN = [];
      await persistir();
    }
    return { ok: true, creada, filas: lista.length, limpiadas };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la matriz de riesgos de negocio", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Lleva las transacciones significativas a «MR-TS»: busca cada cuenta en la columna A (filas 16–2000); si no está, la agrega en la primera fila libre. */
export async function llevarATransacciones(opciones = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  return sincronia.escribirProtegido("MR-TS", () => escribirTransacciones(opciones), opciones);
}

async function escribirTransacciones({ forzar = false, activar = true } = {}) {
  const lista = transacciones();
  const quitadas = porQuitarTS();
  try {
    let creada = false;
    let nuevas = 0;
    let actualizadas = 0;
    const sinSitio = [];
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_TS));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_TS));
        plantillaTS(h);
        creada = true;
      }
      if (activar || creada) h.visibility = "Visible";
      const col = h.getRange("A" + FILA_TS_1 + ":AN" + FILA_TS_N);
      col.load("values");
      await ctx.sync();
      const vistas = col.values.map((f) => String(f[0] == null ? "" : f[0]).trim());
      // evaluaciones que sobran en la hoja: las quitadas y, con «Dejar lo del complemento», las escritas a mano
      const vigentes = new Set(lista.map((r) => r.cuenta));
      col.values.forEach((v, i) => {
        const cuenta = vistas[i];
        if (!cuenta || vigentes.has(cuenta)) return;
        const escrito = v.slice(7, 40).some((x, j) => j !== 19 && j !== 20 && x !== "" && x != null);
        if (!quitadas.includes(cuenta) && !(forzar && escrito)) return;
        const fila = FILA_TS_1 + i;
        (quitadas.includes(cuenta) ? ["H" + fila + ":AR" + fila] : ["H" + fila + ":Z" + fila, "AC" + fila + ":AN" + fila]).forEach((x) => h.getRange(x).clear("Contents"));
      });
      for (const r of lista) {
        const u = ubicarEnMatriz(vistas, claseDeCuenta(r.cuenta, r.sumaria), r.cuenta);
        if (u.sinSitio) {
          sinSitio.push(r.cuenta);
          continue;
        }
        const fila = u.fila;
        if (u.nueva) {
          vistas[fila - FILA_TS_1] = r.cuenta;
          nuevas++;
          h.getRange("A" + fila + ":C" + fila).numberFormat = [["@", "@", "@"]];
          h.getRange("A" + fila + ":C" + fila).values = [[r.cuenta, r.sumaria, r.cuentaNombre]];
        } else actualizadas++;
        const f = filaTransaccion(r);
        [
          ["H" + fila + ":Z" + fila, f.slice(0, 19)],
          ["AA" + fila + ":AB" + fila, f.slice(19, 21)],
          ["AC" + fila + ":AN" + fila, f.slice(21)],
          ["AO" + fila + ":AR" + fila, filaConclusiones(r)],
        ].forEach(([rango, v]) => {
          const a = h.getRange(rango);
          a.values = [v];
          a.format.wrapText = true;
          a.format.verticalAlignment = "Top";
        });
      }
      await vestirHoja(ctx, h, HOJA_TS);
      if (activar) h.activate();
      await ctx.sync();
    });
    if (quitadas.length) {
      datos.limpiarTS = porQuitarTS().filter((x) => !quitadas.includes(x));
      await persistir();
    }
    return { ok: true, creada, filas: lista.length, nuevas, actualizadas, sinSitio };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la matriz de transacciones significativas", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Sube a «MR-TS» las cuentas que ya tienen sumaria, con los saldos de los cortes marcados en «Configuración de Sumarias»
 * (año anterior → G, 1.ª fecha → F, 2.ª → E, cierre → D). Es lo que hacía «procadiciona1» del original: cada cuenta va al bloque de
 * su clase (Activos, Pasivos…); si ya estaba, solo se actualiza el saldo del corte. No toca lo que el auditor escribió en las demás columnas. */
export async function subirBalanceAMatriz() {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  const d = sumarias.paraMatriz();
  if (!d.cortes.length) return { ok: false, motivo: "sin-datos", sinSumaria: d.sinSumaria };
  if (!d.filas.length) return { ok: false, motivo: "sin-sumarias", sinSumaria: d.sinSumaria };
  const r = { ok: true, creada: false, cuentas: d.filas.length, nuevas: 0, actualizadas: 0, sinSitio: [], sinSumaria: d.sinSumaria, cortes: d.cortes };
  try {
    await Excel.run(async (ctx) => {
      let h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_TS));
      await ctx.sync();
      if (h.isNullObject) {
        h = hojaSegura(ctx.workbook.worksheets.add(HOJA_TS));
        plantillaTS(h);
        r.creada = true;
      }
      h.visibility = "Visible";
      // se leen las fórmulas para no convertir en valores los totales de cada bloque
      const bloque = h.getRange("A" + FILA_TS_1 + ":G" + FILA_TS_N);
      bloque.load("formulas");
      await ctx.sync();
      const f = bloque.formulas.map((x) => x.slice());
      const vistas = f.map((x) => String(x[0] == null ? "" : x[0]).trim());
      for (const c of d.filas) {
        const u = ubicarEnMatriz(vistas, c.clase, c.cuenta);
        if (u.sinSitio) {
          r.sinSitio.push(c.cuenta);
          continue;
        }
        const i = u.fila - FILA_TS_1;
        if (u.nueva) {
          vistas[i] = c.cuenta;
          f[i][0] = c.cuenta;
          f[i][1] = c.sumaria;
          f[i][2] = c.descripcion;
          r.nuevas++;
        } else {
          f[i][1] = c.sumaria;
          if (c.descripcion && !f[i][2]) f[i][2] = c.descripcion;
          r.actualizadas++;
        }
        d.cortes.forEach((k) => {
          if (k in c.saldos) f[i][COLUMNA_CORTE[k].charCodeAt(0) - 65] = c.saldos[k];
        });
      }
      h.getRange("A" + FILA_TS_1 + ":A" + FILA_TS_N).numberFormat = "@";
      h.getRange("D" + FILA_TS_1 + ":G" + FILA_TS_N).numberFormat = "#,##0.00;-#,##0.00";
      bloque.formulas = f;
      // fechas de los cortes en la etiqueta de la columna G (31 de diciembre del año anterior)
      const anio = (sumarias.fecha("apertura") || "").slice(0, 4);
      if (anio && d.cortes.includes("apertura")) h.getRange("G13").values = [["31 de diciembre " + anio]];
      await vestirHoja(ctx, h, HOJA_TS);
      h.activate();
      await ctx.sync();
    });
    await sincronia.vigilarEnlace("MR-TS"); // hoja recién creada: queda vigilada y enlazada
    sincronia.pedirRevision("MR-TS");
    return r;
  } catch (e) {
    console.error("AuditX: no se pudo subir el balance a la matriz de transacciones significativas", e);
    return { ...r, ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

/* Al borrar un corte en Sumarias: se vacía su columna en «MR-TS» (solo las filas de cuentas; los totales no se tocan). */
export async function limpiarCorteMatriz(corteId) {
  const col = COLUMNA_CORTE[corteId];
  if (!col) return { ok: true, limpio: false };
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    let limpio = false;
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(HOJA_TS));
      await ctx.sync();
      if (h.isNullObject) return;
      SECCIONES_TS.forEach((x) => h.getRange(col + x.ini + ":" + col + x.fin).clear("Contents"));
      await ctx.sync();
      limpio = true;
    });
    return { ok: true, limpio };
  } catch (e) {
    console.error("AuditX: no se pudo vaciar la columna de la matriz de transacciones significativas", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export function _reiniciar() {
  datos = { negocio: [], transacciones: [], limpiarRN: [], limpiarTS: [] };
}

/* Desde las matrices: qué registro (o qué pestaña) debe abrir el formulario. */
let porAbrir = null;
export const prepararFormulario = (x) => (porAbrir = x);
export const tomarFormulario = () => {
  const x = porAbrir;
  porAbrir = null;
  return x;
};

export default {
  HOJA_RN, HOJA_TS, prepararFormulario, tomarFormulario, filaConclusiones, ESCALA, EVALUACIONES, PROCEDIMIENTOS, ORIGENES, FACTORES, ASEVERACIONES_RN, ASEVERACIONES_TS, MARCAS_TS, PRUEBAS, PROCESOS, FASES, SI_NO,
  iniciar, evaluar, sugerirEvaluacion, indiceEscala, negocio, obtenerNegocio, transacciones, obtenerTransaccion, numeroLibre, resumen, puedeQuitar, hayCuentas, buscarCuenta,
  sugerirCuentas, guardarNegocio, quitarNegocio, guardarTransaccion, quitarTransaccion, revisarNegocio, revisarTransaccion, porQuitarRN, porQuitarTS, filaNegocio, filaTransaccion, llevarANegocio, llevarATransacciones, subirBalanceAMatriz, limpiarCorteMatriz, ubicarEnMatriz, claseDeCuenta, SECCIONES_TS,
};
