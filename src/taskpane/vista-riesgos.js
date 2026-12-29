/*
 * AuditX — Asignar Nuevo Riesgo o Transacción Significativa (M4-05)
 * Dos pestañas, como el formulario original: «Riesgo de negocio / fraude» y «Transacción significativa».
 * Lo que se guarda aquí se lleva a las hojas «MR-RN» y «MR-TS» con el botón de cada pestaña.
 */

import flujo from "./flujo.js";
import riesgos, { ESCALA, EVALUACIONES, PROCEDIMIENTOS, ORIGENES, FACTORES, ASEVERACIONES_RN, ASEVERACIONES_TS, MARCAS_TS, PRUEBAS, PROCESOS, FASES, SI_NO, HOJA_RN, HOJA_TS, MAX_NEGOCIO } from "./riesgos.js";
import biblioteca, { INDUSTRIAS } from "./biblioteca.js";
import hallazgos from "./hallazgos.js";
import { CATALOGO } from "./catalogo.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";
import { avisoHoja as avisoMatriz } from "./vista-sinc.js";

/* global window, document */

const URL_VIDEO = "https://www.auditool.org/webinars1/video/video-p-agregar-riesgos-de-negocio-y-de-transacciones-significativas";
const TODAS = "Todas";
const ELIJA = "Elija…";
const SUGERENCIAS_PT = CATALOGO.map((c) => c.hoja).filter(Boolean);

const vacioNegocio = () => ({ cuenta: "", riesgo: "", descripcion: "", categoria: "", ciclo: "", bibliotecaId: "", procedimiento: "", origen: "", aseveraciones: [], factores: [], consideraciones: "", prob: "", impacto: "", evaluacion: "", controles: "", afecta: "", refPT: "", enfoque: "", proceso: "", fase: "" });
const vacioTransaccion = () => ({ cuenta: "", procedimiento: "", origen: "", aseveraciones: [], marcas: [], pruebas: "", factores: [], consideraciones: "", prob: "", impacto: "", evaluacion: "", refPT: "", enfoque: "", proceso: "", fase: "" });
const vacio = (v) => (v === ELIJA ? "" : v);

