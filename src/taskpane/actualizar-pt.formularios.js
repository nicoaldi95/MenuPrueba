/*
 * AuditX — Papeles de Pre-planificación y Planificación que viven en formularios del complemento.
 *
 * Esos papeles ya no se copian de hoja a hoja: lo que está en la hoja del archivo anterior se lee, se carga en el formulario
 * del papel y la hoja de este libro se vuelve a generar desde el formulario con la plantilla del original.
 * Clave = nombre de la hoja en el archivo anterior (el mismo de la lista de «Actualizar información de los papeles»).
 */

import { cargarPapel } from "./papel-lista.js";
import aa01 from "./aa01.js";
import aa02 from "./aa02.js";
import aa03 from "./aa03.js";
import { llevarAHojaAA01 } from "./aa01-hoja.js";
import { llevarAHojaAA02 } from "./aa02-hoja.js";
import { llevarAHojaAA03 } from "./aa03-hoja.js";
import { leerPapelLista, leerAA01, leerAA02, leerAA03 } from "./hoja-lectura.js";

/* Rango que se lee de la hoja anterior: cubre hasta la última fila y columna que usa cualquiera de estos papeles. */
export const RANGO_LECTURA = "A1:M260";

const deLista = (id, rango) => ({
  id,
  rango,
  async traer(valores, { por }) {
    const p = await cargarPapel(id);
    const { datos, avisos } = leerPapelLista(p.def, valores);
    const r = await p.importar(datos, { por });
    if (!r.ok) throw new Error(r.error || "No se pudo cargar el papel.");
    if (r.descartados) avisos.push(r.descartados + " registros no cumplían las reglas del formulario y no se trajeron.");
    const h = await p.llevarAHoja({ activar: false, silencioso: true });
    if (h && h.ok === false && h.motivo === "error") avisos.push("Se cargó el formulario, pero no se pudo regenerar la hoja: " + (h.error || ""));
    return { avisos };
  },
});

const antiguo = (id, modulo, leer, llevar) => ({
  id,
  async traer(valores, { por }) {
    const { datos, avisos } = leer(valores);
    await modulo.importar(datos, { por });
    const h = await llevar({ activar: false, silencioso: true });
    if (h && h.ok === false && h.motivo === "error") avisos.push("Se cargó el formulario, pero no se pudo regenerar la hoja: " + (h.error || ""));
    return { avisos };
  },
});

