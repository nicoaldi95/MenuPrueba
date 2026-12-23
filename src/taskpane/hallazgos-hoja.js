/*
 * AuditX — Hallazgos: lectura de las tres planillas P-AZ y qué hay que traer (funciones puras, sin Excel)
 * Cada renglón (filas 11–85) es un hallazgo: el renglón manda el número (fila 11 = n.º 1). Columnas A–W.
 */

import { FILA_1, MAX_POR_ETAPA, NIVELES, INFORMADO, ESTADOS_INFORMADO, ESTADO_NO_INFORMADO, TIPOS, ESTADOS_PLAN, LARGO, fechaValida, revisarHallazgo, revisarPlan } from "./hallazgos.js";
import { aIsoFechaHora } from "./tiempo-hoja.js";

export const RANGO_HZ = "A1:W85";
export const CAMPOS = [
  "fecha", "usuario", "area", "descripcion", "causa", "efecto", "recomendacion", "nivel", "informado", "refPT", "estado", "tipo",
  "responsable", "cargo", "accion", "fechaImpl", "fechaRevision", "observaciones", "estadoPlan", "nuevaCalificacion", "redefinir", "fechaNuevoPlan", "fechaNuevaRevision",
];
const DEL_PLAN = CAMPOS.slice(12);
const FECHAS = ["fecha", "fechaImpl", "fechaRevision", "fechaNuevoPlan", "fechaNuevaRevision"];
const CORTOS = ["usuario", "area", "refPT", "responsable", "cargo"];
const LISTAS = { nivel: NIVELES, informado: INFORMADO, estado: [...ESTADOS_INFORMADO, ESTADO_NO_INFORMADO], tipo: TIPOS, estadoPlan: ESTADOS_PLAN, nuevaCalificacion: NIVELES, redefinir: ["SI", "NO"] };
const ROTULOS = {
  fecha: "Fecha", area: "Área/Sumaria", descripcion: "Descripción", causa: "Causa", efecto: "Efecto", recomendacion: "Recomendaciones", nivel: "Nivel del Riesgo",
  informado: "Informado a la administración", refPT: "Ref. PT", estado: "Estado", tipo: "Tipo de Hallazgo", fechaImpl: "Fecha Implementación", fechaRevision: "Fecha de revisión",
  estadoPlan: "Estado del plan", nuevaCalificacion: "Nueva calificación", redefinir: "Redefinición del plan", fechaNuevoPlan: "Fecha Nuevo Plan", fechaNuevaRevision: "Nueva Fecha de Seguimiento",
};
const OBLIGATORIOS = ["fecha", "area", "descripcion", "causa", "efecto", "recomendacion", "nivel", "informado", "refPT", "estado"];

