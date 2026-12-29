/*
 * AuditX — Vistas de Monitoreo y Control (Día 2)
 *   usuarios       Usuarios y Perfiles
 *   info-proyecto  Información del proyecto (+ fechas de los papeles)
 *   empresa        Configurar Empresa
 *   onedrive       Carpeta OneDrive (guarda la ruta, igual que el VBA)
 *
 * Cada función recibe el contenedor y devuelve { destruir() }.
 */

import flujo, { ESTADO } from "./flujo.js";
import proyecto, { TIPOS_ENCARGO, MARCOS } from "./proyecto.js";
import { el, campo, mensaje, selectorUsuario, enCambios, fmtFecha } from "./ui.js";
import { montarEstatus, montarPendientes, montarFirmados } from "./vista-estatus.js";
import { montarIndiceGeneral } from "./vista-indice.js";
import { montarCronograma } from "./vista-cronograma.js";
import { montarAlertas, montarDocumentarAlertas } from "./vista-alertas.js";
import { montarDashboard } from "./vista-dashboard.js";
import { montarFirmar } from "./vista-firmar.js";
import { montarHistorial } from "./vista-historial.js";
import { montarPdf } from "./vista-pdf.js";
import { montarComentariosPT } from "./vista-comentarios.js";
import { montarEquipo } from "./vista-equipo.js";
import { montarAA01 } from "./vista-aa01.js";
import { montarAA02, montarAA03 } from "./vista-aa02-03.js";
import { montarEmpresas } from "./vista-empresas.js";
import { montarTI } from "./vista-ti.js";
import { montarPersonalizar } from "./vista-nombres.js";
import { montarLogo } from "./vista-logo.js";
import { montarAsignarTareas } from "./vista-tareas-asignar.js";
import { montarConsultarTareas } from "./vista-tareas-consultar.js";
import { montarKanban } from "./vista-tareas-kanban.js";
import { montarComunicaciones } from "./vista-comunicaciones.js";
import { montarDashboardTareas } from "./vista-tareas-dashboard.js";
import { montarActualizarPT } from "./vista-actualizar-pt.js";
import { montarDemo } from "./vista-demo.js";
import { montarBiblioteca } from "./vista-biblioteca.js";
import { montarRiesgos } from "./vista-riesgos.js";
import { montarMatriz } from "./vista-matriz.js";
import { montarMapa } from "./vista-mapa.js";
import biblioteca from "./biblioteca.js";
import { montarHallazgo, montarPlanes } from "./vista-hallazgos.js";
import { montarMarcas } from "./vista-marcas.js";
import { montarAdjuntar } from "./vista-adjuntos.js";
import { montarSumariasAgregar, montarSumariasConfig } from "./vista-sumarias.js";
import { montarAA04, montarAA09, montarAA051, montarAA052, montarAA06, montarAA07, montarLista } from "./vista-papel-lista.js";
import { cargarPapel } from "./papel-lista.js";

/* global document, window */

function cabecera(c, titulo, sub) {
  c.textContent = "";
  c.classList.add("fl");
  const h = el("div", "fl-tit");
  h.append(el("span", "fl-codigo", sub), el("span", "fl-nombre", titulo));
  c.append(h, selectorUsuario());
}

function soloLectura(c, quien) {
  if (!flujo.puedeAdministrar(quien.id)) {
    c.append(mensaje("Solo el perfil «" + flujo.nombreRol("aprueba") + "» puede modificar esta información. Usted puede consultarla.", "aviso"));
    return true;
  }
  return false;
}

/* ===================================================================== Usuarios y Perfiles */

