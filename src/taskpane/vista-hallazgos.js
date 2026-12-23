/*
 * AuditX — Agregar un nuevo hallazgo (M7-01) y Planes de acción (M7-03)
 * Los hallazgos y sus planes se guardan en el complemento; «Llevar a la planilla» crea la hoja de la etapa y desde ahí quedan en los dos sentidos.
 */

import flujo from "./flujo.js";
import hallazgos, { ETAPAS, NIVELES, INFORMADO, ESTADOS_PLAN, MAX_POR_ETAPA, etapaDe, DIAS_REVISION } from "./hallazgos.js";
import sumarias from "./sumarias.js";
import { CATALOGO } from "./catalogo.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";
import { avisoHoja as avisoPlanilla } from "./vista-sinc.js";

/* global window, document */

const URL_VIDEO = "https://www.auditool.org/blog/webinars1/video/t-agregar-hallazgos-y-o-planes-de-accion";
const ELIJA = "Elija…";
const vacio = (v) => (v === ELIJA ? "" : v);
const AREAS = sumarias.SUMARIAS.map((s) => s.nombre);
const PTS = CATALOGO.map((c) => c.hoja).filter(Boolean);

let paraPlan = null; // {etapa, id}: lo deja «Agregar y definir plan de acción» para abrir Planes de acción con ese hallazgo
export const elegirParaPlan = (etapa, id) => (paraPlan = { etapa, id });

const yo = () => flujo.usuarioActual();
/* Un aviso por planilla; se crean una vez por pantalla para que el mensaje no se pierda al repintar. */
const avisosPlanillas = () => ETAPAS.map((e) => avisoPlanilla(e.sinc));
const recorte = (s, n = 90) => (String(s || "").length > n ? String(s).slice(0, n - 1) + "…" : String(s || ""));

function encabezado(c, codigo, nombre) {
  c.textContent = "";
  c.classList.add("fl");
  const h = el("div", "fl-tit");
  h.append(el("span", "fl-codigo", codigo), el("span", "fl-nombre", nombre));
  c.append(h, selectorUsuario());
  const v = el("a", "fm-enlace", "Ver el video explicativo");
  v.href = URL_VIDEO;
  v.target = "_blank";
  v.rel = "noopener";
  c.append(v);
}
const bloque = (titulo, ...hijos) => {
  const s = el("section", "fm-tarjeta");
  s.append(el("strong", "fm-tarjeta-t", titulo), ...hijos);
  return s;
};
const select = (id, etiqueta, lista, valor, alCambiar, ayuda = "") => {
  const k = campo({ id, etiqueta, tipo: "select", opciones: [ELIJA, ...lista], valor: valor || ELIJA, ayuda });
  k.ctrl.addEventListener("change", () => alCambiar(vacio(k.valor())));
  return k;
};
const texto = (id, etiqueta, valor, alCambiar, tipo = "text", ayuda = "") => {
  const k = campo({ id, etiqueta, tipo, valor, ayuda });
  k.ctrl.addEventListener("input", () => alCambiar(k.valor()));
  return k;
};
const etapas = (valor, alCambiar) => {
  const caja = el("div", "rs-marcas");
  ETAPAS.forEach((e) => {
    const l = el("label", "fm-check");
    const r = document.createElement("input");
    r.type = "radio";
    r.name = "hz-etapa";
    r.checked = valor === e.id;
    r.dataset.campo = "etapa:" + e.id;
    r.addEventListener("change", () => alCambiar(e.id));
    l.append(r, el("span", null, e.id));
    caja.append(l);
  });
  return caja;
};
const datalist = (id, lista) => {
  const dl = document.createElement("datalist");
  dl.id = id;
  lista.forEach((p) => {
    const o = document.createElement("option");
    o.value = p;
    dl.append(o);
  });
  return dl;
};

