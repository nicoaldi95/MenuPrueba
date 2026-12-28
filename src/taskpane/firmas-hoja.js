/*
 * AuditX — Firmas en la hoja del papel (como firmaba el original)
 *
 * Cada vez que un papel cambia de firma (envío, visto bueno, firma final, devolución o reapertura), se escribe en la hoja del papel:
 *   Preparó  B6 (nombre) y C6 (fecha)      Revisó  E6 y F6
 *   Supervisó B7 y C7                       Aprobó  E7 y F7
 * y, si la persona cargó su firma digital, se inserta la imagen sobre la celda del nombre.
 * Al aprobar se protege la hoja (con la contraseña que escriba quien firma, si quiere); al devolver o reabrir se desprotege.
 * Si el papel no tiene hoja en el libro, o no se está dentro de Excel, solo queda el historial del complemento.
 */

import flujo from "./flujo.js";
import { PAQUETES } from "./botones.config.js";
import { CATALOGO } from "./catalogo.js";
import { hojaSegura } from "./texto-seguro.js";

/* global Excel, document */

export const CELDAS = { prepara: ["B6", "C6"], revisa: ["E6", "F6"], supervisa: ["B7", "C7"], aprueba: ["E7", "F7"] };
const PREFIJO_FORMA = "AuditX_firma_";
const ACCIONES_QUE_FIRMAN = ["enviar", "visto-bueno", "devolver", "firmar", "reabrir"];

const resultados = {};
const claves = new Map();
let cola = Promise.resolve();

export function hojaDelPapel(id) {
  let hoja = "";
  const rec = (es) =>
    es.forEach((e) => {
      if (e.tipo === "menu") rec(e.hijos);
      else if (e.id === id && e.hoja) hoja = e.hoja;
    });
  PAQUETES.forEach((p) => rec(p.entradas));
  if (hoja) return hoja;
  const c = CATALOGO.find((x) => (x.id || x.codigo) === id);
  return c && c.hoja ? c.hoja : "";
}

/* Firmas vigentes según el historial: devolver o reabrir las borra. Devuelve { prepara, revisa, supervisa, aprueba } con { persona, fecha } o null. */
export function firmasVigentes(id) {
  const out = { prepara: null, revisa: null, supervisa: null, aprueba: null };
  flujo
    .ficha(id)
    .historial.slice()
    .reverse()
    .forEach((h) => {
      if (h.accion === "devolver" || h.accion === "reabrir") Object.keys(out).forEach((k) => (out[k] = null));
      else if (h.accion === "enviar") out.prepara = { persona: h.por, fecha: h.fecha };
      else if (h.accion === "visto-bueno" && out[h.rol] !== undefined) out[h.rol] = { persona: h.por, fecha: h.fecha };
      else if (h.accion === "firmar") out.aprueba = { persona: h.por, fecha: h.fecha };
    });
  return out;
}

const fmt = (iso) => {
  const d = new Date(iso);
  return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
};
const sinExcel = () => typeof Excel === "undefined" || !Excel.run;

export function poner(id, clave) {
  if (clave) claves.set(id, String(clave));
  else claves.delete(id);
}

async function sincronizar(id) {
  const hoja = hojaDelPapel(id);
  if (!hoja) return { ok: true, omitida: true, motivo: "El papel no tiene hoja en el libro." };
  if (sinExcel()) return { ok: true, omitida: true, motivo: "Fuera de Excel." };
  const firmas = firmasVigentes(id);
  const clave = claves.get(id) || "";
  if (firmas.aprueba) claves.delete(id);
  try {
    let res = { ok: true, protegida: false, desprotegida: false };
    await Excel.run(async (ctx) => {
      const h = hojaSegura(ctx.workbook.worksheets.getItemOrNullObject(hoja));
      await ctx.sync();
      if (h.isNullObject) {
        res = { ok: true, omitida: true, motivo: "La hoja «" + hoja + "» no existe en este libro." };
        return;
      }
      h.protection.load("protected");
      await ctx.sync();
      if (h.protection.protected) {
        try {
          h.protection.unprotect();
          await ctx.sync();
          res.desprotegida = true;
        } catch (e) {
          res = { ok: false, motivo: "protegida", error: "La hoja «" + hoja + "» está protegida con contraseña. Desprotéjala (Revisar > Desproteger hoja) y vuelva a intentarlo." };
          return;
        }
      }
      h.shapes.load("items/name");
      await ctx.sync();
      h.shapes.items.filter((s) => s.name.indexOf(PREFIJO_FORMA) === 0).forEach((s) => s.delete());
      const imagenes = [];
      Object.keys(CELDAS).forEach((rol) => {
        const [cn, cf] = CELDAS[rol];
        const f = firmas[rol];
        h.getRange(cn).values = [[f ? f.persona.nombre : ""]];
        h.getRange(cf).values = [[f ? fmt(f.fecha) : ""]];
        const p = f ? flujo.persona(f.persona.id) : null;
        if (p && p.firmaImagen) imagenes.push({ rol, celda: h.getRange(cn), b64: p.firmaImagen.split(",")[1] });
      });
      imagenes.forEach((i) => i.celda.load("left,top"));
      if (imagenes.length) await ctx.sync();
      imagenes.forEach((i) => {
        const forma = h.shapes.addImage(i.b64);
        forma.name = PREFIJO_FORMA + i.rol;
        forma.left = i.celda.left;
        forma.top = i.celda.top;
        forma.height = 40;
        forma.width = 140;
      });
      if (firmas.aprueba) {
        if (clave) h.protection.protect({}, clave);
        else h.protection.protect();
        res.protegida = true;
      }
      await ctx.sync();
    });
    return res;
  } catch (e) {
    console.error("AuditX: no se pudieron escribir las firmas en la hoja", id, e);
    return { ok: false, motivo: "error", error: e && e.message ? e.message : String(e) };
  }
}

export function iniciar() {
  document.addEventListener("auditx:flujo-cambio", (ev) => {
    const d = ev.detail || {};
    if (!ACCIONES_QUE_FIRMAN.includes(d.accion)) return;
    cola = cola.then(async () => {
      resultados[d.id] = await sincronizar(d.id);
      document.dispatchEvent(new CustomEvent("auditx:firmas-hoja", { detail: { id: d.id, ...resultados[d.id] } }));
    });
  });
}

export const esperar = () => cola;
export const resultado = (id) => resultados[id] || null;

export default { CELDAS, hojaDelPapel, firmasVigentes, sincronizar, poner, iniciar, esperar, resultado };
