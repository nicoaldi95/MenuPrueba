/*
 * AuditX — Cuestionarios de auditoría (BA-08-1 a BA-08-16).
 * Todos comparten la misma hoja: preguntas por secciones con probabilidad, impacto y nivel de riesgo, interrogante general,
 * valoración del proceso, conclusión y tabla de riesgos. Aquí se arma la definición; cada papel-ba08N-def.js solo trae sus datos.
 * La Segunda Línea (BA-08-13) califica cada pregunta desde cinco funciones y lleva cinco valoraciones y conclusiones.
 */

/* Textos que se repiten en las 16 hojas originales. */
const DESCRIPCION = "Este documento corresponde a una herramienta de evaluación y revisión sistemática, estructurada en forma de cuestionario, orientada a identificar riesgos inherentes, debilidades de control, cumplimiento normativo y prácticas de gestión en los distintos procesos, áreas funcionales y órganos de gobierno de una organización.\n\nCada cuestionario está diseñado para cubrir un proceso específico o una estructura de control permitiendo evidenciar el grado de madurez, control y alineación con principios normativos y de buen gobierno corporativo.\n\nEs útil para:\n\n• Diagnóstico de madurez de procesos\n• Identificación de brechas frente a normas o políticas internas\n• Preparación de auditorías externas o certificaciones\n• Fortalecimiento del sistema de control interno\n• Seguimiento a la gestión de riesgos";
const INSTRUCCIONES = "Para una aplicación adecuada del cuestionario, siga las siguientes instrucciones:\n\n1. Lea detenidamente cada pregunta incluida en el cuestionario correspondiente al proceso o estructura evaluada.\n\n2. Registre la respuesta cualitativa en la columna asignada como “Respuesta”, explicando si se cumple la condición evaluada, incluyendo evidencia, responsables, fechas o controles aplicados.\n\n3. Para cada pregunta, asigne una calificación a la Probabilidad (de ocurrencia del riesgo) y al Impacto (afectación en caso de materialización).\n\n4. El documento calculará automáticamente el nivel de riesgo inherente de cada ítem, con base en la combinación de probabilidad e impacto.\n\n5. Al finalizar el diligenciamiento completo, el cuestionario generará un consolidado por proceso, el cual permite contar con la Valoración general del Proceso frente al Riesgo Inherente. Esta valoración es clave para definir planes de acción o priorización en los planes de auditoría.";
const SUGERENCIA = "Se sugiere revisar la siguiente lista de preguntas para cada proceso y ajustar o adicionar de acuerdo a la entidad.";
const INTERROGANTE = "¿Existe algún tema adicional que usted considere importante comunicarnos que no hayamos tenido en cuenta en este cuestionario?";
const CONCLUSION = "Obtuvimos un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas. Los riesgos de negocio y fraude significativos fueron trasladados a la matriz de riesgos de manera oportuna, evitando así, mayores problemas en el futuro al tener presente estas falencias.";
const PREGUNTAS = [{"q": "¿Qué implicaciones puede tener la ausencia de procedimientos documentados en procesos clave o críticos?", "a": "Aumenta el riesgo de error, fraude, incumplimiento regulatorio y dependencia de conocimiento tácito, lo que debilita la sostenibilidad operativa."}, {"q": "¿Qué controles transversales deberían existir en cualquier área o proceso para mitigar los riesgos más relevantes?", "a": "Políticas y procedimientos escritos, funciones segregadas, validaciones automáticas, registros de trazabilidad, revisiones periódicas y monitoreo por la segunda línea o auditoría interna."}, {"q": "¿Qué utilidad tiene consolidar la calificación del riesgo inherente a nivel de proceso?", "a": "Permite priorizar recursos, diseñar planes de mejora, alimentar el mapa de riesgos institucional y establecer el plan de auditoría basado en riesgos, alineado con las mejores prácticas internacionales."}, {"q": "¿Cómo se relaciona la evaluación de procesos con la gestión integral de riesgos en una organización?", "a": "Evaluar procesos permite identificar riesgos operativos, estratégicos, de cumplimiento o financieros. Estos análisis nutren el sistema de gestión de riesgos, permitiendo priorizar y definir respuestas efectivas."}, {"q": "¿Se puede adaptar este documento a clientes de distintos sectores o tamaños?", "a": "Sí. El documento está diseñado con flexibilidad para ser adaptado por materialidad, complejidad o riesgos específicos del cliente. Si bien debe completarse en todas las auditorías, algunos requerimientos pueden marcarse como “No aplica” siempre que exista una justificación técnica clara."}, {"q": "¿Puedo modificar el contenido del documento?", "a": "Si, puede realizar cualquier tipo de modificación en el documento según usted lo desee teniendo en cuenta NO modificar el encabezado"}];

