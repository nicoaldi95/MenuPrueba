/*
 * AuditX — Encabezado de las hojas que crea el complemento (medidas tomadas del libro original).
 * Cada hoja lleva: franja oscura, título en blanco y centrado, y el logo completo dentro de la franja.
 * Aquí solo hay medidas: no se mueven datos ni títulos de su casilla.
 *   zona: celdas de la franja · titulo: celdas que se combinan para centrar el título (la primera es la que ya lo tiene)
 *   filas: alto de las filas de la franja · logo: ancho, alto, izquierda, arriba (puntos) · linea: raya verde bajo la franja
 */

const caja = (ancho, alto, izquierda, arriba) => ({ ancho, alto, izquierda, arriba });
const cuatro = (a, b = a, c = a, d = a) => [a, b, c, d];

/* Hojas de una sola fila de encabezado: su tabla empieza en la fila 3 o 4 y no se puede correr. */
const unaFila = (zona, titulo) => ({ zona, titulo, filas: [56], logo: caja(80, 39, 12, 8) });

const PAPEL_AA = { zona: "A1:G4", titulo: "A1:E4", filas: cuatro(21.6), logo: caja(113.4, 56.7, 22, 15) };

const REGLAS = [
  [/^AA-(05|09)/, { ...PAPEL_AA, titulo: "B2:E3" }],
  [/^AA-0\d/, PAPEL_AA],
  [/^BA-\d/, { ...PAPEL_AA, titulo: "A1:G4" }],
  [/^Registro Comunicaciones$/, { zona: "A1:F3", titulo: "B1:E3", filas: cuatro(19.2, 19.2, 19.2, 5), linea: "A4:F4", logo: caja(91.8, 42, 17, 7) }],
  [/^TI - Tiempo Invertido$/, { zona: "A1:G4", titulo: "A1:G4", filas: cuatro(15, 18.75, 13.8, 13.8), logo: caja(101.4, 48.5, 17, 6) }],
  [/^P-AZ - Hallazgos/, { zona: "A1:G4", titulo: "A1:E4", filas: cuatro(15.75), logo: caja(80, 39.2, 16, 12) }],
  [/^MR-RN /, { zona: "A1:G4", titulo: "B2:E3", filas: cuatro(17.4, 17.4, 13.8, 13.8), logo: caja(79.6, 39, 21, 12) }],
  [/^MC-(RN|TS) /, { zona: "A1:G4", titulo: "B2:F3", filas: cuatro(17.4, 17.4, 13.8, 13.8), logo: caja(79.6, 39, 9, 12) }],
  [/^MR-TS /, { zona: "A1:G4", titulo: "A1:G4", filas: cuatro(15), logo: caja(79.9, 39.2, 20, 10) }],
  [/^Sum [A-Z]- /, { zona: "A1:G4", titulo: "B1:F4", filas: cuatro(17.4, 15, 13.8, 15), logo: caja(78.2, 38.3, 22, 11) }],
  [/^EEFF- /, { zona: "A1:G4", titulo: "B2:G3", filas: cuatro(15.75), logo: caja(81, 39.7, 22, 11) }],
  [/^Resumen Marcas/, { zona: "A1:G4", titulo: "A1:G4", filas: cuatro(15), logo: caja(89.5, 44.4, 12, 8) }],
  [/^Estatus PT Auditoria$/, { zona: "A1:H4", titulo: "A1:F4", filas: cuatro(15, 18.75, 15, 15), logo: caja(94.7, 44, 16, 10) }],
  [/^Indice$/, { zona: "A1:F4", titulo: "B1:F4", filas: cuatro(18.75, 18.75, 15, 15.75), logo: caja(91.1, 45.6, 17, 10) }],
  [/^Listado Alertas$/, { zona: "A1:G3", titulo: "B1:F3", filas: cuatro(20.4, 20.4, 20.4, 6), linea: "A4:G4", logo: caja(88.3, 43.2, 11, 9) }],
  [/^Dashboard Ej$/, unaFila("A1:H1", "A1:H1")],
  [/^Dashboard Proyecto$/, unaFila("A1:G1", "A1:G1")],
  [/^Cronograma/, unaFila("A1:G1", "A1:F1")],
];

/* Hojas de datos del complemento que en el original no llevan logo: ninguna imagen debe taparlas. */
const SIN_LOGO = [/^Balance para Sumarias$/, /^Biblioteca de Riesgos$/, /^Historial AuditX$/, /^Registro Activ\. Ejecucion$/, /^Kanban Proyecto Ej$/];

export const especDe = (nombre) => {
  const r = REGLAS.find(([patron]) => patron.test(nombre || ""));
  return r ? r[1] : null;
};
export const sinLogo = (nombre) => SIN_LOGO.some((p) => p.test(nombre || ""));

