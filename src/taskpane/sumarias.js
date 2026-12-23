/*
 * AuditX — Sumarias (M5-01 «Agregar Sumarias» y M5-02 «Configuración de Sumarias»)
 *
 * Qué hacía el original (Excel):
 *   · «Agregar Sumarias» mostraba la hoja «Balance para Sumarias» (Cuenta | Descripción | Saldo) para pegar el balance de prueba.
 *   · «Configuración de Sumarias» pedía el nivel de cuentas (cuántos caracteres tiene la cuenta), el corte (1.ª, 2.ª o 3.ª fecha, o los
 *     saldos al 31 de diciembre del año anterior) y repartía las cuentas en las 25 hojas «Sum A…Z» según la sumaria que tuvieran
 *     asignada en la matriz de transacciones significativas. Si la cuenta no estaba asignada avisaba «Quedó vacío».
 *   · Borrar: limpiaba la columna de un corte en las 25 sumarias.
 *
 * Aquí los datos viven en el complemento (se guardan dentro del libro) y las hojas «Sum» se crean/actualizan desde sumarias-hojas.js.
 * La asignación cuenta → sumaria se hace en este mismo módulo. La matriz de transacciones significativas (hoja «MR-TS») y la hoja
 * «EEFF- Paquete de Estados Fros» leen lo cargado aquí con paraMatriz() y paraEEFF().
 *
 * Todo lo de este archivo es puro (no toca Excel) para poder probarlo solo.
 * Evento: «auditx:sumarias-cambio»
 */

import { crearAlmacen } from "./almacen.js";
import flujo from "./flujo.js";
import proyecto from "./proyecto.js";

/* global document */

/* clase: 1 Activo, 2 Pasivo, 3 Patrimonio, 4 Ingresos, 5 Gastos, 6 Costos (igual que la tabla A300:B324 del original).
 * prefijos: sugerencia por el plan único de cuentas colombiano (SUPUESTO: el original no sugería; solo usaba la matriz). */