export function montarUsuarios(c) {
  let aviso = null;
  let edicion = null; // null | "nuevo" | id
  let confirmar = null; // id a eliminar
  let borrador = null; // lo escrito, para no perderlo si hay un error

  const pintar = () => {
    cabecera(c, "Usuarios y Perfiles", "M1-01");
    const yo = flujo.usuarioActual();
    const verUsuarios = flujo.puede(yo.id, "ver-usuarios");
    const pCrear = flujo.puede(yo.id, "crear-usuario");
    const pPerfiles = flujo.puede(yo.id, "modificar-perfiles");
    const pHabilitar = flujo.puede(yo.id, "habilitar-usuario");
    const pEliminar = flujo.puede(yo.id, "eliminar-usuario");
    const admin = pCrear || pPerfiles || pHabilitar || pEliminar;
    const todos = verUsuarios ? flujo.personas() : [];
    c.append(el("p", "fm-ayuda", todos.length + " usuarios · " + todos.filter((p) => p.activo).length + " activos"));
    c.append(el("p", "fm-ayuda", "Su perfil: " + flujo.nombrePerfil(yo.perfil)));
    if (!verUsuarios) c.append(mensaje("Su perfil no puede consultar usuarios.", "aviso"));
    else if (!admin) c.append(mensaje("Su perfil solo permite consultar usuarios.", "aviso"));

    /* --- roles del proyecto --- */
    const roles = el("details", "fl-bloque");
    roles.append(el("summary", null, "Roles del proyecto"));
    flujo.ROLES.forEach((r) => {
      const fila = el("label", "fm-check");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = flujo.rolesActivos().some((x) => x.id === r.id);
      cb.disabled = !!r.fijo || !pPerfiles;
      cb.addEventListener("change", async () => {
        const nuevos = flujo.ROLES.filter((x) => (x.id === r.id ? cb.checked : flujo.rolesActivos().some((y) => y.id === x.id))).map((x) => x.id);
        const res = await flujo.configurar({ rolesActivos: nuevos }, { por: yo.id });
        aviso = res.ok ? null : { texto: res.error, tipo: "error" };
        pintar();
      });
      fila.append(cb, el("span", null, r.nombre + (r.fijo ? " (obligatorio)" : "")));
      roles.append(fila);
    });
    const sep = el("label", "fm-check");
    const cbs = el("input");
    cbs.type = "checkbox";
    cbs.checked = flujo.separarFunciones();
    cbs.disabled = !pPerfiles;
    cbs.addEventListener("change", async () => {
      await flujo.configurar({ separarFunciones: cbs.checked }, { por: yo.id });
      pintar();
    });
    sep.append(cbs, el("span", null, "Quien elabora un papel no puede revisarlo ni firmarlo"));
    roles.append(sep);
    c.append(roles);

    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));

    /* --- matriz de permisos --- */
    const mt = el("details", "fl-bloque");
    mt.dataset.bloque = "matriz";
    mt.append(el("summary", null, "Permisos por perfil"));
    const tabla = el("table", "fm-matriz");
    const th = el("tr");
    th.append(el("th", null, "Acción"));
    flujo.matriz().forEach((m) => th.append(el("th", null, m.nombre)));
    tabla.append(th);
    flujo.ACCIONES.forEach((a, i) => {
      const tr = el("tr");
      tr.append(el("td", null, a.nombre));
      flujo.matriz().forEach((m) => tr.append(el("td", m.permisos[i].noAplica ? "no" : m.permisos[i].tiene ? "si" : "no", m.permisos[i].noAplica ? "N/A" : m.permisos[i].tiene ? "✓" : "—")));
      tabla.append(tr);
    });
    mt.append(tabla);
    mt.append(el("p", "fm-ayuda", "N/A: AuditX no guarda contraseñas. El ingreso lo da la cuenta de Microsoft 365 de cada persona."));
    c.append(mt);

    /* --- lista --- */
    if (pCrear && !edicion) {
      const nuevo = el("button", "fl-btn", "Agregar usuario");
      nuevo.type = "button";
      nuevo.addEventListener("click", () => {
        edicion = "nuevo";
        borrador = null;
        aviso = null;
        pintar();
      });
      c.append(nuevo);
    }
    if (edicion) c.append(formulario(borrador || (edicion === "nuevo" ? { nombre: "", cargo: "", correo: "", roles: [], perfil: "asistente", activo: true } : flujo.persona(edicion)), yo));

    todos.forEach((p) => {
      const t = el("div", "fm-tarjeta");
      t.dataset.persona = p.id;
      if (!p.activo) t.classList.add("is-inactiva");
      const l1 = el("div", "fm-tarjeta-t");
      l1.append(el("strong", null, p.nombre + (p.id === yo.id ? " (usted)" : "")), el("span", "fl-estado", p.activo ? "Activo" : "Desactivado"));
      t.append(l1, el("div", "fl-hist-l2", [p.cargo, p.correo].filter(Boolean).join(" · ")));
      const chips = el("div", "fm-chips");
      chips.append(el("span", "fm-chip fm-chip-perfil", flujo.nombrePerfil(p.perfil)));
      p.roles.forEach((r) => chips.append(el("span", "fm-chip", flujo.nombreRol(r))));
      t.append(chips);
      if (pPerfiles || pHabilitar || pEliminar) {
        const acc = el("div", "fm-acciones");
        const b = (txt, fn, sec = true) => {
          const x = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), txt);
          x.type = "button";
          x.addEventListener("click", fn);
          acc.append(x);
          return x;
        };
        if (pPerfiles) b("Editar", () => {
          edicion = p.id;
          borrador = null;
          aviso = null;
          pintar();
        }).dataset.accion = "editar";
        if (pHabilitar && p.id !== yo.id) b(p.activo ? "Desactivar" : "Activar", async () => {
          const res = await flujo.activarPersona(p.id, !p.activo, { por: yo.id });
          aviso = res.ok ? null : { texto: res.error, tipo: "error" };
          pintar();
        }).dataset.accion = "activar";
        if (!pEliminar || p.id === yo.id) {
          /* sin permiso, o es usted mismo */
        } else if (confirmar === p.id) {
          b("Confirmar eliminación", async () => {
            const res = await flujo.eliminarPersona(p.id, { por: yo.id });
            confirmar = null;
            aviso = res.ok ? { texto: "Usuario eliminado.", tipo: "ok" } : { texto: res.error, tipo: "error" };
            pintar();
          }, false).dataset.accion = "confirmar-eliminar";
        } else {
          b("Eliminar", () => {
            confirmar = p.id;
            pintar();
          }).dataset.accion = "eliminar";
        }
        t.append(acc);
      }
      c.append(t);
    });
  };

  const formulario = (p, yo) => {
    const f = el("form", "fm-form");
    f.append(el("strong", null, p.id ? "Editar usuario" : "Nuevo usuario"));
    const nombre = campo({ id: "nombre", etiqueta: "Nombre", valor: p.nombre, requerido: true });
    const cargo = campo({ id: "cargo", etiqueta: "Cargo", valor: p.cargo });
    const correo = campo({ id: "correo", etiqueta: "Correo (cuenta de ingreso)", valor: p.correo, requerido: true });
    const perfil = campo({ id: "perfil", etiqueta: "Perfil", tipo: "select", opciones: flujo.PERFILES.map((x) => x.nombre), valor: flujo.nombrePerfil(p.perfil || "asistente") });
    f.append(nombre.nodo, cargo.nodo, correo.nodo, perfil.nodo);
    const grupo = el("fieldset", "fm-grupo");
    grupo.append(el("legend", null, "Roles en el flujo de los papeles"));
    const cbs = flujo.ROLES.map((r) => {
      const l = el("label", "fm-check");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = p.roles.includes(r.id);
      cb.value = r.id;
      l.append(cb, el("span", null, r.nombre + (flujo.rolesActivos().some((x) => x.id === r.id) ? "" : " (no activo en este proyecto)")));
      grupo.append(l);
      return cb;
    });
    f.append(grupo);
    const acc = el("div", "fm-acciones");
    const g = el("button", "fl-btn", "Guardar");
    g.type = "submit";
    const x = el("button", "fl-btn fl-btn-sec", "Cancelar");
    x.type = "button";
    x.addEventListener("click", () => {
      edicion = null;
      borrador = null;
      pintar();
    });
    acc.append(g, x);
    f.append(acc);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const datos = { id: p.id, nombre: nombre.valor(), cargo: cargo.valor(), correo: correo.valor(), roles: cbs.filter((k) => k.checked).map((k) => k.value), perfil: (flujo.PERFILES.find((x) => x.nombre === perfil.valor()) || {}).id, activo: p.activo };
      const res = await flujo.guardarPersona(datos, { por: yo.id });
      borrador = res.ok ? null : datos;
      if (res.ok) {
        edicion = null;
        aviso = { texto: "Usuario guardado.", tipo: "ok" };
      } else aviso = { texto: res.error, tipo: "error" };
      pintar();
    });
    return f;
  };

  const h = enCambios(c, pintar);
  pintar();
  return h;
}

