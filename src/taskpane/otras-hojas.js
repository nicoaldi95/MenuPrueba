/*
 * AuditX — Lectura de las hojas de Cronograma, Tareas, Biblioteca de Riesgos y Marcas, y qué hay que traer
 * Funciones puras (sin Excel): reciben los valores de la hoja y los datos del complemento.
 * Cada «planear…» devuelve { ops, problemas, notas }: ops = lo que se aplica; problemas = bloquean; notas = solo informan.
 */

import { aIsoFechaHora } from "./tiempo-hoja.js";

export const RANGO_CRONOGRAMA = "A1:G208";
export const HOJA_CRONOGRAMA = "Cronograma de Auditoría";
export const FILA_CLAVE_1 = 4;
export const FILA_EVENTO_1 = 9;
export const MAX_EVENTOS = 200;
export const RANGO_TAREAS = "A1:N1001";
export const RANGO_BIBLIOTECA = "A1:G1200";
export const RANGO_MARCAS = "A1:AA200";

const limpio = (v) => String(v == null ? "" : v).trim();
const llano = (s) => limpio(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").toLowerCase();
const fecha = (v) => {
  if (limpio(v) === "") return "";
  const f = aIsoFechaHora(v);
  return f ? f.slice(0, 10) : limpio(v);
};
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const deLista = (lista, v) => lista.find((x) => llano(x) === llano(v)) || limpio(v);
const resultado = () => ({ ops: [], problemas: [], notas: [] });
/* Campos que cambiaron en un renglón: contra la referencia; o, la primera vez, lo escrito que difiere del complemento. */
const cambios = (campos, f, b, ref) => campos.filter((k) => (b ? f[k] !== b[k] : ref ? f[k] !== "" && f[k] !== ref[k] : f[k] !== ""));

/* ====================================================================== Cronograma */

const CAMPOS_EVENTO = ["titulo", "tipo", "fecha", "fechaFin", "responsable", "notas"];
const ROTULO_EVENTO = { titulo: "Título", tipo: "Tipo", fecha: "Fecha", fechaFin: "Fecha final", responsable: "Responsable", notas: "Notas" };

/* nombreDe(id) traduce el responsable guardado a nombre, que es lo que se ve en la hoja. */
export const eventoEnHoja = (e, nombreDe) => ({ n: e.id, titulo: limpio(e.titulo), tipo: limpio(e.tipo), fecha: limpio(e.fecha), fechaFin: limpio(e.fechaFin), responsable: e.responsable ? nombreDe(e.responsable) : "", notas: limpio(e.notas) });
export const claveEnHoja = (x) => ({ n: "clave:" + x.id, fecha: x.aplica ? limpio(x.fecha) : "", aplica: x.aplica ? "SI" : "NO" });

export function leerCronograma(valores) {
  const v = valores || [];
  const filas = [];
  ["planificacion", "precierre", "cierre"].forEach((id, i) => {
    const f = v[FILA_CLAVE_1 + i - 1] || [];
    filas.push({ n: "clave:" + id, fecha: fecha(f[1]), aplica: deLista(["SI", "NO"], f[2]) });
  });
  for (let fila = FILA_EVENTO_1; fila < FILA_EVENTO_1 + MAX_EVENTOS; fila++) {
    const f = v[fila - 1] || [];
    if (!f.slice(0, 6).some((x) => limpio(x) !== "")) continue;
    const id = limpio(f[6]);
    filas.push({ n: id && !filas.some((x) => x.n === id) ? id : "fila:" + fila, fila, titulo: limpio(f[0]), tipo: limpio(f[1]), fecha: fecha(f[2]), fechaFin: fecha(f[3]), responsable: limpio(f[4]), notas: limpio(f[5]) });
  }
  return { filas };
}

export function planearCronograma({ base, hoja, claves, eventos, tipos, personas, nombreDe, puede }) {
  const res = resultado();
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const lista = claves.map((x) => ({ ...x }));
  let cambiaClaves = false;
  hoja.filas.forEach((f) => {
    if (!f.n.startsWith("clave:")) return;
    const x = lista.find((y) => "clave:" + y.id === f.n);
    if (!x) return;
    const ref = claveEnHoja(x);
    const cs = cambios(["fecha", "aplica"], f, antes.get(f.n), ref);
    if (!cs.length) return;
    if (cs.includes("fecha")) {
      if (f.fecha && !esFecha(f.fecha)) return res.problemas.push(x.etiqueta + ": «" + f.fecha + "» no se entiende como fecha.");
      x.fecha = f.fecha;
      if (f.fecha) x.aplica = true;
    }
    if (cs.includes("aplica")) {
      if (!["SI", "NO", ""].includes(f.aplica)) return res.problemas.push(x.etiqueta + ": en «Aplica» escriba SI o NO.");
      x.aplica = f.aplica !== "NO";
    }
    cambiaClaves = true;
  });
  if (cambiaClaves) {
    const usadas = lista.filter((x) => x.aplica && x.fecha);
    usadas.forEach((x, i) => {
      if (i && x.fecha < usadas[i - 1].fecha) res.problemas.push("«" + x.etiqueta + "» no puede ser anterior a «" + usadas[i - 1].etiqueta + "».");
    });
    res.ops.push({ claves: lista });
  }
  const actual = new Map(eventos.map((e) => [e.id, e]));
  hoja.filas.forEach((f) => {
    if (f.n.startsWith("clave:")) return;
    const e = actual.get(f.n);
    const b = antes.get(f.n);
    const ref = e ? eventoEnHoja(e, nombreDe) : null;
    const cs = cambios(CAMPOS_EVENTO, f, b, ref);
    if (!cs.length) return;
    const donde = "Fila " + f.fila;
    if (!e && !f.n.startsWith("fila:")) return res.notas.push(donde + ": ese evento no existe en el complemento; no se vuelve a crear (para uno nuevo deje vacía la columna Id).");
    const v = ref ? { ...ref } : { titulo: "", tipo: "", fecha: "", fechaFin: "", responsable: "", notas: "" };
    cs.forEach((k) => (v[k] = f[k]));
    v.tipo = v.tipo ? deLista(tipos, v.tipo) : tipos[0];
    const malos = [];
    if (!v.titulo) malos.push("falta el " + ROTULO_EVENTO.titulo);
    if (!esFecha(v.fecha)) malos.push("falta una fecha válida");
    if (v.fechaFin && !esFecha(v.fechaFin)) malos.push("la fecha final no se entiende");
    if (esFecha(v.fecha) && esFecha(v.fechaFin) && v.fechaFin < v.fecha) malos.push("la fecha final es anterior a la inicial");
    if (!tipos.includes(v.tipo)) malos.push("tipo no válido (use " + tipos.join(", ") + ")");
    const p = v.responsable ? personas.find((x) => llano(x.nombre) === llano(v.responsable)) : null;
    if (v.responsable && !p) malos.push("«" + v.responsable + "» no es un usuario del equipo");
    if (malos.length) return res.problemas.push(donde + ": " + malos.join("; ") + ".");
    res.ops.push({ evento: { id: e ? e.id : "", titulo: v.titulo, tipo: v.tipo, fecha: v.fecha, fechaFin: v.fechaFin, responsable: p ? p.id : "", notas: v.notas } });
  });
  if (base) {
    const hay = new Set(hoja.filas.map((f) => f.n));
    antes.forEach((b, n) => {
      if (!n.startsWith("clave:") && !hay.has(n) && actual.has(n)) res.notas.push("«" + actual.get(n).titulo + "» ya no está en la hoja: para eliminarlo hágalo en el complemento.");
    });
  }
  if (res.ops.length && !puede) res.problemas.push("Solo supervisores y socios pueden cambiar el cronograma: cambie de usuario para traer estos cambios.");
  return res;
}

/* ====================================================================== Tareas («Registro Activ. Ejecucion») */

const DE_QUIEN_ASIGNA = ["proceso", "nombre", "detalle", "responsable", "prioridad", "inicio", "vencimiento"];
const DE_QUIEN_RESPONDE = ["estado", "progreso", "comentarios", "adjunto"];
const COL_TAREA = { proceso: 2, nombre: 3, detalle: 4, responsable: 5, prioridad: 6, inicio: 7, vencimiento: 8, estado: 9, progreso: 10, comentarios: 11, adjunto: 12 };

const porcentaje = (v) => {
  const t = limpio(v);
  if (!t) return "";
  const n = Number(t.replace("%", "").replace(",", "."));
  if (!Number.isFinite(n)) return t;
  return String(Math.round(t.includes("%") || n > 1 ? n : n * 100));
};

export function leerTareas(valores) {
  const filas = [];
  (valores || []).slice(1).forEach((f, i) => {
    if (!f.slice(0, 13).some((x) => limpio(x) !== "")) return;
    const no = limpio(f[0]);
    const d = { n: no && !filas.some((x) => x.n === no) ? no : "fila:" + (i + 2), fila: i + 2, asigna: limpio(f[1]) };
    Object.entries(COL_TAREA).forEach(([k, col]) => (d[k] = k === "inicio" || k === "vencimiento" ? fecha(f[col]) : k === "progreso" ? porcentaje(f[col]) : limpio(f[col])));
    filas.push(d);
  });
  return { filas };
}
export const tareaEnHoja = (t, nombreDe) => ({
  n: String(t.no), asigna: nombreDe(t.asigna), proceso: limpio(t.proceso), nombre: limpio(t.nombre), detalle: limpio(t.detalle), responsable: nombreDe(t.responsable), prioridad: limpio(t.prioridad),
  inicio: limpio(t.inicio), vencimiento: limpio(t.vencimiento), estado: limpio(t.estado), progreso: String(t.progreso || 0), comentarios: limpio(t.comentarios), adjunto: limpio(t.adjunto),
});

/* yo: usuario actual {id, nombre}. Se respetan las mismas reglas de la pantalla: cada quien cambia solo lo suyo. */
export function planearTareas({ base, hoja, tareas, personas, nombreDe, listas, yo, administra, hoy }) {
  const res = resultado();
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const actual = new Map(tareas.map((t) => [String(t.no), t]));
  const campos = Object.keys(COL_TAREA);
  hoja.filas.forEach((f) => {
    const t = actual.get(f.n);
    const b = antes.get(f.n);
    const ref = t ? tareaEnHoja(t, nombreDe) : null;
    const cs = cambios(campos, f, b, ref);
    const donde = "Fila " + f.fila;
    if (b && f.asigna !== b.asigna) res.notas.push(donde + ": «Usuario Asigna» no se cambia desde la hoja.");
    if (!cs.length) return;
    if (!t && !f.n.startsWith("fila:")) return res.notas.push(donde + ": la tarea " + f.n + " no existe en el complemento; no se vuelve a crear (para una nueva deje vacío el «No.»).");
    const v = ref ? { ...ref } : Object.fromEntries(campos.map((k) => [k, ""]));
    cs.forEach((k) => (v[k] = f[k]));
    ["proceso", "prioridad", "estado"].forEach((k) => (v[k] = v[k] ? deLista(listas[k], v[k]) : v[k]));
    if (!t) {
      if (!v.estado) v.estado = "Pendiente";
      if (!v.progreso) v.progreso = "0";
      if (!v.inicio) v.inicio = hoy;
    }
    const malos = [];
    ["proceso", "prioridad", "estado"].forEach((k) => {
      if (v[k] && !listas[k].includes(v[k])) malos.push("«" + v[k] + "» no es válido (use " + listas[k].join(", ") + ")");
    });
    const resp = personas.find((p) => llano(p.nombre) === llano(v.responsable));
    if (!resp) malos.push("«" + v.responsable + "» no es un usuario activo");
    ["inicio", "vencimiento"].forEach((k) => {
      if (v[k] && !esFecha(v[k])) malos.push("«" + v[k] + "» no se entiende como fecha");
    });
    if (v.progreso !== "" && !/^\d+$/.test(v.progreso)) malos.push("el avance «" + v.progreso + "» no es un número");
    if (!v.nombre || !v.detalle || !v.proceso || !v.prioridad || !v.vencimiento) malos.push("complete proceso, nombre, detalle, prioridad y vencimiento");
    const asignacion = cs.filter((k) => DE_QUIEN_ASIGNA.includes(k));
    const respuesta = cs.filter((k) => DE_QUIEN_RESPONDE.includes(k));
    if (!t) {
      if (v.estado === "Completado" || Number(v.progreso) === 100) malos.push("una tarea nueva no puede entrar ya completada");
      if (resp && resp.id === yo.id) malos.push("el responsable no puede ser quien asigna");
      if (esFecha(v.vencimiento) && (v.vencimiento < hoy || v.vencimiento < v.inicio)) malos.push("el vencimiento no puede ser anterior a hoy ni al inicio");
    } else {
      if (asignacion.length && t.asigna !== yo.id && !administra) malos.push("solo " + nombreDe(t.asigna) + " (quien la asignó) puede cambiar esos datos");
      if (respuesta.length) {
        if (t.responsable !== yo.id) malos.push("solo " + nombreDe(t.responsable) + " (responsable) puede cambiar estado, avance o comentarios");
        if (t.estado === "Completado") malos.push("la tarea ya está completada");
        const prog = Number(v.progreso);
        if (prog < t.progreso) malos.push("el avance no puede bajar (está en " + t.progreso + " %)");
        if (prog > 100 || prog % 5) malos.push("el avance va de 5 en 5 hasta 100");
        if ((v.estado === "Completado") !== (prog === 100)) malos.push("«Completado» y 100 % van juntos");
      }
      if (asignacion.includes("responsable") && resp && resp.id === t.asigna) malos.push("el responsable no puede ser quien asignó la tarea");
      if (asignacion.some((k) => k === "inicio" || k === "vencimiento") && esFecha(v.vencimiento) && v.vencimiento < v.inicio) malos.push("el vencimiento no puede ser anterior al inicio");
    }
    if (malos.length) return res.problemas.push(donde + ": " + malos.join("; ") + ".");
    const valores = { ...v, responsable: resp.id, progreso: Number(v.progreso) };
    res.ops.push({ no: t ? t.no : 0, asignacion: t ? asignacion : [], respuesta: t ? respuesta : [], valores });
  });
  if (base) {
    const hay = new Set(hoja.filas.map((f) => f.n));
    antes.forEach((b, n) => {
      if (!hay.has(n) && actual.has(n)) res.notas.push("La tarea " + n + " ya no está en la hoja: las tareas solo se retiran desde el complemento.");
    });
  }
  return res;
}

/* ====================================================================== Biblioteca de Riesgos */

const CAMPOS_BIB = ["riesgo", "categoria", "descripcion", "ciclo", "negocio", "implicaciones", "industria"];
export function leerBiblioteca(valores) {
  const filas = [];
  (valores || []).slice(1).forEach((f) => {
    const d = Object.fromEntries(CAMPOS_BIB.map((k, i) => [k, limpio(f[i])]));
    if (CAMPOS_BIB.some((k) => d[k])) filas.push(d);
  });
  return { filas };
}
const huella = (d) => JSON.stringify(CAMPOS_BIB.map((k) => limpio(d[k])));
const parecidos = (a, b) => CAMPOS_BIB.filter((k) => limpio(a[k]) === limpio(b[k])).length;

/* La hoja es una lista sin número: un renglón se reconoce por su contenido. */
export function planearBiblioteca({ base, hoja, todos, industrias, validar }) {
  const res = resultado();
  const enLibro = new Set(todos.map(huella));
  const enBase = new Set(((base && base.filas) || []).map(huella));
  const enHoja = new Set(hoja.filas.map(huella));
  const perdidos = ((base && base.filas) || []).filter((f) => !enHoja.has(huella(f)));
  hoja.filas.forEach((f) => {
    if (enLibro.has(huella(f)) || enBase.has(huella(f))) return;
    const d = { ...f, industria: deLista(industrias, f.industria) };
    const donde = "Riesgo «" + (f.riesgo || f.descripcion).slice(0, 40) + "»";
    const i = perdidos.findIndex((p) => parecidos(p, d) >= 4);
    const viejo = i >= 0 ? huella(perdidos.splice(i, 1)[0]) : "";
    const previo = viejo ? todos.find((x) => huella(x) === viejo) : null;
    if (previo && !previo.propio) return res.notas.push(donde + ": los riesgos de la plantilla no se cambian. Para uno propio, escríbalo en un renglón nuevo.");
    const r = validar(d);
    if (r.error) return res.problemas.push(donde + ": " + r.error);
    res.ops.push({ id: previo ? previo.id : "", campos: r.v });
  });
  if (perdidos.length) res.notas.push(perdidos.length + " renglón(es) ya no están en la hoja: para quitar un riesgo propio hágalo en el complemento.");
  return res;
}

/* ====================================================================== Resumen de Marcas */

/* Columnas B–AA = marcas 1–26. Fila 6 nombre, fila 7 símbolo, filas 9–200 ubicaciones («Hoja» y celda). */
export function ubicacionDe(v) {
  const t = limpio(v);
  if (!t) return "";
  const m = /^(.*?)[\n!]\s*\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(t.replace(/\r/g, ""));
  return m ? m[1].replace(/^'|'$/g, "").trim() + "\n" + m[2].toUpperCase() + m[3] : "?" + t;
}
export function leerMarcas(valores) {
  const v = valores || [];
  const filas = [];
  for (let i = 0; i < 26; i++) {
    const col = i + 1;
    const d = { n: i, nombre: limpio((v[5] || [])[col]), simbolo: limpio((v[6] || [])[col]), ubicaciones: [] };
    for (let fila = 9; fila <= 200; fila++) {
      const u = ubicacionDe((v[fila - 1] || [])[col]);
      if (u) d.ubicaciones.push(u);
    }
    d.ubicaciones = [...new Set(d.ubicaciones)].sort();
    filas.push(d);
  }
  return { filas };
}
export const marcaEnHoja = (m, i) => ({ n: i, nombre: limpio(m.nombre), simbolo: limpio(m.simbolo), ubicaciones: [...m.ubicaciones].sort() });

export function planearMarcas({ base, hoja, marcas, maxNombre }) {
  const res = resultado();
  const antes = new Map(((base && base.filas) || []).map((f) => [f.n, f]));
  const final = marcas.map((m) => ({ simbolo: m.simbolo, nombre: m.nombre }));
  hoja.filas.forEach((f) => {
    const m = marcas[f.n];
    if (!m) return;
    const b = antes.get(f.n);
    const ref = marcaEnHoja(m, f.n);
    const donde = "Marca de la columna " + (f.n < 25 ? String.fromCharCode(66 + f.n) : "AA");
    const cs = ["nombre", "simbolo"].filter((k) => (b ? f[k] !== b[k] : f[k] !== "" && f[k] !== ref[k]));
    let simbolo = m.simbolo;
    if (cs.length) {
      const v = { nombre: cs.includes("nombre") ? f.nombre : m.nombre, simbolo: cs.includes("simbolo") ? f.simbolo : m.simbolo };
      if (!v.simbolo && !v.nombre && m.simbolo) res.notas.push(donde + ": para quitar una marca hágalo en el complemento.");
      else if (!v.simbolo || !v.nombre) res.problemas.push(donde + ": escriba el símbolo y el nombre.");
      else if (Array.from(v.simbolo).length > 1) res.problemas.push(donde + ": la marca solo puede tener un carácter.");
      else if (v.nombre.length > maxNombre) res.problemas.push(donde + ": el nombre admite hasta " + maxNombre + " caracteres.");
      else {
        final[f.n] = v;
        simbolo = v.simbolo;
        res.ops.push({ marca: m.id, campos: v });
      }
    }
    const antesU = b ? b.ubicaciones : [];
    const nuevas = f.ubicaciones.filter((u) => !antesU.includes(u) && !m.ubicaciones.includes(u));
    const quitadas = antesU.filter((u) => !f.ubicaciones.includes(u) && m.ubicaciones.includes(u));
    nuevas.filter((u) => u.startsWith("?")).forEach((u) => res.problemas.push(donde + ": «" + u.slice(1) + "» no es una ubicación (escriba Hoja!Celda)."));
    const buenas = nuevas.filter((u) => !u.startsWith("?"));
    if (buenas.length && !simbolo) res.problemas.push(donde + ": hay ubicaciones pero la marca no existe.");
    else if (buenas.length || quitadas.length) res.ops.push({ ubicaciones: m.id, nuevas: buenas, quitadas });
  });
  final.forEach((a, i) => {
    if (a.simbolo && final.some((b, j) => j < i && b.simbolo && (b.simbolo === a.simbolo || llano(b.nombre) === llano(a.nombre)))) res.problemas.push("La marca «" + a.simbolo + " " + a.nombre + "» repite el símbolo o el nombre de otra.");
  });
  return res;
}