export function montarRiesgos(c) {
  const f = { pestana: "negocio", editando: null, b: vacioNegocio(), t: vacioTransaccion(), bib: { industria: biblioteca.industriaDelEncargo() || "", ciclo: "", categoria: "", riesgo: "" }, tocoEval: false, quitando: null };
  let aviso = null;
  let avisoHoja = null;
  const matrices = [avisoMatriz("MR-RN"), avisoMatriz("MR-TS")]; // avisos «La hoja tiene cambios»
  let ocupado = false;

  // desde las matrices «MR-RN» y «MR-TS»: abrir una pestaña o un registro para cambiarlo
  const pedido = riesgos.tomarFormulario();
  if (pedido) {
    f.pestana = pedido.pestana;
    const r = pedido.id && (pedido.pestana === "negocio" ? riesgos.obtenerNegocio(pedido.id) : riesgos.obtenerTransaccion(pedido.id));
    if (r) {
      f.editando = r.id;
      f.tocoEval = true;
      if (pedido.pestana === "negocio") f.b = { ...vacioNegocio(), ...r };
      else f.t = { ...vacioTransaccion(), ...r };
    }
  }

  const dato = () => (f.pestana === "negocio" ? f.b : f.t);
  const yo = () => flujo.usuarioActual();

  /* ---- controles ---- */
  const marcas = (lista, seleccion, alCambiar, id) => {
    const caja = el("div", "rs-marcas");
    lista.forEach((o) => {
      const l = el("label", "fm-check");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = seleccion.includes(o);
      cb.dataset.campo = id + ":" + o;
      cb.addEventListener("change", () => {
        const s = new Set(seleccion);
        cb.checked ? s.add(o) : s.delete(o);
        seleccion = lista.filter((x) => s.has(x));
        alCambiar(seleccion);
      });
      l.append(cb, el("span", null, o));
      caja.append(l);
    });
    return caja;
  };
  const opciones = (lista, valor, alCambiar, id) => {
    const caja = el("div", "rs-marcas");
    lista.forEach((o) => {
      const l = el("label", "fm-check");
      const r = document.createElement("input");
      r.type = "radio";
      r.name = "rs-" + id;
      r.checked = valor === o;
      r.dataset.campo = id + ":" + o;
      r.addEventListener("change", () => alCambiar(o));
      l.append(r, el("span", null, o));
      caja.append(l);
    });
    return caja;
  };
  const bloque = (titulo, ...hijos) => {
    const s = el("section", "fm-tarjeta");
    s.append(el("strong", "fm-tarjeta-t", titulo), ...hijos);
    return s;
  };
  const select = (id, etiqueta, lista, valor, alCambiar) => {
    const k = campo({ id, etiqueta, tipo: "select", opciones: [ELIJA, ...lista], valor: valor || ELIJA });
    k.ctrl.addEventListener("change", () => alCambiar(vacio(k.valor())));
    return k;
  };
  const texto = (id, etiqueta, valor, alCambiar, tipo = "text", ayuda = "") => {
    const k = campo({ id, etiqueta, tipo, valor, ayuda });
    k.ctrl.addEventListener("input", () => alCambiar(k.valor()));
    return k;
  };

  /* ---- evaluación (tabla 5×5 del original) ---- */
  const bloqueEvaluacion = (d) => {
    const resultado = el("strong", "rs-resultado", riesgos.evaluar(d.prob, d.impacto) || "—");
    resultado.dataset.campo = "rs-resultado";
    const ev = campo({ id: "rs-evaluacion", etiqueta: "Evaluación del riesgo", tipo: "select", opciones: [ELIJA, ...EVALUACIONES], valor: d.evaluacion || ELIJA, ayuda: "Se propone «Significativo» cuando el resultado es ALTO o CRÍTICO; usted decide." });
    ev.ctrl.addEventListener("change", () => {
      d.evaluacion = vacio(ev.valor());
      f.tocoEval = true;
    });
    const recalcular = () => {
      const r = riesgos.evaluar(d.prob, d.impacto);
      resultado.textContent = r || "—";
      if (r && !f.tocoEval) {
        d.evaluacion = riesgos.sugerirEvaluacion(r);
        ev.ctrl.value = d.evaluacion;
      }
    };
    const p = select("rs-prob", "Probabilidad de ocurrencia", ESCALA, d.prob, (v) => {
      d.prob = v;
      recalcular();
    });
    const i = select("rs-impacto", "Impacto", ESCALA, d.impacto, (v) => {
      d.impacto = v;
      recalcular();
    });
    const r = el("p", "fm-ayuda", "Resultado de la evaluación del riesgo: ");
    r.append(resultado);
    return bloque("Evaluación del riesgo", p.nodo, i.nodo, r, ev.nodo);
  };

  /* ---- listas comunes ---- */
  const bloqueIdentificacion = (d) =>
    bloque("¿Cómo se identificó el riesgo?", el("span", "fm-etiqueta", "Procedimiento de identificación"), opciones(PROCEDIMIENTOS, d.procedimiento, (v) => (d.procedimiento = v), "procedimiento"), el("span", "fm-etiqueta", "Origen del riesgo"), opciones(ORIGENES, d.origen, (v) => (d.origen = v), "origen"));
  const bloqueFactores = (d) => {
    const area = texto("rs-consideraciones", "Consideraciones de los factores de riesgo inherente", d.consideraciones, (v) => (d.consideraciones = v), "textarea", "Describa las consideraciones del factor o factores de riesgo inherente seleccionados.");
    return bloque("Factores de riesgo inherente relevantes", marcas(FACTORES, d.factores, (v) => (d.factores = v), "factor"), area.nodo);
  };
  const bloqueRespuesta = (d, esNegocio) => {
    const pt = texto("rs-refpt", esNegocio ? "Evaluación de la respuesta: referencia a PT" : "Referencia a PT (procedimientos sustantivos)", d.refPT, (v) => (d.refPT = v));
    pt.ctrl.setAttribute("list", "rs-pts");
    const dl = document.createElement("datalist");
    dl.id = "rs-pts";
    SUGERENCIAS_PT.forEach((p) => {
      const o = document.createElement("option");
      o.value = p;
      dl.append(o);
    });
    const en = select("rs-enfoque", "Enfoque basado en controles", SI_NO, d.enfoque, (v) => (d.enfoque = v));
    const pr = select("rs-proceso", "Proceso que administra la transacción significativa y/o el riesgo de negocio", PROCESOS, d.proceso, (v) => (d.proceso = v));
    const fa = select("rs-fase", "Fase de auditoría", FASES, d.fase, (v) => (d.fase = v));
    const b = bloque("Respuesta del auditor", pt.nodo, dl, en.nodo, pr.nodo, fa.nodo);
    if (esNegocio) {
      const co = texto("rs-controles", "Controles de la gerencia", d.controles, (v) => (d.controles = v), "textarea");
      const af = texto("rs-afecta", "¿Cómo afecta en los estados financieros?", d.afecta, (v) => (d.afecta = v), "textarea");
      b.insertBefore(af.nodo, pt.nodo);
      b.insertBefore(co.nodo, af.nodo);
    } else {
      const pb = select("rs-pruebas", "Tipo de pruebas", PRUEBAS, d.pruebas, (v) => (d.pruebas = v));
      b.insertBefore(pb.nodo, pt.nodo);
    }
    return b;
  };

  /* ---- cuenta con sugerencias ---- */
  const campoCuenta = (d, etiqueta, ayudaExtra, alElegir) => {
    const k = texto("rs-cuenta", etiqueta, d.cuenta, () => {});
    k.ctrl.setAttribute("list", "rs-cuentas");
    k.ctrl.inputMode = "numeric";
    const dl = document.createElement("datalist");
    dl.id = "rs-cuentas";
    const nombre = el("span", "fm-ayuda", "");
    nombre.dataset.campo = "rs-cuenta-nombre";
    const mostrar = () => {
      const x = riesgos.buscarCuenta(k.valor());
      nombre.textContent = x ? x.nombre + (x.sumaria ? " · Sumaria " + x.sumaria : "") : k.valor() ? "No está en las sumarias cargadas." : ayudaExtra;
      return x;
    };
    k.ctrl.addEventListener("input", () => {
      d.cuenta = k.valor().replace(/[^0-9/]/g, "");
      if (k.valor() !== d.cuenta) k.ctrl.value = d.cuenta;
      dl.textContent = "";
      riesgos.sugerirCuentas(d.cuenta).forEach((s) => {
        const o = document.createElement("option");
        o.value = s.cuenta;
        o.label = s.nombre;
        dl.append(o);
      });
      const x = mostrar();
      if (x && alElegir) alElegir(x);
    });
    mostrar();
    k.nodo.append(dl, nombre);
    return k;
  };

  /* ---- pestaña: riesgo de negocio ---- */
  const bibliotecaNegocio = () => {
    const d = f.b;
    const fijada = biblioteca.industriaDelEncargo();
    const ind = campo({ id: "rs-bib-industria", etiqueta: "Industria", tipo: "select", opciones: [TODAS, ...INDUSTRIAS], valor: f.bib.industria || TODAS, deshabilitado: !!fijada, ayuda: fijada ? "Definida para este encargo (en «Biblioteca de Riesgos»)." : "" });
    const ciclos = biblioteca.ciclos(f.bib.industria, "");
    const cic = campo({ id: "rs-bib-ciclo", etiqueta: "Ciclo del negocio", tipo: "select", opciones: [TODAS, ...ciclos], valor: f.bib.ciclo || TODAS });
    const cats = biblioteca.categorias(f.bib.industria).filter((x) => biblioteca.buscar({ industria: f.bib.industria, ciclo: f.bib.ciclo, categoria: x }).length);
    const cat = campo({ id: "rs-bib-categoria", etiqueta: "Categoría", tipo: "select", opciones: [TODAS, ...cats], valor: f.bib.categoria || TODAS });
    const lista = biblioteca.buscar({ industria: f.bib.industria, ciclo: f.bib.ciclo, categoria: f.bib.categoria }).slice(0, 300);
    const porNombre = new Map();
    lista.forEach((x) => porNombre.has(x.riesgo) || porNombre.set(x.riesgo, x));
    const rie = campo({ id: "rs-bib-riesgo", etiqueta: "Riesgo de la biblioteca", tipo: "select", opciones: [ELIJA, ...porNombre.keys()], valor: porNombre.has(f.bib.riesgo) ? f.bib.riesgo : ELIJA });
    const repintar = () => pintar();
    ind.ctrl.addEventListener("change", () => {
      f.bib = { industria: ind.valor() === TODAS ? "" : ind.valor(), ciclo: "", categoria: "", riesgo: "" };
      repintar();
    });
    cic.ctrl.addEventListener("change", () => {
      f.bib.ciclo = cic.valor() === TODAS ? "" : cic.valor();
      f.bib.categoria = "";
      f.bib.riesgo = "";
      repintar();
    });
    cat.ctrl.addEventListener("change", () => {
      f.bib.categoria = cat.valor() === TODAS ? "" : cat.valor();
      f.bib.riesgo = "";
      repintar();
    });
    rie.ctrl.addEventListener("change", () => {
      const x = porNombre.get(rie.valor());
      f.bib.riesgo = x ? x.riesgo : "";
      if (x) {
        d.riesgo = x.riesgo;
        d.descripcion = x.descripcion;
        d.categoria = x.categoria;
        d.ciclo = x.ciclo;
        d.bibliotecaId = x.id;
      }
      repintar();
    });
    const nota = el("p", "fm-ayuda", lista.length === 300 ? "Se muestran los primeros 300; afine con el ciclo o la categoría." : lista.length + " riesgo(s) disponibles.");
    const b = bloque("1. Tomar el riesgo de la biblioteca (opcional)", ind.nodo, cic.nodo, cat.nodo, rie.nodo, nota);
    const x = d.bibliotecaId ? biblioteca.obtener(d.bibliotecaId) : null;
    if (x && x.negocio) b.append(el("p", "fm-ayuda", "Riesgo de negocio y/o fraude significativo: " + x.negocio));
    if (x && x.implicaciones) b.append(el("p", "fm-ayuda", "Implicaciones en los estados financieros: " + x.implicaciones));
    return b;
  };

  const formNegocio = () => {
    const d = f.b;
    const sec = el("div", "rs-form");
    sec.dataset.seccion = "form-negocio";
    sec.append(bibliotecaNegocio());
    const desc = texto("rs-descripcion", "Descripción del riesgo", d.descripcion, (v) => (d.descripcion = v), "textarea", "Viene de la biblioteca; también puede escribirla o ajustarla.");
    const nom = texto("rs-riesgo", "Nombre corto del riesgo (opcional)", d.riesgo, (v) => (d.riesgo = v));
    const cic = texto("rs-ciclo", "Ciclo del negocio", d.ciclo, (v) => (d.ciclo = v));
    const cu = campoCuenta(d, "Cuenta contable (opcional)", "Si el riesgo toca una cuenta, escriba su número.");
    sec.append(bloque("2. El riesgo", nom.nodo, desc.nodo, cic.nodo, cu.nodo));
    sec.append(bloqueIdentificacion(d));
    sec.append(bloque("Riesgo de negocio y/o fraude significativo", marcas(ASEVERACIONES_RN, d.aseveraciones, (v) => (d.aseveraciones = v), "aseveracion")));
    sec.append(bloqueFactores(d));
    sec.append(bloqueEvaluacion(d));
    sec.append(bloqueRespuesta(d, true));
    return sec;
  };

  /* ---- pestaña: transacción significativa ---- */
  const formTransaccion = () => {
    const d = f.t;
    const sec = el("div", "rs-form");
    sec.dataset.seccion = "form-transaccion";
    if (!riesgos.hayCuentas()) {
      sec.append(mensaje("Tenga en cuenta que si no se han subido sumarias, no se pueden agregar riesgos de transacciones significativas. Cárguelas en «Sumarias».", "aviso"));
      return sec;
    }
    const cu = campoCuenta(d, "Cuenta contable *", "Escriba el número de la cuenta; debe estar en las sumarias.", (x) => {
      const previa = riesgos.obtenerTransaccion(x.cuenta);
      if (previa && f.editando !== previa.id) {
        f.editando = previa.id;
        f.t = { ...vacioTransaccion(), ...previa };
        f.tocoEval = true;
        aviso = { texto: "Esa cuenta ya tiene evaluación: se cargó para que la cambie.", tipo: "aviso" };
        pintar();
      }
    });
    sec.append(bloque("1. La cuenta", cu.nodo));
    sec.append(bloque("2. Aseveraciones en los estados financieros", marcas(ASEVERACIONES_TS, d.aseveraciones, (v) => (d.aseveraciones = v), "aseveracion")));
    sec.append(bloqueIdentificacion(d));
    sec.append(bloque("Evaluación de riesgos de negocio y fraude", marcas(MARCAS_TS, d.marcas, (v) => (d.marcas = v), "marca")));
    sec.append(bloqueFactores(d));
    sec.append(bloqueEvaluacion(d));
    sec.append(bloqueRespuesta(d, false));
    return sec;
  };

  /* ---- listas de lo ya agregado ---- */
  const tarjeta = (titulo, sub, evaluacion, resultado, alEditar, alQuitar, id, puedeQuitar) => {
    const t = el("div", "fm-tarjeta");
    t.dataset.id = id;
    const cab = el("div", "fm-tarjeta-t");
    cab.append(el("strong", null, titulo), el("span", "rs-pill", evaluacion + (resultado ? " · " + resultado : "")));
    cab.querySelector(".rs-pill").dataset.eval = evaluacion;
    const acc = el("div", "fm-acciones");
    const e = el("button", "fl-btn fl-btn-sec", "Cambiar");
    e.type = "button";
    e.dataset.accion = "editar";
    e.addEventListener("click", alEditar);
    acc.append(e);
    if (puedeQuitar) {
      const q = el("button", "fl-btn fl-btn-sec", f.quitando === id ? "¿Seguro? Quitar" : "Quitar");
      q.type = "button";
      q.dataset.accion = "quitar";
      q.addEventListener("click", () => {
        if (f.quitando !== id) {
          f.quitando = id;
          pintar();
        } else alQuitar();
      });
      acc.append(q);
    }
    t.append(cab, el("p", "fm-ayuda", sub), acc);
    return t;
  };

  const listaNegocio = () => {
    const s = el("section", "fl-hist");
    s.dataset.seccion = "lista-negocio";
    const l = riesgos.negocio();
    s.append(el("h3", "fl-sub", "Riesgos de negocio agregados (" + l.length + " de " + MAX_NEGOCIO + ")"));
    if (!l.length) s.append(el("p", "fm-ayuda", "Todavía no hay riesgos de negocio."));
    l.forEach((r) => {
      s.append(
        tarjeta(
          "N.º " + r.numero + (r.riesgo ? " · " + r.riesgo : ""),
          (r.descripcion || "").slice(0, 160) + (r.cuenta ? " · Cuenta " + r.cuenta : ""),
          r.evaluacion || "Sin evaluar",
          r.resultado,
          () => {
            f.pestana = "negocio";
            f.editando = r.id;
            f.b = { ...vacioNegocio(), ...r };
            f.tocoEval = true;
            aviso = null;
            pintar();
          },
          async () => {
            const x = await riesgos.quitarNegocio(r.id, { por: yo() && yo().id });
            f.quitando = null;
            if (f.editando === r.id) limpiar();
            aviso = x.ok ? { texto: "Riesgo quitado. En la hoja se borra la próxima vez que la actualice.", tipo: "ok" } : { texto: x.error, tipo: "error" };
            pintar();
          },
          r.id,
          yo() && riesgos.puedeQuitar(r, yo().id)
        )
      );
    });
    return s;
  };
  const listaTransaccion = () => {
    const s = el("section", "fl-hist");
    s.dataset.seccion = "lista-transaccion";
    const l = riesgos.transacciones();
    s.append(el("h3", "fl-sub", "Transacciones significativas evaluadas (" + l.length + ")"));
    if (!l.length) s.append(el("p", "fm-ayuda", "Todavía no hay transacciones significativas."));
    l.forEach((r) => {
      s.append(
        tarjeta(
          r.cuenta + " · " + (r.cuentaNombre || ""),
          (r.sumaria ? "Sumaria " + r.sumaria + " · " : "") + (r.aseveraciones.length ? r.aseveraciones.join(", ") : "Sin aseveraciones"),
          r.evaluacion || "Sin evaluar",
          r.resultado,
          () => {
            f.pestana = "transaccion";
            f.editando = r.id;
            f.t = { ...vacioTransaccion(), ...r };
            f.tocoEval = true;
            aviso = null;
            pintar();
          },
          async () => {
            const x = await riesgos.quitarTransaccion(r.cuenta, { por: yo() && yo().id });
            f.quitando = null;
            if (f.editando === r.id) limpiar();
            aviso = x.ok ? { texto: "Cuenta quitada de la matriz. En la hoja la fila queda hasta que la borre a mano.", tipo: "ok" } : { texto: x.error, tipo: "error" };
            pintar();
          },
          r.id,
          yo() && riesgos.puedeQuitar(r, yo().id)
        )
      );
    });
    return s;
  };

  const limpiar = () => {
    f.editando = null;
    f.b = vacioNegocio();
    f.t = vacioTransaccion();
    f.bib = { industria: biblioteca.industriaDelEncargo() || "", ciclo: "", categoria: "", riesgo: "" };
    f.tocoEval = false;
  };

  /* Lo que se lleva al formulario de hallazgos desde un riesgo significativo. */
  const datosHallazgo = (r) => {
    const x = r.riesgo || r.transaccion || {};
    const nombre = r.riesgo ? x.riesgo || "" : x.cuenta + " " + (x.cuentaNombre || "");
    return {
      descripcion: (nombre ? nombre + ": " : "") + (x.descripcion || ""),
      area: x.sumaria || "",
      nivel: x.resultado || "",
      refPT: x.refPT || "",
    };
  };

  /* ---- guardar ---- */
  const guardar = async () => {
    if (ocupado) return;
    ocupado = true;
    const u = yo();
    const r = f.pestana === "negocio" ? await riesgos.guardarNegocio(f.b, { por: u && u.id, id: f.editando || "" }) : await riesgos.guardarTransaccion(f.t, { por: u && u.id });
    ocupado = false;
    if (!r.ok) {
      aviso = { texto: r.error, tipo: "error" };
      pintar();
      verAviso();
      return;
    }
    const sig = r.nuevoSignificativo;
    aviso = {
      texto: (f.pestana === "negocio" ? "Riesgo " + (f.editando ? "actualizado" : "agregado") + " con éxito." : "Transacción " + (r.nueva ? "agregada" : "actualizada") + " con éxito.") + (sig ? " Se asignó como significativo: considere documentar un hallazgo." : ""),
      tipo: "ok",
      hallazgo: sig ? datosHallazgo(r) : null,
    };
    limpiar();
    pintar();
    verAviso();
  };
  /* El mensaje sale arriba y el botón está al final del formulario: se sube hasta él para que se vea. */
  const verAviso = () => {
    const n = c.querySelector("[data-aviso-guardar]");
    if (n && n.scrollIntoView) n.scrollIntoView({ block: "center" });
  };

  /* ---- hojas ---- */
  const llevar = async () => {
    const x = f.pestana === "negocio" ? await riesgos.llevarANegocio() : await riesgos.llevarATransacciones();
    const hoja = f.pestana === "negocio" ? HOJA_RN : HOJA_TS;
    if (x.ok) avisoHoja = { texto: (x.creada ? "Se creó la hoja «" + hoja + "» con su plantilla. " : "") + "Se llevaron " + x.filas + " fila(s) a la hoja «" + hoja + "»" + (x.nuevas ? " (" + x.nuevas + " nueva(s))" : "") + "." + (x.sinSitio && x.sinSitio.length ? " No cupieron " + x.sinSitio.length + " cuenta(s) en su bloque de la hoja: " + x.sinSitio.slice(0, 5).join(", ") + "." : ""), tipo: x.sinSitio && x.sinSitio.length ? "aviso" : "ok" };
    else avisoHoja = { texto: x.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : x.motivo === "bloqueada" ? x.error : "No se pudo escribir en la hoja: " + (x.error || ""), tipo: "error" };
    pintar();
  };

  /* ---- pantalla ---- */
  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M4-05"), el("span", "fl-nombre", "Asignar Nuevo Riesgo o Transacción Significativa"));
    c.append(h, selectorUsuario(), ...matrices);
    const rs = riesgos.resumen();
    c.append(el("p", "fm-ayuda", rs.negocio + " riesgo(s) de negocio · " + rs.transacciones + " transacción(es) significativa(s) · " + rs.significativos + " evaluado(s) como significativo(s)."));
    const v = el("a", "fm-enlace", "Ver el video explicativo");
    v.href = URL_VIDEO;
    v.target = "_blank";
    v.rel = "noopener";
    c.append(v);
    if (aviso) {
      const m = mensaje(aviso.texto, aviso.tipo);
      m.dataset.avisoGuardar = "1";
      c.append(m);
      if (aviso.hallazgo) {
        const b = el("button", "fl-btn fl-btn-sec", "Ir a «Agregar un nuevo hallazgo»");
        b.type = "button";
        b.dataset.accion = "ir-hallazgo";
        b.addEventListener("click", () => {
          hallazgos.prepararDesde(aviso.hallazgo);
          window.AuditX && window.AuditX.panel && window.AuditX.panel.irA("hallazgo");
        });
        c.append(b);
      }
    }

    const pest = el("div", "rs-pestanas");
    [["negocio", "Riesgo de negocio / fraude"], ["transaccion", "Transacción significativa"]].forEach(([k, t]) => {
      const b = el("button", "fl-btn" + (f.pestana === k ? "" : " fl-btn-sec"), t);
      b.type = "button";
      b.dataset.pestana = k;
      b.addEventListener("click", () => {
        if (f.pestana === k) return;
        f.pestana = k;
        aviso = null;
        avisoHoja = null;
        f.editando = null;
        f.quitando = null;
        pintar();
      });
      pest.append(b);
    });
    c.append(pest);

    if (f.editando) c.append(mensaje("Está cambiando un registro que ya existe.", "aviso"));
    c.append(f.pestana === "negocio" ? formNegocio() : formTransaccion());

    const puedeGuardar = f.pestana === "negocio" || riesgos.hayCuentas();
    if (puedeGuardar) {
      const acc = el("div", "fm-acciones");
      const g = el("button", "fl-btn", f.editando ? "Guardar cambios" : f.pestana === "negocio" ? "Agregar riesgo" : "Agregar transacción");
      g.type = "button";
      g.dataset.accion = "guardar";
      g.addEventListener("click", guardar);
      const l = el("button", "fl-btn fl-btn-sec", f.editando ? "Cancelar cambio" : "Limpiar");
      l.type = "button";
      l.dataset.accion = "limpiar";
      l.addEventListener("click", () => {
        limpiar();
        aviso = null;
        pintar();
      });
      acc.append(g, l);
      c.append(acc);
    }

    c.append(f.pestana === "negocio" ? listaNegocio() : listaTransaccion());

    const hoja = el("section", "fl-hist");
    hoja.dataset.seccion = "hoja";
    const nombreHoja = f.pestana === "negocio" ? HOJA_RN : HOJA_TS;
    hoja.append(el("h3", "fl-sub", "Llevar a la hoja"), el("p", "fm-ayuda", "Crea o actualiza la hoja «" + nombreHoja + "» con lo que se ha agregado aquí. Después se actualiza sola, y lo que escriba a mano en ella se avisa arriba."));
    const bh = el("button", "fl-btn", "Llevar a la hoja «" + nombreHoja + "»");
    bh.type = "button";
    bh.dataset.accion = "llevar";
    bh.addEventListener("click", llevar);
    hoja.append(bh);
    if (avisoHoja) hoja.append(mensaje(avisoHoja.texto, avisoHoja.tipo));
    c.append(hoja);
  };

  pintar();
  return enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:sumarias-cambio", "auditx:biblioteca-cambio", "auditx:riesgos-cambio"]);
}
