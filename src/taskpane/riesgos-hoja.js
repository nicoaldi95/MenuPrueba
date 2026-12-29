/*
 * AuditX — Riesgos: lectura de las matrices «MR-RN» y «MR-TS» y qué hay que traer (funciones puras, sin Excel)
 *   MR-RN: filas 14–93, el renglón manda el número del riesgo. Columnas A–AA (la AB es la conclusión).
 *   MR-TS: desde la fila 16, un renglón por cuenta (columna A). Columnas H–AN y AO–AR (conclusiones).
 */

import {
  ESCALA, EVALUACIONES, PROCEDIMIENTOS, ORIGENES, FACTORES, ASEVERACIONES_RN, ASEVERACIONES_TS, MARCAS_TS, PRUEBAS, PROCESOS, FASES, SI_NO, DESPUES, LARGOS,
  MAX_NEGOCIO, FILA_RN_1, FILA_TS_1, FILA_TS_N, evaluar, revisarNegocio, revisarTransaccion,
} from "./riesgos.js";

export const RANGO_RN = "A1:AD93";
export const RANGO_TS = "A1:AR" + FILA_TS_N;

const limpio = (v) => String(v == null ? "" : v).trim();
const llano = (s) => limpio(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").toLowerCase();

const texto = (k, col, rotulo, max = LARGOS.texto) => ({ k, col, rotulo, tipo: "texto", max });
const lista = (k, col, rotulo, opciones) => ({ k, col, rotulo, tipo: "lista", opciones });
const marcas = (grupo, col, nombres) => nombres.map((item, i) => ({ k: grupo + ":" + item, col: col + i, rotulo: item, tipo: "x", grupo, item }));
/* Lo que concluye el auditor: por sí solo no crea un registro, y si está vacío no se guarda (los libros anteriores siguen al día). */
const propia = (c) => ({ ...c, propia: true });
const calculado = (k, col, rotulo) => ({ k, col, rotulo, tipo: "calculado" });

export const COLUMNAS_RN = [
  lista("procedimiento", 1, "Procedimiento de identificación", PROCEDIMIENTOS),
  lista("origen", 2, "Origen del riesgo", ORIGENES),
  texto("cuenta", 3, "Cuenta", 40),
  calculado("cuentaNombre", 4, "Nombre de la cuenta"),
  texto("descripcion", 5, "Descripción del riesgo"),
  texto("ciclo", 6, "Ciclo del negocio", 120),
  ...marcas("aseveraciones", 7, ASEVERACIONES_RN),
  ...marcas("factores", 10, FACTORES),
  texto("consideraciones", 16, "Consideraciones"),
  lista("prob", 17, "Probabilidad", ESCALA),
  lista("impacto", 18, "Impacto", ESCALA),
  calculado("resultado", 19, "Resultado"),
  lista("evaluacion", 20, "Evaluación del riesgo", EVALUACIONES),
  texto("controles", 21, "Controles de la Gerencia"),
  texto("afecta", 22, "Cómo afecta los estados financieros"),
  texto("refPT", 23, "Referencia a PT", LARGOS.refPT),
  lista("enfoque", 24, "Enfoque basado en controles", SI_NO),
  lista("proceso", 25, "Proceso", PROCESOS),
  lista("fase", 26, "Fase de auditoría", FASES),
  propia(texto("conclusion", 27, "Conclusión")),
];

export const COLUMNAS_TS = [
  ...marcas("aseveraciones", 7, ASEVERACIONES_TS),
  lista("procedimiento", 15, "Procedimiento de identificación", PROCEDIMIENTOS),
  lista("origen", 16, "Origen del riesgo", ORIGENES),
  ...marcas("marcas", 17, MARCAS_TS),
  lista("prob", 20, "Probabilidad", ESCALA),
  lista("impacto", 21, "Impacto", ESCALA),
  calculado("resultado", 22, "Resultado"),
  lista("evaluacion", 23, "Evaluación del riesgo", EVALUACIONES),
  lista("enfoque", 24, "Enfoque basado en controles", SI_NO),
  lista("proceso", 25, "Proceso", PROCESOS),
  ...marcas("pruebas", 28, PRUEBAS),
  texto("refPT", 31, "Referencia a PT", LARGOS.refPT),
  ...marcas("factores", 32, FACTORES),
  texto("consideraciones", 38, "Consideraciones"),
  lista("fase", 39, "Etapa de auditoría", FASES),
  propia(texto("refControles", 26, "Referencia a PT de controles", LARGOS.refPT)),
  propia(lista("riesgoDespues", 27, "Riesgo después de probar controles", DESPUES)),
  propia(texto("difNoAjustadas", 40, "Diferencias no ajustadas")),
  propia(texto("recomendaciones", 41, "Recomendaciones")),
  propia(texto("salvedades", 42, "Salvedades o notas en la opinión")),
  propia(texto("notas", 43, "Notas del auditor")),
];

function valor(c, v) {
  const t = limpio(v);
  if (!t) return "";
  if (c.tipo === "x") return ["no", "0", "-"].includes(llano(t)) ? "" : "X";
  if (c.tipo === "lista") return c.opciones.find((x) => llano(x) === llano(t)) || t;
  return t.slice(0, c.max || LARGOS.texto);
}
const renglon = (columnas, f, n) => {
  const d = { n };
  columnas.forEach((c) => {
    const v = valor(c, f[c.col]);
    if (v || !c.propia) d[c.k] = v;
  });
  return d;
};
const conAlgo = (columnas, d) => columnas.some((c) => !c.propia && d[c.k] !== "");

export function leerRN(valores) {
  const filas = [];
  for (let n = 1; n <= MAX_NEGOCIO; n++) {
    const d = renglon(COLUMNAS_RN, (valores || [])[FILA_RN_1 + n - 2] || [], n);
    if (conAlgo(COLUMNAS_RN, d)) filas.push(d);
  }
  return { filas };
}
export function leerTS(valores) {
  const filas = [];
  for (let fila = FILA_TS_1; fila <= FILA_TS_N; fila++) {
    const f = (valores || [])[fila - 1] || [];
    const cuenta = limpio(f[0]);
    if (!cuenta) continue;
    const d = renglon(COLUMNAS_TS, f, cuenta);
    if (conAlgo(COLUMNAS_TS, d)) filas.push({ ...d, fila });
  }
  return { filas };
}

/* Un registro del complemento con la misma forma que un renglón leído. */
function datosDe(columnas, x, n) {
  const d = { n };
  columnas.forEach((c) => {
    if (c.propia) {
      if (limpio(x[c.k])) d[c.k] = limpio(x[c.k]);
    } else if (c.tipo !== "x") d[c.k] = limpio(x[c.k]);
    else if (c.grupo === "pruebas") d[c.k] = x.pruebas === c.item ? "X" : "";
    else d[c.k] = (x[c.grupo] || []).includes(c.item) ? "X" : "";
  });
  return d;
}
export const datosRN = (r) => datosDe(COLUMNAS_RN, r, r.numero);
export const datosTS = (t) => datosDe(COLUMNAS_TS, t, t.cuenta);

/* base: lo que decía la hoja cuando quedaron iguales (o null); items: registros del complemento. */
function planear({ columnas, items, clave, base, hoja, quitados, renglonNuevoEsOtro, revisar, donde }) {
  const actual = new Map(items.map((x) => [x[clave], x]));
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const res = { ops: [], problemas: [], notas: [] };
  hoja.filas.forEach((f) => {
    const b = antes.get(f.n);
    const x = base && !b && renglonNuevoEsOtro ? undefined : actual.get(f.n);
    const ref = x ? datosDe(columnas, x, f.n) : null;
    const cambiados = columnas.filter((c) => {
      const v = f[c.k] || "";
      if (b) return v !== (b[c.k] || "");
      return ref ? v !== "" && v !== (ref[c.k] || "") : v !== "";
    });
    if (!cambiados.length) return;
    const aqui = donde(f);
    if (!x && (b || quitados.includes(f.n))) {
      res.notas.push(aqui + ": ese registro se quitó en el complemento; no se vuelve a crear.");
      return;
    }
    const escritos = cambiados.filter((c) => c.tipo !== "calculado");
    if (x && escritos.length < cambiados.length) res.notas.push(aqui + ": el nombre de la cuenta y el resultado se calculan solos; no se cambian desde la hoja.");
    if (!escritos.length) return;
    const v = ref ? { ...ref } : Object.fromEntries(columnas.map((c) => [c.k, ""]));
    escritos.forEach((c) => (v[c.k] = f[c.k] || ""));

    const malos = columnas.filter((c) => c.tipo === "lista" && v[c.k] && !c.opciones.includes(v[c.k])).map((c) => aqui + ", " + c.rotulo + ": «" + v[c.k] + "» no es válido (use " + c.opciones.join(", ") + ").");
    const marcadas = columnas.filter((c) => c.grupo === "pruebas" && v[c.k]);
    if (marcadas.length > 1) malos.push(aqui + ": marque solo un tipo de prueba.");
    if (malos.length) {
      res.problemas.push(...malos);
      return;
    }
    // del renglón al formulario: se parte del registro que ya existe para no perder lo que la hoja no muestra
    const campos = { ...(x || {}), [clave]: f.n };
    const grupos = new Set(columnas.filter((c) => c.grupo && c.grupo !== "pruebas").map((c) => c.grupo));
    columnas.forEach((c) => {
      if (c.tipo === "texto" || c.tipo === "lista") campos[c.k] = v[c.k] || "";
    });
    grupos.forEach((g) => (campos[g] = columnas.filter((c) => c.grupo === g && v[c.k]).map((c) => c.item)));
    if (columnas.some((c) => c.grupo === "pruebas")) campos.pruebas = marcadas.length ? marcadas[0].item : "";
    const r = revisar(campos);
    if (r.error) {
      res.problemas.push(aqui + ": " + r.error);
      return;
    }
    const resultadoNuevo = evaluar(v.prob, v.impacto);
    if (x && resultadoNuevo !== x.resultado && !escritos.some((c) => c.k === "evaluacion")) res.notas.push(aqui + ": el resultado pasa a " + resultadoNuevo + "; revise si la evaluación sigue siendo «" + x.evaluacion + "».");
    res.ops.push({ n: f.n, id: x ? x.id : "", campos });
  });
  if (base) {
    const hay = new Set(hoja.filas.map((f) => f.n));
    antes.forEach((b, n) => {
      if (!hay.has(n) && actual.has(n)) res.notas.push(donde(b) + " vaciado en la hoja: para quitarlo hágalo en el complemento; al traer los cambios, se vuelve a escribir.");
    });
  }
  return res;
}

export const planearRN = (base, hoja, items, quitados = []) =>
  planear({ columnas: COLUMNAS_RN, items, clave: "numero", base, hoja, quitados, renglonNuevoEsOtro: true, revisar: revisarNegocio, donde: (f) => "Riesgo " + f.n + " (fila " + (FILA_RN_1 + f.n - 1) + ")" });

/* En «MR-TS» la cuenta es la llave: un renglón recién llenado de una cuenta que ya está en el complemento es la misma transacción. */
export const planearTS = (base, hoja, items, quitados = []) =>
  planear({ columnas: COLUMNAS_TS, items, clave: "cuenta", base, hoja, quitados, renglonNuevoEsOtro: false, revisar: revisarTransaccion, donde: (f) => "Cuenta " + f.n });