export const SUMARIAS = [
  { id: "A", nombre: "Efectivo y Equivalentes de efectivo", clase: 1, prefijos: ["11"], hoja: "Sum A- Efectivo y Equivalentes " },
  { id: "B", nombre: "Inversiones", clase: 1, prefijos: ["12"], hoja: "Sum B- Inversiones" },
  { id: "C", nombre: "Cuentas por cobrar", clase: 1, prefijos: ["13"], hoja: "Sum C- Cuentas por cobrar" },
  { id: "D", nombre: "Inventarios", clase: 1, prefijos: ["14"], hoja: "Sum D- Inventarios" },
  { id: "E", nombre: "Propiedad, planta y equipo", clase: 1, prefijos: ["15"], hoja: "Sum E- Propiedad, planta y equi" },
  { id: "F", nombre: "Activos Intangibles", clase: 1, prefijos: ["16"], hoja: "Sum F- Activos Intangibles" },
  { id: "G", nombre: "Activos Diferidos", clase: 1, prefijos: ["17"], hoja: "Sum G- Activos Diferidos" },
  { id: "H", nombre: "Otros Activos", clase: 1, prefijos: ["18", "19"], hoja: "Sum H- Otros Activos" },
  { id: "J", nombre: "Obligaciones Financieras", clase: 2, prefijos: ["21"], hoja: "Sum J- Obligaciones Financieras" },
  { id: "K", nombre: "Proveedores", clase: 2, prefijos: ["22"], hoja: "Sum K- Proveedores" },
  { id: "L", nombre: "Cuentas por pagar", clase: 2, prefijos: ["23"], hoja: "Sum L- Cuentas por pagar" },
  { id: "M", nombre: "Impuestos y Contribuciones", clase: 2, prefijos: ["24"], hoja: "Sum M- Impuestos y Contribucion" },
  { id: "N", nombre: "Beneficios a Empleados", clase: 2, prefijos: ["25"], hoja: "Sum N- Beneficios a Empleados" },
  { id: "O", nombre: "Pasivos Estimados y Provisiones", clase: 2, prefijos: ["26"], hoja: "Sum O- Pasivos Estimados y Prov" },
  { id: "P", nombre: "Pasivos Diferidos", clase: 2, prefijos: ["27"], hoja: "Sum P- Pasivos Diferidos" },
  { id: "Q", nombre: "Otros Pasivos", clase: 2, prefijos: ["28", "29"], hoja: "Sum Q- Otros Pasivos" },
  { id: "R", nombre: "Patrimonio", clase: 3, prefijos: ["3"], hoja: "Sum R- Patrimonio" },
  { id: "S", nombre: "Ingresos Operacionales", clase: 4, prefijos: ["41"], hoja: "Sum S- Ingresos Operacionales" },
  { id: "T", nombre: "Ingresos No Operacionales", clase: 4, prefijos: ["42"], hoja: "Sum T- Ingresos No Operacionale" },
  { id: "U", nombre: "Gastos de Administracion", clase: 5, prefijos: ["51"], hoja: "Sum U- Gastos de Administracion" },
  { id: "V", nombre: "Gastos de Ventas", clase: 5, prefijos: ["52"], hoja: "Sum V- Gastos de Ventas" },
  { id: "W", nombre: "Gastos Financieros", clase: 5, prefijos: ["53"], hoja: "Sum W- Gastos Financieros" },
  { id: "X", nombre: "Impuestos a las Ganancias", clase: 5, prefijos: ["54"], hoja: "Sum X- Impuestos a las Ganancia" },
  { id: "Y", nombre: "Costo de Producción", clase: 6, prefijos: ["7"], hoja: "Sum Y- Costo de Producción" },
  { id: "Z", nombre: "Costo de Ventas", clase: 6, prefijos: ["6"], hoja: "Sum Z- Costo de Ventas" },
];
export const sumariaPorId = (id) => SUMARIAS.find((s) => s.id === id) || null;

/* col: columna de la hoja «Sum» donde va el saldo de ese corte (C, D, F, H en el original). */
export const CORTES = [
  { id: "apertura", etiqueta: "Saldos al 31 de diciembre del año anterior", corta: "Año anterior", col: "C" },
  { id: "c1", etiqueta: "1.ª fecha (planificación)", corta: "1.ª fecha", col: "D", clave: "planificacion" },
  { id: "c2", etiqueta: "2.ª fecha (pre-cierre)", corta: "2.ª fecha", col: "F", clave: "precierre" },
  { id: "c3", etiqueta: "3.ª fecha (cierre)", corta: "3.ª fecha", col: "H", clave: "cierre" },
];
export const corteDe = (id) => CORTES.find((c) => c.id === id) || null;

export const NIVELES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const MAX_FILAS_BALANCE = 4000; // el original recorría hasta la fila 4000
export const MAX_FILAS_SUMARIA = 188; // filas 13 a 200 de cada hoja «Sum»
export const MAX_DESCRIPCION = 200;

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/sumarias/v1", claveLocal: "auditx.sumarias.v1", raiz: "sumarias" });

const vacio = () => ({
  nivel: 0, // 0 = aún no se ha cargado ningún balance
  cuentas: {}, // cuenta -> descripción
  saldos: { apertura: {}, c1: {}, c2: {}, c3: {} }, // corte -> cuenta -> saldo
  fechas: { apertura: "", c1: "", c2: "", c3: "" }, // fechas escritas aquí (si no, salen del cronograma)
  asignaciones: {}, // cuenta -> id de sumaria
  notas: {}, // cuenta -> { ref1, ref2, debitos, creditos } (columnas E, G, I, J de las hojas «Sum»)
  aMatriz: false, // «subir también a la matriz de transacciones significativas» (true si algún corte quedó marcado)
  matrizCortes: { apertura: false, c1: false, c2: false, c3: false }, // qué cortes suben a la matriz (el original solo recordaba el último clic)
  eeff: { apertura: [], c3: [] }, // balance completo (todos los niveles) para el papel «EEFF- Paquete de Estados Fros»
  eeffFecha: "", // fecha en que se generó el balance auditado (C9 del papel EEFF)
  historial: [],
  actualizado: "",
});