const ESCALA = ["MÍNIMO", "BAJO", "MEDIO", "ALTO", "CRÍTICO"];
const L = "{" + ESCALA.map((x) => '"' + x + '"').join(",") + "}";
const MATRIZ = "{1,1,2,2,3;2,2,3,3,3;3,3,3,4,4;3,3,4,4,5;3,4,4,5,5}"; // fila = impacto, columna = probabilidad (como nivel-riesgo.js)
const fNivel = (p, i) => "=IFERROR(INDEX(" + L + ",INDEX(" + MATRIZ + ",MATCH(" + i + "," + L + ",0),MATCH(" + p + "," + L + ',0))),"")';
const fValoracion = (rangos) => {
  const cuenta = rangos.map((r) => "COUNTIF(" + r + "," + L + ")").join("+");
  return "=IFERROR(INDEX(" + L + ",ROUNDUP(SUMPRODUCT(" + cuenta + ",{1,2,3,4,5})/SUMPRODUCT(" + cuenta + '),0)),"")';
};

const OSCURO = { b: 1, f: "#0F1A2C", c: "#FFFFFF", s: 12, h: "Center", w: 1 };
const SECCION = { b: 1, f: "#F2F2F2", h: "Center", w: 1 };
const SUBTITULO = { b: 1, f: "#D9D9D9", h: "Center", w: 1 };
const UNA = [{ cols: ["D", "E", "F"] }]; // probabilidad, impacto y nivel
const POR_BLOQUE = 20; // la Segunda Línea tiene 100 preguntas seguidas: en el panel se agrupan de a 20

