/*
 * AuditX — Papeles tipo «formulario con tablas» (BA-02-1 y los que le siguen)
 * Reglas puras: cómo nace cada renglón, cuándo está lleno, qué falta para firmar y qué alto necesita en la hoja.
 * Cada tabla trae: campos (con su columna en la hoja), los renglones de la hoja original y, si son preguntas fijas, sus etiquetas.
 */

export const SINO = ["SI", "NO"];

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
export function revisarTablas(def, tablas) {
  const bloqueos = [];
  let total = 0;
  let hechas = 0;
  let renglones = 0;
  def.tablas.forEach((t) => {
    const filas = tablas[t.id] || [];
    const llenas = filas.filter((f) => conDatos(def, t, f));
    if (!t.fija) renglones += llenas.length;
    const falta = (texto, n) => bloqueos.push({ grupo: t.titulo, texto, destino: { tabla: t.id, n } });
    if (t.minimo) {
      total += t.minimo;
      hechas += Math.min(t.minimo, llenas.filter((f) => f[t.principal]).length);
      if (!llenas.length) falta("Registre al menos un renglón en «" + t.titulo + "» (" + t.grupo.replace(/^[a-z]\. /, "") + ").", 1);
    }
    if (t.fija) {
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
  return { bloqueos, total, hechas, renglones };
}

/* Alto (en puntos) para que el texto de un renglón se lea completo: las celdas combinadas no se ajustan solas. */
export function altoDeRenglon(def, t, fila, base) {
  const ancho = Object.fromEntries(def.diseno.columnas);
  const letras = "ABCDEFGH";
  let lineas = 1;
  const medir = (texto, desde, hasta = desde) => {
    let w = 0;
    for (let i = letras.indexOf(desde); i <= letras.indexOf(hasta); i++) w += ancho[letras[i]];
    const porLinea = Math.max(8, Math.floor((w - 8) / 5.8)); // Arial 11
    const n = String(texto || "").split("\n").reduce((s, p) => s + Math.max(1, Math.ceil(p.length / porLinea)), 0);
    lineas = Math.max(lineas, n);
  };
  t.campos.forEach((c) => c.tipo !== "riesgo" && medir(fila[c.k], c.col, c.hasta));
  if (t.formula && fila[t.formula.campo]) medir(fila[t.formula.campo] === "SI" ? t.formula.si : t.formula.no, t.formula.col, t.formula.hasta);
  if (t.etiquetas) medir(t.etiquetas[fila.n - 1], "A", "B");
  return Math.min(300, Math.max(base, lineas * 14.5 + 6));
}