/* ===================================================================== formularios de datos */

function vistaFormulario({ titulo, sub, seccion, campos, leer, guardar, extra }) {
  return (c) => {
    let aviso = null;
    let borrador = null;
    const pintar = () => {
      cabecera(c, titulo, sub);
      const yo = flujo.usuarioActual();
      const lectura = soloLectura(c, yo);
      const valores = { ...leer(), ...(borrador || {}) };
      const f = el("form", "fm-form");
      const refs = campos(valores).map((def) => {
        const x = campo({ ...def, valor: valores[def.id] || "", deshabilitado: lectura });
        f.append(x.nodo);
        return [def.id, x];
      });
      if (!lectura) {
        const g = el("button", "fl-btn", "Guardar");
        g.type = "submit";
        f.append(g);
      }
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const nuevo = {};
        refs.forEach(([k, x]) => (nuevo[k] = x.valor()));
        const res = await guardar(nuevo, { por: yo.id });
        borrador = res.ok ? null : nuevo;
        aviso = res.ok ? { texto: "Guardado.", tipo: "ok" } : { texto: res.error, tipo: "error" };
        pintar();
      });
      c.append(f);
      if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));
      if (extra) extra(c, yo, lectura, () => pintar());
      /* quién cambió qué */
      const hist = proyecto.historial().filter((h) => h.seccion === (seccion || titulo));
      const sec = el("section", "fl-hist");
      sec.append(el("h3", null, "Cambios registrados"));
      if (!hist.length) sec.append(el("p", "fl-vacio", "Todavía no hay cambios."));
      hist.slice(0, 8).forEach((h) => {
        const it = el("div", "fl-hist-item");
        const l1 = el("div", "fl-hist-l1");
        l1.append(el("strong", null, h.por.nombre), el("span", null, " modificó"));
        it.append(l1, el("div", "fl-hist-l2", [h.por.cargo, fmtFecha(h.fecha)].filter(Boolean).join(" · ")));
        h.cambios.forEach((x) => it.append(el("div", "fl-hist-nota", x)));
        sec.append(it);
      });
      c.append(sec);
    };
    const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config"]);
    pintar();
    return h;
  };
}

