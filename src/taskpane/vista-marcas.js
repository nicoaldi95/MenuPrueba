/*
 * AuditX — Marcas de Auditoría (M1-02)
 * Se selecciona una celda en la hoja y se toca la marca: queda escrita (roja, en negrita) y su ubicación se anota sola en el resumen.
 */

import flujo from "./flujo.js";
import marcas, { HOJA_RESUMEN, MAX_MARCAS, MAX_UBICACIONES, LARGO_NOMBRE } from "./marcas.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";
import { avisoHoja as avisoDeHoja } from "./vista-sinc.js";

/* global window */

const URL_VIDEO = "https://www.auditool.org/blog/webinars1/video/r-marcas-de-auditoria";

export function montarMarcas(c) {
  const f = { editando: null, nueva: false, simbolo: "", nombre: "", quitando: null, pendiente: null };
  let aviso = null;
  let ocupado = false;
  const yo = () => flujo.usuarioActual();

  const poner = async (m, reemplazar = false) => {
    if (ocupado) return;
    ocupado = true;
    const u = yo();
    const r = await marcas.ponerEnCelda(m.id, { reemplazar, por: u && u.id });
    ocupado = false;
    if (r.confirmar) {
      f.pendiente = { id: m.id, celda: r.celda, previo: r.previo };
      aviso = null;
    } else {
      f.pendiente = null;
      aviso = r.ok
        ? { texto: "Marca «" + m.nombre + "» puesta en " + r.hoja + "!" + r.celda + "." + (r.llena ? " La lista de ubicaciones de esta marca está llena (" + MAX_UBICACIONES + ")." : ""), tipo: "ok" }
        : { texto: r.error, tipo: "error" };
    }
    pintar();
  };

  const formulario = () => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = "form-marca";
    s.append(el("strong", "fm-tarjeta-t", f.nueva ? "Agregar una marca" : "Cambiar la marca"));
    const sim = campo({ id: "mk-simbolo", etiqueta: "Símbolo (un solo carácter) *", valor: f.simbolo });
    sim.ctrl.addEventListener("input", () => {
      const a = Array.from(sim.valor());
      if (a.length > 1) {
        sim.ctrl.value = a[0];
        aviso = { texto: "La marca de auditoría solo puede contener un caractér", tipo: "aviso" };
      }
      f.simbolo = sim.ctrl.value;
    });
    const nom = campo({ id: "mk-nombre", etiqueta: "Nombre de la marca *", valor: f.nombre });
    nom.ctrl.maxLength = LARGO_NOMBRE;
    nom.ctrl.addEventListener("input", () => (f.nombre = nom.valor()));
    const acc = el("div", "fm-acciones");
    const g = el("button", "fl-btn", "Guardar la marca");
    g.type = "button";
    g.dataset.accion = "guardar-marca";
    g.addEventListener("click", async () => {
      const u = yo();
      const r = await marcas.guardarMarca({ simbolo: f.simbolo, nombre: f.nombre }, { por: u && u.id, id: f.nueva ? "" : f.editando });
      if (r.ok) {
        aviso = { texto: "Se actualizó la marca de auditoría con éxito.", tipo: "ok" };
        f.editando = null;
        f.nueva = false;
      } else aviso = { texto: r.error, tipo: "error" };
      pintar();
    });
    const x = el("button", "fl-btn fl-btn-sec", "Cancelar");
    x.type = "button";
    x.dataset.accion = "cancelar-marca";
    x.addEventListener("click", () => {
      f.editando = null;
      f.nueva = false;
      pintar();
    });
    acc.append(g, x);
    s.append(sim.nodo, nom.nodo, acc);
    return s;
  };

  const fila = (m) => {
    const t = el("div", "fm-tarjeta mk-marca");
    t.dataset.id = m.id;
    const cab = el("div", "mk-cab");
    const b = el("button", "mk-simbolo", m.simbolo);
    b.type = "button";
    b.title = "Poner esta marca en la celda seleccionada";
    b.dataset.accion = "poner";
    b.addEventListener("click", () => poner(m));
    const info = el("div", "mk-info");
    info.append(el("strong", null, m.nombre), el("span", "fm-ayuda", "Usada " + m.usos + " vez/veces · " + m.ubicaciones.length + " ubicación(es)"));
    cab.append(b, info);
    t.append(cab);
    if (f.pendiente && f.pendiente.id === m.id) {
      const p = el("div", "fm-acciones");
      t.append(mensaje("La celda " + f.pendiente.celda + " ya tiene «" + String(f.pendiente.previo).slice(0, 60) + "». ¿La reemplazo por la marca?", "aviso"));
      const si = el("button", "fl-btn", "Sí, reemplazar");
      si.type = "button";
      si.dataset.accion = "reemplazar";
      si.addEventListener("click", () => poner(m, true));
      const no = el("button", "fl-btn fl-btn-sec", "No");
      no.type = "button";
      no.dataset.accion = "no-reemplazar";
      no.addEventListener("click", () => {
        f.pendiente = null;
        pintar();
      });
      p.append(si, no);
      t.append(p);
    }
    const acc = el("div", "fm-acciones");
    const ed = el("button", "fl-btn fl-btn-sec", "Cambiar");
    ed.type = "button";
    ed.dataset.accion = "editar";
    ed.addEventListener("click", () => {
      f.editando = m.id;
      f.nueva = false;
      f.simbolo = m.simbolo;
      f.nombre = m.nombre;
      aviso = null;
      pintar();
    });
    acc.append(ed);
    if (!m.predefinida) {
      const q = el("button", "fl-btn fl-btn-sec", f.quitando === m.id ? "¿Seguro? Quitar" : "Quitar");
      q.type = "button";
      q.dataset.accion = "quitar";
      q.addEventListener("click", async () => {
        if (f.quitando !== m.id) {
          f.quitando = m.id;
          pintar();
          return;
        }
        const u = yo();
        const r = await marcas.quitarMarca(m.id, { por: u && u.id });
        f.quitando = null;
        aviso = r.ok ? { texto: "Marca quitada.", tipo: "ok" } : { texto: r.error, tipo: "error" };
        pintar();
      });
      acc.append(q);
    }
    t.append(acc);
    if (m.ubicaciones.length) {
      const d = el("details", "mk-ubic");
      d.append(el("summary", null, "Dónde se usó"));
      m.ubicaciones.forEach((u) => d.append(el("p", "fm-ayuda", u.replace("\n", " · "))));
      t.append(d);
    }
    return t;
  };

  const hojaAviso = avisoDeHoja("MARCAS");
  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M1-02"), el("span", "fl-nombre", "Marcas de Auditoría"));
    c.append(h, selectorUsuario(), hojaAviso);
    const v = el("a", "fm-enlace", "Ver el video explicativo");
    v.href = URL_VIDEO;
    v.target = "_blank";
    v.rel = "noopener";
    c.append(v, el("p", "fm-ayuda", "Seleccione una celda en la hoja y toque el símbolo de la marca: queda escrita en rojo y en negrita, y su ubicación se anota sola en el resumen."));
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));
    if (f.editando || f.nueva) c.append(formulario());

    const lista = el("section", "fl-hist");
    lista.dataset.seccion = "lista-marcas";
    const def = marcas.definidas();
    lista.append(el("h3", "fl-sub", "Marcas (" + def.length + " de " + MAX_MARCAS + ")"));
    def.forEach((m) => lista.append(fila(m)));
    const acc = el("div", "fm-acciones");
    const nueva = el("button", "fl-btn fl-btn-sec", "Agregar una marca");
    nueva.type = "button";
    nueva.dataset.accion = "nueva";
    nueva.disabled = marcas.libres() === 0;
    nueva.addEventListener("click", () => {
      f.nueva = true;
      f.editando = null;
      f.simbolo = "";
      f.nombre = "";
      aviso = null;
      pintar();
    });
    const reg = el("button", "fl-btn fl-btn-sec", "Registrar la celda seleccionada");
    reg.type = "button";
    reg.dataset.accion = "registrar";
    reg.title = "Si ya escribió una marca a mano en la celda, anota su ubicación en el resumen";
    reg.addEventListener("click", async () => {
      const u = yo();
      const r = await marcas.registrarCeldaSeleccionada({ por: u && u.id });
      aviso = r.ok ? { texto: r.nueva ? "Se anotó " + r.hoja + "!" + r.celda + " en «" + r.marca.nombre + "»." : "Esa celda ya estaba anotada.", tipo: "ok" } : { texto: r.error, tipo: "error" };
      pintar();
    });
    acc.append(nueva, reg);
    lista.append(acc);
    c.append(lista);

    const hoja = el("section", "fl-hist");
    hoja.dataset.seccion = "hoja";
    hoja.append(el("h3", "fl-sub", "Resumen de marcas"), el("p", "fm-ayuda", marcas.totalUbicaciones() + " ubicación(es) anotadas. Crea o actualiza la hoja «" + HOJA_RESUMEN + "»."));
    const bh = el("button", "fl-btn", "Llevar a la hoja «" + HOJA_RESUMEN + "»");
    bh.type = "button";
    bh.dataset.accion = "llevar";
    bh.addEventListener("click", async () => {
      const x = await marcas.llevarAHoja();
      aviso = x.ok
        ? { texto: (x.creada ? "Se creó la hoja «" + HOJA_RESUMEN + "» con su plantilla. " : "") + "Resumen actualizado (" + x.total + " ubicación(es)).", tipo: "ok" }
        : { texto: x.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo escribir en la hoja: " + (x.error || ""), tipo: "error" };
      pintar();
    });
    hoja.append(bh);
    c.append(hoja);
  };

  pintar();
  return enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:marcas-cambio"]);
}
