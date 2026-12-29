/*
 * AuditX — Papeles tipo «lista de verificación» (AA-04 Acuerdo de los términos del encargo, AA-09 Otros requerimientos)
 *
 * En el original eran hojas de Excel que se llenaban a mano. Aquí el formulario vive dentro del complemento: las respuestas se
 * guardan en el libro (igual que el flujo) y la hoja del papel se crea con la plantilla original y se llena desde el complemento
 * («Llevar a la hoja»; también se actualiza sola al firmar). Todo cambio después de revisado o firmado devuelve el papel a elaboración.
 *
 * Es un motor: cada papel es una definición de papeles-lista-defs.js (textos de la hoja original). Para sumar otro papel parecido
 * basta con agregar su definición. Eventos: «auditx:papel-lista-cambio» {id}  y  «auditx:estado-papel» {id, estado, avance}.
 */

import sincronia from "./sincronia.js";
import { crearAlmacen } from "./almacen.js";
import flujo, { ESTADO, hoyISO } from "./flujo.js";
import proyecto from "./proyecto.js";
import { DEFS } from "./papeles-lista-defs.js";
import { escribirHoja, abrirHoja, hayHoja } from "./papel-lista-hojas.js";
import { ANIOS, temasDelPlan, filaPlan, planInicial, resumenPlan } from "./plan-capacitacion.js";
import { SINO, tablasVacias, tocadas, revisarTablas, CIFRAS, aNumero } from "./papel-tablas.js";
import { componer, fuentesDe, porRotulo } from "./papel-compuesto.js";

/* global document, window */

export const NIVELES = ["MÍNIMO", "BAJO", "MEDIO", "ALTO", "CRÍTICO"]; // la escala del original («riesg»)
export const TIPOS_RIESGO = ["Negocio", "Fraude", "Procesos"];
export const FRECUENCIAS = ["Anual", "Mensual", "Trimestral", "Diario", "Por evento"];
export const RESPUESTAS = ["SI", "NO", "N/A"];
/* La escala de respuestas es la del papel original: SI/NO/N/A en la mayoría; «Cumplimiento Total / Parcial / Nulo / N/A» en AA-05-1. */
export const escalaDe = (def) => def.respuestas || RESPUESTAS;
export const MAX_RIESGOS = 12; // filas 40–51 (AA-04) y 22–33 (AA-09) de la hoja original
export const LARGOS = { texto: 300, comentario: 1000, final: 2000, riesgo: 500 };

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const fechaValida = (t) => {
  if (!FECHA_ISO.test(t)) return false;
  const [a, m, d] = t.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d));
  return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
};
const copia = (o) => JSON.parse(JSON.stringify(o));
const txt = (v, max = LARGOS.texto) => String(v == null ? "" : v).trim().slice(0, max);
const enLista = (v, lista) => (lista.includes(v) ? v : "");
const activo = (por) => {
  const p = flujo.persona(por);
  return !!p && p.activo !== false;
};
const quien = (pid) => {
  const p = flujo.persona(pid);
  return p ? { id: p.id, nombre: p.nombre } : { id: pid || "", nombre: "Usuario desconocido" };
};

/* Pendientes para poder firmar (puro: recibe la definición y los datos). */
export function evaluar(def, d) {
  const bloqueos = [];
  const avisos = [];
  if (def.requerimientos) {
    const porN = Object.fromEntries(def.requerimientos.map((r) => [r.n, r]));
    const et = (f) => (porN[f.n] && porN[f.n].etq) || f.n; // el nombre con que se ve el requerimiento en el panel
    const sin = d.filas.filter((f) => !f.respuesta);
    if (sin.length) bloqueos.push({ grupo: "Requerimientos", texto: "Falta responder " + (sin.length === 1 ? "el requerimiento " + et(sin[0]) : sin.length + " requerimientos (" + sin.slice(0, 6).map(et).join(", ") + (sin.length > 6 ? "…" : "") + ")") + ".", destino: { n: sin[0].n } });
    const justificar = def.justificar || ["NO", "N/A"];
    const noSin = d.filas.filter((f) => justificar.includes(f.respuesta) && !f.comentario.trim());
    if (noSin.length) avisos.push(noSin.length + " respuestas " + justificar.map((x) => "«" + x + "»").join(" o ") + " no tienen comentario que las justifique (requerimiento " + noSin.slice(0, 6).map(et).join(", ") + ").");
    const negativas = def.negativas || ["NO"];
    const nos = d.filas.filter((f) => negativas.includes(f.respuesta));
    if (nos.length) avisos.push("Hay " + nos.length + " requerimiento(s) con respuesta " + negativas.map((x) => "«" + x + "»").join(" o ") + ": " + (def.avisoNegativas || "el socio debe evaluarlos antes de aceptar o continuar el encargo."));
  }
  if (def.tablas) {
    const r = revisarTablas(def, d.tablas, d.final);
    bloqueos.push(...r.bloqueos);
    avisos.push(...r.avisos);
  }
  if (def.finalObligatorio && !d.final.trim()) bloqueos.push({ grupo: def.etiquetaFinal, texto: "Escriba la " + def.etiquetaFinal.toLowerCase() + ".", destino: { campo: "final" } });
  if (def.finalInicial && d.final.trim() === def.finalInicial) avisos.push("La " + def.etiquetaFinal.toLowerCase() + " sigue como venía en el formato: ajústela antes de firmar.");
  if (def.compuestos) {
    // qué cuadros del diagrama siguen vacíos y en qué papel se llenan
    const vacios = porRotulo(def, d.compuesto).filter((g) => !g.texto);
    fuentesDe(def).forEach((id) => {
      const de = vacios.filter((g) => g.fuente === id);
      if (de.length) avisos.push("Cuadros sin información que se completan en " + id + ": " + de.map((g) => g.rotulo.toLowerCase()).join("; ") + ".");
    });
  }
  if (def.maxDocs) {
    if (!d.docs.length && !d.riesgos.length && !d.sinOtros) bloqueos.push({ grupo: "Documentos", texto: "Registre al menos un documento o un riesgo, o marque que no hay otros requerimientos.", destino: {} });
    d.docs.forEach((x, i) => {
      if (!x.referencia.trim() || !x.nombre.trim()) bloqueos.push({ grupo: "Documentos", texto: "Al documento " + (i + 1) + " le falta la referencia o el nombre.", destino: { doc: i } });
    });
  }
  if (def.clasificacion && !d.clasificacion) bloqueos.push({ grupo: "Conclusión", texto: "Falta clasificar al cliente (alto, moderado o bajo riesgo).", destino: { campo: "clasificacion" } });
  (def.declaraciones || []).forEach((t, i) => {
    if (!(d.decl || [])[i]) bloqueos.push({ grupo: "Conclusión", texto: "Falta confirmar la declaración " + (i + 1) + " del socio.", destino: { campo: "decl" + i } });
  });
  if (def.plan) {
    const temas = temasDelPlan(def);
    const sinFecha = [];
    const sinProgramar = [];
    d.plan.forEach((filas, c) =>
      filas.forEach((f, t) => {
        const que = def.plan.cargos[c] + ": " + temas[t].nombre;
        if (f.estado === "Realizado" && (!f.ejMes || !f.ejAnio)) sinFecha.push(que);
        if (f.aplica && (!f.mes || !f.anio)) sinProgramar.push(que);
      })
    );
    if (sinFecha.length) avisos.push(sinFecha.length + " capacitaciones están «Realizado» pero sin mes y año de ejecución.");
    if (sinProgramar.length) avisos.push(sinProgramar.length + " capacitaciones marcadas como obligatorias para su cargo no tienen mes y año programados.");
  }
  if (d.riesgos.some((r) => !r.nivel)) avisos.push("Hay riesgos identificados sin nivel de riesgo.");
  return { bloqueos, avisos };
}

