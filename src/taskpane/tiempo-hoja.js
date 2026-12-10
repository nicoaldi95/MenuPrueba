/*
 * AuditX — TI · Tiempo Invertido: lectura y escritura de la hoja (funciones puras, sin Excel)
 *
 * Hoja «TI - Tiempo Invertido» (plantilla original):
 *   A13:Y22   un auditor por fila: A código, B nombre, E cargo, I:T horas por mes, X horas presupuestadas
 *   B25:H166  registro de actividades: B actividad, E ref. (código del usuario), F inicio, G fin
 * Las columnas G, H, U, V, W, Y son fórmulas de la hoja: el complemento no las escribe, solo las calcula igual para mostrarlas.
 */

export const FILA_USUARIOS = 13;
export const MAX_USUARIOS = 10;
export const FILA_ACT_1 = 25;
export const FILA_ACT_N = 166;
export const MAX_ACTIVIDADES = FILA_ACT_N - FILA_ACT_1 + 1; // 142
export const TEXTO_VACIO = "Ingresar actividad a realizar";
export const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const LARGO_ACTIVIDAD = 200;
export const MAX_HORAS_MES = 744;
export const MAX_PRESUPUESTO = 99999;

const COL = { A: 0, B: 1, E: 4, F: 5, G: 6, I: 8, T: 19, X: 23 };
const MS_DIA = 86400000;

/* Fecha y hora de Excel (número de serie) ⇄ texto «AAAA-MM-DDTHH:MM». Sin zona horaria: es la hora que se ve en la hoja. */
export function serialAISO(n) {
  if (typeof n !== "number" || !isFinite(n) || n <= 0) return "";
  const t = Math.round(n * 1440) * 60000; // al minuto
  const d = new Date(Date.UTC(1899, 11, 30) + t);
  const p = (x) => String(x).padStart(2, "0");
  return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate()) + "T" + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes());
}

export function isoASerial(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(iso || "");
  if (!m) return "";
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - Date.UTC(1899, 11, 30);
  return Math.round((ms / MS_DIA) * 1440) / 1440;
}

/* Lo que alguien puede escribir a mano en la hoja: número de serie, «AAAA-MM-DD hh:mm» o «d/m/aaaa h:mm AM/PM». */
export function aIsoFechaHora(v) {
  if (typeof v === "number") return serialAISO(v);
  const t = String(v == null ? "" : v).trim();
  if (!t) return "";
  let m =/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?$/.exec(t);
  if (m) return valida(m[1], m[2], m[3], m[4] || 0, m[5] || 0);
  m =/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp])?\.?[Mm]?\.?)?$/.exec(t);
  if (m) {
    let h = +(m[4] || 0);
    if (m[6]) {
      const pm = /p/i.test(m[6]);
      if (h < 1 || h > 12) return "";
      h = pm ? (h % 12) + 12 : h % 12;
    }
    return valida(m[3], m[2], m[1], h, m[5] || 0);
  }
  return "";
}

function valida(a, mes, d, h, mi) {
  const [A, M, D, H, MI] = [+a, +mes, +d, +h, +mi];
  const f = new Date(Date.UTC(A, M - 1, D, H, MI));
  if (f.getUTCFullYear() !== A || f.getUTCMonth() !== M - 1 || f.getUTCDate() !== D || H > 23 || MI > 59) return "";
  const p = (x) => String(x).padStart(2, "0");
  return A + "-" + p(M) + "-" + p(D) + "T" + p(H) + ":" + p(MI);
}

const numero = (v, max, etiqueta, avisos) => {
  if (v === "" || v == null) return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", ".").trim());
  if (!isFinite(n) || n < 0 || n > max) {
    avisos.push(etiqueta + ": «" + v + "» no es un número válido (0 a " + max + "); se dejó vacío.");
    return null;
  }
  return Math.round(n * 100) / 100;
};