const limpio = (v) => String(v == null ? "" : v).trim();
const llano = (s) => limpio(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").toLowerCase();

function valor(k, v) {
  if (limpio(v) === "") return "";
  if (FECHAS.includes(k)) {
    const f = aIsoFechaHora(v);
    return f ? f.slice(0, 10) : limpio(v);
  }
  if (LISTAS[k]) return LISTAS[k].find((x) => llano(x) === llano(v)) || limpio(v);
  return limpio(v).slice(0, CORTOS.includes(k) ? LARGO.corto : LARGO.texto);
}

/* valores: A1:W85. Devuelve { filas: [{ n, fecha, usuario, … }] } solo con los renglones que tienen algo. */
export function leerFilas(valores) {
  const filas = [];
  for (let n = 1; n <= MAX_POR_ETAPA; n++) {
    const f = (valores || [])[FILA_1 + n - 2] || [];
    const d = { n };
    CAMPOS.forEach((k, i) => (d[k] = valor(k, f[i])));
    if (CAMPOS.some((k) => d[k] !== "")) filas.push(d);
  }
  return { filas };
}

/* Un hallazgo del complemento con la misma forma que un renglón leído. */
export function datosDe(h) {
  const p = h.plan || {};
  const d = { n: h.numero };
  CAMPOS.forEach((k) => (d[k] = String((DEL_PLAN.includes(k) ? p[k] : h[k]) || "")));
  d.redefinir = p.accion ? (p.redefinir ? "SI" : "NO") : "";
  return d;
}

/* Qué cambió en la hoja y cómo aplicarlo. base: lo que decía la hoja cuando quedaron iguales (o null la primera vez).
 * lista: hallazgos de la etapa en el complemento; quitados: números que se quitaron y aún no se borran de la hoja. */
export function planear(etapa, base, hoja, lista, quitados = []) {
  const actual = new Map(lista.map((h) => [h.numero, h]));
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const res = { ops: [], problemas: [], notas: [] };
  hoja.filas.forEach((f) => {
    const b = antes.get(f.n);
    const h = base && !b ? undefined : actual.get(f.n); // con referencia, un renglón que no estaba es nuevo
    const ref = h ? datosDe(h) : null;
    const cambiados = CAMPOS.filter((k) => {
      if (k === "usuario") return false;
      if (b) return f[k] !== b[k];
      return ref ? f[k] !== "" && f[k] !== ref[k] : f[k] !== "";
    });
    const donde = "Fila " + (FILA_1 + f.n - 1);
    if (b && f.usuario !== b.usuario) res.notas.push(donde + ": el usuario no se cambia desde la hoja.");
    if (!cambiados.length) return;
    if (!h && (b || (!base && quitados.includes(f.n)))) {
      res.notas.push(donde + ": ese hallazgo se quitó en el complemento; no se vuelve a crear.");
      return;
    }
    const v = ref ? { ...ref } : Object.fromEntries(CAMPOS.map((k) => [k, ""]));
    cambiados.forEach((k) => (v[k] = f[k]));
    const toca = (k) => cambiados.includes(k);
    // las mismas ayudas que tiene el formulario
    if (toca("informado") && !toca("estado") && v.informado === "NO") v.estado = ESTADO_NO_INFORMADO;
    if (toca("fechaImpl") && !toca("fechaRevision")) v.fechaRevision = "";
    if (toca("fechaNuevoPlan") && !toca("fechaNuevaRevision")) v.fechaNuevaRevision = "";
    if (!toca("redefinir") && (toca("fechaNuevoPlan") || toca("fechaNuevaRevision")) && (v.fechaNuevoPlan || v.fechaNuevaRevision)) v.redefinir = "SI";
    if (!h && !v.tipo) v.tipo = TIPOS[0];

    const malos = [];
    Object.keys(LISTAS).forEach((k) => {
      if (v[k] && !LISTAS[k].includes(v[k])) malos.push(donde + ", " + ROTULOS[k] + ": «" + v[k] + "» no es válido (use " + LISTAS[k].join(", ") + ").");
    });
    FECHAS.forEach((k) => {
      if (v[k] && !fechaValida(v[k])) malos.push(donde + ", " + ROTULOS[k] + ": «" + v[k] + "» no se entiende como fecha.");
    });
    if (!malos.length) {
      const faltan = OBLIGATORIOS.filter((k) => !v[k]);
      if (faltan.length) malos.push(donde + ": falta llenar " + faltan.map((k) => ROTULOS[k]).join(", ") + ".");
    }
    if (malos.length) {
      res.problemas.push(...malos);
      return;
    }
    const rh = revisarHallazgo({ ...v, etapa }, h);
    if (rh.error) {
      res.problemas.push(donde + ": " + rh.error);
      return;
    }
    const cambiaPlan = !h || DEL_PLAN.some(toca);
    let plan = null;
    if (cambiaPlan && DEL_PLAN.some((k) => v[k] && !(k === "redefinir" && v[k] === "NO"))) {
      const rp = revisarPlan({ ...v, redefinir: v.redefinir === "SI" }, rh.v);
      if (rp.error) {
        res.problemas.push(donde + ": " + rp.error);
        return;
      }
      plan = rp.p;
    }
    res.ops.push({ n: f.n, id: h ? h.id : "", usuario: f.usuario, campos: rh.v, plan, cambiaPlan });
  });
  if (base) {
    const hay = new Set(hoja.filas.map((f) => f.n));
    antes.forEach((b, n) => {
      if (!hay.has(n) && actual.has(n)) res.notas.push("Fila " + (FILA_1 + n - 1) + " vacía: para quitar un hallazgo hágalo en el complemento; al traer los cambios, el renglón se vuelve a escribir.");
    });
  }
  return res;
}