export function resumen(def, d) {
  if (def.plan) {
    const todas = d.plan.flat();
    const obligatorias = todas.filter((f) => f.aplica);
    const por = Object.fromEntries(def.plan.estados.map((e) => [e, todas.filter((f) => f.estado === e).length]));
    return { total: obligatorias.length, hechas: obligatorias.filter((f) => f.estado === "Realizado").length, por };
  }
  if (def.requerimientos) {
    const por = Object.fromEntries([...escalaDe(def), "pendiente"].map((x) => [x, 0]));
    d.filas.forEach((f) => (por[f.respuesta || "pendiente"]++));
    return { total: d.filas.length, hechas: d.filas.length - por.pendiente, por };
  }
  if (def.compuestos) {
    const g = porRotulo(def, d.compuesto);
    return { total: 1, hechas: d.final.trim() ? 1 : 0, por: { cuadros: g.length, llenos: g.filter((x) => x.texto).length, riesgos: 0 } };
  }
  if (def.tablas) {
    const r = revisarTablas(def, d.tablas, d.final);
    return { total: r.total, hechas: r.hechas, por: { renglones: r.renglones, riesgos: d.riesgos.length } };
  }
  const n = d.docs.length + d.riesgos.length;
  return { total: 1, hechas: n || d.sinOtros ? 1 : 0, por: { documentos: d.docs.length, riesgos: d.riesgos.length } };
}