/* Horas entre dos fechas «AAAA-MM-DDTHH:MM» (0 si falta alguna o el fin es anterior). */
export function horasEntre(inicio, fin) {
  if (!inicio || !fin) return 0;
  const a = isoASerial(inicio);
  const b = isoASerial(fin);
  return b > a ? Math.round((b - a) * 24 * 100) / 100 : 0;
}

/* valores: A13:Y22 (10 filas × 25 columnas). Devuelve { usuarios, avisos }. */
export function leerUsuarios(valores) {
  const avisos = [];
  const usuarios = [];
  (valores || []).slice(0, MAX_USUARIOS).forEach((f, i) => {
    const codigo = String(f[COL.A] == null ? "" : f[COL.A]).trim();
    const nombre = String(f[COL.B] == null ? "" : f[COL.B]).trim();
    if (!codigo && !nombre) return;
    const fila = FILA_USUARIOS + i;
    const donde = "Fila " + fila + (nombre ? " (" + nombre + ")" : "");
    const meses = [];
    for (let k = 0; k < 12; k++) meses.push(numero(f[COL.I + k], MAX_HORAS_MES, donde + ", " + MESES[k], avisos));
    usuarios.push({
      fila,
      codigo,
      nombre,
      cargo: String(f[COL.E] == null ? "" : f[COL.E]).trim(),
      meses,
      presupuesto: numero(f[COL.X], MAX_PRESUPUESTO, donde + ", horas presupuestadas", avisos),
    });
  });
  const vistos = new Set();
  usuarios.forEach((u) => {
    if (!u.codigo) avisos.push("Fila " + u.fila + ": falta el código del usuario; sus actividades no se podrán asociar.");
    else if (vistos.has(u.codigo)) avisos.push("El código «" + u.codigo + "» está repetido (fila " + u.fila + ").");
    vistos.add(u.codigo);
  });
  return { usuarios, avisos };
}

/* valores: A25:H166 (142 filas × 8 columnas). Devuelve { actividades, avisos }. */
export function leerActividades(valores, codigosValidos) {
  const avisos = [];
  const actividades = [];
  (valores || []).slice(0, MAX_ACTIVIDADES).forEach((f, i) => {
    const fila = FILA_ACT_1 + i;
    let actividad = String(f[COL.B] == null ? "" : f[COL.B]).trim();
    const codigo = String(f[COL.E] == null ? "" : f[COL.E]).trim();
    const inicio = aIsoFechaHora(f[COL.F]);
    const fin = aIsoFechaHora(f[COL.G]);
    const hayFecha = String(f[COL.F] == null ? "" : f[COL.F]).trim() !== "" || String(f[COL.G] == null ? "" : f[COL.G]).trim() !== "";
    if (actividad === TEXTO_VACIO) actividad = "";
    if (!actividad && !codigo && !hayFecha) return;
    if (String(f[COL.F] == null ? "" : f[COL.F]).trim() && !inicio) avisos.push("Fila " + fila + ": la hora de inicio no se entiende; se dejó vacía.");
    if (String(f[COL.G] == null ? "" : f[COL.G]).trim() && !fin) avisos.push("Fila " + fila + ": la hora de finalización no se entiende; se dejó vacía.");
    if (inicio && fin && fin < inicio) avisos.push("Fila " + fila + ": la finalización es anterior al inicio; ese tiempo cuenta como 0 horas.");
    if (codigo && codigosValidos && !codigosValidos.has(codigo)) avisos.push("Fila " + fila + ": el usuario «" + codigo + "» no está en la tabla de auditores.");
    actividades.push({ fila, actividad: actividad.slice(0, LARGO_ACTIVIDAD), codigo, inicio, fin });
  });
  return { actividades, avisos };
}

/* Une las dos lecturas. Es lo que se compara y se guarda. */
export function leerHojaTI(valoresUsuarios, valoresActividades) {
  const u = leerUsuarios(valoresUsuarios);
  const a = leerActividades(valoresActividades, new Set(u.usuarios.map((x) => x.codigo).filter(Boolean)));
  return { datos: { usuarios: u.usuarios, actividades: a.actividades }, avisos: u.avisos.concat(a.avisos) };
}

