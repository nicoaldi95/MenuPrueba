/*
 * AuditX — Papeles tipo «formulario con tablas» (BA-02-1 y los que le siguen)
 * Reglas puras: cómo nace cada renglón, cuándo está lleno, qué falta para firmar y qué alto necesita en la hoja.
 * Cada tabla trae: campos (con su columna en la hoja), los renglones de la hoja original y, si son preguntas fijas, sus etiquetas.
 */

import { ESCALA, indiceEscala, evaluar } from "./nivel-riesgo.js";

export const SINO = ["SI", "NO"];
export const CIFRAS = ["numero", "porcentaje"];

/* Lo que se escribe en una casilla de cifras: "" si está vacía, el número, o null si no se entiende.
 * Acepta «1.500.000,50», «1,500,000.50», «$ 1.500» y «12,5 %» (la coma sola es el decimal, como en Colombia). */
export function aNumero(valor) {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  let s = String(valor == null ? "" : valor).replace(/COP|\$|%|\s/gi, "");
  if (!s) return "";
  const punto = s.lastIndexOf(".");
  const coma = s.lastIndexOf(",");
  if (punto >= 0 && coma >= 0) s = punto > coma ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
  else if (coma >= 0) s = s.indexOf(",") !== coma ? s.replace(/,/g, "") : s.replace(",", ".");
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) && Number.isFinite(+s) ? +s : null;
}
export const verNumero = (n) => (typeof n === "number" ? n.toLocaleString("es-CO", { maximumFractionDigits: 10 }) : n || "");

/* Casillas de un campo en la hoja: la mayoría es una; algunas ocupan varias columnas o filas. */
export const filasDe = (t, c, fila) => {
  const ini = fila + (c.desfase || 0);
  return [ini, ini + ((!c.solo && t.span && t.span[fila]) || 1) - 1];
};
export const tituloRenglon = (t, i) => (t.fija ? t.etiquetas[i] : t.nombres ? t.nombres[i] : (t.renglon || "Renglón") + " " + (i + 1));
/* Cuestionarios: el nivel de riesgo de una pregunta sale de su probabilidad y su impacto.
 * La Segunda Línea califica cada pregunta desde varias funciones: «nivel» es entonces una lista. */
export const nivelesDe = (t, fila) => (t.nivel ? [].concat(t.nivel).map((n) => ({ nombre: n.nombre || "", nivel: evaluar(fila[n.prob], fila[n.imp]) })) : []);
/* Valoración del proceso, como en la hoja original: el promedio de los niveles calificados, redondeado hacia arriba.
 * «k» es la función que califica (solo cambia en la Segunda Línea; el interrogante general no existe allí). */
export function valoracion(def, tablas, k = 0) {
  let n = 0;
  let suma = 0;
  def.tablas.forEach((t) =>
    (tablas[t.id] || []).forEach((f) => {
      const x = nivelesDe(t, f)[k];
      const i = indiceEscala(x ? x.nivel : "");
      if (i) {
        n++;
        suma += i;
      }
    })
  );
  return { n, nivel: n ? ESCALA[Math.ceil(suma / n) - 1] : "" };
}
/* Texto de ayuda que aparece según lo respondido (en la hoja es una fórmula). */
export const pistaDe = (t, fila) => {
  if (t.nivel) {
    const hay = nivelesDe(t, fila).filter((x) => x.nivel);
    if (!hay.length) return "Nivel de riesgo: se calcula con la probabilidad y el impacto";
    return hay.map((x) => (x.nombre ? x.nombre + ": " : "Nivel de riesgo: ") + x.nivel).join(" · ");
  }
  if (t.formula) {
    const v = fila[t.formula.campo];
    return v === "SI" ? t.formula.si : v === "NO" ? t.formula.no : "";
  }
  if (!t.pista) return "";
  const v = fila[t.pista.campo];
  return !v ? "" : v === (t.pista.siValor || "SI") ? t.pista.si[fila.n - 1] : t.pista.no[fila.n - 1];
};