function crearPapel(def) {
  const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/lista-" + def.id.toLowerCase() + "/v1", claveLocal: "auditx.lista." + def.id.toLowerCase() + ".v1", raiz: "lista" });
  const vacio = () => ({
    version: 1,
    filas: (def.requerimientos || []).map((r) => ({ n: r.n, respuesta: "", riesgo: def.riesgoPorDefecto || "MEDIO", refPT: "", comentario: "", hechoPor: "", fecha: "" })),
    docs: [],
    ...(def.tablas ? { tablas: tablasVacias(def) } : {}),
    ...(def.compuestos ? { compuesto: {} } : {}),
    ...(def.origen ? { origen: null } : {}), // BB-2: las cifras de la BB-1 con las que se calculó
    sinOtros: false,
    riesgos: [],
    plan: def.plan ? planInicial(def) : null,
    refOrganigrama: "",
    planTocado: false,
    final: def.finalInicial || "", // BA-06: la hoja original ya trae escrita la conclusión
    clasificacion: "",
    decl: (def.declaraciones || []).map(() => false),
    firma: null, // { por, fecha, hash, invalida? }
    historial: [],
    actualizado: "",
  });
  let datos = vacio();
  let cargado = false;
  let cola = Promise.resolve();

  const avisar = () => {
    document.dispatchEvent(new CustomEvent("auditx:papel-lista-cambio", { detail: { id: def.id } }));
    const r = resumen(def, datos);
    document.dispatchEvent(new CustomEvent("auditx:estado-papel", { detail: { id: def.id, estado: estadoPapel(), avance: r.total ? r.hechas / r.total : 0 } }));
  };
  const persistir = () => {
    datos.actualizado = new Date().toISOString();
    const x = copia(datos);
    cola = cola.then(() => Almacen.guardar(x));
    return cola;
  };

  /* ---- firma: el sello cubre todo el contenido; si algo cambia después, deja de coincidir ---- */
  const contenido = () => JSON.stringify({ filas: datos.filas, docs: datos.docs, sinOtros: datos.sinOtros, riesgos: datos.riesgos, final: datos.final, clasificacion: datos.clasificacion, decl: datos.decl, ...(def.plan ? { plan: datos.plan, refOrganigrama: datos.refOrganigrama } : {}), ...(def.tablas ? { tablas: datos.tablas } : {}), ...(def.compuestos ? { compuesto: datos.compuesto } : {}), ...(def.origen ? { origen: datos.origen } : {}) }); // el plan solo entra al sello de los papeles que lo llevan (no cambia las firmas ya hechas)
  async function hash(t) {
    const c = typeof window !== "undefined" && window.crypto && window.crypto.subtle;
    if (c && typeof TextEncoder !== "undefined") {
      const b = await c.digest("SHA-256", new TextEncoder().encode(t));
      return "sha256:" + Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
    let h = 5381;
    for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
    return "djb2:" + (h >>> 0).toString(16);
  }
  async function verificar() {
    if (datos.firma) datos.firma.invalida = (await hash(contenido())) !== datos.firma.hash;
  }
  function estadoPapel() {
    if (datos.firma) return datos.firma.invalida ? "invalida" : "firmado";
    if (def.plan) return datos.planTocado ? "completo" : "sin-iniciar"; // el original no exige nada para firmar: basta con haberlo trabajado
    const ev = evaluar(def, datos);
    if (!ev.bloqueos.length) return "completo";
    const r = resumen(def, datos);
    return r.hechas || (def.tablas && tocadas(def, datos.tablas)) || datos.final.trim() !== (def.finalInicial || "") || datos.riesgos.length || datos.clasificacion || datos.decl.some(Boolean) ? "borrador" : "sin-iniciar";
  }
  const nota = (accion, por) => {
    datos.historial.push({ accion, por: quien(por), fecha: new Date().toISOString() });
    if (datos.historial.length > 50) datos.historial.shift();
  };

  /* Todo cambio: se guarda, se avisa al flujo (el papel vuelve a elaboración si estaba revisado o firmado) y se revisa la firma. */
  async function cambio(por, resumenTexto) {
    await verificar();
    await persistir();
    await flujo.registrarCambio(def.id, { por, resumen: resumenTexto });
    avisar();
  }
  const noActivo = (por) => (activo(por) ? null : { ok: false, error: "Su usuario no está activo." });

  /* ---------------------------------------------------------------- requerimientos (AA-04) */
  async function responder(n, campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    const f = datos.filas.find((x) => x.n === n);
    if (!f) return { ok: false, error: "Ese requerimiento no existe." };
    const c = campos || {};
    if ("respuesta" in c) {
      if (c.respuesta !== "" && !escalaDe(def).includes(c.respuesta)) return { ok: false, error: "La respuesta debe ser " + escalaDe(def).join(", ").replace(/, ([^,]*)$/, " o $1") + "." };
      f.respuesta = c.respuesta;
    }
    if ("riesgo" in c) {
      if (!NIVELES.includes(c.riesgo)) return { ok: false, error: "Elija un nivel de riesgo de la lista." };
      f.riesgo = c.riesgo;
    }
    if ("refPT" in c) f.refPT = txt(c.refPT, 120);
    if ("comentario" in c) f.comentario = txt(c.comentario, LARGOS.comentario);
    // «Hecho por y fecha»: quien respondió o cambió por última vez
    if (f.respuesta) {
      f.hechoPor = quien(por).nombre;
      f.fecha = hoyISO();
    } else {
      f.hechoPor = "";
      f.fecha = "";
    }
    await cambio(por, "Se respondió el requerimiento " + (((def.requerimientos || []).find((r) => r.n === n) || {}).etq || n) + ".");
    return { ok: true, fila: copia(f) };
  }

  /* ---------------------------------------------------------------- tablas (BA-02-1) */
  const campoTabla = (c, valor) => {
    if (c.tipo === "riesgo") return NIVELES.includes(valor) ? valor : null;
    if (c.tipo === "sino") return valor === "" || SINO.includes(valor) ? valor : null;
    if (c.tipo === "opciones") return valor === "" || c.opciones.includes(valor) ? valor : null;
    if (c.tipo === "casilla") return valor === true || valor === "X" ? "X" : valor === false || valor === "" ? "" : null;
    if (CIFRAS.includes(c.tipo)) return aNumero(valor);
    return txt(valor, c.largo || (c.tipo === "area" ? LARGOS.comentario : LARGOS.texto));
  };
  async function guardarCelda(tabla, n, campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    const t = (def.tablas || []).find((x) => x.id === tabla);
    const f = t && datos.tablas[tabla].find((x) => x.n === n);
    if (!f) return { ok: false, error: "Ese renglón no existe." };
    const nuevo = { ...f };
    for (const [k, valor] of Object.entries(campos || {})) {
      const c = t.campos.find((x) => x.k === k);
      const v = c ? campoTabla(c, valor) : null;
      if (v === null) return { ok: false, error: c && c.tipo === "riesgo" ? "Elija un nivel de riesgo de la lista." : c && CIFRAS.includes(c.tipo) ? "Escriba solo la cifra (por ejemplo 1.500.000,50)." : "Ese dato no se puede guardar." };
      nuevo[k] = v;
    }
    Object.assign(f, nuevo);
    await cambio(por, "Se editó «" + t.titulo + "».");
    return { ok: true, fila: copia(f) };
  }

  /* ---------------------------------------------------------------- documentos (AA-09) */
  async function guardarDoc(indice, campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    if (!def.maxDocs) return { ok: false, error: "Este papel no lleva documentos." };
    const c = campos || {};
    const v = { referencia: txt(c.referencia, 60), nombre: txt(c.nombre, 200), anexo: txt(c.anexo, 500), fecha: txt(c.fecha, 10) };
    if (!v.referencia) return { ok: false, error: "Escriba la referencia del documento." };
    if (!v.nombre) return { ok: false, error: "Escriba el nombre del documento." };
    if (v.fecha && !fechaValida(v.fecha)) return { ok: false, error: "La fecha del documento no es válida." };
    if (indice == null || indice < 0) {
      if (datos.docs.length >= def.maxDocs) return { ok: false, error: "Ya hay " + def.maxDocs + " documentos, que es el máximo de la hoja original." };
      datos.docs.push(v);
    } else {
      if (!datos.docs[indice]) return { ok: false, error: "Ese documento no existe." };
      datos.docs[indice] = v;
    }
    datos.sinOtros = false;
    await cambio(por, "Se registró un documento.");
    return { ok: true };
  }
  async function quitarDoc(indice, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    if (!datos.docs[indice]) return { ok: false, error: "Ese documento no existe." };
    datos.docs.splice(indice, 1);
    await cambio(por, "Se quitó un documento.");
    return { ok: true };
  }
  async function marcarSinOtros(valor, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    if (valor && (datos.docs.length || datos.riesgos.length)) return { ok: false, error: "Hay documentos o riesgos registrados; quítelos primero." };
    datos.sinOtros = !!valor;
    await cambio(por, "Se indicó que no hay otros requerimientos.");
    return { ok: true };
  }

  /* ---------------------------------------------------------------- riesgos identificados */
  function validarRiesgo(c) {
    const v = { descripcion: txt(c.descripcion, LARGOS.riesgo), tipo: enLista(c.tipo, TIPOS_RIESGO), nivel: enLista(c.nivel, NIVELES), control: txt(c.control, LARGOS.riesgo), frecuencia: enLista(c.frecuencia, FRECUENCIAS), refPT: txt(c.refPT, 120) };
    if (!v.descripcion) return { error: "Escriba la descripción del riesgo." };
    if (!v.tipo) return { error: "Elija el tipo de riesgo." };
    if (!v.nivel) return { error: "Elija el nivel de riesgo." };
    return { v };
  }
  async function guardarRiesgo(indice, campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    const { v, error } = validarRiesgo(campos || {});
    if (error) return { ok: false, error };
    if (indice == null || indice < 0) {
      if (datos.riesgos.length >= MAX_RIESGOS) return { ok: false, error: "Ya hay " + MAX_RIESGOS + " riesgos, que es el máximo de la hoja original." };
      datos.riesgos.push(v);
    } else {
      if (!datos.riesgos[indice]) return { ok: false, error: "Ese riesgo no existe." };
      datos.riesgos[indice] = v;
    }
    datos.sinOtros = false;
    await cambio(por, "Se registró un riesgo identificado.");
    return { ok: true };
  }
  async function quitarRiesgo(indice, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    if (!datos.riesgos[indice]) return { ok: false, error: "Ese riesgo no existe." };
    datos.riesgos.splice(indice, 1);
    await cambio(por, "Se quitó un riesgo identificado.");
    return { ok: true };
  }
  /* Conclusión del socio (AA-06): clasificación del cliente y declaraciones confirmadas. */
  async function guardarConclusion(campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    const c = campos || {};
    if ("clasificacion" in c) {
      if (!def.clasificacion) return { ok: false, error: "Este papel no clasifica al cliente." };
      if (c.clasificacion !== "" && !def.clasificacion.opciones.includes(c.clasificacion)) return { ok: false, error: "Elija una clasificación de la lista." };
      datos.clasificacion = c.clasificacion;
    }
    if ("decl" in c) {
      const n = (def.declaraciones || []).length;
      if (!Array.isArray(c.decl) || c.decl.length !== n) return { ok: false, error: "Las declaraciones deben ser " + n + "." };
      datos.decl = c.decl.map(Boolean);
    }
    await cambio(por, "Se editó la conclusión del socio.");
    return { ok: true };
  }
  async function guardarFinal(texto, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    datos.final = txt(texto, LARGOS.final);
    await cambio(por, "Se editaron las observaciones finales.");
    return { ok: true };
  }

  /* ---------------------------------------------------------------- plan de capacitación (AA-08) */
  const ANIO = /^\d{4}$/;
  async function guardarPlan(cargo, tema, campos, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    if (!def.plan) return { ok: false, error: "Este papel no lleva plan de capacitación." };
    const f = datos.plan[cargo] && datos.plan[cargo][tema];
    if (!f) return { ok: false, error: "Esa capacitación no existe." };
    const c = campos || {};
    const meses = def.plan.meses;
    const nuevo = { ...f };
    if ("aplica" in c) nuevo.aplica = !!c.aplica;
    for (const k of ["mes", "ejMes"]) if (k in c) {
      if (c[k] !== "" && !meses.includes(c[k])) return { ok: false, error: "Elija un mes de la lista." };
      nuevo[k] = c[k];
    }
    for (const k of ["anio", "ejAnio"]) if (k in c) {
      const v = String(c[k] == null ? "" : c[k]).trim();
      if (v !== "" && (!ANIO.test(v) || +v < ANIOS.min || +v > ANIOS.max)) return { ok: false, error: "El año debe tener 4 cifras (por ejemplo 2026)." };
      nuevo[k] = v;
    }
    if ("estado" in c) {
      if (!def.plan.estados.includes(c.estado)) return { ok: false, error: "El estado debe ser " + def.plan.estados.join(", ").replace(/, ([^,]*)$/, " o $1") + "." };
      nuevo.estado = c.estado;
    }
    if ("institucion" in c) nuevo.institucion = txt(c.institucion, 200);
    if ("fechaFin" in c) {
      if (c.fechaFin !== "" && !fechaValida(c.fechaFin)) return { ok: false, error: "La fecha de culminación no es válida." };
      nuevo.fechaFin = c.fechaFin;
    }
    if ("certificado" in c) {
      if (!["", "SI", "NO"].includes(c.certificado)) return { ok: false, error: "El certificado debe ser SI o NO." };
      nuevo.certificado = c.certificado;
    }
    if ("riesgo" in c) {
      if (!def.plan.niveles.includes(c.riesgo)) return { ok: false, error: "Elija un nivel de riesgo de la lista." };
      nuevo.riesgo = c.riesgo;
    }
    datos.plan[cargo][tema] = nuevo;
    datos.planTocado = true;
    await cambio(por, "Se editó el plan de capacitación.");
    return { ok: true, fila: copia(nuevo) };
  }
  async function guardarOrganigrama(ref, { por } = {}) {
    const e = noActivo(por);
    if (e) return e;
    datos.refOrganigrama = txt(ref, 120);
    datos.planTocado = true;
    await cambio(por, "Se editó la referencia del organigrama.");
    return { ok: true };
  }

  /* ---------------------------------------------------------------- traer de la hoja del archivo anterior */
  /*
   * «Actualizar información de los papeles»: lo leído de la hoja vieja (ver hoja-lectura.js) reemplaza lo que hay en el formulario.
   * Todo se vuelve a validar aquí; lo que no cumple queda vacío y se cuenta en `descartados`. Es un cambio como cualquier otro:
   * el papel vuelve a elaboración y se libera su firma.
   */
  async function importar(p, { por, deHoja } = {}) {
    const e = noActivo(por);
    if (e) return e;
    const x = p || {};
    let descartados = 0;
    const escala = escalaDe(def);
    if (Array.isArray(x.filas)) {
      x.filas.forEach((g) => {
        const f = g && datos.filas.find((y) => y.n === g.n);
        if (!f) return;
        f.respuesta = escala.includes(g.respuesta) ? g.respuesta : "";
        f.riesgo = NIVELES.includes(g.riesgo) ? g.riesgo : def.riesgoPorDefecto || "MEDIO";
        f.refPT = txt(g.refPT, 120);
        f.comentario = txt(g.comentario, LARGOS.comentario);
        f.hechoPor = f.respuesta ? txt(g.hechoPor, 120) : "";
        f.fecha = f.respuesta && fechaValida(g.fecha) ? g.fecha : "";
      });
    }
    if (Array.isArray(x.riesgos)) {
      const buenos = [];
      x.riesgos.forEach((r) => {
        const { v } = validarRiesgo(r || {});
        if (v) buenos.push(v);
        else descartados++;
      });
      if (buenos.length > MAX_RIESGOS) descartados += buenos.length - MAX_RIESGOS;
      datos.riesgos = buenos.slice(0, MAX_RIESGOS);
    }
    if (def.tablas && x.tablas) {
      def.tablas.forEach((t) =>
        datos.tablas[t.id].forEach((f) => {
          const g = (x.tablas[t.id] || []).find((y) => y && y.n === f.n);
          if (!g) return;
          t.campos.forEach((c) => {
            if (!(c.k in g)) return;
            const v = campoTabla(c, g[c.k]);
            if (v === null) descartados++;
            else f[c.k] = v;
          });
        })
      );
    }
    if (def.maxDocs && Array.isArray(x.docs)) {
      const buenos = [];
      x.docs.forEach((c) => {
        const v = { referencia: txt(c && c.referencia, 60), nombre: txt(c && c.nombre, 200), anexo: txt(c && c.anexo, 500), fecha: fechaValida(c && c.fecha) ? c.fecha : "" };
        if (v.referencia && v.nombre) buenos.push(v);
        else descartados++;
      });
      if (buenos.length > def.maxDocs) descartados += buenos.length - def.maxDocs;
      datos.docs = buenos.slice(0, def.maxDocs);
    }
    if (def.maxDocs && "sinOtros" in x) datos.sinOtros = !!x.sinOtros && !datos.docs.length && !datos.riesgos.length;
    if ("final" in x) datos.final = txt(x.final, LARGOS.final);
    if (def.clasificacion && "clasificacion" in x) datos.clasificacion = def.clasificacion.opciones.includes(x.clasificacion) ? x.clasificacion : "";
    if (Array.isArray(x.decl) && x.decl.length === datos.decl.length) datos.decl = x.decl.map(Boolean);
    if (def.plan && Array.isArray(x.plan)) {
      const P = def.plan;
      datos.plan.forEach((filas, c) =>
        filas.forEach((f, t) => {
          const g = (x.plan[c] && x.plan[c][t]) || {};
          const anio = (k) => (ANIO.test(String(g[k] == null ? "" : g[k]).trim()) && +g[k] >= ANIOS.min && +g[k] <= ANIOS.max ? String(g[k]).trim() : "");
          Object.assign(f, {
            aplica: !!g.aplica,
            mes: P.meses.includes(g.mes) ? g.mes : "",
            anio: anio("anio"),
            estado: P.estados.includes(g.estado) ? g.estado : P.estadoPorDefecto,
            ejMes: P.meses.includes(g.ejMes) ? g.ejMes : "",
            ejAnio: anio("ejAnio"),
            institucion: txt(g.institucion, 200),
            fechaFin: fechaValida(g.fechaFin) ? g.fechaFin : "",
            certificado: ["SI", "NO"].includes(g.certificado) ? g.certificado : "",
            riesgo: P.niveles.includes(g.riesgo) ? g.riesgo : P.nivelPorDefecto,
          });
        })
      );
      datos.refOrganigrama = txt(x.refOrganigrama, 120);
      datos.planTocado = true;
    }
    await cambio(por, deHoja ? "Se trajeron los cambios escritos en la hoja." : "Se trajo la información de la hoja del archivo anterior.");
    // si el papel ya estaba en elaboración el flujo no avisa nada: la pantalla abierta se repinta con este aviso
    document.dispatchEvent(new CustomEvent("auditx:papel-lista-traido", { detail: { id: def.id } }));
    return { ok: true, descartados };
  }

  /* ---------------------------------------------------------------- hoja de Excel */
  /* ---------------------------------------------------------------- cuadros que vienen de otros papeles (BA-02-5) */
  let componiendo = Promise.resolve();
  async function armar() {
    const fuentes = {};
    for (const id of fuentesDe(def)) {
      const p = await cargarPapel(id);
      fuentes[id] = { def: p.def, tablas: p.obtener().tablas };
    }
    const nuevo = componer(def, fuentes);
    if (def.compuestos.every((x) => (datos.compuesto[x.a] || "") === nuevo[x.a])) return;
    const habia = Object.keys(datos.compuesto).length > 0;
    datos.compuesto = nuevo;
    await persistir();
    // si el diagrama ya se había enviado a revisión o firmado y cambió lo de origen, vuelve a elaboración
    const u = flujo.usuarioActual();
    const enviado = [ESTADO.REVISION, ESTADO.REVISADO, ESTADO.FIRMADO].includes(flujo.ficha(def.id).estado);
    if (habia && u && (enviado || datos.firma)) await cambio(u.id, "Cambió la información de los papeles de origen.");
    else {
      await verificar();
      avisar();
    }
  }
  const recomponer = () => (componiendo = componiendo.then(armar).catch((e) => console.warn("AuditX: no se pudieron armar los cuadros de " + def.id, e)));

  // pasa por el motor de sincronización para no pisar lo que se haya escrito a mano en la hoja
  const escribirPapel = (opciones) => sincronia.escribirProtegido(def.id, () => escribirHoja(def, copia(datos), { encabezado: proyecto.encabezado(), responsables: responsables(), ...opciones }), opciones);

  /* ---- BB-2: los indicadores salen de las cifras de la BB-1 ---- */
  async function mirarOrigen() {
    const p = await cargarPapel(def.origen);
    def.leerOrigen = () => p.obtener();
    const nuevo = def.instantanea(p.obtener());
    if (JSON.stringify(nuevo) === JSON.stringify(datos.origen)) return;
    const habia = !!datos.origen;
    datos.origen = nuevo;
    await persistir();
    const u = flujo.usuarioActual();
    const enviado = [ESTADO.REVISION, ESTADO.REVISADO, ESTADO.FIRMADO].includes(flujo.ficha(def.id).estado);
    if (habia && u && (enviado || datos.firma)) await cambio(u.id, "Cambiaron las cifras de " + def.origen + ".");
    else {
      await verificar();
      avisar();
    }
  }
  const actualizarOrigen = () => (componiendo = componiendo.then(mirarOrigen).catch((e) => console.warn("AuditX: no se pudieron leer las cifras de " + def.origen, e)));
  // las fórmulas apuntan a la hoja de origen: si no existe todavía, se crea primero
  async function escribirConOrigen(opciones) {
    await actualizarOrigen();
    try {
      const p = await cargarPapel(def.origen);
      if (!(await hayHoja(p.def.hoja))) {
        const r = await p.llevarAHoja({ activar: false, silencioso: true });
        if (r && r.ok === false) return r;
      }
    } catch (e) {
      return { ok: false, motivo: "error", error: String(e && e.message ? e.message : e) };
    }
    return escribirPapel(opciones);
  }
  const llevarAHoja = def.compuestos ? async (opciones) => (await recomponer(), escribirPapel(opciones)) : def.origen ? escribirConOrigen : escribirPapel;
  function responsables() {
    const f = flujo.ficha(def.id);
    const nom = (id) => {
      const p = id && flujo.persona(id);
      return p ? p.nombre : "";
    };
    return { prepara: nom(f.asignados.prepara), revisa: nom(f.asignados.revisa), supervisa: nom(f.asignados.supervisa), aprueba: nom(f.asignados.aprueba) };
  }

  /* ---------------------------------------------------------------- flujo */
  async function alFlujo(e) {
    const d = e.detail || {};
    if (d.id !== def.id || !cargado) return;
    if (d.accion === "firmar") {
      datos.firma = { por: d.por && d.por.nombre, fecha: new Date().toISOString(), hash: await hash(contenido()) };
      nota("firma", d.por && d.por.id);
      await persistir();
      llevarAHoja({ silencioso: true }); // la hoja firmada queda con lo último
      avisar();
    } else if (d.accion === "reabrir" || d.accion === "contenido-modificado") {
      if (datos.firma) {
        nota("reapertura", d.por && d.por.id);
        datos.firma = null;
        await persistir();
        avisar();
      }
    }
  }

  async function cargar() {
    if (cargado) return;
    const g = await Almacen.cargar();
    datos = vacio();
    if (g && typeof g === "object") {
      if (Array.isArray(g.filas)) datos.filas.forEach((f) => Object.assign(f, g.filas.find((x) => x && x.n === f.n) || {}));
      ["docs", "riesgos", "historial"].forEach((k) => Array.isArray(g[k]) && (datos[k] = g[k]));
      datos.sinOtros = !!g.sinOtros;
      if (def.tablas && g.tablas) def.tablas.forEach((t) => datos.tablas[t.id].forEach((f) => Object.assign(f, (g.tablas[t.id] || []).find((x) => x && x.n === f.n) || {})));
      if (def.plan) {
        const campos = Object.keys(filaPlan(def, 0, 0));
        datos.plan.forEach((filas, c) => filas.forEach((f, t) => Object.assign(f, Object.fromEntries(campos.filter((k) => g.plan && g.plan[c] && g.plan[c][t] && k in g.plan[c][t]).map((k) => [k, g.plan[c][t][k]])))));
        datos.refOrganigrama = typeof g.refOrganigrama === "string" ? g.refOrganigrama : "";
        datos.planTocado = !!g.planTocado;
      }
      datos.final = typeof g.final === "string" ? g.final : "";
      if (def.clasificacion && def.clasificacion.opciones.includes(g.clasificacion)) datos.clasificacion = g.clasificacion;
      if (Array.isArray(g.decl) && g.decl.length === datos.decl.length) datos.decl = g.decl.map(Boolean);
      datos.firma = g.firma || null;
      datos.actualizado = g.actualizado || "";
      if (def.compuestos && g.compuesto && typeof g.compuesto === "object") datos.compuesto = { ...g.compuesto };
      if (def.origen && g.origen) datos.origen = g.origen;
    }
    await verificar();
    cargado = true;
    document.addEventListener("auditx:flujo-cambio", alFlujo);
    flujo.registrarBloqueo((id, accion) => {
      if (id !== def.id || accion !== "firmar") return null;
      const n = evaluar(def, datos).bloqueos.length;
      return n ? "El papel tiene " + n + (n === 1 ? " pendiente." : " pendientes.") + " Ábralo y complételos antes de firmar." : null;
    });
    avisar();
    if (def.compuestos) {
      const origen = fuentesDe(def);
      document.addEventListener("auditx:papel-lista-cambio", (e) => origen.includes((e.detail || {}).id) && recomponer());
      await recomponer();
    }
    if (def.origen) {
      document.addEventListener("auditx:papel-lista-cambio", (e) => (e.detail || {}).id === def.origen && actualizarOrigen());
      await actualizarOrigen();
    }
  }

  return {
    def,
    cargar,
    recomponer: def.compuestos ? recomponer : undefined,
    obtener: () => copia(datos),
    evaluar: () => evaluar(def, datos),
    resumen: () => resumen(def, datos),
    estado: estadoPapel,
    responder,
    guardarDoc,
    quitarDoc,
    marcarSinOtros,
    guardarRiesgo,
    quitarRiesgo,
    guardarFinal,
    guardarConclusion,
    guardarPlan,
    guardarOrganigrama,
    guardarCelda,
    importar,
    resumenPlan: (filtro) => resumenPlan(def, datos, filtro),
    llevarAHoja,
    abrirHoja: () => abrirHoja(def),
    _reiniciar() {
      datos = vacio();
    },
  };
}

export const PAPELES = Object.fromEntries(Object.values(DEFS).map((d) => [d.id, crearPapel(d)]));

/*
 * Papeles cuyo contenido (textos y filas de la hoja) se descarga solo cuando se usan. Aquí va únicamente lo necesario para ubicarlos.
 * Se cargan al abrirlos, al arrancar si ya tienen movimiento en el flujo, o cuando su hoja está en el libro.
 */
export const DIFERIDOS = {
  "BA-01": { hoja: "BA-01 Actividades Preliminares", contenido: () => import(/* webpackChunkName: "papel-ba-01" */ "./papel-ba01-def.js") },
  "BA-02-1": { hoja: "BA-02-1 Alcance de Auditoría", contenido: () => import(/* webpackChunkName: "papel-ba-02-1" */ "./papel-ba021-def.js") },
  "BA-02-2": { hoja: "BA-02-2 Análisis Modelo Negocio", contenido: () => import(/* webpackChunkName: "papel-ba-02-2" */ "./papel-ba022-def.js") },
  "BA-02-3": { hoja: "BA-02-3 Industria y Ambiente", contenido: () => import(/* webpackChunkName: "papel-ba-02-3" */ "./papel-ba023-def.js") },
  "BA-02-4": { hoja: "BA-02-4 Políticas Contables", contenido: () => import(/* webpackChunkName: "papel-ba-02-4" */ "./papel-ba024-def.js") },
  "BA-02-5": { hoja: "BA-02-5 Modelo de Negocio", contenido: () => import(/* webpackChunkName: "papel-ba-02-5" */ "./papel-ba025-def.js") },
  "BA-02-6": { hoja: "BA-02-6 Checklist Entorno Trib", contenido: () => import(/* webpackChunkName: "papel-ba-02-6" */ "./papel-ba026-def.js") },
  "BA-03-1": { hoja: "BA-03-1 Discusión Inicial", contenido: () => import(/* webpackChunkName: "papel-ba-03-1" */ "./papel-ba031-def.js") },
  "BA-03-2": { hoja: "BA-03-2 Discusión Final", contenido: () => import(/* webpackChunkName: "papel-ba-03-2" */ "./papel-ba032-def.js") },
  "BD-01": { hoja: "BD-01 Auditores Internos", contenido: () => import(/* webpackChunkName: "papel-bd-01" */ "./papel-bd01-def.js") },
  "BD-02": { hoja: "BD-02 Checklist Aud Interna", contenido: () => import(/* webpackChunkName: "papel-bd-02" */ "./papel-bd02-def.js") },
  "BD-03": { hoja: "BD-03 Evaluacion Aud Internos", contenido: () => import(/* webpackChunkName: "papel-bd-03" */ "./papel-bd03-def.js") },
  "BG-01": { hoja: "BG-01 Uso Auditor Experto", contenido: () => import(/* webpackChunkName: "papel-bg-01" */ "./papel-bg01-def.js") },
  "BG-02": { hoja: "BG-02 Evaluacion Auditores Exp.", contenido: () => import(/* webpackChunkName: "papel-bg-02" */ "./papel-bg02-def.js") },
  "BS-01": { hoja: "BS-01 Evaluación T.I.", contenido: () => import(/* webpackChunkName: "papel-bs-01" */ "./papel-bs01-def.js") },
  "BS-02": { hoja: "BS-02 Comprension Ambiente Inf", contenido: () => import(/* webpackChunkName: "papel-bs-02" */ "./papel-bs02-def.js") },
  "B-FRI": { hoja: "B-FRI Checklist Riesgos Inheren", contenido: () => import(/* webpackChunkName: "papel-b-fri" */ "./papel-bfri-def.js") },
  "BE-01": { hoja: "BE-03 Eval. organizaciones Serv", contenido: () => import(/* webpackChunkName: "papel-be-01" */ "./papel-be01-def.js") },
  "BE-02": { hoja: "BE-02 Riesgos Incorr. Material", contenido: () => import(/* webpackChunkName: "papel-be-02" */ "./papel-be02-def.js") },
  "BE-03": { hoja: "BE-07 Auditorías de grupos", contenido: () => import(/* webpackChunkName: "papel-be-03" */ "./papel-be03-def.js") },
  "BA-05": { hoja: "BA-05 Resumen de Actas", contenido: () => import(/* webpackChunkName: "papel-ba-05" */ "./papel-ba05-def.js") },
  "BA-06": { hoja: "BA-06 Resumen de contratos", contenido: () => import(/* webpackChunkName: "papel-ba-06" */ "./papel-ba06-def.js") },
  "BA-07": { hoja: "BA-07 Resumen Correspondencia", contenido: () => import(/* webpackChunkName: "papel-ba-07" */ "./papel-ba07-def.js") },
  "BA-09": { hoja: "BA-09 Resumen de Estatutos", contenido: () => import(/* webpackChunkName: "papel-ba-09" */ "./papel-ba09-def.js") },
  "BA-10": { hoja: "BA-10 Uso Trabajo de Terceros", contenido: () => import(/* webpackChunkName: "papel-ba-10" */ "./papel-ba10-def.js") },
  "BA-12": { hoja: "BA-13 Checklist Control Interno", contenido: () => import(/* webpackChunkName: "papel-ba-12" */ "./papel-ba12-def.js") },
  "BA-13": { hoja: "BA-16 Asuntos Años Anteriores", contenido: () => import(/* webpackChunkName: "papel-ba-13" */ "./papel-ba13-def.js") },
  "BA-13-OR": { hoja: "BA-17 Otros Requerimientos", etiqueta: "BA-13 Otros Requerimientos", contenido: () => import(/* webpackChunkName: "papel-ba-13-or" */ "./papel-ba13or-def.js") },
  "BA-08-1": { hoja: "BA-08-1 Cuestionario RRHH", contenido: () => import(/* webpackChunkName: "papel-ba-08-1" */ "./papel-ba081-def.js") },
  "BA-08-2": { hoja: "BA-08-2 Cuestionario Compras", contenido: () => import(/* webpackChunkName: "papel-ba-08-2" */ "./papel-ba082-def.js") },
  "BA-08-3": { hoja: "BA-08-3 Cuestionario Inv-Log ", contenido: () => import(/* webpackChunkName: "papel-ba-08-3" */ "./papel-ba083-def.js") },
  "BA-08-4": { hoja: "BA-08-4 Cuestionario Producc.", contenido: () => import(/* webpackChunkName: "papel-ba-08-4" */ "./papel-ba084-def.js") },
  "BA-08-5": { hoja: "BA-08-5 Cuestionario Tesorería", contenido: () => import(/* webpackChunkName: "papel-ba-08-5" */ "./papel-ba085-def.js") },
  "BA-08-6": { hoja: "BA-08-6 Cuestionario Contable", contenido: () => import(/* webpackChunkName: "papel-ba-08-6" */ "./papel-ba086-def.js") },
  "BA-08-7": { hoja: "BA-08-7 Cuestionario Comercial", contenido: () => import(/* webpackChunkName: "papel-ba-08-7" */ "./papel-ba087-def.js") },
  "BA-08-8": { hoja: "BA-08-8 Cuestionario Cartera", contenido: () => import(/* webpackChunkName: "papel-ba-08-8" */ "./papel-ba088-def.js") },
  "BA-08-9": { hoja: "BA-08-9 Cuestionario Tecnolog", contenido: () => import(/* webpackChunkName: "papel-ba-08-9" */ "./papel-ba089-def.js") },
  "BA-08-10": { hoja: "BA-08-10 Cuestionario Legal", contenido: () => import(/* webpackChunkName: "papel-ba-08-10" */ "./papel-ba0810-def.js") },
  "BA-08-11": { hoja: "BA-08-11 Cuest. G. Proyectos", contenido: () => import(/* webpackChunkName: "papel-ba-08-11" */ "./papel-ba0811-def.js") },
  "BA-08-12": { hoja: "BA-08-12 Cuest. Publicidad", contenido: () => import(/* webpackChunkName: "papel-ba-08-12" */ "./papel-ba0812-def.js") },
  "BA-08-13": { hoja: "BA-08-13 Cuestionario S. Linea", contenido: () => import(/* webpackChunkName: "papel-ba-08-13" */ "./papel-ba0813-def.js") },
  "BA-08-14": { hoja: "BA-08-14 Cuestionario J. Direc", contenido: () => import(/* webpackChunkName: "papel-ba-08-14" */ "./papel-ba0814-def.js") },
  "BA-08-15": { hoja: "BA-08-15 Cuestionario G.General", contenido: () => import(/* webpackChunkName: "papel-ba-08-15" */ "./papel-ba0815-def.js") },
  "BA-08-16": { hoja: "BA-08-16 Cuestionario Comite", contenido: () => import(/* webpackChunkName: "papel-ba-08-16" */ "./papel-ba0816-def.js") },
  "BA-11-2": { hoja: "BA-11-2 Checklst Fraude", contenido: () => import(/* webpackChunkName: "papel-ba-11-2" */ "./papel-ba112-def.js") },
  "BA-11-3": { hoja: "BA-11-3 Resp. Riesgos de Fraude", contenido: () => import(/* webpackChunkName: "papel-ba-11-3" */ "./papel-ba113-def.js") },
  "BA-15": { hoja: "BA-15 Modelo de Estrategia", contenido: () => import(/* webpackChunkName: "papel-ba-15" */ "./papel-ba15-def.js") },
  "BB": { hoja: "BB Revisión Analitica Inicial", contenido: () => import(/* webpackChunkName: "papel-bb" */ "./papel-bb-def.js") },
  "BB-1": { hoja: "BB-1 Revisión Analítica Inicial", contenido: () => import(/* webpackChunkName: "papel-bb-1" */ "./papel-bb1-def.js") },
  "BB-2": { hoja: "BB-2 Ind. Fros. Analítica ini.", contenido: () => import(/* webpackChunkName: "papel-bb-2" */ "./papel-bb2-def.js") },
};
const enCarga = {};
export function cargarPapel(id) {
  if (enCarga[id]) return enCarga[id];
  if (PAPELES[id]) return PAPELES[id].cargar().then(() => PAPELES[id]);
  if (!DIFERIDOS[id]) return Promise.reject(new Error("Papel desconocido: " + id));
  enCarga[id] = DIFERIDOS[id]
    .contenido()
    .then(async ({ default: def }) => {
      PAPELES[id] = crearPapel(def);
      await PAPELES[id].cargar();
      delete enCarga[id];
      return PAPELES[id];
    })
    .catch((e) => {
      delete enCarga[id];
      delete PAPELES[id];
      throw e;
    });
  return enCarga[id];
}
const sinContenido = (id) => (e) => console.warn("AuditX: no se pudo cargar el contenido de " + id, e);
const conMovimiento = (id) => {
  try {
    const f = flujo.ficha(id);
    return f.estado !== ESTADO.PENDIENTE || f.historial.length > 0;
  } catch (e) {
    return false;
  }
};
let escuchandoFlujo = false;
export function cargarListas() {
  if (!escuchandoFlujo) {
    escuchandoFlujo = true;
    // alguien lo movió desde el estatus o desde «Firmar»: se carga para que sus pendientes bloqueen la firma
    document.addEventListener("auditx:flujo-cambio", (e) => {
      const id = e.detail && e.detail.id;
      if (DIFERIDOS[id] && !PAPELES[id]) cargarPapel(id).catch(sinContenido(id));
    });
  }
  return Promise.all([
    ...Object.values(PAPELES).map((p) => p.cargar()),
    ...Object.keys(DIFERIDOS).filter(conMovimiento).map((id) => cargarPapel(id).catch(sinContenido(id))),
  ]);
}
export default PAPELES;