let datos = vacio();
let pegado = []; // balance leído de la hoja o pegado; todavía no cargado (no se guarda)
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const avisar = () => document.dispatchEvent(new CustomEvent("auditx:sumarias-cambio"));

async function persistir() {
  datos.actualizado = new Date().toISOString();
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
}

function anotar(accion, detalle, por) {
  const p = flujo.persona(por);
  datos.historial.push({ fecha: new Date().toISOString(), por: p ? { id: p.id, nombre: p.nombre } : { id: por || "", nombre: "Desconocido" }, accion, detalle });
  if (datos.historial.length > 100) datos.historial.shift();
}

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = vacio();
  if (g && typeof g === "object") {
    datos.nivel = NIVELES.includes(g.nivel) ? g.nivel : 0;
    ["cuentas", "asignaciones", "notas"].forEach((k) => {
      if (g[k] && typeof g[k] === "object") datos[k] = g[k];
    });
    CORTES.forEach((c) => {
      if (g.saldos && g.saldos[c.id] && typeof g.saldos[c.id] === "object") datos.saldos[c.id] = g.saldos[c.id];
      if (g.fechas && typeof g.fechas[c.id] === "string") datos.fechas[c.id] = g.fechas[c.id];
    });
    datos.aMatriz = !!g.aMatriz;
    CORTES.forEach((c) => {
      if (g.matrizCortes && typeof g.matrizCortes === "object") datos.matrizCortes[c.id] = !!g.matrizCortes[c.id];
      else datos.matrizCortes[c.id] = !!g.aMatriz && Object.keys(datos.saldos[c.id]).length > 0; // libros guardados con la versión anterior
    });
    ["apertura", "c3"].forEach((k) => {
      if (g.eeff && Array.isArray(g.eeff[k])) datos.eeff[k] = g.eeff[k].filter((f) => f && typeof f.cuenta === "string");
    });
    datos.eeffFecha = typeof g.eeffFecha === "string" ? g.eeffFecha : "";
    datos.historial = Array.isArray(g.historial) ? g.historial : [];
    datos.actualizado = g.actualizado || "";
  }
  pegado = [];
}

/* ===================================================================== leer el balance (puro) */

/* Número desde lo que venga de Excel o de un texto pegado. Acepta 1.234.567,89 · 1,234,567.89 · (1.500) · -300 · $ 2.000.
 * Devuelve NaN si no es un número. Vacío = 0. */
export function leerSaldo(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  if (v == null) return 0;
  let t = String(v).trim().replace(/[$\s]/g, "");
  if (t === "") return 0;
  let neg = false;
  if (/^\(.*\)$/.test(t)) {
    neg = true;
    t = t.slice(1, -1);
  }
  if (t.startsWith("-")) {
    neg = !neg;
    t = t.slice(1);
  }
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return NaN;
  const p = t.lastIndexOf("."),
    c = t.lastIndexOf(",");
  if (p >= 0 && c >= 0) {
    const dec = p > c ? "." : ",";
    const mil = dec === "." ? "," : ".";
    t = t.split(mil).join("").replace(dec, ".");
  } else if (c >= 0) {
    t = /^\d{1,3}(,\d{3})+$/.test(t) ? t.split(",").join("") : t.replace(",", ".");
  } else if (p >= 0) {
    t = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.split(".").join("") : t;
  }
  if ((t.match(/\./g) || []).length > 1) return NaN;
  const n = Number(t);
  return Number.isFinite(n) ? (neg ? -n : n) : NaN;
}