/* Texto estable de los datos: sirve para saber si la hoja cambió desde la última vez. */
export function firmaDatos(d) {
  const x = d || { usuarios: [], actividades: [] };
  return JSON.stringify([
    x.usuarios.map((u) => [u.fila, u.codigo, u.nombre, u.cargo, u.meses, u.presupuesto]),
    x.actividades.map((a) => [a.fila, a.actividad, a.codigo, a.inicio, a.fin]),
  ]);
}

/* Cuadro por auditor, con las mismas cuentas de las fórmulas de la hoja. */
export function resumen(d) {
  const horasAct = {};
  d.actividades.forEach((a) => {
    horasAct[a.codigo] = (horasAct[a.codigo] || 0) + horasEntre(a.inicio, a.fin);
  });
  const redondeo = (n) => Math.round(n * 100) / 100;
  const filas = d.usuarios.map((u) => {
    const porActividades = redondeo(horasAct[u.codigo] || 0); // V = G × 24
    const porMes = redondeo(u.meses.reduce((s, x) => s + (x || 0), 0)); // U
    return {
      codigo: u.codigo,
      nombre: u.nombre,
      cargo: u.cargo,
      presupuesto: u.presupuesto,
      horasActividades: porActividades,
      horasMes: porMes,
      diferenciaMesActividades: redondeo(porActividades - porMes), // W
      diferenciaPresupuesto: u.presupuesto == null ? null : redondeo(u.presupuesto - porActividades), // Y
    };
  });
  const suma = (k) => redondeo(filas.reduce((s, f) => s + (f[k] || 0), 0));
  return { filas, total: { presupuesto: suma("presupuesto"), horasActividades: suma("horasActividades"), horasMes: suma("horasMes") } };
}

/* Primera fila libre del registro de actividades (null si está lleno). */
export function filaLibre(actividades) {
  const usadas = new Set(actividades.map((a) => a.fila));
  for (let f = FILA_ACT_1; f <= FILA_ACT_N; f++) if (!usadas.has(f)) return f;
  return null;
}

/* Valida una actividad nueva. Devuelve { ok, error } o { ok:true, valor }. */
export function validarActividad({ actividad, codigo, inicio, fin }, usuarios) {
  const t = String(actividad || "").trim();
  if (!t) return { ok: false, error: "Escriba la actividad." };
  if (t.length > LARGO_ACTIVIDAD) return { ok: false, error: "La actividad admite hasta " + LARGO_ACTIVIDAD + " caracteres." };
  if (!usuarios.some((u) => u.codigo === codigo)) return { ok: false, error: "Elija el auditor de la actividad." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio || "") || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(fin || "")) return { ok: false, error: "Indique fecha y hora de inicio y de finalización." };
  if (fin <= inicio) return { ok: false, error: "La finalización debe ser posterior al inicio." };
  return { ok: true, valor: { actividad: t, codigo, inicio, fin } };
}

/* ---- Escritura: matrices listas para poner en la hoja (solo columnas que no son fórmula) ---- */

/* Horas por mes (I:T) y presupuesto (X) de cada auditor. Devuelve [{ fila, meses:[12], presupuesto }]. */
export function escrituraUsuarios(d) {
  return d.usuarios.map((u) => ({ fila: u.fila, meses: u.meses.map((x) => (x == null ? "" : x)), presupuesto: u.presupuesto == null ? "" : u.presupuesto }));
}

/* Una fila de actividad: B, E, F, G. Una fila vacía vuelve al texto de la plantilla. */
export function escrituraActividad(a) {
  if (!a) return { fila: null, b: TEXTO_VACIO, e: "", f: "", g: "" };
  return { fila: a.fila, b: a.actividad, e: a.codigo, f: isoASerial(a.inicio), g: isoASerial(a.fin) };
}