export const filaBase = (def, t, i) =>
  t.campos.reduce((o, c) => Object.assign(o, { [c.k]: c.tipo === "riesgo" ? def.riesgoPorDefecto || "MEDIO" : c.porFila ? c.porFila[i] : "" }), { n: i + 1 });

export const tablasVacias = (def) => Object.fromEntries(def.tablas.map((t) => [t.id, t.filas.map((_, i) => filaBase(def, t, i))]));

/* Renglón con información propia (el nivel de riesgo solo no cuenta: la hoja original ya lo trae puesto). */
export const conDatos = (def, t, fila) => {
  const base = filaBase(def, t, fila.n - 1);
  return t.campos.some((c) => c.tipo !== "riesgo" && fila[c.k] !== "" && (!t.fija || fila[c.k] !== base[c.k]));
};

/* ¿Alguien cambió algo respecto de como nace el formulario? */
export const tocadas = (def, tablas) => def.tablas.some((t) => (tablas[t.id] || []).some((f, i) => JSON.stringify(f) !== JSON.stringify(filaBase(def, t, i))));

const etiquetaDe = (t, k) => t.campos.find((c) => c.k === k).etiqueta;

/* Lo que falta para firmar, y cuántos datos obligatorios hay en total (para la barra de avance). */
export function revisarTablas(def, tablas, final = "") {
  const bloqueos = [];
  const avisos = [];
  let total = 0;
  let hechas = 0;
  let renglones = 0;
  def.tablas.forEach((t) => {
    const filas = tablas[t.id] || [];
    const llenas = filas.filter((f) => conDatos(def, t, f));
    if (!t.fija) renglones += llenas.length;
    const falta = (texto, n) => bloqueos.push({ grupo: t.titulo, texto, destino: { tabla: t.id, n } });
    if (t.justificar) {
      // respuestas que la hoja original pide explicar (BA-02-6: nulo o N/A); avisa, no impide firmar
      const { campo, valores, en } = t.justificar;
      const sin = filas.filter((f) => valores.includes(f[campo]) && !String(f[en] || "").trim());
      if (sin.length) avisos.push(sin.length + " respuestas " + valores.map((x) => "«" + x + "»").join(" o ") + " no tienen comentario que las justifique (" + (sin.length === 1 ? "requerimiento " : "requerimientos ") + sin.slice(0, 6).map((f) => f.n).join(", ") + (sin.length > 6 ? "…" : "") + ").");
    }
    // la hoja original ya trae el texto: no cuenta como avance, pero no puede quedar en blanco (BA-05)
    (t.noVacio || []).forEach((k) => {
      const sin = filas.filter((f) => !String(f[k] || "").trim());
      if (sin.length) falta("Escriba el texto de «" + t.titulo + "».", sin[0].n);
    });
    if (t.minimo) {
      total += t.minimo;
      hechas += Math.min(t.minimo, llenas.filter((f) => f[t.principal]).length);
      if (!llenas.length || (t.fija && !llenas.some((f) => f[t.principal]))) falta("Registre al menos un renglón en «" + t.titulo + "» (" + t.grupo.replace(/^[a-z]\. /, "") + ").", 1);
    }
    if (t.fija) {
      // BA-11-2: cada punto se califica (probabilidad e impacto) o se explica por qué no aplica
      if (t.exigeAlguno) {
        total += filas.length;
        const sin = filas.filter((f) => !t.exigeAlguno.some((g) => g.every((k) => String(f[k] || "").trim())));
        hechas += filas.length - sin.length;
        if (sin.length) falta("Falta calificar " + sin.length + " de " + filas.length + " en «" + t.titulo + "» (probabilidad e impacto, o una observación que explique por qué no aplica).", sin[0].n);
      }
      (t.exige || []).forEach((k) => {
        total += filas.length;
        const sin = filas.filter((f) => !f[k]);
        hechas += filas.length - sin.length;
        if (sin.length) falta(filas.length === 1 ? "Falta responder «" + t.titulo + "»." : "Falta responder " + sin.length + " de " + filas.length + " en «" + t.titulo + "».", sin[0].n);
      });
    } else {
      llenas.forEach((f) => {
        const faltan = [t.principal, ...(t.exige || [])].filter((k) => !f[k]);
        if (faltan.length) falta("«" + t.titulo + "», renglón " + f.n + ": falta «" + faltan.map((k) => etiquetaDe(t, k)).join("» y «") + "».", f.n);
      });
    }
  });
  // cuestionarios: avisa (no impide firmar) las preguntas respondidas que quedaron sin calificar
  const sinNivel = def.tablas.reduce((s, t) => s + (t.nivel ? (tablas[t.id] || []).filter((f) => f.respuesta && !nivelesDe(t, f).some((x) => x.nivel)).length : 0), 0);
  if (sinNivel) avisos.push(sinNivel + " respuesta(s) sin probabilidad e impacto: no entran en la valoración del proceso.");
  // BA-15: los textos base traen espacios para completar («202X», «[ventas…]», «____»); avisa, no impide firmar
  if (def.porCompletar) {
    const marca = new RegExp(def.porCompletar);
    const quedan = def.tablas.reduce((s, t) => s + (tablas[t.id] || []).filter((f) => t.campos.some((c) => c.tipo === "area" && marca.test(f[c.k]))).length, 0);
    if (quedan) avisos.push(quedan + " texto(s) todavía tienen espacios por completar (como «202X», «[ ]» o «____»).");
  }
  // tablas alternativas (BA-05: según el tipo de sociedad se usa una u otra): basta con que una tenga información
  if (def.alMenosUno) {
    const grupo = def.alMenosUno.map((id) => def.tablas.find((t) => t.id === id));
    // BA-13: si no hubo asuntos, basta con dejarlo escrito en las observaciones
    const hay = grupo.some((t) => (tablas[t.id] || []).some((f) => f[t.principal] && conDatos(def, t, f))) || !!(def.oFinal && final.trim());
    total += 1;
    if (hay) hechas += 1;
    else bloqueos.push({ grupo: grupo[0].titulo, texto: def.oFinal || "Registre al menos un renglón en «" + grupo.map((t) => t.titulo).join("» o en «") + "».", destino: { tabla: grupo[0].id, n: 1 } });
  }
  // BB-1/BB-2: comprobaciones propias del papel (cifras que faltan, balance que no cuadra, partidas atípicas)
  if (def.revisarExtra) {
    const x = def.revisarExtra({ tablas, final });
    bloqueos.push(...x.bloqueos);
    avisos.push(...x.avisos);
    total += x.total || 0;
    hechas += x.hechas || 0;
  }
  return { bloqueos, avisos, total, hechas, renglones };
}

