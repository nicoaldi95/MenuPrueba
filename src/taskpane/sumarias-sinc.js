/*
 * AuditX — Sumarias: Ref. y Ajustes/Reclasificaciones en los dos sentidos (funciones puras, sin Excel)
 * Hojas «Sum», filas 13–200, por cuenta (columna A): E «Ref.», G «Ref.», I «Débitos», J «Créditos».
 * Los saldos NO se traen de la hoja: salen del balance cargado en «Configuración de Sumarias».
 */

import { leerSaldo, textoCuenta } from "./sumarias.js";

export const RANGO_SUM = "A1:J200";
export const CAMPOS_NOTA = [
  { k: "ref1", col: 4, rotulo: "Ref. (columna E)" },
  { k: "ref2", col: 6, rotulo: "Ref. (columna G)" },
  { k: "debitos", col: 8, rotulo: "Débitos", numero: true },
  { k: "creditos", col: 9, rotulo: "Créditos", numero: true },
];
export const LARGO_REF = 150;

/* Texto comparable de un valor, venga de la hoja o del complemento. Una fórmula sin calcular no cuenta como valor. */
export function canonico(c, v) {
  const t = String(v == null ? "" : v).trim();
  if (!t || t.startsWith("=")) return "";
  if (!c.numero) return t.slice(0, LARGO_REF);
  const n = leerSaldo(v);
  return Number.isNaN(n) ? t : String(n);
}
export const notaCanonica = (nota) => Object.fromEntries(CAMPOS_NOTA.map((c) => [c.k, canonico(c, (nota || {})[c.k])]));
const algo = (d) => CAMPOS_NOTA.some((c) => d[c.k] !== "");

export function leerSum(valores) {
  const filas = [];
  const vistas = new Set();
  for (let fila = 13; fila <= 200; fila++) {
    const f = (valores || [])[fila - 1] || [];
    const cuenta = textoCuenta(f[0]);
    if (!cuenta || vistas.has(cuenta)) continue;
    vistas.add(cuenta);
    const d = { n: cuenta };
    CAMPOS_NOTA.forEach((c) => (d[c.k] = canonico(c, f[c.col])));
    if (algo(d)) filas.push(d);
  }
  return { filas };
}

/* propias: cuentas de esta sumaria; notaDe(cuenta): lo guardado; enBalance(cuenta): si está en el balance cargado. */
export function planearSum({ base, hoja, propias, notaDe, enBalance }) {
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const ahora = new Map(hoja.filas.map((f) => [f.n, f]));
  const res = { ops: [], problemas: [], notas: [] };
  const enBlanco = notaCanonica(null);
  new Set([...ahora.keys(), ...antes.keys()]).forEach((cuenta) => {
    const f = ahora.get(cuenta) || { n: cuenta, ...enBlanco };
    const b = antes.get(cuenta) || (base ? enBlanco : null);
    const actual = notaCanonica(notaDe(cuenta));
    const cambiados = CAMPOS_NOTA.filter((c) => (b ? f[c.k] !== b[c.k] : f[c.k] !== "" && f[c.k] !== actual[c.k]));
    if (!cambiados.length) return;
    if (!propias.has(cuenta)) {
      res.notas.push("Cuenta " + cuenta + (enBalance(cuenta) ? ": ahora está en otra sumaria; escríbalo en esa hoja." : ": no está en el balance cargado; lo escrito se queda solo en la hoja."));
      return;
    }
    const malos = cambiados.filter((c) => c.numero && f[c.k] !== "" && Number.isNaN(leerSaldo(f[c.k])));
    if (malos.length) {
      malos.forEach((c) => res.problemas.push("Cuenta " + cuenta + ", " + c.rotulo + ": «" + f[c.k] + "» no es un número."));
      return;
    }
    const campos = { ...actual };
    cambiados.forEach((c) => (campos[c.k] = f[c.k]));
    // «conflicto»: el complemento ya tenía otra cosa en alguno de esos campos
    res.ops.push({ cuenta, campos, conflicto: cambiados.some((c) => actual[c.k] !== "" && actual[c.k] !== f[c.k]) });
  });
  return res;
}