export const textoCuenta = (v) => (v == null ? "" : String(v)).trim();

/* Texto copiado de Excel (columnas separadas por tabulador) → filas { cuenta, descripcion, saldo(crudo) }. */
export function filasDeTexto(texto) {
  return String(texto || "")
    .split(/\r?\n/)
    .map((l) => l.split("\t"))
    .filter((p) => p.some((x) => x.trim() !== ""))
    .map((p) => ({ cuenta: (p[0] || "").trim(), descripcion: (p[1] || "").trim(), saldo: p.slice(2).join(" ").trim() }))
    .filter((f, i) => !(i === 0 && /^cuenta$/i.test(f.cuenta) && !/\d/.test(String(f.saldo)))); // salta el encabezado
}

/* Revisa las filas leídas. Devuelve lo que sirve y lo que habría que corregir. nivel: 0 = solo contar por nivel. */
export function analizarBalance(filas, nivel = 0) {
  const r = { total: filas.length, validas: [], porNivel: {}, otrosNiveles: 0, vacias: [], invalidas: [], repetidas: [], demasiadas: filas.length > MAX_FILAS_BALANCE };
  const vistas = new Set();
  filas.slice(0, MAX_FILAS_BALANCE).forEach((f, i) => {
    const fila = i + 2; // fila de la hoja (la 1 es el encabezado)
    const cuenta = textoCuenta(f.cuenta);
    if (!cuenta) {
      if (String(f.descripcion || "").trim() || String(f.saldo == null ? "" : f.saldo).trim()) r.vacias.push(fila);
      return;
    }
    r.porNivel[cuenta.length] = (r.porNivel[cuenta.length] || 0) + 1;
    if (nivel && cuenta.length !== nivel) {
      r.otrosNiveles++;
      return;
    }
    const saldo = leerSaldo(f.saldo);
    if (Number.isNaN(saldo)) {
      r.invalidas.push({ fila, cuenta, saldo: String(f.saldo) });
      return;
    }
    if (vistas.has(cuenta)) {
      r.repetidas.push({ fila, cuenta });
      return;
    }
    vistas.add(cuenta);
    r.validas.push({ cuenta, descripcion: String(f.descripcion == null ? "" : f.descripcion).trim().slice(0, MAX_DESCRIPCION), saldo });
  });
  r.errores = r.demasiadas || r.invalidas.length > 0 || r.repetidas.length > 0 || r.vacias.length > 0;
  return r;
}

export function fijarPegado(filas) {
  pegado = filas.slice(0, MAX_FILAS_BALANCE + 1);
  avisar();
  return analizarBalance(pegado, 0);
}
export const hayPegado = () => pegado.length > 0;
export const limpiarPegado = () => {
  pegado = [];
  avisar();
};
export const filasPegadas = () => pegado.map((f) => ({ ...f }));
export const analisisPegado = (nivel = 0) => analizarBalance(pegado, nivel);

/* ===================================================================== fechas y estado */

/* Un día antes de «desde» (inicio del período de auditoría); si no hay, el cierre del año anterior del cronograma. */
function fechaApertura() {
  const d = proyecto.proyecto().desde;
  if (d) {
    const [a, m, dd] = d.split("-").map(Number);
    const f = new Date(Date.UTC(a, m - 1, dd - 1));
    return f.toISOString().slice(0, 10);
  }
  return proyecto.cronograma().cierreAnterior || "";
}

export function fecha(corte) {
  if (datos.fechas[corte]) return datos.fechas[corte];
  if (corte === "apertura") return fechaApertura();
  const def = corteDe(corte);
  const f = proyecto.cronograma().fechasClave.find((x) => x.id === def.clave);
  return f && f.aplica ? f.fecha || "" : "";
}

