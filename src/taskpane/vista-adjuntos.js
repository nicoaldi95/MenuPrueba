/*
 * AuditX — Adjuntar archivo / Registrar comunicación (M2-11)
 * Camino «Documentación»: registrar un archivo en una carpeta de «Documentos Adjuntos» y dejar su enlace en una celda del papel.
 * Camino «Comunicación»: abre el registro de comunicaciones.
 */

import flujo from "./flujo.js";
import adjuntos, { CARPETAS, esEnlace } from "./adjuntos.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";

/* global window */

const URL_VIDEO = "https://www.auditool.org/blog/webinars1/video/v-adjuntar-evidencia-guardar-comunicacion-y-generar-pdf";
const OTRA = "Otra carpeta…";
const fmtTam = (n) => (!n ? "" : n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB");
const fmtDia = (iso) => {
  const d = new Date(iso);
  return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
};

export function montarAdjuntar(c) {
  const f = { carpeta: CARPETAS[0], otra: "", nombre: "", tamano: 0, enlace: "", descripcion: "", papel: "", texto: "", filtroCarpeta: "" };
  let aviso = null;
  let ultimo = null; // número del adjunto que se va a referenciar
  let refAviso = null;
  let pendiente = null; // { referencia } esperando confirmar el reemplazo
  let celda = null;
  let quitando = null;

  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M2-11"), el("span", "fl-nombre", "Adjuntar archivo / Registrar comunicación"));
    c.append(h, selectorUsuario());
    const yo = flujo.usuarioActual();

    /* --- qué quiere hacer --- */
    const que = el("div", "fm-acciones");
    que.dataset.seccion = "que";
    const bDoc = el("button", "fl-btn", "Adjuntar documentación");
    bDoc.type = "button";
    bDoc.dataset.accion = "modo-documentacion";
    const bCom = el("button", "fl-btn fl-btn-sec", "Registrar comunicación");
    bCom.type = "button";
    bCom.dataset.accion = "modo-comunicacion";
    bCom.addEventListener("click", () => window.AuditX && window.AuditX.panel && window.AuditX.panel.irA("comunicaciones"));
    que.append(bDoc, bCom);
    c.append(que);
    c.append(el("p", "fm-ayuda", "Registre el archivo de soporte en su carpeta del proyecto y, si quiere, deje el enlace en una celda del papel. El archivo no se copia desde el complemento: usted lo guarda en la carpeta indicada (o pega aquí su enlace de OneDrive/SharePoint)."));
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));

    /* --- formulario --- */
    const form = el("div", "fm-tarjeta");
    form.dataset.seccion = "form-adjuntar";
    const carpeta = campo({ id: "adj-carpeta", etiqueta: "Carpeta de «Documentos Adjuntos»", tipo: "select", opciones: [...CARPETAS, OTRA], valor: f.carpeta });
    const otra = campo({ id: "adj-otra", etiqueta: "Nombre de la otra carpeta", valor: f.otra });
    otra.nodo.hidden = f.carpeta !== OTRA;
    carpeta.ctrl.addEventListener("change", () => {
      f.carpeta = carpeta.valor();
      otra.nodo.hidden = f.carpeta !== OTRA;
    });
    otra.ctrl.addEventListener("input", () => (f.otra = otra.valor()));
    const archivo = campo({ id: "adj-archivo", etiqueta: "Archivo", tipo: "file" });
    archivo.ctrl.className = "fm-texto";
    const nombre = campo({ id: "adj-nombre", etiqueta: "Nombre del archivo", valor: f.nombre, ayuda: "Se llena solo al elegir el archivo; también puede escribirlo." });
    archivo.ctrl.addEventListener("change", () => {
      const x = archivo.ctrl.files && archivo.ctrl.files[0];
      if (x) {
        f.nombre = x.name;
        f.tamano = x.size;
        nombre.ctrl.value = x.name;
      }
    });
    nombre.ctrl.addEventListener("input", () => {
      f.nombre = nombre.valor();
      f.tamano = 0;
    });
    const enlace = campo({ id: "adj-enlace", etiqueta: "Enlace (opcional)", valor: f.enlace, ayuda: "Si ya lo subió a OneDrive o SharePoint, pegue el enlace. Si lo deja vacío se usa «Documentos Adjuntos\\carpeta\\archivo»." });
    enlace.ctrl.addEventListener("input", () => (f.enlace = enlace.valor()));
    const desc = campo({ id: "adj-descripcion", etiqueta: "Descripción (opcional)", tipo: "textarea", valor: f.descripcion });
    desc.ctrl.addEventListener("input", () => (f.descripcion = desc.valor()));
    const papeles = flujo.papeles();
    const papel = campo({ id: "adj-papel", etiqueta: "Papel de trabajo relacionado (opcional)", tipo: "select", opciones: ["Ninguno", ...papeles.map((p) => p.id)], valor: f.papel || "Ninguno" });
    papel.ctrl.addEventListener("change", () => (f.papel = papel.valor() === "Ninguno" ? "" : papel.valor()));
    const ir = el("button", "fl-btn", "Adjuntar");
    ir.type = "button";
    ir.dataset.accion = "adjuntar";
    ir.addEventListener("click", async () => {
      const car = f.carpeta === OTRA ? f.otra.trim() : f.carpeta;
      ir.disabled = true;
      const r = await adjuntos.crear({ carpeta: car, nombre: f.nombre, tamano: f.tamano, enlace: f.enlace, descripcion: f.descripcion, papel: f.papel }, { por: yo && yo.id });
      ir.disabled = false;
      if (!r.ok) {
        aviso = { texto: r.error, tipo: "error" };
        pintar();
        return;
      }
      aviso = { texto: "Se registró «" + r.adjunto.nombre + "» en «" + r.adjunto.carpeta + "»." + (r.repetido ? " Ya había un archivo con ese nombre en esa carpeta: revise que no esté duplicado." : "") + (f.enlace ? "" : " Guarde el archivo en: " + r.adjunto.enlaceFinal), tipo: r.repetido ? "aviso" : "ok" };
      ultimo = r.adjunto.no;
      refAviso = null;
      pendiente = null;
      celda = null;
      f.nombre = "";
      f.tamano = 0;
      f.enlace = "";
      f.descripcion = "";
      pintar();
    });
    form.append(carpeta.nodo, otra.nodo, archivo.nodo, nombre.nodo, enlace.nodo, desc.nodo, papel.nodo, ir);
    c.append(form);

    /* --- referenciar en el papel --- */
    const adj = ultimo ? adjuntos.obtener(ultimo) : null;
    if (adj) c.append(bloqueReferencia(adj, yo));

    /* --- lista --- */
    const sec = el("section", "fl-hist");
    sec.dataset.seccion = "lista-adjuntos";
    sec.append(el("h3", null, "Archivos adjuntos (" + adjuntos.total() + ")"));
    const fc = campo({ id: "adj-f-carpeta", etiqueta: "Carpeta", tipo: "select", opciones: ["Todas", ...CARPETAS], valor: f.filtroCarpeta || "Todas" });
    const ft = campo({ id: "adj-f-texto", etiqueta: "Buscar", valor: f.texto });
    ft.ctrl.type = "search";
    sec.append(fc.nodo, ft.nodo);
    const zona = el("div", "es-lista");
    sec.append(zona);
    const dibujar = () => {
      zona.textContent = "";
      const items = adjuntos.lista({ texto: f.texto, carpeta: f.filtroCarpeta });
      if (!items.length) zona.append(el("p", "fl-vacio", adjuntos.total() ? "No hay archivos con ese filtro." : "Todavía no hay archivos adjuntos."));
      items.forEach((a) => {
        const it = el("div", "fm-tarjeta");
        it.dataset.adjunto = String(a.no);
        const t = el("div", "fm-tarjeta-t");
        t.append(el("strong", null, a.nombre), el("span", "fl-estado", a.carpeta));
        it.append(t);
        it.append(el("div", "fm-ayuda", [fmtDia(a.registro.fecha), a.registro.por.nombre, fmtTam(a.tamano), a.papel ? "Papel " + a.papel : ""].filter(Boolean).join(" · ")));
        if (a.descripcion) it.append(el("div", "fm-ayuda", a.descripcion));
        if (esEnlace(a.enlaceFinal)) {
          const l = el("a", "fm-ayuda", a.enlaceFinal);
          l.href = a.enlaceFinal;
          l.target = "_blank";
          l.rel = "noopener";
          it.append(l);
        } else it.append(el("div", "fm-ayuda", "Ruta: " + a.enlaceFinal));
        if (a.referencias.length) it.append(el("div", "fm-ayuda", "Referenciado en: " + a.referencias.map((r) => r.hoja + "!" + r.celda).join(", ")));
        const acc = el("div", "fm-acciones");
        const br = el("button", "fl-btn fl-btn-sec", "Referenciar en un papel");
        br.type = "button";
        br.dataset.accion = "referenciar-este";
        br.addEventListener("click", () => {
          ultimo = a.no;
          refAviso = null;
          pendiente = null;
          celda = null;
          pintar();
        });
        acc.append(br);
        if (adjuntos.puedeQuitar(a, yo && yo.id)) {
          if (quitando === a.no) {
            const si = el("button", "fl-btn", "Sí, quitar del registro");
            si.type = "button";
            si.dataset.accion = "quitar-confirmar";
            si.addEventListener("click", async () => {
              const r = await adjuntos.quitar(a.no, { por: yo && yo.id });
              quitando = null;
              if (ultimo === a.no) ultimo = null;
              aviso = r.ok ? { texto: "Se quitó «" + a.nombre + "» del registro (el archivo no se borra).", tipo: "ok" } : { texto: r.error, tipo: "error" };
              pintar();
            });
            const no = el("button", "fl-btn fl-btn-sec", "Cancelar");
            no.type = "button";
            no.addEventListener("click", () => {
              quitando = null;
              dibujar();
            });
            acc.append(si, no);
          } else {
            const q = el("button", "fl-btn fl-btn-sec", "Quitar del registro");
            q.type = "button";
            q.dataset.accion = "quitar";
            q.addEventListener("click", () => {
              quitando = a.no;
              dibujar();
            });
            acc.append(q);
          }
        }
        it.append(acc);
        zona.append(it);
      });
    };
    fc.ctrl.addEventListener("change", () => {
      f.filtroCarpeta = fc.valor() === "Todas" ? "" : fc.valor();
      dibujar();
    });
    ft.ctrl.addEventListener("input", () => {
      f.texto = ft.valor();
      dibujar();
    });
    dibujar();
    c.append(sec);
    const p = el("p", "fm-ayuda");
    const a = el("a", null, "Ver el video explicativo");
    a.href = URL_VIDEO;
    a.target = "_blank";
    a.rel = "noopener";
    p.append(a);
    c.append(p);
  };

  function bloqueReferencia(adj, yo) {
    const b = el("div", "fm-tarjeta");
    b.dataset.seccion = "referenciar";
    const t = el("div", "fm-tarjeta-t");
    t.append(el("strong", null, "Dejar el enlace en el papel"));
    b.append(t);
    b.append(el("p", "fm-ayuda", "Archivo: " + adj.nombre + ". Seleccione en Excel la celda del papel donde quiere el enlace y escriba el nombre de la referencia."));
    const ref = campo({ id: "adj-referencia", etiqueta: "Nombre de la referencia", valor: "" });
    const info = el("p", "fm-ayuda");
    info.dataset.dato = "celda";
    if (celda) info.textContent = celda.ok ? "Celda seleccionada: " + celda.hoja + "!" + celda.celda : celda.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede dejar el enlace en una celda." : "No se pudo leer la celda seleccionada.";
    const ver = el("button", "fl-btn fl-btn-sec", "Ver celda seleccionada");
    ver.type = "button";
    ver.dataset.accion = "ver-celda";
    ver.addEventListener("click", async () => {
      celda = await adjuntos.celdaSeleccionada();
      info.textContent = celda.ok ? "Celda seleccionada: " + celda.hoja + "!" + celda.celda : celda.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede dejar el enlace en una celda." : "No se pudo leer la celda seleccionada.";
    });
    const zonaAviso = el("div");
    if (refAviso) zonaAviso.append(mensaje(refAviso.texto, refAviso.tipo));
    const hacer = async (reemplazar) => {
      const r = await adjuntos.referenciar(adj.no, { referencia: ref.valor() || (pendiente && pendiente.referencia), reemplazar, por: yo && yo.id });
      if (r.confirmar) {
        pendiente = { referencia: ref.valor() };
        refAviso = { texto: r.error + " Si sigue, se reemplaza por el enlace.", tipo: "aviso" };
      } else if (r.ok) {
        pendiente = null;
        refAviso = { texto: "Se dejó el enlace «" + (ref.valor() || "") + "» en " + r.hoja + "!" + r.celda + ".", tipo: "ok" };
      } else {
        pendiente = null;
        refAviso = { texto: r.error || "No se pudo dejar el enlace.", tipo: r.motivo === "fuera-de-excel" ? "aviso" : "error" };
      }
      const guardado = ref.valor();
      pintar();
      const nuevo = c.querySelector("[data-campo=adj-referencia]");
      if (nuevo) nuevo.value = guardado;
    };
    const ir = el("button", "fl-btn", "Dejar el enlace en la celda");
    ir.type = "button";
    ir.dataset.accion = "referenciar";
    ir.addEventListener("click", () => hacer(false));
    const acc = el("div", "fm-acciones");
    acc.append(ver, ir);
    if (pendiente) {
      const rep = el("button", "fl-btn", "Sí, reemplazar el contenido");
      rep.type = "button";
      rep.dataset.accion = "referenciar-reemplazar";
      rep.addEventListener("click", () => hacer(true));
      acc.append(rep);
    }
    b.append(ref.nodo, info, acc, zonaAviso);
    return b;
  }

  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config"]);
  pintar();
  return h;
}
