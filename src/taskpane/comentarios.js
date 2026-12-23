/*
 * AuditX — Comentarios del papel de trabajo (Comentarios PT)
 *
 * Reemplaza la hoja «Comentarios PT»: fecha y hora, id, de / para, comentario y cerrado.
 *   · Cualquier persona del proyecto deja un comentario sobre un papel (o uno general) dirigido a alguien.
 *   · El destinatario recibe una alerta de tipo «Comentario».
 *   · Un papel con comentarios abiertos no se puede firmar.
 *   · Cierra el comentario quien lo escribió, quien lo recibió, o un supervisor / el socio.
 * Guardado: dentro del libro (namespace propio), igual que el flujo.
 */

import { crearAlmacen } from "./almacen.js";
import flujo from "./flujo.js";
import { hojaDelPapel } from "./firmas-hoja.js";
import { hojaSegura } from "./texto-seguro.js";

/* global document, window, Excel */

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/comentarios/v1", claveLocal: "auditx.comentarios.v1", raiz: "comentarios" });

export const GENERAL = "General";
export const MAX_TEXTO = 500; // como en el original: 500 caracteres por mensaje
/* Tabla de la hoja del papel (columnas BA:BE, desde la fila 3), igual que «Comentarios del PT» del original. */
export const TABLA_HOJA = { titulo: "BA1", encabezados: "BA2:BE2", cab: ["Fecha y Hora", "Id.", "De/Para", "Comentario", "Cerrado"], primeraFila: 3 };

let datos = { version: 1, comentarios: [], actualizado: "" };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));

async function persistir() {
  datos.actualizado = new Date().toISOString();
  const inst = copia(datos);
  cola = cola.then(() => Almacen.guardar(inst));
  return cola;
}

const quien = (pid) => {
  const p = flujo.persona(pid);
  return p ? { id: p.id, nombre: p.nombre, cargo: p.cargo } : { id: pid || "", nombre: "Usuario desconocido", cargo: "" };
};

function avisar(tipo, c) {
  document.dispatchEvent(new CustomEvent("auditx:comentarios-cambio", { detail: { tipo, comentario: copia(c), papel: c.papel } }));
}

function listar({ papel, estado, para, de } = {}) {
  return datos.comentarios
    .filter((c) => (!papel || c.papel === papel) && (!estado || (estado === "abierto") === !c.cerrado) && (!para || c.para.id === para) && (!de || c.de.id === de))
    .slice()
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map(copia);
}

const mensajesDe = (c) => (c.mensajes && c.mensajes.length ? c.mensajes : [{ fecha: c.fecha, de: c.de, para: c.para, texto: c.texto }]);

const abiertosDe = (papel) => datos.comentarios.filter((c) => c.papel === papel && !c.cerrado);

function puedeCerrar(c, pid) {
  return !!pid && (c.de.id === pid || c.para.id === pid || flujo.puedeAsignar(pid));
}

async function agregar({ papel, para, texto }, { por } = {}) {
  const t = (texto || "").trim();
  if (!flujo.persona(por)) return { ok: false, error: "No se sabe quién comenta." };
  if (!t) return { ok: false, error: "Escriba el comentario." };
  if (t.length > MAX_TEXTO) return { ok: false, error: "El comentario tiene más de " + MAX_TEXTO + " caracteres." };
  if (!para || !flujo.persona(para)) return { ok: false, error: "Elija a quién va dirigido." };
  const n = datos.comentarios.length + 1;
  const c = {
    id: "C-" + String(n).padStart(3, "0"),
    fecha: new Date().toISOString(),
    papel: papel || GENERAL,
    de: quien(por),
    para: quien(para),
    texto: t,
    mensajes: [{ fecha: new Date().toISOString(), de: quien(por), para: quien(para), texto: t }],
    turno: para,
    cerrado: false,
    cerradoPor: null,
    fechaCierre: "",
    respuesta: "",
  };
  datos.comentarios.push(c);
  await persistir();
  avisar("nuevo", c);
  return { ok: true, comentario: copia(c) };
}

/* Responder dentro de la misma conversación (como en el original: cada respuesta es otra fila con el mismo Id y cambia el De/Para). */
async function responder(id, { texto } = {}, { por } = {}) {
  const c = datos.comentarios.find((x) => x.id === id);
  if (!c) return { ok: false, error: "No existe ese comentario." };
  if (c.cerrado) return { ok: false, error: "Ese comentario ya está cerrado." };
  if (por !== c.de.id && por !== c.para.id) return { ok: false, error: "Solo quienes participan en la conversación pueden responder." };
  const t = (texto || "").trim();
  if (!t) return { ok: false, error: "Escriba la respuesta." };
  if (t.length > MAX_TEXTO) return { ok: false, error: "La respuesta tiene más de " + MAX_TEXTO + " caracteres." };
  const otro = por === c.de.id ? c.para : c.de;
  if (!c.mensajes) c.mensajes = mensajesDe(c);
  c.mensajes.push({ fecha: new Date().toISOString(), de: quien(por), para: quien(otro.id), texto: t });
  c.turno = otro.id;
  await persistir();
  avisar("respuesta", c);
  return { ok: true, comentario: copia(c) };
}