/* Dónde y de qué tamaño va un logo (ancho × alto) dentro de la caja de la hoja: completo, sin deformar y centrado en alto. */
export function encajar(box, logo) {
  const k = Math.min(box.ancho / logo.ancho, box.alto / logo.alto);
  const ancho = Math.round(logo.ancho * k * 100) / 100;
  const alto = Math.round(logo.alto * k * 100) / 100;
  return { ancho, alto, izquierda: box.izquierda, arriba: Math.round((box.arriba + (box.alto - alto) / 2) * 100) / 100 };
}

/* ---------- Encabezado de datos (filas 5 a 7): que ningún texto quede cortado ---------- */

/* Ancho aproximado de un texto en puntos, para letra de 11 (se estima de más antes que de menos). */
export function anchoTexto(texto, negrita) {
  let em = 0;
  for (const c of String(texto)) {
    if (/[ ijlIíì.,:;'|!()\[\]\/\-]/.test(c)) em += 0.3;
    else if (/[frt]/.test(c)) em += 0.35;
    else if (/[mMW]/.test(c)) em += 0.84;
    else if (/[0-9]/.test(c)) em += 0.53;
    else if (/[A-ZÁÉÓÚÑw]/.test(c)) em += 0.67;
    else em += 0.53;
  }
  return em * 11 * (negrita ? 1.05 : 1);
}

const RELLENO = 6;
const LINEAS_MAX = 2;

/* El número de identificación no se parte: «ID. 901.234.567-8» va entero. */
const palabras = (texto) => (/^ID\. /.test(texto) ? [String(texto)] : String(texto).split(/\s+/).filter(Boolean));

/* Cuántas líneas ocupa un texto en una columna de ese ancho, cortando solo entre palabras. */
function lineas(texto, ancho, negrita) {
  let n = 1;
  let linea = "";
  for (const palabra of palabras(texto)) {
    const prueba = linea ? linea + " " + palabra : palabra;
    if (linea && anchoTexto(prueba, negrita) + RELLENO > ancho) {
      n++;
      linea = palabra;
    } else linea = prueba;
  }
  return n;
}

/*
 * valores: textos de las filas 5, 6 y 7 (una fila por arreglo, desde la columna A); anchos: ancho de cada columna en puntos.
 * Devuelve qué casillas pasan a varias líneas, el alto de cada fila afectada y las columnas que hay que ensanchar
 * (solo cuando ni en dos líneas cabe). No cambia ningún dato ni lo mueve de casilla.
 */
export function ajusteEncabezado(valores, anchos) {
  const plan = { celdas: [], altos: {}, anchos: {} };
  if (!Array.isArray(valores) || !valores[0]) return plan;
  const conEtiquetas = /^Entidad/.test(String(valores[0][0] || ""));
  if (!conEtiquetas && !valores[0].some((v) => /^(ID\. |Período de auditoría)/.test(String(v)))) return plan;
  const filas = conEtiquetas ? valores : valores.slice(0, 1); // sin etiquetas, las filas 6 y 7 ya son del cuadro
  const lleno = (v) => v !== "" && v != null;
  /* Una columna que lleva datos en alguna fila se llenará también en las otras (p. ej. los responsables). */
  const conDatos = (valores[0] || []).map((_, c) => filas.some((f) => lleno(f[c])));
  const w = anchos.slice();
  filas.forEach((fila, i) => {
    fila.forEach((valor, c) => {
      if (typeof valor !== "string" || !valor.trim()) return;
      const negrita = /:$/.test(valor.trim());
      let sigue = c + 1;
      while (sigue < fila.length && !conDatos[sigue]) sigue++;
      const libre = sigue < fila.length ? w.slice(c, sigue).reduce((a, b) => a + b, 0) : Infinity; // sin vecino, el texto se derrama
      const cortado = anchoTexto(valor, negrita) + RELLENO > libre;
      plan.celdas.push({ fila: i + 5, col: c, ajustar: cortado });
      if (!cortado) return;
      let ancho = w[c];
      const palabraMayor = Math.max(...palabras(valor).map((p) => anchoTexto(p, negrita))) + RELLENO;
      ancho = Math.max(ancho, Math.ceil(palabraMayor));
      while (lineas(valor, ancho, negrita) > LINEAS_MAX) ancho += 4;
      if (ancho > w[c]) plan.anchos[c] = w[c] = ancho;
      const n = lineas(valor, ancho, negrita);
      if (n > 1) plan.altos[i + 5] = Math.max(plan.altos[i + 5] || 15, n * 15);
    });
  });
  return plan;
}
