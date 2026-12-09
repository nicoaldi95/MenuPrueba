/*
 * AuditX — Proyecto de demostración (cargar / quitar)
 * Un encargo ficticio completo para mostrar el complemento. Solo lo administra el Socio.
 */

import flujo from "./flujo.js";
import demo from "./demo.js";
import { el, mensaje, selectorUsuario, enCambios } from "./ui.js";

const RECORRIDO = [
  ["Monitoreo y Control", "«Dashboard del Proyecto» y «Estatus de Firmas PT»: cuántos papeles hay firmados, en revisión, devueltos y pendientes. «Listado de Alertas»: lo vencido."],
  ["Monitoreo y Control", "«Kanban de Tareas» y «Consultar y Responder Tareas»: cambie de usuario arriba («Actuando como») y vea las tareas de cada persona."],
  ["Pre-Planificación", "Abra AA-01 (firmado) y AA-07 (devuelto con nota): ahí se ve el flujo elaborar → revisar → firmar. Abra AA-03 y vea la alerta de un miembro que no cumple."],
  ["Pre-Planificación", "En AA-08 vea el plan de capacitación y su cuadro resumen. En cualquier papel use «Llevar a la hoja» y se genera la hoja de Excel con la plantilla original."],
  ["Accesos", "«Historial del papel» (quién hizo qué), «Comentarios PT», «Biblioteca de Riesgos» / «Asignar Nuevo Riesgo» y «Planes de acción» de los hallazgos."],
];

export function montarDemo(c) {
  let aviso = null;
  let confirmar = null; // "cargar" | "quitar"
  let trabajando = false;
  let progreso = "";
  let reporte = null;

  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "DEMO"), el("span", "fl-nombre", "Proyecto de demostración"));
    c.append(h, selectorUsuario());
    const yo = flujo.usuarioActual();
    const marca = demo.cargada();

    c.append(el("p", "fm-ayuda", "Carga un encargo ficticio completo —la empresa «" + demo.EMPRESA.entidad + "», inventada— para mostrar el complemento funcionando: equipo, papeles AA-01 a AA-09 en distintos estados, tareas, riesgos, hallazgos, comunicaciones y cronograma."));
    c.append(mensaje("Úselo en un archivo nuevo o en una copia: si el libro ya tiene trabajo registrado, no se carga para no mezclarlo.", "aviso"));
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));

    if (!flujo.puedeAdministrar(yo.id)) c.append(mensaje("Solo el Socio (quien administra el proyecto) puede cargar o quitar la demostración. Cambie de usuario arriba.", "aviso"));
    else {
      if (confirmar === "cargar") c.append(mensaje("Se van a crear usuarios, papeles, tareas y hojas de Excel de ejemplo. Puede tardar un par de minutos. ¿Continuar?", "aviso"));
      if (confirmar === "quitar") c.append(mensaje("Se borrará TODO lo que hay guardado de estos módulos en este libro (proyecto, usuarios, papeles, tareas, riesgos, hallazgos, comunicaciones, comentarios) y las hojas que generó la demostración. ¿Continuar?", "error"));
      const acc = el("div", "fm-acciones");
      if (!marca) {
        const g = el("button", "fl-btn", confirmar === "cargar" ? "Confirmar y cargar" : "Cargar proyecto de demostración");
        g.type = "button";
        g.dataset.accion = confirmar === "cargar" ? "confirmar-cargar" : "cargar";
        g.disabled = trabajando;
        g.addEventListener("click", async () => {
          if (confirmar !== "cargar") {
            confirmar = "cargar";
            aviso = null;
            return pintar();
          }
          confirmar = null;
          trabajando = true;
          reporte = null;
          aviso = null;
          progreso = "Preparando…";
          pintar();
          const r = await demo.cargar({ por: yo.id, alAvanzar: (n, t, nombre) => ((progreso = "Paso " + n + " de " + t + ": " + nombre), actualizarProgreso()) });
          trabajando = false;
          if (r.ok) {
            reporte = r;
            aviso = r.fallos.length ? { texto: "La demostración se cargó, pero " + r.fallos.length + " paso(s) tuvieron problemas (vea abajo).", tipo: "aviso" } : { texto: "Listo: la demostración está cargada. Siga el recorrido sugerido de abajo.", tipo: "ok" };
            flujo.repintarPanel();
          } else aviso = { texto: r.error, tipo: "error" };
          pintar();
        });
        acc.append(g);
      } else {
        const q = el("button", "fl-btn fl-btn-sec", confirmar === "quitar" ? "Confirmar y quitar" : "Quitar la demostración");
        q.type = "button";
        q.dataset.accion = confirmar === "quitar" ? "confirmar-quitar" : "quitar";
        q.disabled = trabajando;
        q.addEventListener("click", async () => {
          if (confirmar !== "quitar") {
            confirmar = "quitar";
            aviso = null;
            return pintar();
          }
          confirmar = null;
          trabajando = true;
          progreso = "Quitando…";
          pintar();
          const r = await demo.quitar({ por: yo.id });
          trabajando = false;
          aviso = r.ok ? { texto: "Demostración quitada. Cierre y vuelva a abrir el panel para ver el libro limpio.", tipo: "ok" } : { texto: r.error, tipo: "error" };
          pintar();
          if (r.ok && typeof window !== "undefined" && !window.__sinRecarga) setTimeout(() => window.location.reload(), 2500);
        });
        acc.append(q);
      }
      if (confirmar) {
        const x = el("button", "fl-btn fl-btn-sec", "Cancelar");
        x.type = "button";
        x.dataset.accion = "cancelar";
        x.addEventListener("click", () => {
          confirmar = null;
          pintar();
        });
        acc.append(x);
      }
      c.append(acc);
    }
    const prog = el("p", "fm-ayuda", trabajando ? progreso : "");
    prog.dataset.progreso = "1";
    prog.setAttribute("role", "status");
    c.append(prog);

    if (marca) c.append(mensaje("Demostración cargada el " + new Date(marca.fecha).toLocaleDateString("es-CO") + ".", "ok"));

    if (reporte && reporte.fallos.length) {
      const sec = el("section", "fl-hist");
      sec.append(el("h3", null, "Pasos con problemas"));
      reporte.fallos.forEach((p) => sec.append(el("div", "fl-hist-nota", p.nombre + ": " + p.detalle)));
      c.append(sec);
    }

    const rec = el("section", "fl-hist");
    rec.append(el("h3", null, "Recorrido sugerido (10 minutos)"));
    RECORRIDO.forEach(([p, t], i) => {
      const it = el("div", "fl-hist-item");
      it.append(el("div", "fl-hist-l2", i + 1 + ". " + p));
      it.append(el("div", "fl-hist-nota", t));
      rec.append(it);
    });
    c.append(rec);
  };

  const actualizarProgreso = () => {
    const p = c.querySelector("[data-progreso]");
    if (p) p.textContent = progreso;
  };

  const h = enCambios(c, () => !trabajando && pintar(), ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:demo-cambio"]);
  pintar();
  return h;
}
