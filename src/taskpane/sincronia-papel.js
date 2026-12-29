/*
 * AuditX — Formularios ⇄ hojas en los dos sentidos: papeles AA-01 a AA-09, planillas de hallazgos, matrices de riesgos, sumarias, cronograma, tareas, biblioteca y marcas
 *
 * Hoja → complemento: la hoja se lee con los mismos lectores de «Actualizar información de los papeles» (hoja-lectura.js).
 *   Al traer, solo se aplica LO QUE CAMBIÓ en la hoja respecto a la última vez que quedaron iguales; lo demás del formulario no se toca.
 * Complemento → hoja: si la hoja existe, se vuelve a escribir sola poco después de cada cambio en el formulario.
 * Nadie pisa a nadie: con cambios sin traer, o con datos ilegibles en la hoja, no se sobrescribe ni se firma.
 */

/* global Excel, document */

import sincronia from "./sincronia.js";
import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";
import PAPELES, { DIFERIDOS, cargarPapel } from "./papel-lista.js";
import aa01 from "./aa01.js";
import aa02 from "./aa02.js";
import aa03 from "./aa03.js";
import { llevarAHojaAA01, HOJA_AA01 } from "./aa01-hoja.js";
import { llevarAHojaAA02, HOJA_AA02 } from "./aa02-hoja.js";
import { llevarAHojaAA03, HOJA_AA03 } from "./aa03-hoja.js";
import { leerPapelLista, leerAA01, leerAA02, leerAA03 } from "./hoja-lectura.js";
import hallazgos, { ETAPAS, etapaDe } from "./hallazgos.js";
import { leerFilas, datosDe, planear, RANGO_HZ } from "./hallazgos-hoja.js";
import riesgos, { HOJA_RN, HOJA_TS } from "./riesgos.js";
import sumarias, { SUMARIAS } from "./sumarias.js";
import hojasSumarias from "./sumarias-hojas.js";
import { leerSum, planearSum, notaCanonica, RANGO_SUM } from "./sumarias-sinc.js";
import proyecto from "./proyecto.js";
import tareas from "./tareas.js";
import biblioteca, { HOJA_BIBLIOTECA } from "./biblioteca.js";
import marcasAud from "./marcas.js";
import informes, { HOJAS as HOJAS_INFORME } from "./informes.js";
import { llevarCronograma, nombrePersona } from "./cronograma-hoja.js";
import * as otras from "./otras-hojas.js";
import { leerRN, leerTS, datosRN, datosTS, planearRN, planearTS, RANGO_RN, RANGO_TS } from "./riesgos-hoja.js";

export const RANGO = "A1:M260";
export const ESPERA_ESCRITURA_MS = 1500;
export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/sincronia-papeles/v1", claveLocal: "auditx.sincpapeles.v1", raiz: "sincronia" });

const copia = (o) => JSON.parse(JSON.stringify(o));
const firma = (d) => JSON.stringify(d);
const hoyISO = () => new Date().toLocaleDateString("en-CA");

/* ------------------------------------------------------------------ mezcla: qué cambió en la hoja (funciones puras) */

/* Listas que se comparan enteras (agregar o quitar un renglón cambia toda la lista). «filas» y «plan» se comparan renglón por renglón. */
const ENTERAS = new Set(["riesgos", "registro", "docs", "equipo", "decl"]);
const esVacio = (x) => x === "" || x === false || x === null || x === undefined || (Array.isArray(x) && !x.length);