export function estado() {
  const cortes = CORTES.map((c) => {
    const n = Object.keys(datos.saldos[c.id]).length;
    return { id: c.id, etiqueta: c.etiqueta, corta: c.corta, col: c.col, fecha: fecha(c.id), cuentas: n, cargado: n > 0, total: sumar(Object.values(datos.saldos[c.id])) };
  });
  const cuentas = Object.keys(datos.cuentas);
  return {
    nivel: datos.nivel,
    nivelFijo: datos.nivel > 0,
    cortes,
    cuentas: cuentas.length,
    sinSumaria: cuentas.filter((c) => !datos.asignaciones[c]).length,
    aMatriz: CORTES.some((k) => datos.matrizCortes[k.id] && Object.keys(datos.saldos[k.id]).length > 0),
    matrizCortes: { ...datos.matrizCortes },
    eeff: { anterior: datos.eeff.apertura.length, auditado: datos.eeff.c3.length },
    actualizado: datos.actualizado,
  };
}
const sumar = (l) => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;
export const historial = () => copia(datos.historial);

/* ===================================================================== cargar el balance en un corte */

/* filas: lo que devuelve analizarBalance().validas ya filtrado al nivel; aquí se vuelve a revisar todo. */
export async function cargarBalance({ filas, corte, nivel, fecha: fechaCorte = "", aMatriz = false, por }) {
  const def = corteDe(corte);
  if (!def) return { ok: false, error: "Elija a qué corte pertenece el balance." };
  if (!NIVELES.includes(nivel)) return { ok: false, error: "Elija el nivel de las cuentas." };
  if (datos.nivel && datos.nivel !== nivel) return { ok: false, error: "Ya hay un balance cargado con cuentas de " + datos.nivel + " caracteres. Para cambiar el nivel primero borre los balances cargados." };
  const fch = (fechaCorte || fecha(corte) || "").slice(0, 10);
  if (corte !== "apertura" && !fch) return { ok: false, error: "La fecha del corte no puede estar vacía." };
  if (fch && !/^\d{4}-\d{2}-\d{2}$/.test(fch)) return { ok: false, error: "La fecha del corte no es válida." };
  const a = analizarBalance(filas, nivel);
  if (a.demasiadas) return { ok: false, error: "El balance tiene más de " + MAX_FILAS_BALANCE + " filas." };
  if (a.vacias.length) return { ok: false, error: "Hay filas con descripción o saldo pero sin cuenta (fila " + a.vacias.slice(0, 5).join(", ") + (a.vacias.length > 5 ? "…" : "") + ")." };
  if (a.invalidas.length) return { ok: false, error: "El saldo de la cuenta " + a.invalidas[0].cuenta + " (fila " + a.invalidas[0].fila + ") no es un número: «" + a.invalidas[0].saldo + "»." + (a.invalidas.length > 1 ? " Hay " + (a.invalidas.length - 1) + " más." : "") };
  if (a.repetidas.length) return { ok: false, error: "La cuenta " + a.repetidas[0].cuenta + " está repetida (fila " + a.repetidas[0].fila + ")." + (a.repetidas.length > 1 ? " Hay " + (a.repetidas.length - 1) + " repetidas más." : "") };
  if (!a.validas.length) return { ok: false, error: "No hay cuentas de " + nivel + " caracteres en el balance." + (Object.keys(a.porNivel).length ? " Hay cuentas de: " + Object.keys(a.porNivel).join(", ") + " caracteres." : "") };

  const reemplaza = Object.keys(datos.saldos[corte]).length > 0;
  const nuevas = a.validas.filter((f) => !(f.cuenta in datos.cuentas)).length;
  datos.nivel = nivel;
  datos.saldos[corte] = {};
  a.validas.forEach((f) => {
    datos.saldos[corte][f.cuenta] = f.saldo;
    if (!datos.cuentas[f.cuenta] || f.descripcion) datos.cuentas[f.cuenta] = f.descripcion;
  });
  if (fch && corte !== "apertura") datos.fechas[corte] = fch;
  if (corte === "apertura") {
    datos.matrizCortes.apertura = true; // igual que el original: el balance del año anterior siempre sube a la matriz
    if (fch) datos.fechas.apertura = fch;
  } else {
    datos.matrizCortes[corte] = !!aMatriz;
  }
  datos.aMatriz = CORTES.some((k) => datos.matrizCortes[k.id]);
  // Papel «EEFF- Paquete de Estados Fros»: el original copiaba el balance completo (todos los niveles) del año anterior y del cierre
  if (corte === "apertura" || corte === "c3") {
    datos.eeff[corte] = analizarBalance(filas, 0).validas;
    if (corte === "c3") datos.eeffFecha = new Date().toISOString().slice(0, 10);
  }
  const faltantes = Object.keys(datos.cuentas).filter((c) => !(c in datos.saldos[corte])).length;
  const sinSumaria = a.validas.filter((f) => !datos.asignaciones[f.cuenta]).length;
  anotar("cargar", def.corta + ": " + a.validas.length + " cuentas de " + nivel + " caracteres" + (reemplaza ? " (reemplazó el anterior)" : ""), por);
  await persistir();
  avisar();
  return { ok: true, cargadas: a.validas.length, nuevas, reemplazo: reemplaza, ignoradas: a.otrosNiveles, sinSumaria, faltantes };
}