export const FORMULARIOS = {
  "AA-01 Cuestionario Acept.": antiguo("AA-01", aa01, (v) => leerAA01(aa01.secciones, v), llevarAHojaAA01),
  "AA-02 Cuestionario Contin.": antiguo("AA-02", aa02, (v) => leerAA02(aa02.secciones, v), llevarAHojaAA02),
  "AA-03 Verif. Compromisos Equipo": antiguo("AA-03", aa03, (v) => leerAA03(v), llevarAHojaAA03),
  "AA-05 NIA 510 Saldos Apertura": deLista("AA-05-1"),
  "AA-04 Acuerdos de Encargo": deLista("AA-04"),
  "AA-05-2 Programa Saldos Inicial": deLista("AA-05-2"),
  "AA-06 Consulta Bases de Datos": deLista("AA-06"),
  "AA-07 Control de Calidad": deLista("AA-07"),
  "AA-08 Est. Equipo": deLista("AA-08"),
  "AA-09 Otros Requerimientos": deLista("AA-09"),
  "BA-01 Actividades Preliminares": deLista("BA-01"),
  "BA-02-1 Alcance de Auditoría": deLista("BA-02-1"),
  "BA-02-2 Análisis Modelo Negocio": deLista("BA-02-2", "A1:M598"), // hoja larga
  "BA-02-3 Industria y Ambiente": deLista("BA-02-3", "A1:I128"),
  "BA-02-4 Políticas Contables": deLista("BA-02-4", "A1:I264"),
  "BA-02-5 Modelo de Negocio": deLista("BA-02-5", "A1:N56"),
  "BA-02-6 Checklist Entorno Trib": deLista("BA-02-6", "A1:G84"),
  "BA-03-1 Discusión Inicial": deLista("BA-03-1", "A1:G154"),
  "BA-03-2 Discusión Final": deLista("BA-03-2", "A1:G89"),
  "BA-05 Resumen de Actas": deLista("BA-05", "A1:G95"),
  "BA-06 Resumen de contratos": deLista("BA-06", "A1:G80"),
  "BA-07 Resumen Correspondencia": deLista("BA-07", "A1:G69"),
  "BA-09 Resumen de Estatutos": deLista("BA-09", "A1:G59"),
  "BA-10 Uso Trabajo de Terceros": deLista("BA-10", "A1:I67"),
  "BA-13 Checklist Control Interno": deLista("BA-12", "A1:G143"),
  "BA-16 Asuntos Años Anteriores": deLista("BA-13", "A1:G41"),
  "BA-17 Otros Requerimientos": deLista("BA-13-OR", "A1:G33"),
  "BA-08-1 Cuestionario RRHH": deLista("BA-08-1", "A1:G162"),
  "BA-08-2 Cuestionario Compras": deLista("BA-08-2", "A1:G161"),
  "BA-08-3 Cuestionario Inv-Log ": deLista("BA-08-3", "A1:G166"),
  "BA-08-4 Cuestionario Producc.": deLista("BA-08-4", "A1:G166"),
  "BA-08-5 Cuestionario Tesorería": deLista("BA-08-5", "A1:G169"),
  "BA-08-6 Cuestionario Contable": deLista("BA-08-6", "A1:G184"),
  "BA-08-7 Cuestionario Comercial": deLista("BA-08-7", "A1:G166"),
  "BA-08-8 Cuestionario Cartera": deLista("BA-08-8", "A1:G181"),
  "BA-08-9 Cuestionario Tecnolog": deLista("BA-08-9", "A1:G202"),
  "BA-08-10 Cuestionario Legal": deLista("BA-08-10", "A1:G165"),
  "BA-08-11 Cuest. G. Proyectos": deLista("BA-08-11", "A1:G163"),
  "BA-08-12 Cuest. Publicidad": deLista("BA-08-12", "A1:G151"),
  "BA-08-13 Cuestionario S. Linea": deLista("BA-08-13", "A1:V147"),
  "BA-08-14 Cuestionario J. Direc": deLista("BA-08-14", "A1:G110"),
  "BA-08-15 Cuestionario G.General": deLista("BA-08-15", "A1:G202"),
  "BA-08-16 Cuestionario Comite": deLista("BA-08-16", "A1:G117"),
  "BA-11-2 Checklst Fraude": deLista("BA-11-2", "A1:H155"),
  "BA-11-3 Resp. Riesgos de Fraude": deLista("BA-11-3", "A1:G54"),
  "BA-15 Modelo de Estrategia": deLista("BA-15", "A1:G207"),
  "BD-01 Auditores Internos": deLista("BD-01", "A1:G139"),
  "BD-02 Checklist Aud Interna": deLista("BD-02", "A1:J81"),
  "BD-03 Evaluacion Aud Internos": deLista("BD-03", "A1:G97"),
  "BG-01 Uso Auditor Experto": deLista("BG-01", "A1:G102"),
  "BG-02 Evaluacion Auditores Exp.": deLista("BG-02", "A1:G71"),
  "BS-01 Evaluación T.I.": deLista("BS-01", "A1:G427"),
  "BS-02 Comprension Ambiente Inf": deLista("BS-02", "A1:H102"),
  "B-FRI Checklist Riesgos Inheren": deLista("B-FRI", "A1:H131"),
  "BE-03 Eval. organizaciones Serv": deLista("BE-01", "A1:G72"),
  "BE-02 Riesgos Incorr. Material": deLista("BE-02", "A1:N91"),
  "BE-07 Auditorías de grupos": deLista("BE-03", "A1:G194"),
  "BB Revisión Analitica Inicial": deLista("BB"),
  "BB-1 Revisión Analítica Inicial": deLista("BB-1", "A1:Y162"),
  "BB-2 Ind. Fros. Analítica ini.": deLista("BB-2"),
};
