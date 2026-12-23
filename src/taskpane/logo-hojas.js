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

const PAPEL_AA = { zona: "A1:G4", titulo: "A1:G4", filas: cuatro(21.6), logo: caja(113.4, 56.7, 22, 15) };

const REGLAS = [
  [/^AA-05/, { ...PAPEL_AA, titulo: "B2:G3" }],
  [/^AA-09/, { ...PAPEL_AA, titulo: "B2:G3" }],
  [/^AA-0\d/, PAPEL_AA],
  [/^Registro Comunicaciones$/, { zona: "A1:F3", titulo: "B1:E3", filas: cuatro(19.2, 19.2, 19.2, 5), linea: "A4:F4", logo: caja(91.8, 42, 17, 7) }],
  [/^TI - Tiempo Invertido$/, { zona: "A1:G4", titulo: "A1:G4", filas: cuatro(15, 18.75, 13.8, 13.8), logo: caja(101.4, 48.5, 17, 6) }],
  [/^P-AZ - Hallazgos/, { zona: "A1:G4", titulo: "A1:F4", filas: cuatro(15.75), logo: caja(80, 39.2, 16, 12) }],
  [/^MR-RN /, { zona: "A1:G4", titulo: "B2:G3", filas: cuatro(17.4, 17.4, 13.8, 13.8), logo: caja(79.6, 39, 21, 12) }],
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
