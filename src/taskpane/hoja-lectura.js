/*
 * AuditX — Lectura de las hojas del archivo anterior (para «Actualizar información de los papeles de trabajo»).
 *
 * Son el camino de vuelta de lo que escriben las hojas de los papeles de Pre-planificación: reciben los valores de la hoja
 * (una matriz que empieza en A1) y devuelven lo que va en el formulario del complemento. Son funciones puras: no tocan Excel.
 * Lo que no se puede interpretar (una respuesta fuera de la lista, una fecha ilegible) no se inventa: queda vacío y se avisa.
 */

import { DISENO_HOJAS } from "./papel-lista-hojas.js";
import { filasDe, aNumero, CIFRAS } from "./papel-tablas.js";
import { FILAS as F1 } from "./aa01-hoja.js";
import { FILAS as F2 } from "./aa02-hoja.js";
import { FILAS as F3 } from "./aa03-hoja.js";
import { TEXTOS as T1 } from "./aa01-hoja-textos.js";

/* ---------------------------------------------------------------- utilidades */
const COLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const col = (c) => COLS.indexOf(c);

/* Texto de una celda ("" si está vacía o fuera de la matriz). */
export function celda(v, fila, c) {
  const r = v && v[fila - 1];
  const x = r ? r[col(c)] : "";
  return x == null ? "" : x;
}
const t = (v, fila, c) => String(celda(v, fila, c)).replace(/\r/g, "").trim();

export const sinAcentos = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/* Devuelve el valor de la lista que coincide sin importar mayúsculas ni tildes ("" si ninguno). */
export function coincide(valor, lista) {
  const k = sinAcentos(valor);
  if (!k) return "";
  return lista.find((x) => sinAcentos(x) === k) || "";
}

/* Respuestas SI/NO/N/A con las variantes que se ven en las hojas ("Sí", "NA", "N.A."). */
export function respuestaSN(valor, lista = ["SI", "NO", "N/A"]) {
  const k = sinAcentos(valor).replace(/\./g, "");
  if (k === "na" || k === "n/a") return lista.includes("N/A") ? "N/A" : "";
  return coincide(k === "si" ? "SI" : valor, lista);
}

