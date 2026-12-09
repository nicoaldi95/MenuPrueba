/*
 * AuditX — Proyecto de demostración
 *
 * Carga, en este libro, un encargo ficticio completo (empresa inventada) para mostrar el complemento funcionando:
 * equipo, papeles de Pre-planificación llenos en distintos estados del flujo, tareas, riesgos, hallazgos, comunicaciones,
 * comentarios y cronograma. Todo se hace con las mismas funciones que usa el complemento (no hay atajos), de modo que
 * lo que se ve es lo que haría un usuario real. «Quitar la demostración» borra lo que esta carga guardó y las hojas que generó.
 */

import flujo from "./flujo.js";
import proyecto from "./proyecto.js";
import tareas from "./tareas.js";
import riesgos from "./riesgos.js";
import hallazgos from "./hallazgos.js";
import comunicaciones from "./comunicaciones.js";
import comentarios from "./comentarios.js";
import PAPELES from "./papel-lista.js";
import aa01 from "./aa01.js";
import aa02 from "./aa02.js";
import aa03 from "./aa03.js";
import { llevarAHojaAA01, HOJA_AA01 } from "./aa01-hoja.js";
import { llevarAHojaAA02, HOJA_AA02 } from "./aa02-hoja.js";
import { llevarAHojaAA03, HOJA_AA03 } from "./aa03-hoja.js";
import { crearAlmacen, borrarAlmacen } from "./almacen.js";

/* global document, Excel */

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/demo/v1", claveLocal: "auditx.demo.v1", raiz: "demo" });
const ALMACENES_QUE_SE_QUITAN = [
  ["proyecto", "proyecto"], ["tareas", "tareas"], ["riesgos", "riesgos"], ["hallazgos", "hallazgos"], ["comunicaciones", "comunicaciones"], ["comentarios", "comentarios"],
  ["flujo", "flujo"], ["aa01", "aa01"], ["aa02", "aa02"], ["aa03", "aa03"],
  ...["aa-04", "aa-05-1", "aa-05-2", "aa-06", "aa-07", "aa-08", "aa-09"].map((x) => ["lista-" + x, "lista." + x]),
].map(([ns, clave]) => ({ namespace: "http://auditool.org/auditx/" + ns + "/v1", claveLocal: "auditx." + clave + ".v1" }));

export const EMPRESA = { entidad: "Distribuidora Andina de Alimentos S.A.S.", nit: "901.234.567-8" };

let marca = null;
export async function iniciar() {
  marca = await Almacen.cargar();
}
export const cargada = () => (marca && marca.cargada ? { ...marca } : null);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const hoy = () => flujo.hoyISO();
const mas = (n) => tareas.sumarDias(hoy(), n);
const dmy = (iso) => iso.split("-").reverse().join("/");

/* ---------------------------------------------------------------- equipo y reparto de papeles */
function reparto() {
  const act = flujo.personas(true);
  const con = (rol) => act.filter((p) => p.roles.includes(rol));
  const preps = con("prepara");
  const revs = con("revisa");
  const aprueba = con("aprueba")[0];
  if (preps.length < 2 || !revs.length || !aprueba) return null;
  const revisorPara = (prep) => revs.find((r) => r.id !== prep.id) || null;
  return { preps, revs, aprueba, revisorPara };
}

/* ---------------------------------------------------------------- contenido de los papeles */
const hecho = (por, dias) => por.nombre + " · " + dmy(mas(-dias));

function itemsDe(modulo) {
  return modulo.secciones.flatMap((s) => s.reqs.flatMap((rq) => [rq, ...(rq.hijos || [])])).filter((x) => x.resp);
}

