/*
 * AuditX — Cuadros que se llenan solos con lo escrito en otros papeles (BA-02-5 Modelo de negocio)
 * Reglas puras. Cada cuadro trae: su casilla en la hoja, el rótulo, el papel de origen y las partes que junta:
 *   { t: tabla, n: [renglones], k: campo, sinEjemplo, nombre, otro }  o un texto fijo (`fijo`) de la plantilla.
 *   sinEjemplo: el texto de ejemplo que trae la hoja de origen no cuenta como información del cliente.
 *   nombre: es la columna de nombres; un renglón con datos pero sin nombre sale como «Cliente 3».
 */
import { conDatos, filaBase } from "./papel-tablas.js";

const limpio = (v) => String(v == null ? "" : v).trim();

function delRenglon(def, tabla, fila, parte) {
  if (!fila) return "";
  const i = fila.n - 1;
  const campo = tabla.campos.find((c) => c.k === parte.k);
  if (parte.nombre) {
    if (!conDatos(def, tabla, fila)) return "";
    return limpio(fila[parte.k]) || (campo.marcador ? campo.marcador[i] : "");
  }
  const v = limpio(fila[parte.k]);
  if (parte.sinEjemplo && v === limpio(filaBase(def, tabla, i)[parte.k])) return "";
  return v || (parte.otro ? limpio(fila[parte.otro]) : "");
}

/* Varios datos en un cuadro van separados por comas (como en el original), sin dejar «punto, coma». */
const juntar = (partes) => (partes.length > 1 ? partes.map((p) => p.replace(/[\s.,;]+$/, "")).join(", ") : partes[0] || "");

/* fuentes: { "BA-02-3": { def, tablas }, … } → { celda: texto } */
export function componer(def, fuentes) {
  const out = {};
  def.compuestos.forEach((x) => {
    if (x.fijo) {
      out[x.a] = x.fijo;
      return;
    }
    const f = fuentes[x.fuente];
    const trozos = [];
    (x.partes || []).forEach((parte) => {
      const tabla = f && f.def.tablas.find((t) => t.id === parte.t);
      if (!tabla) return;
      parte.n.forEach((n) => {
        const v = delRenglon(f.def, tabla, (f.tablas[tabla.id] || []).find((y) => y.n === n), parte);
        if (v) trozos.push(v);
      });
    });
    out[x.a] = juntar(trozos);
  });
  return out;
}

export const fuentesDe = (def) => [...new Set(def.compuestos.filter((x) => !x.fijo).map((x) => x.fuente))];

/* Para el panel y los avisos: los cuadros con el mismo rótulo se muestran juntos (los cinco de accionistas, por ejemplo). */
export function porRotulo(def, valores) {
  const grupos = [];
  def.compuestos.forEach((x) => {
    let g = grupos.find((y) => y.rotulo === x.rotulo);
    if (!g) grupos.push((g = { rotulo: x.rotulo, seccion: x.seccion, fuente: x.fuente, textos: [], fijo: true }));
    if (!x.fijo) g.fijo = false;
    const v = (valores || {})[x.a];
    if (v) g.textos.push(v);
  });
  return grupos.map((g) => ({ ...g, texto: g.fijo ? g.textos.join("\n") : juntar(g.textos) }));
}
