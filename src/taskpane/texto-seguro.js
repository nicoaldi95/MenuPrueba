/*
 * AuditX — Texto que Excel no debe interpretar como fórmula
 *
 * Excel toma como fórmula lo que empieza por =, +, - o @: un «- Revisar saldos» queda como #¿NOMBRE?.
 * hojaSegura(hoja) devuelve la misma hoja, pero todo lo que se escriba con `.values` entra como texto
 * (con el apóstrofo de Excel, que no se ve). Los números y lo escrito con `.formulas` no cambian.
 */
const PARECE_FORMULA = /^[=+\-@][\s\S]/;
const NUMERO = /^[+\-]?\d+([.,]\d+)*$/;
const DEVUELVE_RANGO = new Set(["getRange", "getRangeByIndexes", "getCell", "getResizedRange", "getOffsetRange", "getRow", "getColumn", "getUsedRange", "getUsedRangeOrNullObject"]);

export const literal = (v) => (typeof v === "string" && PARECE_FORMULA.test(v) && !NUMERO.test(v) ? "'" + v : v);
const literales = (v) => (Array.isArray(v) ? v.map(literales) : literal(v));

const envolver = (objeto) =>
  new Proxy(objeto, {
    get(o, p) {
      const x = o[p];
      return DEVUELVE_RANGO.has(p) && typeof x === "function" ? (...a) => envolver(x.apply(o, a)) : x;
    },
    set(o, p, v) {
      o[p] = p === "values" ? literales(v) : v;
      return true;
    },
  });

export const hojaSegura = envolver;