/* Lo que tiene `actual` con la misma forma que `molde` (para comparar sin contar campos que la hoja no muestra). */
function proyectar(actual, molde) {
  if (Array.isArray(molde)) {
    const a = Array.isArray(actual) ? actual : [];
    const limpia = a.filter((x) => !(typeof x === "string" && !x.trim()));
    return limpia.map((x, i) => proyectar(x, molde[i] !== undefined ? molde[i] : molde[0] !== undefined ? molde[0] : x));
  }
  if (molde && typeof molde === "object") {
    const o = {};
    Object.keys(molde).forEach((k) => (o[k] = proyectar(actual ? actual[k] : undefined, molde[k])));
    return o;
  }
  if (typeof molde === "string") return String(actual == null ? "" : actual).trim();
  if (typeof molde === "boolean") return !!actual;
  return actual;
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function mezclar(base, hoja, actual, clave) {
  const entera = Array.isArray(hoja) && ENTERAS.has(clave);
  if (!Array.isArray(hoja) && hoja && typeof hoja === "object") {
    const valor = { ...(actual || {}) };
    const cambios = [];
    Object.keys(hoja).forEach((k) => {
      const r = mezclar(base ? base[k] : undefined, hoja[k], actual ? actual[k] : undefined, k);
      if (r.cambios.length) {
        valor[k] = r.valor;
        cambios.push(...r.cambios.map((c) => (c ? k + "." + c : k)));
      }
    });
    return { valor, cambios };
  }
  if (Array.isArray(hoja) && !entera) {
    const lista = Array.isArray(actual) ? actual.slice() : [];
    const cambios = [];
    hoja.forEach((h, i) => {
      const porN = h && typeof h === "object" && "n" in h;
      const j = porN ? lista.findIndex((x) => x && x.n === h.n) : i;
      const b = base ? (porN ? base.find((x) => x.n === h.n) : base[i]) : undefined;
      if (porN && j < 0) return;
      const r = mezclar(b, h, lista[j], "");
      if (r.cambios.length) {
        lista[j] = r.valor;
        cambios.push(...r.cambios.map((c) => (porN ? h.n : i) + (c ? "." + c : "")));
      }
    });
    return { valor: lista, cambios };
  }
  // texto, número, marca o lista entera
  const cambio =
    base !== undefined
      ? !igual(base, hoja)
      : // sin referencia (primera vez): lo vacío de la hoja no borra nada del formulario
        !esVacio(hoja) && !igual(hoja, proyectar(actual, hoja));
  return { valor: cambio ? hoja : actual, cambios: cambio ? [""] : [] };
}

/* base: lo que decía la hoja la última vez (o null); hoja: lo que dice ahora; actual: el formulario.
 * Devuelve { parche, cambios }: parche trae solo las secciones del formulario que hay que actualizar. */
export function cambiosDeHoja(base, hoja, actual) {
  const r = mezclar(base || undefined, hoja, actual, "");
  const secciones = new Set(r.cambios.map((c) => c.split(".")[0]));
  const parche = {};
  secciones.forEach((k) => (parche[k] = r.valor[k]));
  // el plan de capacitación y la referencia del organigrama se cargan juntos
  if (parche.plan || parche.refOrganigrama !== undefined) {
    parche.plan = r.valor.plan;
    parche.refOrganigrama = r.valor.refOrganigrama;
  }
  return { parche, cambios: r.cambios };
}

/* Quién y cuándo: lo que se respondió a mano en la hoja sin poner el responsable queda a nombre de quien lo trae. */
function firmarRespuestas(id, parche, cambios, persona) {
  const nombre = persona ? persona.nombre : "";
  if (parche.filas) {
    parche.filas.forEach((f) => {
      if (f.respuesta && cambios.includes("filas." + f.n + ".respuesta") && !f.hechoPor) Object.assign(f, { hechoPor: nombre, fecha: hoyISO() });
    });
  }
  if (id === "AA-01" && parche.r) {
    Object.keys(parche.r).forEach((k) => {
      const x = parche.r[k];
      if (x.r && !x.hecho && cambios.includes("r." + k + ".r")) x.hecho = nombre + " · " + hoyISO().split("-").reverse().join("/");
    });
  }
}

/* ------------------------------------------------------------------ definiciones */

const existeHoja = async (nombre) => {
  let existe = false;
  await Excel.run(async (ctx) => {
    const h = ctx.workbook.worksheets.getItemOrNullObject(nombre);
    await ctx.sync();
    existe = !h.isNullObject;
  });
  return existe;
};
const deLista = (id) => {
  const diferido = DIFERIDOS[id];
  const hoja = diferido ? diferido.hoja : PAPELES[id].def.hoja;
  return {
    id,
    hoja,
    etiqueta: diferido && diferido.etiqueta, // «BA-13-OR» es interno: en los avisos se dice el nombre
    // las hojas largas dicen hasta dónde hay que leer
    get rango() {
      const d = PAPELES[id] && PAPELES[id].def.diseno;
      return d && d.rango;
    },
    // el contenido diferido solo se descarga si el papel ya se usó o si su hoja está en el libro
    cargar: async () => {
      if (!diferido || PAPELES[id] || (await existeHoja(hoja))) await cargarPapel(id);
    },
    leer: (v) => {
      const r = leerPapelLista(PAPELES[id].def, v);
      (r.datos.riesgos || []).forEach((x) => {
        if (!x.tipo || !x.nivel) r.avisos.push("Riesgo «" + x.descripcion.slice(0, 40) + "»: complete el tipo y el nivel en la hoja.");
      });
      return r;
    },
    actual: () => (PAPELES[id] ? PAPELES[id].obtener() : {}),
    importar: async (parche, op) => (await cargarPapel(id)).importar(parche, op),
    escribir: async (op) => (await cargarPapel(id)).llevarAHoja(op),
  };
};

const propio = (id, modulo, hoja, leer, llevar, secciones) => ({
  id,
  hoja,
  cargar: () => modulo.cargar(),
  leer,
  actual: () => {
    const e = modulo.obtenerEstado();
    return Object.fromEntries(secciones.map((k) => [k, e[k]]));
  },
  importar: (parche, op) => modulo.importar(parche, op),
  escribir: (op) => llevar(op),
});

/* Hojas de registros (un renglón = un registro): hallazgos y matrices de riesgos. */
const deRegistros = ({ id, hoja, rango, leerHojaDe, actual, planearDe, importar, escribir, seFirma = false }) => {
  const referencia = () => (marca(id).base ? JSON.parse(marca(id).base) : null);
  return {
    id,
    hoja,
    rango,
    sinFirma: !seFirma,
    cargar: async () => {},
    leer: (v) => {
      const datos = leerHojaDe(v);
      const p = planearDe(referencia(), datos);
      return { datos, avisos: p.problemas, notas: p.notas };
    },
    actual,
    sinDiferencias: (datos) => !planearDe(null, datos).ops.length,
    aplicarHoja: async (base, datos, { por }) => {
      const p = planearDe(base, datos);
      if (!p.ops.length) return;
      const u = flujo.persona(por) || flujo.usuarioActual();
      await importar(p.ops, por || (u && u.id));
    },
    escribir,
  };
};
const exigir = (r) => {
  if (!r.ok) throw new Error(r.error);
};
const RIESGOS = [
  deRegistros({
    id: "MR-RN",
    hoja: HOJA_RN,
    rango: RANGO_RN,
    leerHojaDe: leerRN,
    actual: () => ({ filas: riesgos.negocio().map(datosRN) }),
    planearDe: (base, datos) => planearRN(base, datos, riesgos.negocio(), riesgos.porQuitarRN()),
    importar: async (ops, por) => {
      for (const o of ops) exigir(await riesgos.guardarNegocio(o.campos, { por, id: o.id, numero: o.n }));
    },
    escribir: (op) => riesgos.llevarANegocio(op),
    seFirma: true,
  }),
  deRegistros({
    id: "MR-TS",
    hoja: HOJA_TS,
    rango: RANGO_TS,
    leerHojaDe: leerTS,
    actual: () => ({ filas: riesgos.transacciones().map(datosTS) }),
    planearDe: (base, datos) => planearTS(base, datos, riesgos.transacciones(), riesgos.porQuitarTS()),
    importar: async (ops, por) => {
      for (const o of ops) exigir(await riesgos.guardarTransaccion(o.campos, { por }));
    },
    escribir: (op) => riesgos.llevarATransacciones(op),
    seFirma: true,
  }),
];

/* Cronograma, registro de tareas, biblioteca y resumen de marcas (otras-hojas.js). */
const yoAhora = () => flujo.usuarioActual() || { id: "", nombre: "" };
const planCronograma = (base, hoja) => {
  const cr = proyecto.cronograma();
  return otras.planearCronograma({ base, hoja, claves: cr.fechasClave, eventos: cr.eventos, tipos: proyecto.TIPOS_EVENTO, personas: flujo.personas(true), nombreDe: nombrePersona, puede: flujo.puedeAsignar(yoAhora().id) });
};
const planTareas = (base, hoja) =>
  otras.planearTareas({
    base,
    hoja,
    tareas: tareas.lista(),
    personas: flujo.personas(true),
    nombreDe: nombrePersona,
    listas: { proceso: tareas.PROCESOS, prioridad: tareas.PRIORIDADES, estado: tareas.ESTADOS },
    yo: yoAhora(),
    administra: flujo.puedeAdministrar(yoAhora().id),
    hoy: flujo.hoyISO(),
  });
const planBiblioteca = (base, hoja) => otras.planearBiblioteca({ base, hoja, todos: biblioteca.todos(), industrias: biblioteca.INDUSTRIAS, validar: biblioteca.revisar });
const planMarcas = (base, hoja) => otras.planearMarcas({ base, hoja, marcas: marcasAud.lista(), maxNombre: 60 });

const marcasDef = deRegistros({
  id: "MARCAS",
  hoja: marcasAud.HOJA_RESUMEN,
  rango: otras.RANGO_MARCAS,
  leerHojaDe: otras.leerMarcas,
  actual: () => ({ filas: marcasAud.lista().map(otras.marcaEnHoja) }),
  planearDe: planMarcas,
  importar: async (ops, por) => {
    for (const o of ops) {
      if (o.marca) exigir(await marcasAud.guardarMarca(o.campos, { por, id: o.marca }));
      else {
        for (const u of o.nuevas) {
          const [hoja, celda] = u.split("\n");
          exigir(await marcasAud.registrarUbicacion(o.ubicaciones, hoja, celda));
        }
        if (o.quitadas.length) exigir(await marcasAud.quitarUbicaciones(o.ubicaciones, o.quitadas));
      }
    }
  },
  escribir: (op) => marcasAud.llevarAHoja({ ...op, sincronizada: !sinReferencia("MARCAS") }),
});
// la primera vez, las ubicaciones que solo están en la hoja se toman sin preguntar (no pisan nada)
const soloAgregan = (p) => p.ops.every((o) => o.ubicaciones && !o.quitadas.length);
marcasDef.sinDiferencias = (hoja) => soloAgregan(planMarcas(null, hoja));
marcasDef.adoptar = async (hoja) => {
  const p = planMarcas(null, hoja);
  for (const o of p.ops) for (const u of o.nuevas) await marcasAud.registrarUbicacion(o.ubicaciones, ...u.split("\n"));
};

const bibliotecaDef = deRegistros({
  id: "BIBLIOTECA",
  hoja: HOJA_BIBLIOTECA,
  rango: otras.RANGO_BIBLIOTECA,
  leerHojaDe: otras.leerBiblioteca,
  actual: () => ({ filas: biblioteca.todos().filter((x) => x.propio) }),
  planearDe: planBiblioteca,
  importar: async (ops, por) => {
    for (const o of ops) exigir(o.id ? await biblioteca.editar(o.id, o.campos, { por }) : await biblioteca.agregar(o.campos, { por }));
  },
  escribir: (op) => biblioteca.llevarAHoja(null, op),
});
// la plantilla de 612 riesgos solo se carga si el libro tiene la hoja de la biblioteca
bibliotecaDef.cargar = async () => {
  if (biblioteca.plantillaLista() || typeof Excel === "undefined" || !Excel.run) return;
  let existe = false;
  await Excel.run(async (ctx) => {
    const h = ctx.workbook.worksheets.getItemOrNullObject(HOJA_BIBLIOTECA);
    await ctx.sync();
    existe = !h.isNullObject;
  });
  if (existe) await biblioteca.cargarPlantilla();
};
// al enlazar o traer, se conserva la lista que la hoja ya mostraba
bibliotecaDef.adoptar = (hoja) => biblioteca.fijarEnHoja(hoja.filas);
const traerBiblioteca = bibliotecaDef.aplicarHoja;
bibliotecaDef.aplicarHoja = async (base, hoja, op) => {
  await biblioteca.fijarEnHoja(hoja.filas);
  await traerBiblioteca(base, hoja, op);
};

const OTRAS = [
  deRegistros({
    id: "CRONOGRAMA",
    hoja: otras.HOJA_CRONOGRAMA,
    rango: otras.RANGO_CRONOGRAMA,
    leerHojaDe: otras.leerCronograma,
    actual: () => {
      const cr = proyecto.cronograma();
      return { filas: cr.fechasClave.map(otras.claveEnHoja).concat(cr.eventos.map((e) => otras.eventoEnHoja(e, nombrePersona))) };
    },
    planearDe: planCronograma,
    importar: async (ops, por) => {
      for (const o of ops) exigir(o.claves ? await proyecto.guardarFechasClave(o.claves, { por }) : await proyecto.guardarEvento(o.evento, { por }));
    },
    escribir: (op) => llevarCronograma(op),
  }),
  deRegistros({
    id: "TAREAS",
    hoja: HOJAS_INFORME.tareas.nombre,
    rango: otras.RANGO_TAREAS,
    leerHojaDe: otras.leerTareas,
    actual: () => ({ filas: tareas.lista().map((t) => otras.tareaEnHoja(t, nombrePersona)) }),
    planearDe: planTareas,
    importar: async (ops, por) => {
      for (const o of ops) {
        const v = o.valores;
        if (!o.no) {
          // una tarea nueva: queda asignada por quien la trae
          exigir(await tareas.crear({ ...v, progreso: Math.floor(v.progreso / 10) * 10 }, { por }));
          continue;
        }
        if (o.asignacion.length) exigir(await tareas.editar(o.no, Object.fromEntries(o.asignacion.map((k) => [k, v[k]])), { por }));
        if (o.respuesta.length) exigir(await tareas.responder(o.no, { estado: v.estado, progreso: v.progreso, comentarios: v.comentarios, evidencia: v.adjunto }, { por }));
      }
    },
    escribir: (op) => informes.llevarAHoja("tareas", op),
  }),
  bibliotecaDef,
  marcasDef,
];

/* Hojas «Sum»: Ref. y Ajustes de cada cuenta (sumarias-sinc.js). Los saldos no se traen: salen del balance. */
const deSumaria = (s) => {
  const id = "SUM-" + s.id;
  const actual = () => ({ filas: sumarias.filasDeSumaria(s.id).map((f) => ({ n: f.cuenta, ...notaCanonica(sumarias.notaDe(f.cuenta)) })).filter((f) => f.ref1 || f.ref2 || f.debitos || f.creditos) });
  const planearDe = (base, hoja) =>
    planearSum({ base, hoja, propias: new Set(sumarias.filasDeSumaria(s.id).map((f) => f.cuenta)), notaDe: sumarias.notaDe, enBalance: sumarias.existeCuenta });
  const importar = async (ops) => {
    for (const o of ops) exigir(await sumarias.guardarNota(o.cuenta, o.campos));
  };
  const def = deRegistros({ id, hoja: s.hoja, rango: RANGO_SUM, leerHojaDe: leerSum, actual, planearDe, importar, escribir: (op) => hojasSumarias.escribirUna(s.id, op) });
  // la primera vez, lo que solo está en la hoja (el complemento lo tiene vacío) se toma sin preguntar: no pisa nada
  def.sinDiferencias = (hoja) => !planearDe(null, hoja).ops.some((o) => o.conflicto);
  def.adoptar = async (hoja) => {
    await importar(planearDe(null, hoja).ops);
    marca(id).escrito = firma(actual());
    persistir();
  };
  def.sinReescribir = true; // traer no reescribe la hoja (no toca los saldos)
  return def;
};

/* Planillas de hallazgos: cada renglón es un hallazgo (hallazgos-hoja.js). */
const deHallazgos = (e) =>
  deRegistros({
    id: e.sinc,
    hoja: e.hoja,
    rango: RANGO_HZ,
    leerHojaDe: leerFilas,
    actual: () => ({ filas: hallazgos.deEtapa(e.id).map(datosDe) }),
    planearDe: (base, datos) => planear(e.id, base, datos, hallazgos.deEtapa(e.id), hallazgos.porQuitar(e.id)),
    importar: async (ops, por) => exigir(await hallazgos.importarFilas(e.id, ops, { por })),
    escribir: (op) => hallazgos.llevarAHoja(e.id, op),
  });

export const DEFINICIONES = [
  propio("AA-01", aa01, HOJA_AA01, (v) => leerAA01(aa01.secciones, v), llevarAHojaAA01, ["meta", "r", "eeff", "registro", "conclusion"]),
  propio("AA-02", aa02, HOJA_AA02, (v) => leerAA02(aa02.secciones, v), llevarAHojaAA02, ["previo", "r", "eeff", "registro", "conclusion"]),
  propio("AA-03", aa03, HOJA_AA03, (v) => leerAA03(v), llevarAHojaAA03, ["equipo", "registro", "final"]),
  ...["AA-04", "AA-05-1", "AA-05-2", "AA-06", "AA-07", "AA-08", "AA-09", "BA-01", "BA-02-1", "BA-02-2", "BA-02-3", "BA-02-4", "BA-02-5", "BA-02-6", "BA-03-1", "BA-03-2", "BA-05", "BA-06", "BA-07", "BA-08-1", "BA-08-2", "BA-08-3", "BA-08-4", "BA-08-5", "BA-08-6", "BA-08-7", "BA-08-8", "BA-08-9", "BA-08-10", "BA-08-11", "BA-08-12", "BA-08-13", "BA-08-14", "BA-08-15", "BA-08-16", "BA-09", "BA-10", "BA-11-2", "BA-11-3", "BA-15", "BB", "BB-1", "BB-2", "BD-01", "BD-02", "BD-03", "BG-01", "BG-02", "BS-01", "BS-02", "B-FRI", "BE-01", "BE-02", "BE-03", "BA-12", "BA-13", "BA-13-OR"].map(deLista),
  ...ETAPAS.map(deHallazgos),
  ...RIESGOS,
  ...SUMARIAS.map(deSumaria),
  ...OTRAS,
];
const porId = new Map(DEFINICIONES.map((d) => [d.id, d]));
export const esPapel = (id) => porId.has(id);

/* ------------------------------------------------------------------ estado */

let marcas = {}; // id → { base: lo que decía la hoja cuando quedaron iguales, escrito: el formulario que se escribió }
const colas = new Map();
const ultimos = new Map(); // id → avisos de la última lectura (datos ilegibles)
const observaciones = new Map(); // id → notas de la última lectura (informan, no bloquean)
const temporizadores = new Map();
let escuchando = false;
let guardado = Promise.resolve();

const marca = (id) => marcas[id] || (marcas[id] = { base: null, escrito: null });
const persistir = () => {
  const x = copia(marcas);
  guardado = guardado.then(() => Almacen.guardar(x)).catch(() => {});
  return guardado;
};
const avisarCambio = (id) => document.dispatchEvent(new CustomEvent("auditx:sincronia-cambio", { detail: { id } }));

export const ilegibles = (id) => (ultimos.get(id) || []).slice();
export const notas = (id) => (observaciones.get(id) || []).slice();
export const sinReferencia = (id) => !marcas[id] || marcas[id].base == null; // nunca han estado iguales
export const firmable = (id) => porId.has(id) && !porId.get(id).sinFirma;

async function leerHoja(def) {
  if (typeof Excel === "undefined" || !Excel.run) return { ok: false, motivo: "fuera-de-excel" };
  await def.cargar();
  let valores = null;
  await Excel.run(async (ctx) => {
    const h = ctx.workbook.worksheets.getItemOrNullObject(def.hoja);
    await ctx.sync();
    if (h.isNullObject) return;
    const r = h.getRange(def.rango || RANGO);
    r.load("values");
    await ctx.sync();
    valores = r.values;
  });
  if (!valores) return { ok: false, motivo: "no-existe" };
  const r = def.leer(valores);
  const antes = firma(ultimos.get(def.id) || []);
  ultimos.set(def.id, r.avisos);
  observaciones.set(def.id, r.notas || []);
  if (antes !== firma(r.avisos)) avisarCambio(def.id);
  return { ok: true, datos: r.datos, avisos: r.avisos };
}

async function aplicar(def, hoja, { por, silencioso } = {}) {
  if (silencioso) {
    // primera vez y sin diferencias: solo se toma como referencia
    if (def.adoptar) await def.adoptar(hoja);
    return;
  }
  // con datos ilegibles no se trae nada: una respuesta mal escrita no debe borrar la que ya está en el formulario
  if ((ultimos.get(def.id) || []).length) throw new Error("No se trajo nada: corrija primero en la hoja los datos señalados.");
  const base = marca(def.id).base;
  if (def.aplicarHoja) {
    await def.aplicarHoja(base ? JSON.parse(base) : null, hoja, { por });
    // se vuelve a escribir para dejar la planilla completa (renglones vaciados, fechas calculadas)
    marca(def.id).escrito = def.sinReescribir ? firma(def.actual()) : null;
    pedirEscritura(def.id);
    return;
  }
  const { parche, cambios } = cambiosDeHoja(base ? JSON.parse(base) : null, hoja, def.actual());
  if (!cambios.length) return;
  const persona = flujo.persona(por) || flujo.usuarioActual();
  firmarRespuestas(def.id, parche, cambios, persona);
  const r = await def.importar(parche, { por: por || (persona && persona.id), deHoja: true });
  if (r && r.ok === false) throw new Error(r.error || "No se pudo cargar lo de la hoja.");
}

const enCola = (id, tarea) => {
  const p = (colas.get(id) || Promise.resolve()).then(tarea, tarea);
  colas.set(
    id,
    p.catch(() => {})
  );
  return p;
};

export const MOTIVO_CAMBIOS = "La hoja tiene cambios que el formulario todavía no tiene. Tráigalos (o descártelos) antes de continuar.";
export const MOTIVO_ILEGIBLE = "La hoja tiene datos que el complemento no puede leer. Corríjalos en la hoja antes de continuar.";

/* Escritura protegida (la usan «Llevar a la hoja», la firma, la escritura automática y «Dejar lo del complemento»). */
function proteger(id, escribir, opciones = {}) {
  const def = porId.get(id);
  return enCola(id, async () => {
    sincronia.ocupar(id);
    try {
      await def.cargar();
      if (!opciones.forzar) {
        const rev = await sincronia.revisar(id, { interno: true });
        if (!rev.ok && rev.motivo === "fuera-de-excel") return escribir();
        if (sincronia.pendiente(id)) return { ok: false, motivo: "bloqueada", error: MOTIVO_CAMBIOS };
        if (rev.ok && (rev.avisos || []).length) return { ok: false, motivo: "bloqueada", error: MOTIVO_ILEGIBLE };
      }
      const escrito = firma(def.actual());
      const r = await escribir();
      if (r && r.ok) {
        const l = await leerHoja(def).catch(() => ({ ok: false }));
        if (l.ok) {
          ultimos.set(id, []);
          observaciones.set(id, []);
          Object.assign(marca(id), { base: firma(l.datos), escrito });
          sincronia.fijarAlDia(id);
          await persistir();
        }
        await sincronia.vigilarEnlace(id);
      }
      return r;
    } finally {
      sincronia.liberar(id);
    }
  });
}

/* «Dejar lo del complemento»: la hoja se reescribe con el formulario y se pierde lo escrito a mano en ella. */
export const descartar = (id) => porId.get(id).escribir({ forzar: true, activar: false, silencioso: true });

/* El formulario cambió: si la hoja existe y está al día, se reescribe un momento después. */
function pedirEscritura(id) {
  if (!porId.has(id)) return;
  clearTimeout(temporizadores.get(id));
  temporizadores.set(
    id,
    setTimeout(async () => {
      try {
        const def = porId.get(id);
        const m = marca(id);
        if (m.base == null) return; // no hay hoja enlazada todavía
        if (sincronia.pendiente(id) || firma(def.actual()) === m.escrito) return;
        await def.escribir({ activar: false, silencioso: true });
      } catch (e) {
        console.warn("AuditX: no se pudo actualizar la hoja de " + id, e);
      }
    }, ESPERA_ESCRITURA_MS)
  );
}

export async function iniciar() {
  const g = await Almacen.cargar();
  marcas = g && typeof g === "object" ? g : {};
  ultimos.clear();
  observaciones.clear();
  temporizadores.forEach((t) => clearTimeout(t));
  temporizadores.clear();
  sincronia.fijarGuardian(proteger);
  DEFINICIONES.forEach((def) =>
    sincronia.registrar({
      id: def.id,
      etiqueta: def.etiqueta || def.id,
      hoja: def.hoja,
      leer: () => leerHoja(def),
      firmar: firma,
      ultima: () => marca(def.id).base,
      fijarUltima: (f) => {
        marca(def.id).base = f;
        persistir();
      },
      // primera vez: si nada de lo escrito en la hoja difiere del formulario (y todo se lee bien), no hay que preguntar
      vacio: (d) => !(ultimos.get(def.id) || []).length && (def.sinDiferencias ? def.sinDiferencias(d) : !cambiosDeHoja(null, d, def.actual()).cambios.length),
      aplicar: (d, op) => aplicar(def, d, op),
    })
  );
  if (!escuchando) {
    escuchando = true;
    ["auditx:papel-lista-cambio", "auditx:estado-papel"].forEach((ev) => document.addEventListener(ev, (e) => pedirEscritura((e.detail || {}).id)));
    document.addEventListener("auditx:hallazgos-cambio", (e) => {
      const etapa = etapaDe((e.detail || {}).etapa);
      if (etapa) pedirEscritura(etapa.sinc);
    });
    const idsSumarias = SUMARIAS.map((s) => "SUM-" + s.id);
    document.addEventListener("auditx:sumarias-cambio", () => idsSumarias.forEach(pedirEscritura));
    [
      ["auditx:proyecto-cambio", "CRONOGRAMA"],
      ["auditx:tareas-cambio", "TAREAS"],
      ["auditx:biblioteca-cambio", "BIBLIOTECA"],
      ["auditx:marcas-cambio", "MARCAS"],
    ].forEach(([ev, id]) => document.addEventListener(ev, () => pedirEscritura(id)));
    document.addEventListener("auditx:riesgos-cambio", (e) => pedirEscritura((e.detail || {}).tipo === "transaccion" ? "MR-TS" : "MR-RN"));
    flujo.registrarBloqueo((id, accion) => {
      if (accion !== "firmar" || !firmable(id)) return null;
      if (sincronia.pendiente(id)) return MOTIVO_CAMBIOS;
      return (ultimos.get(id) || []).length ? MOTIVO_ILEGIBLE : null;
    });
  }
}

export default { iniciar, esPapel, ilegibles, notas, sinReferencia, firmable, descartar, cambiosDeHoja, DEFINICIONES, Almacen };