/* ==================================================================== M7-01 */
export function montarHallazgo(c) {
  const vacioH = () => ({ etapa: "", fecha: hallazgos.hoy(), area: "", descripcion: "", causa: "", efecto: "", recomendacion: "", nivel: "", informado: "", refPT: "", estado: "", tipo: "Contables" });
  const f = { d: vacioH(), editando: null, quitando: null, listaEtapa: "" };
  const b = hallazgos.tomarBorrador();
  if (b) Object.assign(f.d, b);
  f.listaEtapa = f.d.etapa;
  let aviso = b ? { texto: "Se llenaron algunos datos desde el riesgo que acaba de evaluar. Complete el resto.", tipo: "aviso" } : null;
  let avisoHoja = null;
  let ocupado = false;
  const planillas = avisosPlanillas();

  const limpiar = () => {
    f.d = vacioH();
    f.editando = null;
  };

  const guardar = async (conPlan) => {
    if (ocupado) return;
    ocupado = true;
    const u = yo();
    const r = await hallazgos.guardarHallazgo(f.d, { por: u && u.id, id: f.editando || "" });
    ocupado = false;
    if (!r.ok) {
      aviso = { texto: r.error, tipo: "error" };
      pintar();
      return;
    }
    const h = r.hallazgo;
    f.listaEtapa = h.etapa;
    const cambio = !!f.editando;
    limpiar();
    if (conPlan) {
      elegirParaPlan(h.etapa, h.id);
      window.AuditX && window.AuditX.panel && window.AuditX.panel.irA("planes");
      return;
    }
    aviso = { texto: "Se " + (cambio ? "actualizó" : "agregó") + " con éxito el hallazgo n.º " + h.numero + " de " + h.etapa + ".", tipo: "ok" };
    pintar();
  };

  const formulario = () => {
    const d = f.d;
    const sec = el("div", "rs-form");
    sec.dataset.seccion = "form-hallazgo";
    const fe = texto("hz-fecha", "Fecha del hallazgo *", d.fecha, (v) => (d.fecha = v), "date");
    const us = campo({ id: "hz-usuario", etiqueta: "Usuario", valor: (f.editando && hallazgos.obtener(f.editando) ? hallazgos.obtener(f.editando).usuario : (yo() && yo().nombre) || ""), deshabilitado: true });
    sec.append(bloque("1. ¿En qué etapa se encontró?", etapas(d.etapa, (v) => (d.etapa = v)), fe.nodo, us.nodo));

    const ar = texto("hz-area", "Área / Sumaria *", d.area, (v) => (d.area = v), "text", "Escoja una sumaria de la lista o escriba el área.");
    ar.ctrl.setAttribute("list", "hz-areas");
    const ds = texto("hz-descripcion", "Descripción *", d.descripcion, (v) => (d.descripcion = v), "textarea");
    const ca = texto("hz-causa", "Causa *", d.causa, (v) => (d.causa = v), "textarea");
    const ef = texto("hz-efecto", "Efecto (riesgo) *", d.efecto, (v) => (d.efecto = v), "textarea");
    const re = texto("hz-recomendacion", "Recomendaciones *", d.recomendacion, (v) => (d.recomendacion = v), "textarea");
    sec.append(bloque("2. El hallazgo", ar.nodo, datalist("hz-areas", AREAS), ds.nodo, ca.nodo, ef.nodo, re.nodo));

    const ni = select("hz-nivel", "Nivel del riesgo *", NIVELES, d.nivel, (v) => (d.nivel = v));
    const inf = select("hz-informado", "¿Se informó a la administración? *", INFORMADO, d.informado, (v) => {
      d.informado = v;
      if (!hallazgos.estadosPara(v).includes(d.estado)) d.estado = v === "NO" ? "No informado" : "";
      pintar();
    });
    const es = select("hz-estado", "Estado *", hallazgos.estadosPara(d.informado), d.estado, (v) => (d.estado = v), d.informado ? "" : "Primero diga si se informó a la administración.");
    const pt = texto("hz-refpt", "Referencia al papel de trabajo (Ref. PT) *", d.refPT, (v) => (d.refPT = v));
    pt.ctrl.setAttribute("list", "hz-pts");
    const tipo = el("label", "fm-check");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = d.tipo === "Controles";
    cb.dataset.campo = "hz-tipo";
    cb.addEventListener("change", () => (d.tipo = cb.checked ? "Controles" : "Contables"));
    tipo.append(cb, el("span", null, "Es un hallazgo de controles (si no, es contable)"));
    sec.append(bloque("3. Clasificación", ni.nodo, inf.nodo, es.nodo, pt.nodo, datalist("hz-pts", PTS), tipo));
    return sec;
  };

  const lista = () => {
    const s = el("section", "fl-hist");
    s.dataset.seccion = "lista-hallazgos";
    const e = f.listaEtapa;
    s.append(el("h3", "fl-sub", "Hallazgos ya agregados"));
    const sel = campo({ id: "hz-lista-etapa", etiqueta: "Ver los de la etapa", tipo: "select", opciones: [ELIJA, ...ETAPAS.map((x) => x.id)], valor: e || ELIJA });
    sel.ctrl.addEventListener("change", () => {
      f.listaEtapa = vacio(sel.valor());
      avisoHoja = null;
      pintar();
    });
    s.append(sel.nodo);
    if (!e) {
      const r = hallazgos.resumen();
      s.append(el("p", "fm-ayuda", r.total + " hallazgo(s) en total: " + ETAPAS.map((x) => x.id + " " + r.porEtapa[x.id]).join(" · ") + "."));
      return s;
    }
    const l = hallazgos.deEtapa(e);
    s.append(el("p", "fm-ayuda", l.length + " de " + MAX_POR_ETAPA + " en " + e + "."));
    l.forEach((h) => {
      const t = el("div", "fm-tarjeta");
      t.dataset.id = h.id;
      const cab = el("div", "fm-tarjeta-t");
      const pill = el("span", "rs-pill", h.nivel);
      pill.dataset.eval = h.nivel === "CRÍTICO" || h.nivel === "ALTO" ? "Significativo" : "Normal";
      cab.append(el("strong", null, "N.º " + h.numero + " · " + recorte(h.area, 40)), pill);
      t.append(cab, el("p", "fm-ayuda", recorte(h.descripcion, 140) + " · " + (h.plan && h.plan.accion ? "Con plan de acción" : "Sin plan de acción")));
      const acc = el("div", "fm-acciones");
      const mk = (txt, accion, fn, sec = true) => {
        const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), txt);
        b.type = "button";
        b.dataset.accion = accion;
        b.addEventListener("click", fn);
        acc.append(b);
      };
      mk("Cambiar", "editar", () => {
        f.editando = h.id;
        f.d = { ...vacioH(), ...h };
        aviso = null;
        pintar();
      });
      mk("Plan de acción", "plan", () => {
        elegirParaPlan(h.etapa, h.id);
        window.AuditX && window.AuditX.panel && window.AuditX.panel.irA("planes");
      });
      const u = yo();
      if (u && hallazgos.puedeQuitar(h, u.id))
        mk(f.quitando === h.id ? "¿Seguro? Quitar" : "Quitar", "quitar", async () => {
          if (f.quitando !== h.id) {
            f.quitando = h.id;
            pintar();
            return;
          }
          const r = await hallazgos.quitarHallazgo(h.id, { por: u.id });
          f.quitando = null;
          if (f.editando === h.id) limpiar();
          aviso = r.ok ? { texto: "Hallazgo quitado. Si la planilla ya existe, se borra sola.", tipo: "ok" } : { texto: r.error, tipo: "error" };
          pintar();
        });
      t.append(acc);
      s.append(t);
    });
    const hoja = el("div", "fm-acciones");
    const e1 = etapaDe(e);
    const bh = el("button", "fl-btn", "Llevar a la planilla «" + e1.hoja + "»");
    bh.type = "button";
    bh.dataset.accion = "llevar";
    bh.addEventListener("click", async () => {
      const x = await hallazgos.llevarAHoja(e);
      avisoHoja = x.ok
        ? { texto: (x.creada ? "Se creó la hoja «" + x.hoja + "» con su plantilla. " : "") + "Se llevaron " + x.filas + " hallazgo(s) a la hoja.", tipo: "ok" }
        : { texto: x.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : x.motivo === "bloqueada" ? x.error : "No se pudo escribir en la hoja: " + (x.error || ""), tipo: "error" };
      pintar();
    });
    hoja.append(bh);
    s.append(el("p", "fm-ayuda", "Después de crearla, la planilla se actualiza sola; lo que escriba a mano en ella se avisa aquí."), hoja);
    if (avisoHoja) s.append(mensaje(avisoHoja.texto, avisoHoja.tipo));
    return s;
  };

  const pintar = () => {
    encabezado(c, "M7-01", "Agregar un nuevo hallazgo");
    c.append(...planillas);
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));
    if (f.editando) c.append(mensaje("Está cambiando un hallazgo que ya existe.", "aviso"));
    c.append(formulario());
    const acc = el("div", "fm-acciones");
    const mk = (t, accion, fn, sec) => {
      const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), t);
      b.type = "button";
      b.dataset.accion = accion;
      b.addEventListener("click", fn);
      acc.append(b);
    };
    mk(f.editando ? "Guardar cambios" : "Agregar hallazgo", "guardar", () => guardar(false));
    mk("Guardar y definir el plan de acción", "guardar-plan", () => guardar(true), true);
    mk(f.editando ? "Cancelar cambio" : "Limpiar", "limpiar", () => {
      limpiar();
      aviso = null;
      pintar();
    }, true);
    c.append(acc, lista());
  };

  pintar();
  return enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:hallazgos-cambio"]);
}

