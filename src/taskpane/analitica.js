/*
 * AuditX — Revisión analítica (BB-1 estados financieros, BB-2 indicadores): los cálculos, iguales a las fórmulas de las hojas.
 * Todo es puro (no toca Excel). Las hojas llevan las mismas reglas escritas como fórmulas, para que se actualicen solas.
 */

import { verNumero } from "./papel-tablas.js";
import { ESCALA, evaluar, indiceEscala } from "./nivel-riesgo.js";

export const CLASES = ["Baja", "Media", "Alta"];
const hay = (x) => typeof x === "number";
const n0 = (x) => (hay(x) ? x : 0);

/* Valores por fila de la hoja: { 29: { d, e }, 35: { d, e }, … } (null = sin dato). d = período actual, e = comparativo. */
export function valores(def, tablas) {
  const v = {};
  def.cuentas.forEach(([tabla, i, fila]) => {
    const r = (tablas[tabla] || [])[i] || {};
    v[fila] = { d: hay(r.actual) ? r.actual : null, e: hay(r.anterior) ? r.anterior : null };
  });
  def.totales.forEach((t) => {
    const de = (col) => {
      if (t.rango) {
        const x = [];
        for (let f = t.rango[0]; f <= t.rango[1]; f++) if (v[f] && hay(v[f][col])) x.push(v[f][col]);
        return x.length ? x.reduce((s, y) => s + y, 0) : null;
      }
      const todos = [...t.mas, ...(t.menos || [])].map((f) => (v[f] ? v[f][col] : null));
      if (!todos.some(hay)) return null;
      return t.mas.reduce((s, f) => s + n0(v[f] && v[f][col]), 0) - (t.menos || []).reduce((s, f) => s + n0(v[f] && v[f][col]), 0);
    };
    v[t.fila] = { d: de("d"), e: de("e") };
  });
  return v;
}

const rangos = (tablas) => {
  const r = tablas.rangos || [];
  const de = (i, k, x) => (r[i] && hay(r[i][k]) ? r[i][k] : x) / 100;
  return { h: [de(0, "horizontal", 11), de(1, "horizontal", 21)], v: [de(0, "vertical", 11), de(1, "vertical", 21)] };
};
// se redondea antes de comparar: (11,1 − 10) / 10 da 0,10999… y debe contar como 11 %
const clase = (x, [media, alta]) => {
  const a = Math.round(Math.abs(x) * 1e4) / 1e4;
  return CLASES[a < media ? 0 : a < alta ? 1 : 2];
};

/* Análisis horizontal (variación contra el comparativo) y vertical (peso sobre el total del activo o de los ingresos) de una fila. */
export function analisisFila(def, tablas, fila, v = valores(def, tablas)) {
  const x = v[fila];
  if (!x || (!hay(x.d) && !hay(x.e))) return null;
  const k = rangos(tablas);
  const f = n0(x.d) - n0(x.e);
  // sin saldo comparativo y con saldo actual no hay porcentaje: es una partida nueva y se marca Alta
  const g = n0(x.e) === 0 ? (n0(x.d) === 0 ? 0 : null) : f / n0(x.e);
  const base = v[fila < def.filaResultados ? def.baseActivo : def.baseIngresos];
  const j = base && n0(base.d) !== 0 ? n0(x.d) / base.d : null;
  return { d: x.d, e: x.e, f, g, clase: g === null ? CLASES[2] : clase(g, k.h), j, claseJ: j === null ? "" : clase(j, k.v) };
}

export const pct = (x) => (x === null ? "N/A" : (x * 100).toLocaleString("es-CO", { maximumFractionDigits: 0 }) + " %");
export const cifra = (x) => (hay(x) ? verNumero(Math.round(x * 100) / 100) : "—");