async function cerrar(id, { por, respuesta } = {}) {
  const c = datos.comentarios.find((x) => x.id === id);
  if (!c) return { ok: false, error: "No existe ese comentario." };
  if (c.cerrado) return { ok: false, error: "Ese comentario ya está cerrado." };
  if (!puedeCerrar(c, por)) return { ok: false, error: "Solo quien lo escribió, quien lo recibió, un supervisor o el socio pueden cerrarlo." };
  if ((respuesta || "").trim().length > MAX_TEXTO) return { ok: false, error: "La respuesta tiene más de " + MAX_TEXTO + " caracteres." };
  c.cerrado = true;
  c.cerradoPor = quien(por);
  c.fechaCierre = new Date().toISOString();
  c.respuesta = (respuesta || "").trim();
  await persistir();
  avisar("cerrado", c);
  return { ok: true, comentario: copia(c) };
}

/* Filas de la hoja: un mensaje por fila; «Cerrado» = Sí solo en el último mensaje de una conversación cerrada. */
export function filasHoja(papel) {
  const filas = [];
  datos.comentarios
    .filter((c) => c.papel === papel)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .forEach((c) => {
      const ms = mensajesDe(c);
      ms.forEach((m, i) => {
        const d = new Date(m.fecha);
        const p = (n) => String(n).padStart(2, "0");
        const f = p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
        filas.push([f, Number(c.id.replace(/\D/g, "")), "de " + m.de.nombre + " a " + m.para.nombre, m.texto, c.cerrado && i === ms.length - 1 ? "Sí" : "No"]);
      });
    });
  return filas;
}

const resultadosHoja = {};

async function sincronizarHoja(papel) {
  const hoja = papel && papel !== GENERAL ? hojaDelPapel(papel) : "";
  if (!hoja) return { ok: true, omitida: true };
  if (typeof Excel === "undefined" || !Excel.run) return { ok: true, omitida: true };
  const filas = filasHoja(papel);
  try {
    let res = { ok: true };
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(hoja));
      await ctx.sync();
      if (h.isNullObject) {
        res = { ok: true, omitida: true };
        return;
      }
      h.protection.load("protected");
      await ctx.sync();
      const estabaProtegida = h.protection.protected;
      if (estabaProtegida) {
        try {
          h.protection.unprotect();
          await ctx.sync();
        } catch (e) {
          res = { ok: false, error: "La hoja «" + hoja + "» tiene contraseña: el comentario quedó en el complemento pero no se escribió en la hoja." };
          return;
        }
      }
      h.getRange(TABLA_HOJA.titulo).values = [["Comentarios del PT"]];
      h.getRange(TABLA_HOJA.encabezados).values = [TABLA_HOJA.cab];
      h.getRange("BA3:BE" + (TABLA_HOJA.primeraFila + Math.max(filas.length, 60))).clear("Contents");
      if (filas.length) h.getRange("BA3:BE" + (TABLA_HOJA.primeraFila + filas.length - 1)).values = filas;
      h.getRange("BA2:BE2").format.font.bold = true;
      if (estabaProtegida) h.protection.protect();
      await ctx.sync();
    });
    return res;
  } catch (e) {
    console.error("AuditX: no se pudieron escribir los comentarios en la hoja", papel, e);
    return { ok: false, error: e && e.message ? e.message : String(e) };
  }
}

async function iniciar() {
  document.addEventListener("auditx:comentarios-cambio", (ev) => {
    const papel = ev.detail && ev.detail.papel;
    cola = cola.then(async () => {
      resultadosHoja[papel] = await sincronizarHoja(papel);
    });
  });
  const guardado = await Almacen.cargar();
  if (guardado && Array.isArray(guardado.comentarios)) datos = guardado;
  flujo.registrarBloqueo((id, accion) => {
    if (accion !== "firmar") return null;
    const n = abiertosDe(id).length;
    return n ? "No se puede firmar: hay " + n + (n === 1 ? " comentario abierto." : " comentarios abiertos.") + " Ciérrelos antes de firmar." : null;
  });
  return api;
}

const api = {
  iniciar,
  listar,
  agregar,
  cerrar,
  puedeCerrar,
  responder,
  filasHoja,
  sincronizarHoja,
  esperarHoja: () => cola,
  resultadoHoja: (papel) => resultadosHoja[papel] || null,
  mensajes: (c) => mensajesDe(c),
  abiertos: (papel) => abiertosDe(papel).length,
  total: () => datos.comentarios.length,
  _reiniciar: async () => {
    datos = { version: 1, comentarios: [], actualizado: "" };
    await persistir();
  },
};

export default api;