/* ==================================================================== M7-03 */
export function montarPlanes(c) {
  const vacioP = () => ({ responsable: "", cargo: "", accion: "", fechaImpl: "", fechaRevision: "", observaciones: "", estadoPlan: "", nuevaCalificacion: "", redefinir: false, fechaNuevoPlan: "", fechaNuevaRevision: "" });
  const f = { etapa: "", id: "", p: vacioP() };
  if (paraPlan) {
    const h = hallazgos.obtener(paraPlan.id);
    if (h) {
      f.etapa = h.etapa;
      f.id = h.id;
      f.p = { ...vacioP(), ...(h.plan || {}) };
    }
    paraPlan = null;
  }
  let aviso = null;
  let ocupado = false;
  const planillas = avisosPlanillas();

  const elegir = (id) => {
    f.id = id;
    const h = id ? hallazgos.obtener(id) : null;
    f.p = { ...vacioP(), ...((h && h.plan) || {}) };
  };

  const guardar = async () => {
    if (ocupado) return;
    ocupado = true;
    const u = yo();
    const r = await hallazgos.guardarPlan(f.id, f.p, { por: u && u.id });
    ocupado = false;
    aviso = r.ok ? { texto: "Se actualizó la información de planes de acción en la matriz de hallazgos.", tipo: "ok" } : { texto: r.error, tipo: "error" };
    if (r.ok) f.p = { ...vacioP(), ...r.hallazgo.plan };
    pintar();
  };

  const resumenHallazgo = (h) => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = "resumen-hallazgo";
    s.append(el("strong", "fm-tarjeta-t", "El hallazgo"));
    [
      ["Fecha", h.fecha],
      ["Usuario", h.usuario],
      ["Área / Sumaria", h.area],
      ["Descripción", h.descripcion],
      ["Causa", h.causa],
      ["Efecto (riesgo)", h.efecto],
      ["Recomendaciones", h.recomendacion],
      ["Nivel del riesgo", h.nivel],
      ["Informado a la administración", h.informado + " · " + h.estado],
      ["Ref. PT", h.refPT],
      ["Tipo", h.tipo],
    ].forEach(([k, v]) => {
      const p = el("p", "fm-ayuda");
      p.append(el("strong", null, k + ": "), document.createTextNode(String(v || "")));
      s.append(p);
    });
    return s;
  };

  const formularioPlan = () => {
    const p = f.p;
    const sec = el("div", "rs-form");
    sec.dataset.seccion = "form-plan";
    const re = texto("pl-responsable", "Responsable del plan de acción", p.responsable, (v) => (p.responsable = v));
    const ca = texto("pl-cargo", "Cargo del responsable", p.cargo, (v) => (p.cargo = v));
    const ac = texto("pl-accion", "Plan de acción *", p.accion, (v) => (p.accion = v), "textarea");
    sec.append(bloque("1. El plan", re.nodo, ca.nodo, ac.nodo));

    const fi = texto("pl-impl", "Fecha de implementación", p.fechaImpl, () => {}, "date");
    const fr = texto("pl-revision", "Fecha de revisión del plan implementado", p.fechaRevision, (v) => (p.fechaRevision = v), "date", "Se propone " + DIAS_REVISION + " días después de la implementación; puede cambiarla.");
    fi.ctrl.addEventListener("input", () => {
      p.fechaImpl = fi.valor();
      if (hallazgos.fechaValida(p.fechaImpl)) {
        p.fechaRevision = hallazgos.sumarDias(p.fechaImpl, DIAS_REVISION);
        fr.ctrl.value = p.fechaRevision;
      }
    });
    sec.append(bloque("2. Fechas", fi.nodo, fr.nodo));

    const ob = texto("pl-observaciones", "Observaciones del seguimiento", p.observaciones, (v) => (p.observaciones = v), "textarea");
    const ep = select("pl-estado", "Estado del plan de acción", ESTADOS_PLAN, p.estadoPlan, (v) => (p.estadoPlan = v));
    const nc = select("pl-calificacion", "Nueva calificación de riesgo", NIVELES, p.nuevaCalificacion, (v) => (p.nuevaCalificacion = v));
    sec.append(bloque("3. Seguimiento", ob.nodo, ep.nodo, nc.nodo));

    const red = el("label", "fm-check");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = p.redefinir;
    cb.dataset.campo = "pl-redefinir";
    cb.addEventListener("change", () => {
      p.redefinir = cb.checked;
      if (!p.redefinir) {
        p.fechaNuevoPlan = "";
        p.fechaNuevaRevision = "";
      }
      pintar();
    });
    red.append(cb, el("span", null, "Se redefinió el plan de acción"));
    const b4 = bloque("4. Redefinición del plan", red);
    if (p.redefinir) {
      const fn = texto("pl-nuevo-impl", "Nueva fecha de implementación", p.fechaNuevoPlan, () => {}, "date");
      const fs = texto("pl-nuevo-revision", "Nueva fecha de revisión", p.fechaNuevaRevision, (v) => (p.fechaNuevaRevision = v), "date", "No puede ser anterior a la primera fecha de revisión.");
      fn.ctrl.addEventListener("input", () => {
        p.fechaNuevoPlan = fn.valor();
        if (hallazgos.fechaValida(p.fechaNuevoPlan)) {
          p.fechaNuevaRevision = hallazgos.sumarDias(p.fechaNuevoPlan, DIAS_REVISION);
          fs.ctrl.value = p.fechaNuevaRevision;
        }
      });
      b4.append(fn.nodo, fs.nodo);
    }
    sec.append(b4);
    return sec;
  };

  const pintar = () => {
    encabezado(c, "M7-03", "Planes de acción");
    c.append(...planillas);
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));
    c.append(bloque("¿De qué hallazgo?", etapas(f.etapa, (v) => {
      f.etapa = v;
      elegir("");
      aviso = null;
      pintar();
    })));
    if (!f.etapa) {
      c.append(el("p", "fm-ayuda", "Escoja la etapa para ver sus hallazgos."));
      return;
    }
    const l = hallazgos.deEtapa(f.etapa);
    if (!l.length) {
      c.append(mensaje("En la etapa de " + f.etapa + " todavía no hay hallazgos. Agréguelos en «Agregar un nuevo hallazgo».", "aviso"));
      return;
    }
    const rotulo = (h) => "N.º " + h.numero + " · " + recorte(h.descripcion, 60) + (h.plan && h.plan.accion ? " ✔" : "");
    const mapa = new Map(l.map((h) => [rotulo(h), h.id]));
    const act = f.id ? l.find((h) => h.id === f.id) : null;
    const sel = campo({ id: "pl-hallazgo", etiqueta: "Hallazgo *", tipo: "select", opciones: [ELIJA, ...mapa.keys()], valor: act ? rotulo(act) : ELIJA, ayuda: "El ✔ indica que ya tiene plan de acción." });
    sel.ctrl.addEventListener("change", () => {
      elegir(mapa.get(sel.valor()) || "");
      aviso = null;
      pintar();
    });
    c.append(sel.nodo);
    if (!act) {
      c.append(el("p", "fm-ayuda", "Debe seleccionar un hallazgo."));
      return;
    }
    c.append(resumenHallazgo(act), formularioPlan());
    const acc = el("div", "fm-acciones");
    const g = el("button", "fl-btn", "Guardar plan de acción");
    g.type = "button";
    g.dataset.accion = "guardar-plan";
    g.addEventListener("click", guardar);
    const v = el("button", "fl-btn fl-btn-sec", "Ir a los hallazgos");
    v.type = "button";
    v.dataset.accion = "ir-hallazgos";
    v.addEventListener("click", () => window.AuditX && window.AuditX.panel && window.AuditX.panel.irA("hallazgo"));
    acc.append(g, v);
    c.append(acc);
  };

  pintar();
  return enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:hallazgos-cambio"]);
}
