/*
 * AuditX — Sincronización hoja ⇄ complemento
 *
 * Qué resuelve: lo que se escribe a mano en una hoja de Excel también debe llegar al complemento, y lo que se
 * registra en el complemento debe verse en la hoja. De complemento a hoja ya escribe cada módulo; este motor
 * se ocupa del otro sentido y de que nadie pise a nadie:
 *   1. Vigila la hoja (evento de cambios de Excel). Si el contenido ya no coincide con lo último sincronizado,
 *      queda un aviso «La hoja tiene cambios» con un botón para traerlos (nada se aplica solo).
 *   2. Mientras haya cambios sin traer, el complemento NO escribe en esa hoja (bloqueado): primero se traen.
 *   3. Cada módulo se registra con: de dónde lee la hoja, cómo la compara y cómo aplica lo leído.
 *
 * Definición de un enlace:
 *   { id, etiqueta, hoja, leer(): {ok, datos, avisos}, firmar(datos): texto estable, ultima(): texto|null,
 *     fijarUltima(texto), vacio(datos): bool, aplicar(datos, {por, silencioso}) }
 * Evento emitido: «auditx:sincronia-cambio» ({ detail: { id } }).
 */

/* global Excel, document */

const enlaces = new Map();
const estado = new Map(); // id → { pendiente: null | { datos, avisos, firma, cuando } }
const vigilados = new Set();
const temporizadores = new Map();
const ocupados = new Set(); // enlaces que el complemento está escribiendo en este momento
let guardian = null; // quien protege las escrituras de los papeles (sincronia-papel.js)
const ESPERA_MS = 1000;

const avisar = (id) => document.dispatchEvent(new CustomEvent("auditx:sincronia-cambio", { detail: { id } }));
const dentroDeExcel = () => typeof Excel !== "undefined" && !!Excel.run;

export function registrar(def) {
  enlaces.set(def.id, def);
  if (!estado.has(def.id)) estado.set(def.id, { pendiente: null });
}

export const enlace = (id) => enlaces.get(id) || null;

/* Cambios de la hoja que todavía no se han traído (o null). */
export function pendiente(id) {
  const e = estado.get(id);
  return e && e.pendiente ? { avisos: e.pendiente.avisos.slice(), cuando: e.pendiente.cuando } : null;
}

export const bloqueado = (id) => !!pendiente(id);

const fijarPendiente = (id, p) => {
  const e = estado.get(id) || { pendiente: null };
  const antes = !!e.pendiente;
  e.pendiente = p;
  estado.set(id, e);
  if (antes !== !!p || p) avisar(id);
};

export const fijarGuardian = (fn) => (guardian = fn);
export const ocupar = (id) => ocupados.add(id);
export const liberar = (id) => ocupados.delete(id);
export const fijarAlDia = (id) => fijarPendiente(id, null);

/* Toda escritura de un papel pasa por aquí: si su hoja está enlazada, se comprueba que no se vaya a pisar nada. */
export const escribirProtegido = (id, escribir, opciones) => (guardian && enlaces.has(id) ? guardian(id, escribir, opciones) : escribir());

/* Lee la hoja y la compara con lo último sincronizado. */
export async function revisar(id, { interno = false } = {}) {
  const def = enlaces.get(id);
  if (!def) return { ok: false, motivo: "sin-enlace" };
  if (!interno && ocupados.has(id)) {
    pedirRevision(id);
    return { ok: false, motivo: "ocupado" };
  }
  let r;
  try {
    r = await def.leer();
  } catch (e) {
    console.warn("AuditX: no se pudo leer la hoja «" + def.hoja + "»", e);
    return { ok: false, motivo: "error" };
  }
  if (!r.ok) {
    if (r.motivo === "no-existe") fijarPendiente(id, null);
    return r;
  }
  const firma = def.firmar(r.datos);
  const ultima = def.ultima();
  if (ultima === firma) {
    fijarPendiente(id, null);
    return { ok: true, alDia: true, avisos: r.avisos || [] };
  }
  if (ultima == null && def.vacio && def.vacio(r.datos)) {
    // primera vez y la hoja no trae nada propio: se enlaza sin preguntar
    await def.aplicar(r.datos, { silencioso: true });
    def.fijarUltima(firma);
    fijarPendiente(id, null);
    return { ok: true, alDia: true, primera: true, avisos: r.avisos || [] };
  }
  fijarPendiente(id, { datos: r.datos, avisos: r.avisos || [], firma, cuando: new Date().toISOString() });
  return { ok: true, alDia: false, avisos: r.avisos || [] };
}

/* Trae al complemento lo que hay en la hoja. */
export async function traer(id, { por, silencioso = false } = {}) {
  const def = enlaces.get(id);
  if (!def) return { ok: false, motivo: "sin-enlace" };
  const r = await def.leer();
  if (!r.ok) return r;
  await def.aplicar(r.datos, { por, silencioso });
  def.fijarUltima(def.firmar(r.datos));
  fijarPendiente(id, null);
  return { ok: true, avisos: r.avisos || [] };
}

/* Después de que el complemento escribió en la hoja: lo que hay ahora en la hoja pasa a ser lo «sincronizado». */
export async function alinear(id) {
  const def = enlaces.get(id);
  if (!def) return { ok: false, motivo: "sin-enlace" };
  const r = await def.leer();
  if (!r.ok) return r;
  def.fijarUltima(def.firmar(r.datos));
  fijarPendiente(id, null);
  return { ok: true };
}

/* Pide una revisión en un momento (varios cambios seguidos cuentan como uno). */
export function pedirRevision(id) {
  clearTimeout(temporizadores.get(id));
  temporizadores.set(
    id,
    setTimeout(() => {
      revisar(id).catch(() => {});
    }, ESPERA_MS)
  );
}

async function vigilarUno(def) {
  if (vigilados.has(def.id)) return;
  await Excel.run(async (ctx) => {
    const h = ctx.workbook.worksheets.getItemOrNullObject(def.hoja);
    await ctx.sync();
    if (h.isNullObject) return;
    h.onChanged.add(async () => pedirRevision(def.id));
    await ctx.sync();
    vigilados.add(def.id);
  });
}

/* Engancha el evento de cambios a la hoja de un enlace (por ejemplo, recién creada). */
export async function vigilarEnlace(id) {
  const def = enlaces.get(id);
  if (!def || !dentroDeExcel()) return;
  try {
    await vigilarUno(def);
  } catch (e) {
    console.warn("AuditX: no se pudo vigilar la hoja «" + def.hoja + "»", e);
  }
}

/* Engancha el evento de cambios a cada hoja enlazada que exista y hace una primera revisión. */
export async function vigilar() {
  if (!dentroDeExcel()) return;
  for (const def of enlaces.values()) {
    try {
      await vigilarUno(def);
      if (vigilados.has(def.id)) await revisar(def.id);
    } catch (e) {
      console.warn("AuditX: no se pudo vigilar la hoja «" + def.hoja + "»", e);
    }
  }
}

/* Solo para pruebas: deja el motor como recién abierto. */
export function _reiniciar() {
  enlaces.clear();
  estado.clear();
  vigilados.clear();
  ocupados.clear();
  guardian = null;
  temporizadores.forEach((t) => clearTimeout(t));
  temporizadores.clear();
}

export default { registrar, enlace, pendiente, bloqueado, revisar, traer, alinear, pedirRevision, vigilar, vigilarEnlace, fijarGuardian, ocupar, liberar, fijarAlDia, escribirProtegido, _reiniciar };