/* ===================================================================== asignar cuentas a sumarias */

export function cuentas({ texto = "", soloSinAsignar = false, sumaria = "" } = {}) {
  const t = texto.trim().toLowerCase();
  return Object.keys(datos.cuentas)
    .sort()
    .filter((c) => {
      if (soloSinAsignar && datos.asignaciones[c]) return false;
      if (sumaria && datos.asignaciones[c] !== sumaria) return false;
      return !t || c.toLowerCase().includes(t) || (datos.cuentas[c] || "").toLowerCase().includes(t);
    })
    .map((c) => ({ cuenta: c, descripcion: datos.cuentas[c], sumaria: datos.asignaciones[c] || "", saldos: Object.fromEntries(CORTES.map((k) => [k.id, k.id in datos.saldos && c in datos.saldos[k.id] ? datos.saldos[k.id][c] : null])) }));
}

export async function asignar(lista, sumariaId, { por } = {}) {
  if (sumariaId && !sumariaPorId(sumariaId)) return { ok: false, error: "Esa sumaria no existe." };
  const validas = lista.filter((c) => c in datos.cuentas);
  if (!validas.length) return { ok: false, error: "No hay cuentas para asignar." };
  validas.forEach((c) => {
    if (sumariaId) datos.asignaciones[c] = sumariaId;
    else delete datos.asignaciones[c];
  });
  if (validas.length > 1) anotar("asignar", validas.length + " cuentas → " + (sumariaId ? "Sum " + sumariaId : "sin sumaria"), por);
  await persistir();
  avisar();
  return { ok: true, n: validas.length };
}

/* Sugiere la sumaria por el comienzo de la cuenta (PUC colombiano). Solo completa las que están sin asignar. */
export function sugerencia(cuenta) {
  let mejor = null;
  SUMARIAS.forEach((s) =>
    s.prefijos.forEach((p) => {
      if (cuenta.startsWith(p) && (!mejor || p.length > mejor.p.length)) mejor = { p, id: s.id };
    })
  );
  return mejor ? mejor.id : "";
}
export async function sugerirTodas({ por } = {}) {
  let n = 0;
  Object.keys(datos.cuentas).forEach((c) => {
    if (datos.asignaciones[c]) return;
    const s = sugerencia(c);
    if (s) {
      datos.asignaciones[c] = s;
      n++;
    }
  });
  if (n) {
    anotar("sugerir", n + " cuentas asignadas por el plan de cuentas", por);
    await persistir();
    avisar();
  }
  return { ok: true, n, sinSugerencia: Object.keys(datos.cuentas).filter((c) => !datos.asignaciones[c]).length };
}