/* BB-1: la línea de análisis que se ve en cada cuenta del panel. */
export function textoAnalisis(def, tablas, fila) {
  const a = analisisFila(def, tablas, fila);
  if (!a) return "";
  return "Variación: " + cifra(a.f) + " (" + pct(a.g) + ") · " + a.clase + (a.j === null ? "" : " — Participación: " + pct(a.j) + " · " + a.claseJ);
}

/* BB-1: cuentas con variación o participación Alta (la alerta de «valores atípicos» del original). */
export function atipicas(def, tablas) {
  const v = valores(def, tablas);
  return def.cuentas
    .map(([tabla, i, fila, nombre]) => ({ nombre: nombre || ((tablas[tabla] || [])[i] || {}).cuenta, a: analisisFila(def, tablas, fila, v) }))
    .filter((x) => x.a && (x.a.clase === CLASES[2] || x.a.claseJ === CLASES[2]));
}

export function revisarEstados(def, tablas) {
  const bloqueos = [];
  const avisos = [];
  const v = valores(def, tablas);
  let hechas = 0;
  const falta = (fila, texto, tabla) => {
    if (v[fila] && hay(v[fila].d)) hechas++;
    if (!v[fila] || !hay(v[fila].d)) bloqueos.push({ grupo: texto, texto: "Registre las cifras del período actual en " + texto + ".", destino: { tabla, n: 1 } });
  };
  falta(def.baseActivo, "el balance general (activos)", "ac");
  falta(def.baseIngresos, "el estado de resultados (ingresos)", "ing");
  ["d", "e"].forEach((col) => {
    // como en la hoja: activos − (pasivo + patrimonio) debe dar cero, o la utilidad del ejercicio si no está en el patrimonio
    const activo = v[def.baseActivo] ? v[def.baseActivo][col] : null;
    const pasivoPatrimonio = v[def.pasivoPatrimonio] ? v[def.pasivoPatrimonio][col] : null;
    const sin = hay(activo) && hay(pasivoPatrimonio) ? activo - pasivoPatrimonio : null;
    const con = hay(sin) ? sin - n0(v[def.utilidadNeta] && v[def.utilidadNeta][col]) : null;
    if (hay(sin) && hay(con) && Math.abs(sin) > 0.5 && Math.abs(con) > 0.5)
      avisos.push("El balance del período " + (col === "d" ? "actual" : "comparativo") + " no cuadra: activos menos pasivo y patrimonio da " + cifra(sin) + " (contando la utilidad del ejercicio, " + cifra(con) + ").");
  });
  const a = atipicas(def, tablas);
  if (a.length) avisos.push(a.length + " partida(s) con variación o participación Alta: indague con la gerencia (" + a.slice(0, 5).map((x) => x.nombre).join(", ") + (a.length > 5 ? "…" : "") + ").");
  return { bloqueos, avisos, total: 2, hechas };
}

/* BB-1: cuadro de totales que se ve arriba en el panel. */
export function resumenEstados(def, tablas) {
  const v = valores(def, tablas);
  return [
    {
      titulo: "Totales",
      columnas: ["", "Actual", "Compar.", "Var."],
      filas: def.totales
        .filter((t) => t.ver)
        .map((t) => {
          const a = analisisFila(def, tablas, t.fila, v);
          return [t.nombre, cifra(v[t.fila].d), cifra(v[t.fila].e), a ? pct(a.g) : "—"];
        }),
    },
  ];
}