function parcialAA01(prep, socio) {
  const r = {};
  itemsDe(aa01).forEach((it, k) => {
    const no = k % 17 === 5;
    const na = k % 11 === 3;
    const resp = no ? "NO" : na ? "NA" : "SI";
    r[it.id] = {
      r: resp,
      riesgo: it.amenaza ? "" : it.riesgo || no ? (no ? "MEDIO" : ["BAJO", "MEDIO", "BAJO", "ALTO"][k % 4]) : "",
      amenaza: it.amenaza ? (no ? "Tolerable" : "Aceptable") : "",
      ref: "AA-01-" + (k + 1),
      hecho: hecho(prep, 12),
      com: no ? "Se identificó una debilidad en el cliente; el equipo la tratará con procedimientos adicionales en planificación." : na ? "No aplica: el cliente no tiene operaciones de este tipo." : "",
    };
  });
  return {
    meta: { socio: socio.nombre + " · " + socio.cargo, interesPublico: "NO" },
    r,
    eeff: { riesgos: ["Presión por cumplir metas de ventas con los bancos acreedores", "Alta rotación en el área contable"], estrategia: "Reforzar la supervisión del cierre contable y ampliar pruebas sobre ingresos.", enfoque: "Enfoque sustantivo en cartera e inventarios; pruebas de controles en ventas." },
    registro: [
      { descripcion: "Registro de ventas antes de la entrega de la mercancía", tipo: "Fraude", nivel: "ALTO", control: "Conciliación de despachos contra facturación cada semana", frecuencia: "Mensual", refPT: "BA-15" },
      { descripcion: "Obsolescencia de inventarios perecederos", tipo: "Negocio", nivel: "MEDIO", control: "Toma física trimestral y revisión de vencimientos", frecuencia: "Trimestral", refPT: "BA-13" },
    ],
    conclusion: { comentarios: "Se acepta el encargo. Se debe vigilar la cartera vencida y el cumplimiento del covenant con el banco principal.", decl: [true, true, true, true], decision: "Aceptar" },
  };
}

function parcialAA02(prep) {
  const r = {};
  itemsDe(aa02).forEach((it, k) => {
    const na = k % 9 === 4;
    r[it.id] = { r: na ? "NA" : "SI", riesgo: ["BAJO", "MEDIO", "BAJO", "BAJO"][k % 4], ref: "AA-02-" + (k + 1), com: na ? "No aplica este año: sin cambios en la dirección." : "" };
  });
  return {
    previo: { c1: "NO", c2: "NO", c3: "NO", c4: "NO" },
    r,
    eeff: { riesgos: ["Cambio de software contable durante el año"], estrategia: "Revisar la migración de saldos al nuevo sistema.", enfoque: "Pruebas de detalle sobre saldos migrados." },
    registro: [{ descripcion: "Errores en la migración de saldos al nuevo sistema contable", tipo: "Procesos", nivel: "MEDIO", control: "Conciliación de saldos migrados contra el balance anterior", frecuencia: "Anual", refPT: "BS-01" }],
    conclusion: { comentarios: "El cliente continúa. No hay indicios para reevaluar su aceptación.", decision: "Aceptar" },
  };
}

function parcialAA03(personas) {
  const equipo = personas.slice(0, 10).map((p, i) => {
    const incumple = i === 4;
    return {
      cargo: p.cargo, nombre: p.nombre,
      ind: "CUMPLE", indRef: "AA-03-I" + (i + 1),
      conf: incumple ? "NO CUMPLE" : "CUMPLE", confRef: incumple ? "" : "AA-03-C" + (i + 1),
      ci: "CUMPLE", ciRef: "AA-03-CI" + (i + 1),
      obs: incumple ? "Falta firmar el acuerdo de confidencialidad; se firmará antes de iniciar el trabajo de campo." : "",
    };
  });
  return {
    equipo,
    registro: [{ descripcion: "Un miembro del equipo aún no firma el acuerdo de confidencialidad", tipo: "Procesos", nivel: "BAJO", control: "El gerente verifica la firma antes de dar acceso a la información", frecuencia: "Por evento", refPT: "AA-03" }],
    final: { comentarios: "Todo el equipo declaró su independencia. Queda pendiente una firma de confidencialidad, con fecha límite antes de la visita de planificación." },
  };
}