/* Alto (en puntos) para que el texto de un renglón se lea completo: las celdas combinadas no se ajustan solas. */
export function altoDeRenglon(def, t, fila, base) {
  const ancho = Object.fromEntries(def.diseno.columnas);
  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let lineas = 1;
  const medir = (texto, desde, hasta = desde) => {
    let w = 0;
    for (let i = letras.indexOf(desde); i <= letras.indexOf(hasta); i++) w += ancho[letras[i]];
    const porLinea = Math.max(8, Math.floor((w - 8) / 5.8)); // Arial 11
    const n = String(texto || "").split("\n").reduce((s, p) => s + Math.max(1, Math.ceil(p.length / porLinea)), 0);
    lineas = Math.max(lineas, n);
  };
  t.campos.forEach((c) => c.tipo !== "riesgo" && !CIFRAS.includes(c.tipo) && !c.desfase && medir(fila[c.k], c.col, c.hasta));
  lineas = Math.ceil(lineas / ((t.span && t.span[t.filas[fila.n - 1]]) || 1));
  if (t.formula && fila[t.formula.campo]) medir(fila[t.formula.campo] === "SI" ? t.formula.si : t.formula.no, t.formula.col, t.formula.hasta);
  if (t.etiquetas && !def.diseno.sinAltoEtiqueta) medir(t.etiquetas[fila.n - 1], "A", "B"); // en las hojas largas los rótulos ya traen su alto
  return Math.min(300, Math.max(base, lineas * 14.5 + 6));
}