/* ---------------------------------------------------------------- BB-2: indicadores sobre las cifras de la BB-1 */
export function indicadores(def, origen) {
  const o = (origen && origen.tablas) || {};
  const v = valores(def.bb1, o);
  const calc = (ind, col) => {
    // una cuenta vacía vale cero; un total sin datos deja el indicador sin calcular (igual que las fórmulas de la hoja)
    const r = (fila, c = col) => {
      const x = v[fila] ? v[fila][c] : null;
      if (def.bb1.esTotal.includes(fila)) return hay(x) ? x : NaN;
      return n0(x);
    };
    const crudo = (fila, c = col) => (v[fila] && hay(v[fila][c]) ? v[fila][c] : null);
    const z = ind.calc(r, col, crudo);
    return Number.isFinite(z) ? z : null;
  };
  return def.indicadores.map((ind) => {
    const d = calc(ind, "d");
    const e = calc(ind, "e");
    const f = hay(d) && hay(e) ? d - e : null;
    return { ...ind, d, e, f, g: hay(f) && e !== 0 ? f / e : null };
  });
}
export const verIndicador = (ind, x) => (!hay(x) ? "—" : ind.porciento ? (x * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + " %" : x.toLocaleString("es-CO", { maximumFractionDigits: 2 }));

export function textoIndicador(def, origen, fila) {
  const x = indicadores(def, origen).find((i) => i.fila === fila);
  if (!x) return "";
  if (x.d === null && x.e === null) return x.formula + " — sin cifras en la BB-1.";
  return x.formula + " — Actual: " + verIndicador(x, x.d) + " · Comparativo: " + verIndicador(x, x.e) + (x.g === null ? "" : " · Variación: " + pct(x.g));
}

export const COLOR_NIVEL = { "MÍNIMO": "#C6E0B4", BAJO: "#E2EFDA", MEDIO: "#FFE699", ALTO: "#F4B183", "CRÍTICO": "#FF9999" };

export function revisarIndicadores(def, tablas, origen) {
  const bloqueos = [];
  const avisos = [];
  const x = indicadores(def, origen);
  const hayCifras = x.some((i) => i.d !== null);
  if (!hayCifras) bloqueos.push({ grupo: "Indicadores", texto: "Registre primero las cifras del período actual en la BB-1: de ahí salen los indicadores.", destino: { tabla: def.tablas[0].id, n: 1 } });
  const sin = def.tablas.reduce((s, t) => s + (tablas[t.id] || []).filter((r) => !indiceEscala(r.prob) || !indiceEscala(r.imp)).length, 0);
  if (sin) avisos.push(sin + " indicador(es) sin probabilidad e impacto: no aparecen en la matriz de riesgos.");
  return { bloqueos, avisos, total: 1, hechas: hayCifras ? 1 : 0 };
}

/* BB-2: tabla de indicadores y matriz que se ven arriba en el panel. */
export function resumenIndicadores(def, tablas, origen) {
  const x = indicadores(def, origen);
  const celdas = matrizIndicadores(def, tablas);
  const codigos = Object.fromEntries(def.indicadores.map((i) => [i.nombre, i.codigo]));
  return [
    {
      titulo: "Indicadores",
      columnas: ["", "Actual", "Compar.", "Var."],
      filas: x.map((i) => [i.codigo + " " + i.nombre, verIndicador(i, i.d), verIndicador(i, i.e), i.g === null ? "—" : pct(i.g)]),
    },
    {
      titulo: "Matriz de riesgos",
      matriz: {
        filas: [...ESCALA].reverse(),
        columnas: ESCALA,
        celda: (imp, prob) => ({ texto: (celdas[imp + "|" + prob] || []).map((c) => codigos[c.nombre]).join(" "), color: COLOR_NIVEL[evaluar(prob, imp)] }),
        pie: "Filas: impacto. Columnas: probabilidad. L = liquidez, E = endeudamiento, A = actividad, R = rentabilidad.",
      },
    },
  ];
}

/* BB-2: la matriz de riesgos (impacto en filas, probabilidad en columnas) con los indicadores ya calificados. */
export function matrizIndicadores(def, tablas) {
  const celdas = {};
  def.tablas.forEach((t) =>
    (tablas[t.id] || []).forEach((r, i) => {
      if (!indiceEscala(r.prob) || !indiceEscala(r.imp)) return;
      const k = r.imp + "|" + r.prob;
      (celdas[k] = celdas[k] || []).push({ nombre: t.etiquetas[i], nivel: evaluar(r.prob, r.imp) });
    })
  );
  return celdas;
}