const positiva = (esc) => esc[0];
const parcialLista = (esc) => esc[1] || esc[0];
async function llenarLista(id, prep, { hasta = 1, final = "", riesgos: rs = [], conclusion = null } = {}) {
  const P = PAPELES[id];
  await P.cargar();
  const d = P.def;
  const esc = d.respuestas || ["SI", "NO", "N/A"];
  const just = d.justificar || ["NO", "N/A"];
  const lim = Math.ceil(d.requerimientos.length * hasta);
  for (let k = 0; k < lim; k++) {
    const rq = d.requerimientos[k];
    const alt = k % 9 === 4;
    const na = k % 13 === 7;
    const resp = na ? esc[esc.length - 1] : alt ? parcialLista(esc) : positiva(esc);
    const r = await P.responder(rq.n, { respuesta: resp, riesgo: alt ? "MEDIO" : na ? "BAJO" : ["BAJO", "MEDIO", "BAJO", "MÍNIMO"][k % 4], refPT: "AA-" + id.slice(3) + "-" + (k + 1), comentario: just.includes(resp) ? (na ? "No aplica para este encargo." : "Se cumple parcialmente; se documentó el plan para completarlo.") : "" }, { por: prep.id });
    if (!r.ok) throw new Error(id + ": " + r.error);
  }
  for (const x of rs) {
    const r = await P.guardarRiesgo(null, x, { por: prep.id });
    if (!r.ok) throw new Error(id + ": " + r.error);
  }
  if (final) await P.guardarFinal(final, { por: prep.id });
  if (conclusion) await P.guardarConclusion(conclusion, { por: prep.id });
}

async function llenarPlanDeCapacitacion(prep) {
  const P = PAPELES["AA-08"];
  await P.cargar();
  const d = P.def;
  const meses = d.plan.meses;
  let t0 = 0;
  for (let c = 0; c < d.plan.cargos.length; c++) {
    for (let t = 0; t < d.plan.aplica[c].length; t++) {
      if (!d.plan.aplica[c][t] && t % 6 !== 1) continue;
      const hecha = (t + c) % 3 === 0;
      const campos = { mes: meses[(t * 2 + c) % 12], anio: "2026", estado: hecha ? "Realizado" : "Sin realizar", riesgo: hecha ? "Bajo" : "Medio" };
      if (hecha) Object.assign(campos, { ejMes: meses[(t * 2 + c) % 12], ejAnio: "2026", institucion: "Universidad de los Andes · Educación Continua", fechaFin: mas(-20 - t), certificado: "SI" });
      const r = await P.guardarPlan(c, t, campos, { por: prep.id });
      if (!r.ok) throw new Error("AA-08: " + r.error);
      t0++;
    }
  }
  await P.guardarOrganigrama("AA-08-ORG", { por: prep.id });
}

/* ---------------------------------------------------------------- flujo */
async function mover(id, destino, { prep, rev, apr }) {
  const f = () => flujo.ficha(id).estado;
  const hacer = async (accion, por, nota) => {
    const r = await flujo.ejecutar(id, accion, { por: por.id, nota });
    if (!r.ok) throw new Error(id + " · " + accion + ": " + r.error);
  };
  if (destino === "pendiente") return;
  if (f() === "Pendiente") await hacer("iniciar", prep);
  if (destino === "elaboracion") return;
  await hacer("enviar", prep);
  if (destino === "revision") return;
  if (destino === "devuelto") return hacer("devolver", rev, "Faltan referencias de papeles de trabajo en varios requerimientos y la justificación de los «Cumplimiento Parcial». Por favor complete y vuelva a enviar.");
  await hacer("visto-bueno", rev);
  if (destino === "revisado") return;
  await hacer("firmar", apr);
}