/* ===================================================================== Ref. y ajustes de cada cuenta */

/* Van por cuenta: si la cuenta cambia de sumaria, sus Ref. y ajustes la siguen. */
export const notaDe = (cuenta) => ({ ref1: "", ref2: "", debitos: "", creditos: "", ...(datos.notas[cuenta] || {}) });
export const existeCuenta = (cuenta) => cuenta in datos.cuentas;

export async function guardarNota(cuenta, campos) {
  if (!(cuenta in datos.cuentas)) return { ok: false, error: "Esa cuenta no está en el balance cargado." };
  const nota = {};
  for (const k of ["ref1", "ref2"]) {
    const t = String(campos[k] == null ? "" : campos[k]).trim().slice(0, 150);
    if (t) nota[k] = t;
  }
  for (const k of ["debitos", "creditos"]) {
    if (String(campos[k] == null ? "" : campos[k]).trim() === "") continue;
    const n = leerSaldo(campos[k]);
    if (Number.isNaN(n)) return { ok: false, error: (k === "debitos" ? "Débitos" : "Créditos") + ": «" + campos[k] + "» no es un número." };
    nota[k] = n;
  }
  if (Object.keys(nota).length) datos.notas[cuenta] = nota;
  else delete datos.notas[cuenta];
  await persistir();
  avisar();
  return { ok: true };
}

/* ===================================================================== consultas por sumaria */

export function resumen() {
  return SUMARIAS.map((s) => {
    const cs = Object.keys(datos.cuentas).filter((c) => datos.asignaciones[c] === s.id).sort();
    return {
      id: s.id,
      nombre: s.nombre,
      hoja: s.hoja,
      clase: s.clase,
      cuentas: cs.length,
      totales: Object.fromEntries(CORTES.map((k) => [k.id, sumar(cs.filter((c) => c in datos.saldos[k.id]).map((c) => datos.saldos[k.id][c]))])),
    };
  });
}

/* Lo que necesita la hoja de una sumaria: sus cuentas con los saldos de cada corte. */
export function filasDeSumaria(id) {
  return Object.keys(datos.cuentas)
    .filter((c) => datos.asignaciones[c] === id)
    .sort()
    .map((c) => ({ cuenta: c, descripcion: datos.cuentas[c], saldos: Object.fromEntries(CORTES.filter((k) => c in datos.saldos[k.id]).map((k) => [k.id, datos.saldos[k.id][c]])) }));
}

/* Para la hoja «MR-TS» (matriz de transacciones significativas): las cuentas que ya tienen sumaria, con los saldos de los cortes que
 * se marcaron para subir a la matriz. Como en el original, una cuenta sin sumaria no sube («Quedó vacío»). */
export function paraMatriz() {
  const cortes = CORTES.filter((k) => datos.matrizCortes[k.id] && Object.keys(datos.saldos[k.id]).length > 0);
  if (!cortes.length) return { cortes: [], filas: [], sinSumaria: 0 };
  let sinSumaria = 0;
  const filas = [];
  Object.keys(datos.cuentas)
    .sort()
    .forEach((c) => {
      const saldos = Object.fromEntries(cortes.filter((k) => c in datos.saldos[k.id]).map((k) => [k.id, datos.saldos[k.id][c]]));
      if (!Object.keys(saldos).length) return;
      const s = sumariaPorId(datos.asignaciones[c]);
      if (!s) {
        sinSumaria++;
        return;
      }
      filas.push({ cuenta: c, descripcion: datos.cuentas[c], sumaria: s.nombre, sumariaId: s.id, clase: s.clase, saldos });
    });
  return { cortes: cortes.map((k) => k.id), filas, sinSumaria };
}

