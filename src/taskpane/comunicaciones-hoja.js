/*
 * AuditX — RC · Registro de comunicaciones: lectura de la hoja y comparación con el registro (funciones puras, sin Excel)
 *
 * Hoja «Registro Comunicaciones» (plantilla original): filas 15–158, columnas
 *   A fecha · B remitente · C destinatario · D asunto · E observaciones · F enlace
 * El registro del complemento sigue el mismo orden que la hoja. La hoja no trae número ni quién registró:
 * al traer cambios, cada fila se empareja con la comunicación que ya existía (igual, o la que estaba en esa misma posición).
 */

import { aIsoFechaHora, isoASerial } from "./tiempo-hoja.js";

export const FILA_1 = 15;
export const MAX_FILAS = 144; // filas 15–158
export const LARGOS = { texto: 120, observaciones: 1000, enlace: 500 };
const CAMPOS = ["remitente", "destinatario", "asunto", "observaciones", "enlace"];

const texto = (v) => String(v == null ? "" : v).trim();

/* Valores de A15:F158 → { datos:{ filas:[{fila,fecha,remitente,…}] }, avisos, ilegibles }.
 * Una fila con algo escrito pero sin fecha válida (o con textos demasiado largos) no se trae y cuenta como «ilegible»:
 * mientras haya filas ilegibles el complemento no reescribe la hoja, para no borrarlas. */
export function leerFilasRC(valores) {
  const filas = [];
  const avisos = [];
  let ilegibles = 0;
  valores.forEach((v, i) => {
    const fila = FILA_1 + i;
    const celdas = [0, 1, 2, 3, 4, 5].map((k) => v[k]);
    if (celdas.every((x) => texto(x) === "")) return;
    const fecha = aIsoFechaHora(typeof celdas[0] === "number" ? celdas[0] : texto(celdas[0])).slice(0, 10);
    if (!fecha) {
      ilegibles++;
      avisos.push("Fila " + fila + ": la fecha " + (texto(celdas[0]) ? "«" + texto(celdas[0]) + "» no es válida" : "está vacía") + "; esa fila no se trajo.");
      return;
    }
    const f = { fila, fecha, remitente: texto(celdas[1]), destinatario: texto(celdas[2]), asunto: texto(celdas[3]), observaciones: texto(celdas[4]), enlace: texto(celdas[5]) };
    const largo =
      f.remitente.length > LARGOS.texto || f.destinatario.length > LARGOS.texto || f.asunto.length > LARGOS.texto
        ? "remitente, destinatario y asunto admiten hasta " + LARGOS.texto + " caracteres"
        : f.observaciones.length > LARGOS.observaciones
        ? "las observaciones admiten hasta " + LARGOS.observaciones + " caracteres"
        : f.enlace.length > LARGOS.enlace
        ? "el enlace admite hasta " + LARGOS.enlace + " caracteres"
        : "";
    if (largo) {
      ilegibles++;
      avisos.push("Fila " + fila + ": " + largo + "; esa fila no se trajo.");
      return;
    }
    ["remitente", "destinatario", "asunto"].forEach((k) => {
      if (!f[k]) avisos.push("Fila " + fila + ": falta el " + k + ".");
    });
    filas.push(f);
  });
  return { datos: { filas }, avisos, ilegibles };
}

const clave = (c) => [c.fecha, ...CAMPOS.map((k) => c[k])].join("\u0001");

/* Huella del contenido, en el orden de la hoja. */
export const firmaFilas = (lista) => JSON.stringify(lista.map((c) => [c.fecha, ...CAMPOS.map((k) => c[k])]));
export const firmaDatosRC = (d) => firmaFilas(d.filas);

/* Compara lo que hay en la hoja con el registro (en el orden en que se sincronizó por última vez).
 * Devuelve la lista nueva en el orden de la hoja: { lista, nuevas, editadas:[{antes, despues, campos}], quitadas:[comunicación] }.
 * Cada elemento de «lista» es { previa: comunicación|null, campos }. */
export function planificar(previas, filas) {
  const usada = new Set();
  const emparejado = new Array(filas.length).fill(-1);
  filas.forEach((f, i) => {
    const j = previas.findIndex((p, k) => !usada.has(k) && clave(p) === clave(f));
    if (j >= 0) {
      usada.add(j);
      emparejado[i] = j;
    }
  });
  const editadas = [];
  filas.forEach((f, i) => {
    if (emparejado[i] >= 0) return;
    if (i < previas.length && !usada.has(i)) {
      usada.add(i);
      emparejado[i] = i;
      const antes = previas[i];
      const campos = ["fecha", ...CAMPOS].filter((k) => antes[k] !== f[k]);
      editadas.push({ antes, despues: f, campos });
    }
  });
  const lista = filas.map((f, i) => ({ previa: emparejado[i] >= 0 ? previas[emparejado[i]] : null, campos: f }));
  const nuevas = lista.filter((x) => !x.previa).map((x) => x.campos);
  const quitadas = previas.filter((_, k) => !usada.has(k));
  return { lista, nuevas, editadas, quitadas };
}

/* Qué escribir en la hoja: valores A15:F158 (fecha como número de serie) para el registro completo, en su orden. */
export function escrituraRC(lista) {
  return lista.map((c) => [isoASerial(c.fecha + "T00:00"), c.remitente, c.destinatario, c.asunto, c.observaciones, c.enlace]);
}