export default function armar(c) {
  const funciones = c.funciones || UNA;
  const varias = funciones.length > 1;
  const celdas = [];
  const formulas = [];
  const tablas = [];
  const celda = (rango, valor, estilo) => celdas.push([rango, valor, estilo]);
  const letra = (l, n) => String.fromCharCode(l.charCodeAt(0) + n);

  /* ---- encabezado fijo ---- */
  celda("A9:F9", "OBJETIVO", OSCURO);
  celda("A10:F10", c.objetivo, { w: 1 });
  celda("A11:F11", "SUGERENCIAS", OSCURO);
  celda("A12:F12", SUGERENCIA, { w: 1, i: 1 });
  const [enc, encFin = enc] = c.encabezado;
  const alto = (col, hasta = col) => col + enc + (hasta !== col || encFin !== enc ? ":" + hasta + encFin : "");
  celda(alto("A"), "No.", OSCURO);
  celda(alto("B"), "Pregunta", OSCURO);
  celda(alto("C"), "Respuesta", OSCURO);
  funciones.forEach((f) => celda(alto(f.cols[0], f.cols[2]), f.titulo || c.d13, OSCURO));

  /* ---- preguntas ---- */
  const etq = (f, t) => (varias ? f.corto + " · " + t : t);
  const calificacion = () =>
    funciones.flatMap((f, k) => [
      { k: varias ? "p" + (k + 1) : "prob", etiqueta: etq(f, "Probabilidad"), col: f.cols[0], tipo: "opciones", opciones: ESCALA, centro: true },
      { k: varias ? "i" + (k + 1) : "impacto", etiqueta: etq(f, "Impacto"), col: f.cols[1], tipo: "opciones", opciones: ESCALA, centro: true },
    ]);
  const niveles = () => {
    const n = funciones.map((f, k) => ({ col: f.cols[2], prob: varias ? "p" + (k + 1) : "prob", imp: varias ? "i" + (k + 1) : "impacto", ...(varias ? { nombre: f.corto } : {}) }));
    return varias ? n : n[0];
  };
  const campos = (libre) => [
    ...(libre ? [{ k: "pregunta", etiqueta: "Pregunta", col: "B", tipo: "area", largo: 600 }] : []),
    { k: "respuesta", etiqueta: "Respuesta", col: "C", tipo: "area" },
    ...calificacion(),
  ];
  let numero = 0; // la numeración es corrida entre secciones, como en el original
  let primera = 0;
  let ultima = 0;
  const renglon = (fila) => {
    celda("A" + fila, String(++numero), { b: 1, h: "Center" });
    funciones.forEach((f) => formulas.push({ a: f.cols[2] + fila, f: fNivel(f.cols[0] + fila, f.cols[1] + fila), centro: true }));
    primera = primera || fila;
    ultima = fila;
    return numero;
  };
  c.secciones.forEach(([cab, nombre, preguntas, libres], n) => {
    celda("A" + cab + ":C" + cab, nombre, SECCION);
    funciones.forEach((f) => ["Probabilidad", "Impacto", "Nivel de riesgo"].forEach((t, j) => celda(f.cols[j] + cab, t, SECCION)));
    const fijas = preguntas.map((q, i) => {
      const fila = cab + 1 + i;
      const num = renglon(fila);
      celda("B" + fila, q, { w: 1, h: "Left" });
      return { fila, etiqueta: num + ". " + q.replace(/\s+/g, " ") };
    });
    const vacias = Array.from({ length: libres }, (_, i) => {
      const fila = cab + 1 + preguntas.length + i;
      return { fila, nombre: "Pregunta " + renglon(fila) };
    });
    const id = "s" + (n + 1);
    const porBloque = varias ? POR_BLOQUE : fijas.length;
    for (let i = 0; i < fijas.length; i += porBloque) {
      const bloque = fijas.slice(i, i + porBloque);
      const grupo = varias ? "Preguntas " + (i + 1) + " a " + (i + bloque.length) : nombre;
      tablas.push({ id: varias ? id + "-" + (i / porBloque + 1) : id, grupo, titulo: grupo, fija: true, etiquetas: bloque.map((x) => x.etiqueta), filas: bloque.map((x) => x.fila), campos: campos(false), exige: ["respuesta"], nivel: niveles() });
    }
    if (vacias.length)
      tablas.push({ id: id + "x", grupo: varias ? "Otras preguntas" : nombre, titulo: "Otras preguntas · " + nombre, principal: "pregunta", nombres: vacias.map((x) => x.nombre), filas: vacias.map((x) => x.fila), campos: campos(true), exige: ["respuesta"], nivel: niveles() });
  });

  /* ---- interrogante general (dos renglones de respuesta, con su calificación) ---- */
  const q = c.interrogante;
  const resp = q ? [q + 4, q + 5] : [];
  if (q) {
    celda("A" + q + ":G" + q, "INTERROGANTE GENERAL", OSCURO);
    celda("A" + (q + 1) + ":G" + (q + 2), INTERROGANTE, { w: 1, h: "Left" });
    celda("A" + (q + 3) + ":D" + (q + 3), "Respuesta:", { b: 1, f: "#D9D9D9", s: 12, h: "Left", w: 1 });
    ["Probabilidad", "Impacto", "Nivel de riesgo"].forEach((t, j) => celda(letra("E", j) + (q + 3), t, SUBTITULO));
    resp.forEach((f) => formulas.push({ a: "G" + f, f: fNivel("E" + f, "F" + f), centro: true }));
    tablas.push({
      id: "int", grupo: "Interrogante general", titulo: "Interrogante general", guia: INTERROGANTE, principal: "respuesta", renglon: "Respuesta", filas: resp,
      campos: [
        { k: "respuesta", etiqueta: "Respuesta", col: "A", hasta: "D", tipo: "area" },
        { k: "prob", etiqueta: "Probabilidad", col: "E", tipo: "opciones", opciones: ESCALA, centro: true },
        { k: "impacto", etiqueta: "Impacto", col: "F", tipo: "opciones", opciones: ESCALA, centro: true },
      ],
      nivel: { col: "G", prob: "prob", imp: "impacto" },
    });
  }

  /* ---- valoración del proceso y conclusión ---- */
  const [filaVal, textoVal] = c.valoracion;
  celda("A" + filaVal + ":" + (varias ? "C" : "E") + filaVal, textoVal, { b: 1, f: "#0F1A2C", c: "#FFFFFF", s: 13, h: "Right", w: 1 });
  funciones.forEach((f) => {
    const rangos = ["$" + f.cols[2] + "$" + primera + ":$" + f.cols[2] + "$" + ultima];
    if (q) rangos.push("$G$" + resp[0] + ":$G$" + resp[1]);
    const a = (varias ? f.cols[0] : "F") + filaVal;
    formulas.push({ a, ...(varias ? { hasta: f.cols[2] } : {}), f: fValoracion(rangos), centro: true, e: { b: true } });
  });
  const con = c.conclusion;
  funciones.forEach((f) => celda(varias ? f.cols[0] + con + ":" + f.cols[2] + con : "A" + con + ":G" + con, "CONCLUSIÓN", OSCURO));
  if (varias)
    tablas.push({
      id: "concl", grupo: "Conclusiones", titulo: "Conclusiones", fija: true, etiquetas: ["Conclusión de cada función"], filas: [con + 1], span: { [con + 1]: 5 },
      campos: funciones.map((f, k) => ({ k: "c" + (k + 1), etiqueta: f.corto, col: f.cols[0], hasta: f.cols[2], tipo: "area", largo: 2000, porFila: [CONCLUSION] })),
    });
  if (c.tituloRiesgos) celda("A" + c.tituloRiesgos + ":G" + c.tituloRiesgos, "RIESGOS IDENTIFICADOS", OSCURO);

  const final = varias ? null : "A" + (con + 1) + ":G" + (con + 5);
  const zona = varias ? "Z" : "I";
  return {
    id: c.id,
    hoja: c.hoja,
    tituloHoja: c.tituloHoja,
    titulo: c.titulo,
    objetivo: c.objetivo,
    nota: SUGERENCIA,
    descripcion: DESCRIPCION,
    instrucciones: [INSTRUCCIONES],
    preguntas: PREGUNTAS,
    plegable: true,
    valoracion: varias ? funciones.map((f) => "Valoración · " + f.corto) : "Valoración frente al riesgo inherente",
    ...(varias ? {} : { observaciones: true, etiquetaFinal: "Conclusión", finalInicial: CONCLUSION }),
    tablas,
    diseno: {
      plantilla: "formulario",
      sinAltoEtiqueta: true,
      columnas: c.columnas,
      altos: c.altos,
      celdas,
      formulas,
      riesgos: { cab: c.riesgos, ini: c.riesgos + 1, n: 12 },
      ...(final ? { final } : { ultima: c.riesgos + 12 }),
      cuadros: [
        "A9:F12",
        // con varias funciones, cada bloque va en su cuadro: las columnas que los separan quedan sin líneas, como en el original
        ...(varias ? ["A" + enc + ":C" + ultima, ...funciones.map((f) => f.cols[0] + enc + ":" + f.cols[2] + ultima)] : ["A" + enc + ":F" + ultima]),
        ...(q ? ["A" + q + ":G" + (q + 5)] : []),
        ...(varias
          ? funciones.flatMap((f) => [f.cols[0] + filaVal + ":" + f.cols[2] + filaVal, f.cols[0] + con + ":" + f.cols[2] + (con + 5)])
          : ["A" + filaVal + ":F" + filaVal, "A" + con + ":G" + (con + 5)]),
      ],
      panel: { descripcion: [zona + "1:" + zona + "2", zona + "3:" + zona + "13"], instrucciones: [zona + "14", [zona + "15:" + zona + "22"]], preguntas: zona + "23", respuesta: zona + "24:" + zona + "25" },
    },
  };
}
