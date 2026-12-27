/*
 * AuditX — Biblioteca de Riesgos (M1-03)
 *
 * En el VBA era la hoja oculta «Biblioteca de Riesgos» (612 riesgos por industria) y un formulario (UserForm25) para
 * agregar riesgos nuevos eligiendo industria → categoría → ciclo del negocio (con la opción «Otro»). «Asignar nuevo riesgo»
 * (M4-05) toma de aquí el riesgo, la categoría y el ciclo.
 * Aquí los 612 riesgos de la plantilla vienen en biblioteca-datos.js (no se modifican) y los que agrega el equipo se guardan
 * dentro del libro. La hoja «Biblioteca de Riesgos» se puede crear con el listado desde el complemento.
 * Evento: «auditx:biblioteca-cambio»
 */

import flujo from "./flujo.js";
import sincronia from "./sincronia.js";
import { crearAlmacen } from "./almacen.js";

/* global document, Excel */

export const HOJA_BIBLIOTECA = "Biblioteca de Riesgos";
export const OTRO = "Otro";
export const LARGOS = { riesgo: 200, categoria: 80, ciclo: 80, descripcion: 1000, negocio: 1000, implicaciones: 1500 };
export const MAX_PROPIOS = 500; // la hoja original tenía espacio hasta la fila 700 (612 de la plantilla + 88)
export const INDUSTRIAS = []; // se llena al cargar la plantilla (cargarPlantilla)

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/biblioteca/v1", claveLocal: "auditx.biblioteca.v1", raiz: "biblioteca" });

const BASE = []; // los 612 riesgos de la plantilla

let datos = { propios: [], industria: "", enHoja: [] };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = () => document.dispatchEvent(new CustomEvent("auditx:biblioteca-cambio"));

/* La plantilla pesa mucho, así que no se carga al abrir el complemento sino la primera vez que se usa.
 * Hay que esperarla antes de consultar, agregar, editar o escribir la biblioteca. */
let cargando = null;
export const plantillaLista = () => BASE.length > 0;
export function cargarPlantilla() {
  if (!cargando) {
    cargando = import(/* webpackChunkName: "biblioteca-riesgos" */ "./biblioteca-datos.js")
      .then(({ default: filas }) => {
        BASE.push(...filas.map((d, i) => ({ id: "B" + (i + 1), riesgo: d[0], categoria: d[1], descripcion: d[2], ciclo: d[3], negocio: d[4], implicaciones: d[5], industria: d[6], propio: false })));
        INDUSTRIAS.push(...new Set(filas.map((d) => d[6])));
        revisarIndustria();
      })
      .catch((e) => {
        cargando = null; // se puede volver a intentar
        throw e;
      });
  }
  return cargando;
}
/* Una industria guardada que ya no está en la plantilla se deja «sin definir». Solo se sabe con la plantilla cargada. */
const revisarIndustria = () => {
  if (plantillaLista() && datos.industria && !INDUSTRIAS.includes(datos.industria)) datos.industria = "";
};

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = { propios: g && Array.isArray(g.propios) ? g.propios : [], industria: g && typeof g.industria === "string" ? g.industria : "", enHoja: g && Array.isArray(g.enHoja) ? g.enHoja : [] };
  revisarIndustria();
}

const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const quien = (pid) => {
  const x = flujo.persona(pid);
  return x ? { id: x.id, nombre: x.nombre, cargo: x.cargo } : { id: pid, nombre: "Desconocido", cargo: "" };
};
const norm = (s) => String(s || "").trim().toLowerCase();

/* Todos los riesgos: los de la plantilla y los agregados por el equipo. */
export function todos() {
  return [...BASE, ...datos.propios.map((p) => ({ ...copia(p), propio: true }))];
}
export const total = () => BASE.length + datos.propios.length;
export const totalPropios = () => datos.propios.length;
export function obtener(id) {
  return todos().find((x) => x.id === id) || null;
}

/* Industria del encargo (en el original salía de «Configurar Empresa»): deja fija la industria al agregar riesgos. */
export const industriaDelEncargo = () => datos.industria;
export async function fijarIndustria(ind, { por } = {}) {
  await cargarPlantilla();
  if (ind && !INDUSTRIAS.includes(ind)) return { ok: false, error: "Esa industria no está en la biblioteca." };
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo." };
  if (!flujo.puedeAdministrar(por) && !flujo.puedeAsignar(por)) return { ok: false, error: "Solo supervisión o quien aprueba puede cambiar la industria del encargo." };
  datos.industria = ind || "";
  await persistir();
  avisar();
  return { ok: true };
}