/* Fecha de la celda a AAAA-MM-DD ("" si no se entiende). Acepta números de serie de Excel, dd/mm/aaaa y aaaa-mm-dd. */
export function aISO(valor) {
  if (valor == null || valor === "") return "";
  if (typeof valor === "number") {
    if (valor < 20000 || valor > 80000) return "";
    return new Date(Math.round((valor - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  const s = String(valor).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + "-" + m[2] + "-" + m[3];
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) {
    const d = +m[1], mes = +m[2];
    if (mes < 1 || mes > 12 || d < 1 || d > 31) return "";
    return m[3] + "-" + String(mes).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  return "";
}

/* «Nombre · dd/mm/aaaa» → { hechoPor, fecha }; si solo hay nombre, la fecha queda vacía. */
export function hechoYFecha(valor) {
  const s = String(valor == null ? "" : valor).trim();
  if (!s) return { hechoPor: "", fecha: "" };
  const partes = s.split(/\s*·\s*/);
  if (partes.length >= 2) return { hechoPor: partes[0].trim(), fecha: aISO(partes[partes.length - 1].trim()) };
  const m = s.match(/^(.*?)[\s,-]*(\d{1,2}\/\d{1,2}\/\d{4})$/);
  if (m) return { hechoPor: m[1].trim(), fecha: aISO(m[2]) };
  return { hechoPor: s, fecha: "" };
}

const NIVELES = ["MÍNIMO", "BAJO", "MEDIO", "ALTO", "CRÍTICO"];
const TIPOS = ["Negocio", "Fraude", "Procesos"];
const FRECUENCIAS = ["Anual", "Mensual", "Trimestral", "Diario", "Por evento"];
const sinTexto = (x) => !String(x == null ? "" : x).trim();

/* La tabla «Riesgos identificados»: A descripción, C:G tipo, nivel, control, frecuencia, referencia. */
export function leerRiesgos(v, { ini, n }, avisos = []) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = ini + i;
    const d = t(v, f, "A");
    const resto = ["C", "D", "E", "F", "G"].map((c) => t(v, f, c));
    // una fila con solo el nivel no es un riesgo (la plantilla original de BA-01 trae niveles sueltos en filas vacías)
    if (!d && resto.every((x, k) => k === 1 || !x)) continue;
    if (!d) {
      avisos.push("Riesgo de la fila " + f + ": no tiene descripción; no se trajo.");
      continue;
    }
    const tipo = coincide(resto[0], TIPOS);
    const nivel = coincide(resto[1], NIVELES);
    if (resto[0] && !tipo) avisos.push("Riesgo de la fila " + f + ": el tipo «" + resto[0] + "» no está en la lista; quedó vacío.");
    if (resto[1] && !nivel) avisos.push("Riesgo de la fila " + f + ": el nivel «" + resto[1] + "» no está en la lista; quedó vacío.");
    const frecuencia = coincide(resto[3], FRECUENCIAS);
    if (resto[3] && !frecuencia) avisos.push("Riesgo de la fila " + f + ": la frecuencia «" + resto[3] + "» no está en la lista; quedó vacía.");
    out.push({ descripcion: d, tipo, nivel, control: resto[2], frecuencia, refPT: resto[4] });
  }
  return out;
}

/* ---------------------------------------------------------------- papeles de la lista (AA-04 … AA-09) */

function leerFilas(def, v, filaDe, cols, avisos) {
  const escala = def.respuestas || ["SI", "NO", "N/A"];
  return def.requerimientos.map((r) => {
    const f = filaDe(r);
    const [cR, cN, cRef, cH, cC] = cols;
    const bruta = t(v, f, cR);
    const respuesta = bruta ? respuestaSN(bruta, escala) || coincide(bruta, escala) : "";
    if (bruta && !respuesta) avisos.push("Requerimiento " + (r.etq || r.n) + ": la respuesta «" + bruta + "» no es válida; quedó sin responder.");
    const nb = cN ? t(v, f, cN) : "";
    const riesgo = coincide(nb, NIVELES);
    if (nb && !riesgo) avisos.push("Requerimiento " + r.n + ": el nivel de riesgo «" + nb + "» no está en la lista; quedó «" + (def.riesgoPorDefecto || "MEDIO") + "».");
    const hf = hechoYFecha(t(v, f, cH));
    return { n: r.n, respuesta, riesgo: riesgo || def.riesgoPorDefecto || "MEDIO", refPT: t(v, f, cRef), comentario: t(v, f, cC), hechoPor: respuesta ? hf.hechoPor : "", fecha: respuesta ? hf.fecha : "" };
  });
}

const cumplimiento = (def, v, avisos) => {
  const dz = def.diseno;
  return {
    filas: leerFilas(def, v, (r) => r.fila, ["C", "D", "E", "F", "G"], avisos),
    riesgos: leerRiesgos(v, dz.riesgos, avisos),
    final: t(v, +dz.final.split(":")[0].replace(/\D/g, ""), "A"),
  };
};

const leerAA04 = (def, v, avisos) => ({
  filas: leerFilas(def, v, (r) => DISENO_HOJAS.AA04.req1 + def.requerimientos.indexOf(r), ["D", "E", "F", "G", "H"], avisos),
  riesgos: leerRiesgos(v, DISENO_HOJAS.AA04.riesgos, avisos),
  final: t(v, 55, "A"),
});

function leerAA06(def, v, avisos) {
  const L = DISENO_HOJAS.AA06;
  const crudo = t(v, +L.clasif.valor.split(":")[0].replace(/\D/g, ""), "A");
  const clasificacion = coincide(crudo, def.clasificacion.opciones);
  if (crudo && !clasificacion) avisos.push("La clasificación del cliente «" + crudo + "» no está en la lista; quedó vacía.");
  return {
    filas: leerFilas(def, v, (r) => r.fila, ["C", "D", "E", "F", "G"], avisos),
    clasificacion,
    decl: def.declaraciones.map((_, i) => t(v, L.decl + i, "A").startsWith("☑")),
    riesgos: leerRiesgos(v, L.riesgos, avisos),
    final: t(v, 64, "A"),
  };
}

function leerAA09(def, v, avisos) {
  const L = DISENO_HOJAS.AA09;
  const docs = [];
  let sinOtros = false;
  for (let i = 0; i < L.nDocs; i++) {
    const f = L.doc1 + i;
    const referencia = t(v, f, "A");
    const nombre = t(v, f, "B");
    if (!referencia && !nombre && !t(v, f, "E") && !t(v, f, "G")) continue;
    if (i === 0 && !referencia && /^no hay otros requerimientos/i.test(nombre)) {
      sinOtros = true;
      continue;
    }
    if (!referencia || !nombre) {
      avisos.push("Documento de la fila " + f + ": le falta la referencia o el nombre; no se trajo.");
      continue;
    }
    const bruta = celda(v, f, "G");
    const fecha = aISO(bruta);
    if (!sinTexto(bruta) && !fecha) avisos.push("Documento «" + nombre + "»: la fecha «" + bruta + "» no se entiende; quedó vacía.");
    docs.push({ referencia, nombre, anexo: t(v, f, "E"), fecha });
  }
  const riesgos = leerRiesgos(v, L.riesgos, avisos);
  return { docs, sinOtros: sinOtros && !docs.length && !riesgos.length, riesgos };
}

function leerAA08(def, v, avisos) {
  const P = def.plan;
  const ref = t(v, +DISENO_HOJAS.AA08.ref.replace(/\D/g, ""), "C");
  const anio = (c, f, nombre) => {
    const x = celda(v, f, c);
    if (sinTexto(x)) return "";
    const s = String(typeof x === "number" ? Math.trunc(x) : x).trim();
    if (!/^\d{4}$/.test(s)) {
      avisos.push(nombre + ": el año «" + s + "» no tiene 4 cifras; quedó vacío.");
      return "";
    }
    return s;
  };
  const plan = DISENO_HOJAS.filasPlan(def).map((bl, ci) =>
    bl.filas.map((f, ti) => {
      const nombre = P.cargos[ci] + " · tema " + (ti + 1);
      const mesTxt = t(v, f, "E");
      const mes = coincide(mesTxt, P.meses);
      const ejTxt = t(v, f, "H");
      const ejMes = coincide(ejTxt, P.meses);
      if (mesTxt && !mes) avisos.push(nombre + ": el mes «" + mesTxt + "» no es válido; quedó vacío.");
      if (ejTxt && !ejMes) avisos.push(nombre + ": el mes de ejecución «" + ejTxt + "» no es válido; quedó vacío.");
      const estTxt = t(v, f, "G");
      const estado = coincide(estTxt, P.estados) || P.estadoPorDefecto;
      if (estTxt && !coincide(estTxt, P.estados)) avisos.push(nombre + ": el estado «" + estTxt + "» no es válido; quedó «" + P.estadoPorDefecto + "».");
      const cert = respuestaSN(t(v, f, "L"), ["SI", "NO"]);
      const rbruto = t(v, f, "M");
      const riesgo = coincide(rbruto, P.niveles) || P.nivelPorDefecto;
      const ffBruta = celda(v, f, "K");
      const fechaFin = aISO(ffBruta);
      if (!sinTexto(ffBruta) && !fechaFin) avisos.push(nombre + ": la fecha de culminación «" + ffBruta + "» no se entiende; quedó vacía.");
      return {
        aplica: /^x$/i.test(t(v, f, "D")),
        mes,
        anio: anio("F", f, nombre),
        estado,
        ejMes,
        ejAnio: anio("I", f, nombre),
        institucion: t(v, f, "J"),
        fechaFin,
        certificado: cert,
        riesgo,
      };
    })
  );
  return { plan, refOrganigrama: ref };
}

/* Lee la hoja de un papel de la lista. Devuelve { datos, avisos }. */
/* Formularios con tablas (BA-02-1): cada casilla de la hoja es un campo del formulario. */
function leerFormulario(def, v, avisos) {
  const tablas = {};
  def.tablas.forEach((tabla) => {
    tablas[tabla.id] = tabla.filas.map((f, i) => {
      const fila = { n: i + 1 };
      const donde = () => "«" + tabla.titulo + "», fila " + f;
      tabla.campos.forEach((c) => {
        const [enFila] = filasDe(tabla, c, f);
        const bruto = t(v, enFila, c.col);
        if (CIFRAS.includes(c.tipo)) {
          // Excel entrega la cifra ya calculada (12 % llega como 0,12); si alguien la escribió como texto, se interpreta
          const x = celda(v, enFila, c.col);
          const n = typeof x === "number" && c.tipo === "porcentaje" ? +(x * 100).toFixed(10) : aNumero(typeof x === "number" ? x : bruto);
          if (n === null) avisos.push(donde() + ": «" + c.etiqueta + "» no es una cifra (dice «" + bruto + "»).");
          fila[c.k] = n === null ? "" : n;
        } else if (c.tipo === "opciones") {
          const r = coincide(bruto, c.opciones);
          if (bruto && !r && !(c.marcador && bruto === c.marcador[i])) avisos.push(donde() + ": «" + bruto + "» no está en la lista de «" + c.etiqueta + "».");
          fila[c.k] = r;
        } else if (c.tipo === "casilla") {
          fila[c.k] = bruto ? "X" : ""; // cualquier marca vale
        } else if (c.noCol) {
          // «SI» y «NO» son dos columnas: vale cualquier marca; si escribieron la palabra, manda la palabra
          const no = t(v, enFila, c.noCol);
          const dice = respuestaSN(bruto, ["SI", "NO"]) || respuestaSN(no, ["SI", "NO"]);
          if (bruto && no) avisos.push(donde() + ": «" + c.etiqueta + "» está marcado en SI y en NO; deje una sola marca.");
          fila[c.k] = bruto && no ? "" : dice || (bruto ? "SI" : no ? "NO" : "");
        } else if (c.tipo === "sino") {
          const r = bruto ? respuestaSN(bruto, ["SI", "NO"]) : "";
          if (bruto && !r) avisos.push(donde() + ": escriba SI o NO (dice «" + bruto + "»).");
          fila[c.k] = r;
        } else if (c.tipo === "riesgo") {
          const r = coincide(bruto, NIVELES);
          if (bruto && !r) avisos.push(donde() + ": el nivel de riesgo «" + bruto + "» no está en la lista.");
          fila[c.k] = r || def.riesgoPorDefecto || "MEDIO";
        } else if (c.prefijo) fila[c.k] = bruto.startsWith(c.prefijo[i]) ? bruto.slice(c.prefijo[i].length).trim() : bruto;
        else fila[c.k] = c.marcador && bruto === c.marcador[i] ? "" : bruto;
      });
      return fila;
    });
  });
  const dz = def.diseno;
  return { tablas, riesgos: dz.riesgos ? leerRiesgos(v, dz.riesgos, avisos) : [], final: dz.final ? t(v, +dz.final.split(":")[0].replace(/\D/g, ""), "A") : "" };
}

/* BA-12: cumplimiento en D, hecho por en E, referencia en F y comentarios en G; sin nivel de riesgo. */
const checklist = (def, v, avisos) => ({
  filas: leerFilas(def, v, (r) => r.fila, ["D", null, "F", "E", "G"], avisos),
  riesgos: [],
  final: t(v, +def.diseno.final.split(":")[0].replace(/\D/g, ""), "A"),
});

export function leerPapelLista(def, v) {
  const avisos = [];
  let datos;
  if (def.tablas) datos = leerFormulario(def, v, avisos);
  else if (def.diseno && def.diseno.plantilla === "checklist") datos = checklist(def, v, avisos);
  else if (def.id === "AA-04") datos = leerAA04(def, v, avisos);
  else if (def.id === "AA-06") datos = leerAA06(def, v, avisos);
  else if (def.maxDocs) datos = leerAA09(def, v, avisos); // AA-09 y «BA-13 Otros Requerimientos»
  else if (def.id === "AA-08") datos = leerAA08(def, v, avisos);
  else datos = cumplimiento(def, v, avisos); // AA-05-1, AA-05-2, AA-07
  return { datos, avisos };
}

/* ---------------------------------------------------------------- AA-01, AA-02, AA-03 (módulos propios) */

const NA = { "N/A": "NA", NA: "NA", SI: "SI", NO: "NO" };
const clave = (x) => NA[String(x || "").toUpperCase()] || "";

function leerLista(v, ini, n, c = "A") {
  const out = [];
  for (let i = 0; i < n; i++) out.push(t(v, ini + i, c));
  return out;
}
const sinVacios = (a) => a.filter((x) => x);

/* Cuestionario AA-01 (aceptación). `secciones` son las del módulo aa01. */
export function leerAA01(secciones, v) {
  const avisos = [];
  const r = {};
  secciones.forEach((s) =>
    s.reqs.forEach((rq) =>
      [rq].concat(rq.hijos || []).forEach((it) => {
        if (!it.resp) return;
        const f = it.fila;
        const bruta = t(v, f, "C");
        const resp = clave(bruta);
        if (bruta && !resp) avisos.push("Requerimiento " + (it.num || it.etq || it.id) + ": la respuesta «" + bruta + "» no es válida; quedó sin responder.");
        const nivBruto = t(v, f, "D");
        const niv = coincide(nivBruto, it.amenaza ? ["Extremo", "Alto", "Tolerable", "Aceptable"] : NIVELES);
        if (nivBruto && !niv) avisos.push("Requerimiento " + (it.num || it.etq || it.id) + ": el nivel «" + nivBruto + "» no está en la lista; quedó vacío.");
        r[it.id] = { r: resp, riesgo: it.amenaza ? "" : niv, amenaza: it.amenaza ? niv : "", ref: t(v, f, "E"), hecho: resp ? t(v, f, "F") : "", com: t(v, f, "G") };
      })
    )
  );
  const E = F1.eeff;
  const C = F1.conclusion;
  const decision = coincide(t(v, C.decision, "B"), ["Aceptar", "Declinar"]);
  const socio = t(v, 19, "C");
  const interes = clave(t(v, 19, "G")); // «SI», «NO» o «NA», como lo guarda el cuestionario
  const datos = {
    meta: { socio, interesPublico: interes },
    r,
    eeff: { riesgos: sinVacios(leerLista(v, E.ini, E.n)), estrategia: t(v, E.estr, "A"), enfoque: t(v, 188, "A") },
    registro: leerRiesgos(v, F1.registro, avisos),
    conclusion: {
      comentarios: t(v, 210, "A"),
      decl: T1.declaraciones.map((_, i) => t(v, C.decl + i, "A").startsWith("☑")),
      decision,
    },
  };
  return { datos, avisos };
}

/* Cuestionario AA-02 (continuidad). */
export function leerAA02(secciones, v) {
  const avisos = [];
  const r = {};
  secciones.forEach((s) =>
    s.reqs.forEach((rq) => {
      if (!rq.resp) return;
      const f = rq.fila;
      const bruta = t(v, f, "C");
      const resp = clave(bruta);
      if (bruta && !resp) avisos.push("Requerimiento " + (rq.num || rq.id) + ": la respuesta «" + bruta + "» no es válida; quedó sin responder.");
      const nivBruto = t(v, f, "D");
      const niv = coincide(nivBruto, NIVELES);
      if (nivBruto && !niv) avisos.push("Requerimiento " + (rq.num || rq.id) + ": el nivel «" + nivBruto + "» no está en la lista; quedó vacío.");
      r[rq.id] = { r: resp, riesgo: niv, ref: t(v, f, "E"), com: t(v, f, "F") };
    })
  );
  const E = F2.eeff;
  const previo = {};
  [0, 1, 2, 3].forEach((i) => {
    const x = t(v, F2.criterios + i, "E");
    const k = x ? clave(x) : "";
    previo["c" + (i + 1)] = k === "SI" || k === "NO" ? k : "";
  });
  const decision = coincide(t(v, F2.conclusion.opinion, "D"), ["Aceptar", "Declinar"]);
  const datos = {
    previo,
    r,
    eeff: { riesgos: sinVacios(leerLista(v, E.ini, E.n)), estrategia: t(v, E.estr, "A"), enfoque: t(v, E.enf, "A") },
    registro: leerRiesgos(v, F2.registro, avisos),
    conclusion: { comentarios: t(v, F2.conclusion.com, "A"), decision },
  };
  return { datos, avisos };
}

/* Verificación de compromisos del equipo (AA-03). */
export function leerAA03(v) {
  const avisos = [];
  const E = F3.equipo;
  const equipo = [];
  for (let i = 0; i < E.n; i++) {
    const f = E.ini + i;
    const x = ["B", "C", "D", "E", "F", "G", "H", "I", "J"].map((c) => t(v, f, c));
    if (x.every((y) => !y)) continue;
    const sn = (y, etq) => {
      if (!y) return "";
      const k = sinAcentos(y).replace(/^si /, "");
      if (k === "cumple") return "CUMPLE";
      if (k === "no cumple") return "NO CUMPLE";
      avisos.push("Miembro de la fila " + f + ": " + etq + " «" + y + "» no es válido; quedó vacío.");
      return "";
    };
    equipo.push({ cargo: x[0], nombre: x[1], ind: sn(x[2], "independencia"), indRef: x[3], conf: sn(x[4], "confidencialidad"), confRef: x[5], ci: sn(x[6], "control interno"), ciRef: x[7], obs: x[8] });
  }
  return { datos: { equipo, registro: leerRiesgos(v, F3.registro, avisos), final: { comentarios: t(v, 45, "A") } }, avisos };
}