/* Para la hoja «EEFF- Paquete de Estados Fros»: balance del año anterior y balance auditado (cierre), con todas sus cuentas. */
export function paraEEFF() {
  // libros guardados con la versión anterior no tienen el balance completo: se usan las cuentas del nivel cargado
  const de = (k) => (datos.eeff[k].length ? copia(datos.eeff[k]) : Object.keys(datos.saldos[k]).sort().map((c) => ({ cuenta: c, descripcion: datos.cuentas[c] || "", saldo: datos.saldos[k][c] })));
  return { anterior: de("apertura"), auditado: de("c3"), fecha: datos.eeffFecha, fechaAnterior: fecha("apertura") };
}

/* Dónde colocar las cuentas en una hoja «Sum» que ya tiene filas: las que ya están se actualizan en su fila; las nuevas van en la
 * primera fila libre (igual que el original). existentes: lista de cuentas leídas de A13:A200 ("" si la fila está libre). */
export function planificarFilas(existentes, filas) {
  const posicion = new Map();
  existentes.forEach((c, i) => {
    if (c !== "" && !posicion.has(c)) posicion.set(c, i);
  });
  const libres = [];
  existentes.forEach((c, i) => {
    if (c === "") libres.push(i);
  });
  let siguiente = existentes.length;
  const plan = [];
  const sinSitio = [];
  filas.forEach((f) => {
    if (posicion.has(f.cuenta)) {
      plan.push({ indice: posicion.get(f.cuenta), nueva: false, fila: f });
    } else {
      const i = libres.length ? libres.shift() : siguiente < MAX_FILAS_SUMARIA ? siguiente++ : -1;
      if (i < 0) sinSitio.push(f.cuenta);
      else plan.push({ indice: i, nueva: true, fila: f });
    }
  });
  return { plan, sinSitio };
}

/* ===================================================================== borrar */

export async function borrarCorte(corte, { por } = {}) {
  const def = corteDe(corte);
  if (!def) return { ok: false, error: "Elija el corte que quiere borrar." };
  if (!Object.keys(datos.saldos[corte]).length) return { ok: false, error: "No hay balance cargado en «" + def.corta + "»." };
  const n = Object.keys(datos.saldos[corte]).length;
  datos.saldos[corte] = {};
  datos.fechas[corte] = "";
  datos.matrizCortes[corte] = false;
  datos.aMatriz = CORTES.some((k) => datos.matrizCortes[k.id]);
  if (corte in datos.eeff) datos.eeff[corte] = [];
  if (corte === "c3") datos.eeffFecha = "";
  // las cuentas que ya no tienen saldo en ningún corte se quitan de la lista
  Object.keys(datos.cuentas).forEach((c) => {
    if (!CORTES.some((k) => c in datos.saldos[k.id])) {
      delete datos.cuentas[c];
      delete datos.asignaciones[c];
    }
  });
  const quedan = CORTES.some((k) => Object.keys(datos.saldos[k.id]).length);
  if (!quedan) {
    datos.nivel = 0; // sin balances vuelve a poderse cambiar el nivel
    datos.aMatriz = false;
    datos.matrizCortes = { apertura: false, c1: false, c2: false, c3: false };
    datos.asignaciones = {};
  }
  anotar("borrar", def.corta + ": se quitaron " + n + " cuentas", por);
  await persistir();
  avisar();
  return { ok: true, n, nivelLibre: !quedan };
}

/* Para pruebas */
export function _reiniciar() {
  datos = vacio();
  pegado = [];
}

export default {
  SUMARIAS, CORTES, NIVELES, iniciar, leerSaldo, filasDeTexto, analizarBalance, fijarPegado, hayPegado, limpiarPegado, analisisPegado, filasPegadas, fecha, estado,
  cargarBalance, cuentas, asignar, notaDe, guardarNota, existeCuenta, sugerencia, sugerirTodas, resumen, filasDeSumaria, paraMatriz, paraEEFF, planificarFilas, borrarCorte, historial, sumariaPorId, corteDe,
};