/* Listas en cascada, como los combos del formulario original. */
export function categorias(industria) {
  return [...new Set(todos().filter((x) => !industria || x.industria === industria).map((x) => x.categoria))].sort((a, b) => a.localeCompare(b, "es"));
}
export function ciclos(industria, categoria) {
  return [...new Set(todos().filter((x) => (!industria || x.industria === industria) && (!categoria || x.categoria === categoria)).map((x) => x.ciclo))].sort((a, b) => a.localeCompare(b, "es"));
}
export function buscar({ industria = "", categoria = "", ciclo = "", texto = "" } = {}) {
  const t = norm(texto);
  return todos().filter(
    (x) =>
      (!industria || x.industria === industria) &&
      (!categoria || x.categoria === categoria) &&
      (!ciclo || x.ciclo === ciclo) &&
      (!t || [x.riesgo, x.descripcion, x.negocio, x.implicaciones, x.categoria, x.ciclo].join(" ").toLowerCase().includes(t))
  );
}

function validar(c) {
  const v = {
    industria: String(c.industria || "").trim(),
    categoria: String(c.categoria || "").trim(),
    ciclo: String(c.ciclo || "").trim(),
    riesgo: String(c.riesgo || "").trim(),
    descripcion: String(c.descripcion || "").trim(),
    negocio: String(c.negocio || "").trim(),
    implicaciones: String(c.implicaciones || "").trim(),
  };
  if (!v.industria) return { error: "Elija la industria." };
  if (!INDUSTRIAS.includes(v.industria)) return { error: "Esa industria no está en la biblioteca." };
  if (!v.categoria) return { error: "Elija la categoría o escriba la nueva." };
  if (!v.ciclo) return { error: "Elija el ciclo del negocio o escriba el nuevo." };
  if (!v.riesgo) return { error: "Escriba el nombre del riesgo." };
  if (!v.descripcion) return { error: "Escriba una breve descripción del riesgo." };
  for (const k of Object.keys(LARGOS)) if (v[k].length > LARGOS[k]) return { error: "«" + k + "» admite hasta " + LARGOS[k] + " caracteres." };
  return { v };
}

/* categoria / ciclo: si vienen como «Otro», se usan categoriaNueva / cicloNuevo (el original avisaba pero igual guardaba vacío). */
export async function agregar(campos, { por } = {}) {
  await cargarPlantilla();
  if (!activo(por)) return { ok: false, error: "Su usuario no está activo; no puede agregar riesgos." };
  const c = { ...campos };
  if (c.categoria === OTRO) c.categoria = String(c.categoriaNueva || "").trim() || "";
  if (c.ciclo === OTRO) c.ciclo = String(c.cicloNuevo || "").trim() || "";
  if (datos.industria && c.industria && c.industria !== datos.industria) return { ok: false, error: "La industria del encargo es «" + datos.industria + "»: los riesgos nuevos se agregan a esa industria." };
  const r = validar({ ...c, industria: c.industria || datos.industria });
  if (r.error) return { ok: false, error: r.error };
  if (datos.propios.length >= MAX_PROPIOS) return { ok: false, error: "Ya se agregaron " + MAX_PROPIOS + " riesgos propios; es el máximo." };
  const igual = todos().find((x) => x.industria === r.v.industria && norm(x.riesgo) === norm(r.v.riesgo) && norm(x.categoria) === norm(r.v.categoria) && norm(x.ciclo) === norm(r.v.ciclo));
  if (igual) return { ok: false, error: "Ese riesgo ya está en la biblioteca (industria, categoría y ciclo iguales)." };
  const n = datos.propios.reduce((m, p) => Math.max(m, Number(String(p.id).slice(1))), 0) + 1;
  const nuevo = { id: "P" + n, ...r.v, registro: { por: quien(por), fecha: new Date().toISOString() } };
  datos.propios.push(nuevo);
  await persistir();
  avisar();
  return { ok: true, riesgo: { ...copia(nuevo), propio: true }, categoriaNueva: !BASE.concat(datos.propios.slice(0, -1)).some((x) => x.industria === r.v.industria && x.categoria === r.v.categoria), cicloNuevo: !BASE.concat(datos.propios.slice(0, -1)).some((x) => x.industria === r.v.industria && x.categoria === r.v.categoria && x.ciclo === r.v.ciclo) };
}

/* Quitar un riesgo propio: quien lo agregó o quien aprueba. Los 612 de la plantilla no se tocan. */
export const puedeQuitar = (r, pid) => !!r && r.propio && activo(pid) && (r.registro.por.id === pid || flujo.puedeAdministrar(pid));
export async function quitar(id, { por } = {}) {
  const i = datos.propios.findIndex((x) => x.id === id);
  if (i < 0) return { ok: false, error: "Solo se pueden quitar los riesgos agregados por el equipo." };
  if (!puedeQuitar({ ...datos.propios[i], propio: true }, por)) return { ok: false, error: "Solo quien agregó el riesgo o quien aprueba puede quitarlo." };
  datos.propios.splice(i, 1);
  await persistir();
  avisar();
  return { ok: true };
}