/* ===================================================================== calendario de papeles */

function calendarioPapeles(c, yo, lectura, repintar) {
  const d = el("details", "fl-bloque");
  d.append(el("summary", null, "Fechas de los papeles"));
  d.append(el("p", "fm-ayuda", "Fecha programada y de vencimiento de cada papel que pasa por el flujo. Un papel sin firmar pasada su fecha de vencimiento aparece como vencido."));
  flujo.papeles().forEach((p) => {
    const f = flujo.ficha(p.id);
    const b = el("div", "fm-papel");
    const t = el("div", "fm-tarjeta-t");
    t.append(el("strong", null, p.id), el("span", "fl-estado", f.vencido ? "Vencido" : f.estado));
    t.lastChild.dataset.estado = f.vencido ? "vencido" : f.estado === ESTADO.FIRMADO ? "firmado" : "";
    b.append(t);
    const fila = el("div", "fm-fechas");
    ["programada", "vence"].forEach((k) => {
      const x = campo({ id: p.id + "-" + k, etiqueta: k === "programada" ? "Programada" : "Vence", tipo: "date", valor: f.fechas[k], deshabilitado: lectura });
      x.ctrl.addEventListener("change", async () => {
        const res = await flujo.fijarFechas(p.id, { [k]: x.valor() }, { por: yo.id });
        if (!res.ok) x.nodo.append(mensaje(res.error, "error"));
        else repintar();
      });
      fila.append(x.nodo);
    });
    b.append(fila);
    d.append(b);
  });
  c.append(d);
}