/* ---------------------------------------------------------------- carga */
export async function cargar({ por, alAvanzar = () => {} } = {}) {
  const yo = flujo.persona(por);
  if (!yo || !flujo.puedeAdministrar(por) || !flujo.puede(por, "crear-usuario")) return { ok: false, error: "Solo quien administra el proyecto (Socio) puede cargar la demostración." };
  if (marca && marca.cargada) return { ok: false, error: "Ya hay una demostración cargada. Quítela primero si quiere cargarla de nuevo." };
  if (Object.values(flujo.papeles()).some((p) => flujo.ficha(p.id).estado !== "Pendiente") || tareas.lista().length || hallazgos.todos().length)
    return { ok: false, error: "Este libro ya tiene trabajo registrado (papeles trabajados, tareas o hallazgos). Use un archivo nuevo o una copia para la demostración, para no mezclarla con trabajo real." };

  const pasos = [];
  const total = 11;
  let n = 0;
  const paso = async (nombre, fn) => {
    try {
      await fn();
      pasos.push({ nombre, ok: true });
    } catch (e) {
      console.error("AuditX demo: falló «" + nombre + "»", e);
      pasos.push({ nombre, ok: false, detalle: e && e.message ? e.message : String(e) });
    }
    alAvanzar(++n, total, nombre);
    await dormir(0);
  };

  /* 1. proyecto y empresa */
  await paso("Datos del proyecto y de la empresa", async () => {
    const r = await proyecto.guardarProyecto({ ...EMPRESA, firma: "Auditool S.A.S.", desde: "2026-01-01", hasta: "2026-12-31", encargo: "Auditoría de estados financieros 2026", tipo: "Auditoría de estados financieros", marco: "NIIF para Pymes", fechaInforme: "2027-03-15", corte1: "2026-06-30", corte2: "2026-10-31" }, { por });
    if (!r.ok) throw new Error(r.error);
    const e = await proyecto.guardarEmpresa({ razonSocial: EMPRESA.entidad, nombreComercial: "Andina Foods (empresa ficticia de demostración)", representante: "Sofía Ramírez", actividad: "Distribución mayorista de alimentos", ciudad: "Bogotá", direccion: "Calle 100 # 15-20", correo: "contacto@andinafoods.example.com", telefono: "601 555 0123" }, { por });
    if (!e.ok) throw new Error(e.error);
    for (const ev of [
      { titulo: "Reunión de apertura con la gerencia", tipo: "Reunión", fecha: mas(4), responsable: yo.id },
      { titulo: "Visita de pre-cierre", tipo: "Visita de auditoría", fecha: mas(21), fechaFin: mas(25), responsable: yo.id },
      { titulo: "Entrega del borrador del informe", tipo: "Entrega", fecha: "2027-03-01", responsable: yo.id },
    ]) await proyecto.guardarEvento(ev, { por });
  });

  /* 2. equipo */
  await paso("Equipo de trabajo", async () => {
    if (!flujo.personas().some((p) => p.correo === "diana.torres@ejemplo.com")) {
      const r = await flujo.guardarPersona({ nombre: "Diana Torres", cargo: "Auditor junior", correo: "diana.torres@ejemplo.com", roles: ["prepara"], perfil: "asistente" }, { por });
      if (!r.ok) throw new Error(r.error);
    }
  });
  const rep = reparto();
  if (!rep) {
    pasos.push({ nombre: "Reparto de papeles", ok: false, detalle: "Se necesitan al menos 2 preparadores, 1 revisor y 1 firmante activos." });
    return { ok: false, error: "No se pudo armar el equipo de la demostración: se necesitan al menos 2 usuarios que preparen, 1 que revise y 1 que firme.", pasos };
  }
  const { preps, aprueba } = rep;
  const gente = (i) => {
    const prep = preps[i % preps.length];
    return { prep, rev: rep.revisorPara(prep), apr: aprueba };
  };
  const plan = [
    ["AA-01", "firmado"], ["AA-02", "firmado"], ["AA-03", "firmado"], ["AA-04", "revision"], ["AA-05-1", "elaboracion"],
    ["AA-05-2", "pendiente"], ["AA-06", "revisado"], ["AA-07", "devuelto"], ["AA-08", "elaboracion"], ["AA-09", "pendiente"],
  ].map(([id, destino], i) => ({ id, destino, ...gente(i) }));
  const de = (id) => plan.find((x) => x.id === id);

  /* 3. quién prepara, revisa y firma cada papel + fechas */
  await paso("Asignación de responsables y fechas", async () => {
    for (const x of plan) {
      for (const [rol, p] of [["prepara", x.prep], ["revisa", x.rev], ["aprueba", x.apr]]) {
        const r = await flujo.asignar(x.id, rol, p.id, { por: aprueba.id });
        if (!r.ok) throw new Error(x.id + ": " + r.error);
      }
    }
    const fechas = { "AA-01": [-30, -20], "AA-02": [-28, -18], "AA-03": [-25, -15], "AA-04": [-10, 2], "AA-05-1": [-5, 9], "AA-05-2": [-12, -3], "AA-06": [-8, 4], "AA-07": [-15, -1], "AA-08": [-3, 12], "AA-09": [-2, 6] };
    for (const [id, [a, b]] of Object.entries(fechas)) await flujo.fijarFechas(id, { programada: mas(a), vence: mas(b) }, { por: aprueba.id });
  });

  /* 4. papeles que tienen su propio formulario (AA-01 a AA-03) */
  await paso("AA-01 Aceptación del cliente", async () => {
    await aa01.cargar();
    await aa01.importar(parcialAA01(de("AA-01").prep, aprueba), { por: de("AA-01").prep.id });
  });
  await paso("AA-02 Continuidad del cliente", async () => {
    await aa02.cargar();
    await aa02.importar(parcialAA02(de("AA-02").prep), { por: de("AA-02").prep.id });
  });
  await paso("AA-03 Compromisos del equipo", async () => {
    await aa03.cargar();
    await aa03.importar(parcialAA03(flujo.personas(true)), { por: de("AA-03").prep.id });
  });

  /* 5. papeles de lista (AA-04 a AA-08) */
  await paso("AA-04 a AA-08", async () => {
    await llenarLista("AA-04", de("AA-04").prep, { final: "Los términos del encargo se acordaron por escrito con la gerencia el mes pasado; pendiente la firma de la carta por el representante legal.", riesgos: [{ descripcion: "Retraso del cliente en entregar la información solicitada", tipo: "Procesos", nivel: "MEDIO", control: "Calendario de entregas acordado en la carta de encargo", frecuencia: "Mensual", refPT: "AA-04" }] });
    await llenarLista("AA-05-1", de("AA-05-1").prep, { hasta: 0.5 });
    await llenarLista("AA-06", de("AA-06").prep, { final: "No se encontraron coincidencias relevantes en listas restrictivas ni en bases públicas de sanciones.", riesgos: [{ descripcion: "Homonimia con un tercero sancionado (descartada tras validar el NIT)", tipo: "Negocio", nivel: "BAJO", control: "Validación con NIT y representantes legales", frecuencia: "Por evento", refPT: "AA-06" }], conclusion: { clasificacion: "De riesgo moderado", decl: [true, true, true, true] } });
    await llenarLista("AA-07", de("AA-07").prep, { hasta: 1, final: "El equipo conoce y aplica la política de gestión de calidad de la firma." });
    await llenarPlanDeCapacitacion(de("AA-08").prep);
  });

  /* 6. flujo de firma */
  await paso("Estados de los papeles (firmados, en revisión, devuelto…)", async () => {
    for (const x of plan) await mover(x.id, x.destino, x);
  });

  /* 7. comentarios sobre los papeles */
  await paso("Comentarios entre el equipo", async () => {
    const r1 = await comentarios.agregar({ papel: "AA-04", para: de("AA-04").prep.id, texto: "Por favor adjunte la carta de encargo firmada antes de que el socio revise." }, { por: de("AA-04").rev.id });
    if (!r1.ok) throw new Error(r1.error);
    const r2 = await comentarios.agregar({ papel: "AA-07", para: de("AA-07").prep.id, texto: "Falta documentar la evidencia del requerimiento 12; ver nota de devolución." }, { por: de("AA-07").rev.id });
    if (!r2.ok) throw new Error(r2.error);
  });

  /* 8. tareas */
  await paso("Tareas del equipo", async () => {
    const [laura, andres, diana] = [preps[0], preps[1], preps[2] || preps[0]];
    const jefe = flujo.personas(true).find((p) => p.roles.includes("supervisa") && p.id !== laura.id && p.id !== andres.id) || aprueba;
    const lista = [
      { asigna: jefe, responsable: laura, proceso: "Pre-planificación", nombre: "Solicitar el balance de prueba a octubre", detalle: "Pedir al contador de Andina Foods el balance de prueba detallado por cuenta, con los auxiliares de cartera e inventarios.", prioridad: "Alta", vence: 3, estado: "En Progreso", progreso: 30 },
      { asigna: andres, responsable: diana, proceso: "Pre-planificación", nombre: "Confirmar la independencia de la nueva asistente", detalle: "Verificar que Diana no tenga vínculos con la empresa ni con sus accionistas y archivar la declaración en AA-03.", prioridad: "Media", vence: 5, estado: "Pendiente", progreso: 0 },
      { asigna: aprueba, responsable: andres, proceso: "Pre-planificación", nombre: "Enviar la carta de encargo a la gerencia", detalle: "Enviar la carta de encargo para firma del representante legal y hacer seguimiento semanal.", prioridad: "Alta", vence: 2, estado: "En Progreso", progreso: 70 },
      { asigna: jefe, responsable: laura, proceso: "Planificación", nombre: "Revisar las políticas contables adoptadas", detalle: "Leer las políticas contables vigentes y listar los cambios frente al año anterior.", prioridad: "Media", vence: 14, estado: "Pendiente", progreso: 0 },
      { asigna: jefe, responsable: diana, proceso: "Ejecución", nombre: "Preparar las circularizaciones a bancos", detalle: "Elaborar las cartas de confirmación bancaria para los 4 bancos con los que opera el cliente.", prioridad: "Baja", vence: 30, estado: "Pendiente", progreso: 0 },
      { asigna: aprueba, responsable: andres, proceso: "Pre-planificación", nombre: "Reunión de inicio con la gerencia", detalle: "Presentar el equipo, el alcance y el cronograma del encargo.", prioridad: "Media", vence: 1, estado: "En Progreso", progreso: 90, cerrar: true },
    ];
    for (const t of lista) {
      const r = await tareas.crear({ proceso: t.proceso, nombre: t.nombre, detalle: t.detalle, responsable: t.responsable.id, prioridad: t.prioridad, inicio: mas(-2), vencimiento: mas(t.vence), estado: t.estado, progreso: t.progreso }, { por: t.asigna.id });
      if (!r.ok) throw new Error(r.error);
      if (t.cerrar) {
        const c = await tareas.responder(r.tarea.no, { estado: "Completado", progreso: 100, comentarios: "Reunión realizada; se acordó el calendario de entrega de información." }, { por: t.responsable.id });
        if (!c.ok) throw new Error(c.error);
      }
    }
  });

  /* 9. riesgos */
  await paso("Matriz de riesgos de negocio", async () => {
    const lista = [
      { riesgo: "Ingresos reconocidos antes de la entrega", descripcion: "La administración podría registrar ventas de fin de año que aún no se han entregado al cliente para cumplir metas con los bancos.", categoria: "Ingresos", ciclo: "Ventas", aseveraciones: ["Presentación"], controles: "Conciliación semanal de despachos contra facturación.", afecta: "Ingresos y cuentas por cobrar", prob: "ALTO", impacto: "ALTO", proceso: "Ventas y Cuentas por Cobrar", fase: "Pre Planificación", enfoque: "SI", refPT: "BA-15", origen: "Fraude o error", procedimiento: "Procedimientos analíticos", factores: ["Subjetividad", "Cambios"], consideraciones: "Presión por indicadores financieros del covenant." },
      { riesgo: "Deterioro de la cartera", descripcion: "Los clientes de canal tradicional están pagando más lento; la provisión podría ser insuficiente.", categoria: "Cartera", ciclo: "Ventas", aseveraciones: ["Valuación"], controles: "Comité mensual de cartera; provisión calculada por antigüedad.", afecta: "Cuentas por cobrar", prob: "MEDIO", impacto: "ALTO", proceso: "Ventas y Cuentas por Cobrar", fase: "Planificación", enfoque: "SI", refPT: "BA-13" },
      { riesgo: "Inventarios vencidos o dañados", descripcion: "Productos perecederos con vencimiento próximo podrían estar valorados al costo completo.", categoria: "Inventarios", ciclo: "Inventarios", aseveraciones: ["Valuación", "Presentación"], controles: "Toma física trimestral y reporte de vencimientos.", afecta: "Inventarios y costo de ventas", prob: "MEDIO", impacto: "MEDIO", proceso: "Inventarios y Costo de Ventas", fase: "Pre Planificación", enfoque: "NO", refPT: "BA-13" },
      { riesgo: "Migración al nuevo sistema contable", descripcion: "Errores de saldos al migrar los datos al nuevo software contable.", categoria: "Tecnología", ciclo: "Contable", aseveraciones: ["Presentación", "Revelación"], controles: "Conciliación de saldos migrados contra el balance anterior.", afecta: "Todos los saldos", prob: "BAJO", impacto: "ALTO", proceso: "Otros Procesos", fase: "Planificación", enfoque: "SI", refPT: "BS-01" },
    ];
    for (const x of lista) {
      const r = await riesgos.guardarNegocio(x, { por: preps[1].id });
      if (!r.ok) throw new Error(r.error);
    }
  });

  /* 10. hallazgos con plan de acción */
  await paso("Hallazgos y planes de acción", async () => {
    const base = { informado: "SI", tipo: "Controles", fecha: mas(-6) };
    const a = await hallazgos.guardarHallazgo({ ...base, etapa: "Planificación", area: "Ventas", descripcion: "Las notas crédito no tienen aprobación de un segundo nivel.", causa: "El sistema no exige un aprobador adicional.", efecto: "Posible reconocimiento indebido de devoluciones y ajustes a ingresos.", recomendacion: "Configurar en el sistema la aprobación de notas crédito por la gerencia comercial.", nivel: "ALTO", refPT: "BA-13", estado: "Aceptado" }, { por: preps[1].id });
    const b = await hallazgos.guardarHallazgo({ ...base, tipo: "Contables", etapa: "Planificación", area: "Inventarios", descripcion: "No se calcula deterioro por vencimiento de productos perecederos.", causa: "No existe una política de deterioro de inventarios.", efecto: "Inventarios sobrevalorados al cierre.", recomendacion: "Definir una política de deterioro y aplicarla cada trimestre.", nivel: "MEDIO", refPT: "BA-13", estado: "Evaluado" }, { por: preps[0].id });
    const c = await hallazgos.guardarHallazgo({ ...base, etapa: "Planificación", area: "Tesorería", descripcion: "Las conciliaciones bancarias se hacen con más de 30 días de retraso.", causa: "Falta de personal en tesorería.", efecto: "Partidas sin identificar durante el mes.", recomendacion: "Conciliar dentro de los primeros 5 días hábiles del mes siguiente.", nivel: "BAJO", refPT: "BA-13", estado: "No informado", informado: "NO" }, { por: preps[0].id });
    for (const r of [a, b, c]) if (!r.ok) throw new Error(r.error);
    const p = await hallazgos.guardarPlan(a.hallazgo.id, { responsable: "Gerente comercial", cargo: "Gerente comercial", accion: "Configurar la aprobación obligatoria de notas crédito en el sistema.", fechaImpl: mas(20), estadoPlan: "En proceso de implementación" }, { por: preps[1].id });
    if (!p.ok) throw new Error(p.error);
  });

  /* 11. comunicaciones y hojas */
  await paso("Registro de comunicaciones", async () => {
    for (const x of [
      { fecha: mas(-14), remitente: "Auditool S.A.S.", destinatario: "Sofía Ramírez (Andina Foods)", asunto: "Propuesta de servicios de auditoría 2026", observaciones: "Se envió la propuesta con alcance, honorarios y cronograma." },
      { fecha: mas(-9), remitente: "Sofía Ramírez (Andina Foods)", destinatario: "Auditool S.A.S.", asunto: "Aceptación de la propuesta", observaciones: "La gerencia acepta; pide reunión de apertura." },
      { fecha: mas(-4), remitente: "Auditool S.A.S.", destinatario: "Contador de Andina Foods", asunto: "Lista de información requerida para la planificación", observaciones: "Balance de prueba, auxiliares de cartera e inventarios, actas de junta." },
    ]) {
      const r = await comunicaciones.crear(x, { por: aprueba.id });
      if (!r.ok) throw new Error(r.error);
    }
  });
  const hojas = [];
  await paso("Hojas de los papeles en Excel", async () => {
    const sin = (r) => !r || r.ok === false;
    const llevar = async (nombre, fn) => {
      const r = await fn();
      if (!sin(r)) hojas.push(nombre);
      else if (r && r.motivo === "fuera-de-excel") return;
      else throw new Error(nombre + ": " + ((r && r.error) || "no se pudo generar"));
    };
    await llevar(HOJA_AA01, () => llevarAHojaAA01({ activar: false, silencioso: true }));
    await llevar(HOJA_AA02, () => llevarAHojaAA02({ activar: false, silencioso: true }));
    await llevar(HOJA_AA03, () => llevarAHojaAA03({ activar: false, silencioso: true }));
    for (const id of ["AA-04", "AA-05-1", "AA-05-2", "AA-06", "AA-07", "AA-08", "AA-09"]) await llevar(PAPELES[id].def.hoja, () => PAPELES[id].llevarAHoja({ activar: false, silencioso: true }));
  });

  marca = { cargada: true, fecha: new Date().toISOString(), por, hojas };
  await Almacen.guardar(marca);
  document.dispatchEvent(new CustomEvent("auditx:demo-cambio"));
  const fallos = pasos.filter((p) => !p.ok);
  return { ok: true, pasos, fallos, hojas };
}