export const revisar = (campos) => validar(campos);
/* Cambia un riesgo propio (lo usa la hoja). Los de la plantilla no se tocan. */
export async function editar(id, campos, { por } = {}) {
  await cargarPlantilla();
  const x = datos.propios.find((p) => p.id === id);
  if (!x) return { ok: false, error: "Solo se cambian los riesgos agregados por el equipo." };
  if (!puedeQuitar({ ...x, propio: true }, por)) return { ok: false, error: "Solo quien agregó el riesgo o quien aprueba puede cambiarlo." };
  const r = validar(campos);
  if (r.error) return { ok: false, error: r.error };
  Object.assign(x, r.v);
  await persistir();
  avisar();
  return { ok: true };
}
/* La lista que tiene la hoja: la última que se llevó, más los riesgos propios agregados después. */
export function listaDeHoja() {
  const hay = todos();
  const llevados = datos.enHoja.map((id) => hay.find((x) => x.id === id)).filter(Boolean);
  return llevados.concat(hay.filter((x) => x.propio && !datos.enHoja.includes(x.id)));
}

/* Recuerda qué riesgos muestra la hoja (p. ej. una lista filtrada que ya existía), para reescribirla igual. */
export async function fijarEnHoja(filas) {
  await cargarPlantilla();
  const clave = (x) => JSON.stringify([x.riesgo, x.categoria, x.descripcion, x.ciclo, x.negocio, x.implicaciones, x.industria].map((v) => String(v || "").trim()));
  const porClave = new Map(todos().map((x) => [clave(x), x.id]));
  datos.enHoja = filas.map((f) => porClave.get(clave(f))).filter(Boolean);
  await persistir();
}

/* ------------------------------------------------------------------ hoja de Excel «Biblioteca de Riesgos» */

const sinExcel = () => typeof Excel === "undefined" || !Excel.run;
export const ENCABEZADOS = ["Riesgo ", "Categoría (operacional, estratégico, Tecnológico, etc.)", "Breve descripción del riesgo", "Ciclo del negocio", "Riesgo de negocio y/o fraude significativo ", "Implicaciones en los estados financieros / Cuentas", "Industria"];
export const filasDeHoja = (lista) => lista.map((x) => [x.riesgo, x.categoria, x.descripcion, x.ciclo, x.negocio, x.implicaciones, x.industria]);

/* Escribe la lista (la que se esté viendo) en la hoja «Biblioteca de Riesgos» con el mismo orden de columnas del original. */
export async function llevarAHoja(lista, opciones = {}) {
  if (sinExcel()) return { ok: false, motivo: "fuera-de-excel" };
  try {
    await cargarPlantilla();
  } catch (e) {
    console.error("AuditX: no se pudo cargar la biblioteca de riesgos", e);
    return { ok: false, motivo: "error", error: "No se pudo cargar la biblioteca de riesgos. Revise la conexión e inténtelo de nuevo." };
  }
  return sincronia.escribirProtegido("BIBLIOTECA", () => escribirHoja(lista || listaDeHoja(), opciones), opciones);
}

async function escribirHoja(lista, { activar = true } = {}) {
  const filas = filasDeHoja(lista);
  try {
    let creada = false;
    await Excel.run(async (ctx) => {
      let h = ctx.workbook.worksheets.getItemOrNullObject(HOJA_BIBLIOTECA);
      await ctx.sync();
      if (h.isNullObject) {
        h = ctx.workbook.worksheets.add(HOJA_BIBLIOTECA);
        creada = true;
      } else {
        h.getRange("A2:G" + (Math.max(filas.length, 700) + 1)).clear("Contents");
      }
      if (activar || creada) h.visibility = "Visible";
      const t = h.getRange("A1:G1");
      t.values = [ENCABEZADOS];
      t.format.fill.color = "#0F1A2C";
      t.format.font.color = "#FFFFFF";
      t.format.font.bold = true;
      if (filas.length) {
        const r = h.getRangeByIndexes(1, 0, filas.length, 7);
        r.numberFormat = filas.map((f) => f.map(() => "@")); // texto: sin que Excel interprete nada
        r.values = filas;
        r.format.wrapText = true;
        r.format.verticalAlignment = "Top";
      }
      h.getRange("A:A").format.columnWidth = 200;
      h.getRange("B:B").format.columnWidth = 110;
      h.getRange("C:C").format.columnWidth = 320;
      h.getRange("D:D").format.columnWidth = 150;
      h.getRange("E:F").format.columnWidth = 320;
      h.getRange("G:G").format.columnWidth = 120;
      h.freezePanes.freezeRows(1);
      if (activar) h.activate();
      await ctx.sync();
    });
    datos.enHoja = lista.map((x) => x.id);
    await persistir();
    return { ok: true, creada, filas: filas.length };
  } catch (e) {
    console.error("AuditX: no se pudo escribir la biblioteca en la hoja", e);
    return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
  }
}

export function _reiniciar() {
  datos = { propios: [], industria: "" };
}

export default { cargarPlantilla, plantillaLista, fijarEnHoja, revisar, editar, listaDeHoja, INDUSTRIAS, OTRO, iniciar, todos, total, totalPropios, obtener, industriaDelEncargo, fijarIndustria, categorias, ciclos, buscar, agregar, quitar, puedeQuitar, llevarAHoja, filasDeHoja };