/* ===================================================================== Información del proyecto */

export const montarInfoProyecto = vistaFormulario({
  titulo: "Información del proyecto",
  sub: "M2-01",
  leer: () => proyecto.proyecto(),
  campos: () => [
    { id: "encargo", etiqueta: "Nombre del encargo" },
    { id: "tipo", etiqueta: "Tipo de encargo", tipo: "select", opciones: TIPOS_ENCARGO },
    { id: "marco", etiqueta: "Marco normativo", tipo: "select", opciones: MARCOS },
    { id: "fechaInforme", etiqueta: "Fecha prevista del informe", tipo: "date" },
  ],
  guardar: (n, o) => proyecto.guardarProyecto(n, o),
  extra: calendarioPapeles,
});

/* ===================================================================== Configurar Empresa */

/* Es el formulario «Configurar empresa» del VBA (UserForm11): entidad, NIT, firma de auditoría, período y cortes. */
export const montarEmpresa = vistaFormulario({
  titulo: "Configurar Empresa",
  sub: "M2-01",
  leer: () => {
    const k = (id) => { const x = proyecto.cronograma().fechasClave.find((y) => y.id === id) || {}; return x.aplica ? x.fecha || "" : ""; };
    return { ...proyecto.proyecto(), corte1: k("planificacion"), corte2: k("precierre") };
  },
  campos: () => [
    { id: "entidad", etiqueta: "Entidad (cliente)", requerido: true },
    { id: "nit", etiqueta: "NIT / ID" },
    { id: "firma", etiqueta: "Firma de auditoría", ayuda: "Aparece como «Presentado por» en las presentaciones y los informes." },
    { id: "desde", etiqueta: "Período de auditoría desde", tipo: "date", requerido: true },
    { id: "corte1", etiqueta: "Corte 1 · planificación (opcional)", tipo: "date" },
    { id: "corte2", etiqueta: "Corte 2 · pre-cierre (opcional)", tipo: "date" },
    { id: "hasta", etiqueta: "Corte final · cierre del período (hasta)", tipo: "date", requerido: true },
  ],
  guardar: (n, o) => proyecto.guardarProyecto(n, { ...o, seccion: "Configurar Empresa" }),
});

/* ===================================================================== Carpeta OneDrive */