/* ---------------------------------------------------------------- quitar */
export async function quitar({ por } = {}) {
  if (!flujo.persona(por) || !flujo.puedeAdministrar(por)) return { ok: false, error: "Solo quien administra el proyecto (Socio) puede quitar la demostración." };
  if (!marca || !marca.cargada) return { ok: false, error: "No hay una demostración cargada en este libro." };
  const quitadas = [];
  if (typeof Excel !== "undefined" && Excel.run && (marca.hojas || []).length) {
    try {
      await Excel.run(async (ctx) => {
        for (const n of marca.hojas) {
          const h = ctx.workbook.worksheets.getItemOrNullObject(n);
          await ctx.sync();
          if (!h.isNullObject) {
            h.delete();
            quitadas.push(n);
          }
        }
        await ctx.sync();
      });
    } catch (e) {
      console.error("AuditX demo: no se pudieron quitar las hojas", e);
    }
  }
  for (const a of ALMACENES_QUE_SE_QUITAN) await borrarAlmacen(a);
  await borrarAlmacen({ namespace: "http://auditool.org/auditx/demo/v1", claveLocal: "auditx.demo.v1" });
  marca = null;
  return { ok: true, hojas: quitadas };
}

export default { iniciar, cargada, cargar, quitar, EMPRESA };