export function montarOneDrive(c) {
  let aviso = null;
  let borrador = null;
  const pintar = () => {
    cabecera(c, "Carpeta OneDrive", "M2-01");
    const yo = flujo.usuarioActual();
    const admin = flujo.puedeAdministrar(yo.id);
    const mia = proyecto.rutaOneDrive(yo.id);
    c.append(el("p", "fm-ayuda", "Cada persona registra la ruta de su carpeta de AuditX en su equipo. Cópiela desde el Explorador de archivos: clic derecho sobre la carpeta → «Copiar como ruta de acceso»."));
    if (proyecto.exigeOneDrive() && !mia) c.append(mensaje("Este proyecto pide que cada usuario registre su carpeta OneDrive. Usted aún no la ha registrado.", "aviso"));

    const f = el("form", "fm-form");
    const r = campo({ id: "rutaOneDrive", etiqueta: "Mi carpeta OneDrive (" + yo.nombre + ")", valor: borrador != null ? borrador : mia, ayuda: "Ejemplo: C:\\Users\\su-nombre\\OneDrive\\AuditX" });
    const g = el("button", "fl-btn", mia ? "Cambiar mi carpeta" : "Guardar mi carpeta");
    g.type = "submit";
    f.append(r.nodo, g);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const res = await proyecto.guardarRutaOneDrive(yo.id, r.valor(), { por: yo.id });
      borrador = res.ok ? null : r.valor();
      aviso = res.ok ? { texto: res.sinCambios ? "La ruta ya estaba registrada." : "Carpeta guardada.", tipo: "ok" } : { texto: res.error, tipo: "error" };
      pintar();
    });
    c.append(f);
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));

    /* --- exigirla a todos --- */
    const fila = el("label", "fm-check");
    const cb = el("input");
    cb.type = "checkbox";
    cb.checked = proyecto.exigeOneDrive();
    cb.disabled = !admin;
    cb.dataset.campo = "exigir";
    cb.addEventListener("change", async () => {
      const res = await proyecto.guardarExigirOneDrive(cb.checked, { por: yo.id });
      aviso = res.ok ? null : { texto: res.error, tipo: "error" };
      pintar();
    });
    fila.append(cb, el("span", null, "Pedir la carpeta OneDrive a cada usuario"));
    c.append(fila);
    if (!admin) c.append(el("p", "fm-ayuda", "Solo el perfil «" + flujo.nombreRol("aprueba") + "» cambia esta opción."));

    /* --- quién ya la registró --- */
    const sec = el("section", "fl-hist");
    sec.append(el("h3", null, "Carpetas registradas"));
    flujo.personas(true).forEach((p) => {
      const ruta = proyecto.rutaOneDrive(p.id);
      const it = el("div", "fl-hist-item");
      it.dataset.persona = p.id;
      const l1 = el("div", "fl-hist-l1");
      l1.append(el("strong", null, p.nombre), el("span", null, ruta ? " · Registrada" : " · Pendiente"));
      it.append(l1);
      if (ruta && (admin || p.id === yo.id)) it.append(el("div", "fl-hist-nota", ruta));
      sec.append(it);
    });
    c.append(sec);

    /* --- cambios y ayuda --- */
    const hist = proyecto.historial().filter((h) => h.seccion === "Carpeta OneDrive");
    if (admin && hist.length) {
      const hs = el("section", "fl-hist");
      hs.append(el("h3", null, "Cambios registrados"));
      hist.slice(0, 8).forEach((h) => {
        const it = el("div", "fl-hist-item");
        it.append(el("div", "fl-hist-l2", [h.por.nombre, fmtFecha(h.fecha)].join(" · ")));
        h.cambios.forEach((x) => it.append(el("div", "fl-hist-nota", x)));
        hs.append(it);
      });
      c.append(hs);
    }
    const a = el("a", "fm-ayuda", "Ver el video de ayuda");
    a.href = "https://www.auditool.org/blog/webinars1/video/k-configurar-ruta-onedrive";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    c.append(a);
  };
  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:proyecto-cambio"]);
  pintar();
  return h;
}

/* Vistas con contenido pesado: se carga la primera vez que se abren y después quedan listas.
 * Mientras llega se muestra un aviso; si falla (sin conexión) se puede reintentar. */
function alAbrir(cargar, montar) {
  return (c, id) => {
    let activa = null;
    let cerrada = false;
    const intentar = async () => {
      c.textContent = "";
      c.append(mensaje("Cargando…"));
      try {
        await cargar();
      } catch (e) {
        console.error("AuditX: no se pudo cargar el contenido de «" + id + "»", e);
        if (cerrada) return;
        c.textContent = "";
        const otra = el("button", "fl-btn", "Reintentar");
        otra.type = "button";
        otra.addEventListener("click", intentar);
        c.append(mensaje("No se pudo cargar esta opción. Revise la conexión a internet.", "error"), otra);
        return;
      }
      if (cerrada) return;
      c.textContent = "";
      activa = montar(c, id);
    };
    intentar();
    return {
      destruir() {
        cerrada = true;
        if (activa && activa.destruir) activa.destruir();
      },
    };
  };
}

export const VISTAS = {
  usuarios: montarUsuarios,
  "info-proyecto": montarInfoProyecto,
  "crear-empresas": montarEmpresas,
  personalizar: montarPersonalizar,
  logo: montarLogo,
  "tareas-asignar": montarAsignarTareas,
  "tareas-consultar": montarConsultarTareas,
  "tareas-kanban": montarKanban,
  comunicaciones: montarComunicaciones,
  "tareas-dashboard": montarDashboardTareas,
  "actualizar-pt": montarActualizarPT,
  demo: montarDemo,
  empresa: montarEmpresa,
  onedrive: montarOneDrive,
  "estatus-firmas": montarEstatus,
  "pendientes-firma": montarPendientes,
  firmados: montarFirmados,
  indice: montarIndiceGeneral,
  cronograma: montarCronograma,
  alertas: montarAlertas,
  "alertas-doc": montarDocumentarAlertas,
  "dashboard-proyecto": montarDashboard,
  "firmar-pt": montarFirmar,
  historial: montarHistorial,
  pdf: montarPdf,
  "comentarios-pt": montarComentariosPT,
  adjuntar: montarAdjuntar,
  "riesgo-biblioteca": alAbrir(biblioteca.cargarPlantilla, montarBiblioteca),
  "riesgo-nuevo": alAbrir(biblioteca.cargarPlantilla, montarRiesgos),
  hallazgo: montarHallazgo,
  marcas: montarMarcas,
  planes: montarPlanes,
  "sumarias-agregar": montarSumariasAgregar,
  "sumarias-config": montarSumariasConfig,
  "AA-08": montarEquipo,
  "ti-tiempo": montarTI,
  "AA-01": montarAA01,
  "AA-02": montarAA02,
  "AA-03": montarAA03,
  "AA-04": montarAA04,
  "AA-09": montarAA09,
  "AA-05-1": montarAA051,
  "AA-05-2": montarAA052,
  "AA-06": montarAA06,
  "AA-07": montarAA07,
  "BA-01": alAbrir(() => cargarPapel("BA-01"), montarLista("BA-01")),
  "BA-02-1": alAbrir(() => cargarPapel("BA-02-1"), montarLista("BA-02-1")),
  "BA-02-2": alAbrir(() => cargarPapel("BA-02-2"), montarLista("BA-02-2")),
  "BA-02-3": alAbrir(() => cargarPapel("BA-02-3"), montarLista("BA-02-3")),
  "BA-02-4": alAbrir(() => cargarPapel("BA-02-4"), montarLista("BA-02-4")),
  "BA-02-5": alAbrir(() => cargarPapel("BA-02-5"), montarLista("BA-02-5")),
  "BA-02-6": alAbrir(() => cargarPapel("BA-02-6"), montarLista("BA-02-6")),
  "BA-03-1": alAbrir(() => cargarPapel("BA-03-1"), montarLista("BA-03-1")),
  "BA-03-2": alAbrir(() => cargarPapel("BA-03-2"), montarLista("BA-03-2")),
  "BA-05": alAbrir(() => cargarPapel("BA-05"), montarLista("BA-05")),
  "BA-06": alAbrir(() => cargarPapel("BA-06"), montarLista("BA-06")),
  "BA-07": alAbrir(() => cargarPapel("BA-07"), montarLista("BA-07")),
  "BA-09": alAbrir(() => cargarPapel("BA-09"), montarLista("BA-09")),
  "BA-10": alAbrir(() => cargarPapel("BA-10"), montarLista("BA-10")),
  "BA-12": alAbrir(() => cargarPapel("BA-12"), montarLista("BA-12")),
  "BA-13": alAbrir(() => cargarPapel("BA-13"), montarLista("BA-13")),
  "BA-13-OR": alAbrir(() => cargarPapel("BA-13-OR"), montarLista("BA-13-OR")),
  "BA-08-1": alAbrir(() => cargarPapel("BA-08-1"), montarLista("BA-08-1")),
  "BA-08-2": alAbrir(() => cargarPapel("BA-08-2"), montarLista("BA-08-2")),
  "BA-08-3": alAbrir(() => cargarPapel("BA-08-3"), montarLista("BA-08-3")),
  "BA-08-4": alAbrir(() => cargarPapel("BA-08-4"), montarLista("BA-08-4")),
  "BA-08-5": alAbrir(() => cargarPapel("BA-08-5"), montarLista("BA-08-5")),
  "BA-08-6": alAbrir(() => cargarPapel("BA-08-6"), montarLista("BA-08-6")),
  "BA-08-7": alAbrir(() => cargarPapel("BA-08-7"), montarLista("BA-08-7")),
  "BA-08-8": alAbrir(() => cargarPapel("BA-08-8"), montarLista("BA-08-8")),
  "BA-08-9": alAbrir(() => cargarPapel("BA-08-9"), montarLista("BA-08-9")),
  "BA-08-10": alAbrir(() => cargarPapel("BA-08-10"), montarLista("BA-08-10")),
  "BA-08-11": alAbrir(() => cargarPapel("BA-08-11"), montarLista("BA-08-11")),
  "BA-08-12": alAbrir(() => cargarPapel("BA-08-12"), montarLista("BA-08-12")),
  "BA-08-13": alAbrir(() => cargarPapel("BA-08-13"), montarLista("BA-08-13")),
  "BA-08-14": alAbrir(() => cargarPapel("BA-08-14"), montarLista("BA-08-14")),
  "BA-08-15": alAbrir(() => cargarPapel("BA-08-15"), montarLista("BA-08-15")),
  "BA-08-16": alAbrir(() => cargarPapel("BA-08-16"), montarLista("BA-08-16")),
  "BA-11-2": alAbrir(() => cargarPapel("BA-11-2"), montarLista("BA-11-2")),
  "BA-11-3": alAbrir(() => cargarPapel("BA-11-3"), montarLista("BA-11-3")),
  "BA-15": alAbrir(() => cargarPapel("BA-15"), montarLista("BA-15")),
  "BB": alAbrir(() => cargarPapel("BB"), montarLista("BB")),
  "BD-01": alAbrir(() => cargarPapel("BD-01"), montarLista("BD-01")),
  "BD-02": alAbrir(() => cargarPapel("BD-02"), montarLista("BD-02")),
  "BD-03": alAbrir(() => cargarPapel("BD-03"), montarLista("BD-03")),
  "BG-01": alAbrir(() => cargarPapel("BG-01"), montarLista("BG-01")),
  "BG-02": alAbrir(() => cargarPapel("BG-02"), montarLista("BG-02")),
  "BS-01": alAbrir(() => cargarPapel("BS-01"), montarLista("BS-01")),
  "BS-02": alAbrir(() => cargarPapel("BS-02"), montarLista("BS-02")),
  "B-FRI": alAbrir(() => cargarPapel("B-FRI"), montarLista("B-FRI")),
  "MR-RN": montarMatriz("MR-RN"),
  "MR-TS": montarMatriz("MR-TS"),
  "MC-RN": montarMapa("MC-RN"),
  "MC-TS": montarMapa("MC-TS"),
  "BE-01": alAbrir(() => cargarPapel("BE-01"), montarLista("BE-01")),
  "BE-02": alAbrir(() => cargarPapel("BE-02"), montarLista("BE-02")),
  "BE-03": alAbrir(() => cargarPapel("BE-03"), montarLista("BE-03")),
  "BB-1": alAbrir(() => cargarPapel("BB-1"), montarLista("BB-1")),
  "BB-2": alAbrir(() => cargarPapel("BB-2"), montarLista("BB-2")),
};
