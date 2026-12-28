/*
 * AuditX — Vista de los papeles tipo «lista de verificación» (AA-04 Acuerdo de los términos del encargo, AA-09 Otros requerimientos)
 * Arriba la ficha del flujo (elabora, revisa, firma); debajo, el formulario del papel. La hoja de Excel se crea con la plantilla
 * original y se llena desde aquí.
 */

import flujo, { ESTADO } from "./flujo.js";
import proyecto from "./proyecto.js";
import { montarFicha } from "./flujo-ficha.js";
import PAPELES, { NIVELES, TIPOS_RIESGO, FRECUENCIAS, escalaDe, MAX_RIESGOS, LARGOS } from "./papel-lista.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";
import { SINO, conDatos, CIFRAS, verNumero, tituloRenglon, pistaDe, valoracion } from "./papel-tablas.js";
import { porRotulo, fuentesDe } from "./papel-compuesto.js";

/* global document */

const fmt = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso || "");
const TEXTOS_ESTADO = { "sin-iniciar": "Sin iniciar", borrador: "En borrador", completo: "Completo, sin firmar", firmado: "Firmado", invalida: "Firma sin efecto" };

export const montarLista = (id) => (c) => {
  const papel = PAPELES[id];
  const def = papel.def;
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "pl");
  c.append(arriba, abajo);
  const ficha = montarFicha(arriba, id, { simularContenido: false });
  const f = { aviso: null, editRiesgo: null, editDoc: null, pregunta: "", ver: {}, abiertos: new Set() };
  const yo = () => flujo.usuarioActual();
  const por = () => (yo() ? yo().id : "");

  const sec = (titulo, nombre) => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = nombre;
    s.append(el("strong", "fm-tarjeta-t", titulo));
    return s;
  };
  const detalle = (titulo, cuerpo) => {
    const d = el("details", "pl-det");
    d.append(el("summary", null, titulo));
    String(cuerpo)
      .split(/\n\n+/)
      .forEach((p) => d.append(el("p", "fm-ayuda", p)));
    return d;
  };
  const boton = (txt, accion, sec = false) => {
    const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), txt);
    b.type = "button";
    b.dataset.accion = accion;
    return b;
  };
  const poner = (r, okTexto) => {
    f.aviso = r.ok ? (okTexto ? { texto: okTexto, tipo: "ok" } : null) : { texto: r.error || "No se pudo guardar.", tipo: "error" };
  };

  /* ---------- resumen ---------- */
  const resumenBloque = () => {
    const s = sec("Estado del papel", "resumen");
    const est = papel.estado();
    const chip = el("span", "pl-chip", TEXTOS_ESTADO[est]);
    chip.dataset.estado = est;
    const r = papel.resumen();
    const pct = r.total ? Math.round((r.hechas / r.total) * 100) : 0;
    const barra = el("div", "pl-barra");
    const relleno = el("div", "pl-relleno");
    relleno.style.width = pct + "%";
    barra.append(relleno);
    const linea = el("p", "fm-ayuda");
    if (def.requerimientos) linea.textContent = r.hechas + " de " + r.total + " requerimientos respondidos (" + pct + " %) · " + escalaDe(def).map((x) => x.replace("Cumplimiento ", "") + " " + r.por[x]).join(" · ");
    else if (def.compuestos) linea.textContent = r.por.llenos + " de " + r.por.cuadros + " cuadros con información · " + def.etiquetaFinal.toLowerCase() + (r.hechas ? " escrita" : " pendiente");
    else if (def.tablas) linea.textContent = r.hechas + " de " + r.total + " datos obligatorios (" + pct + " %) · " + r.por.renglones + " renglón(es) en las tablas" + (def.sinRiesgos ? "" : " · " + r.por.riesgos + " riesgo(s)");
    else linea.textContent = r.por.documentos + " documento(s) · " + r.por.riesgos + " riesgo(s) identificado(s)";
    s.append(chip, barra, linea);
    [].concat(def.valoracion || []).forEach((rotulo, k) => {
      const v = valoracion(def, papel.obtener().tablas, k);
      const p = el("p", "pl-req-t", rotulo + ": " + (v.nivel || "sin calificar"));
      p.dataset.zona = "valoracion";
      s.append(p);
      if (v.n) s.append(el("p", "fm-ayuda", "Promedio de " + v.n + " pregunta(s) calificada(s)."));
    });
    const ev = papel.evaluar();
    if (ev.bloqueos.length) {
      const d = el("details", "pl-det");
      d.dataset.zona = "pendientes";
      d.append(el("summary", null, "Pendientes para firmar (" + ev.bloqueos.length + ")"));
      ev.bloqueos.forEach((b) => d.append(el("p", "fm-ayuda", "• " + b.texto)));
      s.append(d);
    }
    ev.avisos.forEach((a) => s.append(mensaje(a, "aviso")));
    const fl = flujo.ficha(id);
    if ([ESTADO.REVISION, ESTADO.REVISADO, ESTADO.FIRMADO].includes(fl.estado)) s.append(el("p", "fm-ayuda", "Si modifica el papel, la revisión y la firma quedan sin efecto y vuelve a elaboración."));
    return s;
  };
  const repintarResumen = () => {
    const z = abajo.querySelector("[data-seccion=resumen]");
    if (z) z.replaceWith(resumenBloque());
  };

  /* ---------- encargo ---------- */
  const encargoBloque = () => {
    const e = proyecto.encabezado();
    const s = sec("Datos del encargo", "encargo");
    s.append(el("p", "fm-ayuda", (e.entidad || "Sin entidad") + (e.nit ? " · ID. " + e.nit : "") + (e.desde ? " · Período del " + fmt(e.desde) + " al " + fmt(e.hasta) : "")));
    if (!e.entidad) s.append(el("p", "fm-ayuda", "Complete la entidad y el período en «Información del proyecto»; salen en el encabezado de la hoja."));
    return s;
  };

  /* ---------- AA-04: lectura, modelos, preguntas ---------- */
  const guiaBloque = () => {
    const s = sec(def.alcance ? "Objetivo y alcance" : "Objetivo", "guia");
    s.append(detalle("Objetivo", def.objetivo));
    if (def.alcance) s.append(detalle("Alcance", def.alcance));
    if (def.nota) s.append(el("p", "fm-ayuda", def.nota));
    if (def.contenido) s.append(detalle("Contenido", def.contenido.join("\n\n")));
    s.append(detalle("Descripción del papel", def.descripcion), detalle("Instrucciones de uso", def.instrucciones.join("\n\n")));
    const l = el("div", "pl-enlaces");
    if ((def.enlaces || []).length) l.append(el("span", "fm-ayuda", "Modelos:"));
    (def.enlaces || []).forEach((x) => {
      const a = el("a", "fm-enlace", x.texto);
      a.href = x.url;
      a.target = "_blank";
      a.rel = "noopener";
      l.append(a);
    });
    s.append(l);
    if (!def.preguntas.length) return s;
    const q = campo({ id: "pl-pregunta", etiqueta: "Preguntas frecuentes", tipo: "select", opciones: ["Elija una pregunta…", ...def.preguntas.map((p) => p.q)], valor: f.pregunta || "Elija una pregunta…" });
    const resp = el("p", "fm-ayuda");
    resp.dataset.zona = "respuesta-pregunta";
    const mostrar = () => {
      const p = def.preguntas.find((x) => x.q === q.valor());
      f.pregunta = p ? p.q : "";
      resp.textContent = p ? p.a : "";
    };
    q.ctrl.addEventListener("change", mostrar);
    mostrar();
    s.append(q.nodo, resp);
    return s;
  };

  /* ---------- AA-04: requerimientos ---------- */
  const ponerRequerimiento = (s, r) => {
    const d = papel.obtener();
    const fila = d.filas.find((x) => x.n === r.n);
    if (r.contexto) s.append(el("p", "fm-ayuda pl-req-ctx", r.contexto));
    const t = el("div", "pl-req");
    t.dataset.req = r.n;
    t.dataset.respuesta = fila.respuesta || "";
    t.append(el("p", "pl-req-t", (r.etq ? r.etq + " · " : r.n + ". ") + r.texto.replace(/^•\s*/, "")));
    const guardar = async (campos) => {
      const x = await papel.responder(r.n, campos, { por: por() });
      if (!x.ok) {
        poner(x);
        return pintar();
      }
      t.dataset.respuesta = x.fila.respuesta || "";
      pie.textContent = x.fila.hechoPor ? "Hecho por " + x.fila.hechoPor + " · " + fmt(x.fila.fecha) : "";
      f.aviso = null;
      repintarResumen();
      const n = abajo.querySelector("[data-cuenta='" + r.seccion + "']");
      if (n) n.textContent = cuentaReq(r.seccion);
    };
    const resp = campo({ id: "pl-resp-" + r.n, etiqueta: "Respuesta", tipo: "select", opciones: ["", ...escalaDe(def)], valor: fila.respuesta });
    const rie = def.sinRiesgos ? null : campo({ id: "pl-riesgo-" + r.n, etiqueta: "Riesgo", tipo: "select", opciones: NIVELES, valor: fila.riesgo });
    const ref = campo({ id: "pl-ref-" + r.n, etiqueta: "Ref. de P/T", valor: fila.refPT });
    const com = campo({ id: "pl-com-" + r.n, etiqueta: "Comentarios", tipo: "textarea", valor: fila.comentario });
    com.ctrl.maxLength = LARGOS.comentario;
    resp.ctrl.addEventListener("change", () => guardar({ respuesta: resp.valor() }));
    if (rie) rie.ctrl.addEventListener("change", () => guardar({ riesgo: rie.valor() }));
    ref.ctrl.addEventListener("change", () => guardar({ refPT: ref.valor() }));
    com.ctrl.addEventListener("change", () => guardar({ comentario: com.valor() }));
    const pie = el("p", "fm-ayuda", fila.hechoPor ? "Hecho por " + fila.hechoPor + " · " + fmt(fila.fecha) : "");
    t.append(resp.nodo, ...(rie ? [rie.nodo] : []), ref.nodo, com.nodo, pie);
    s.append(t);
    if (r.nota) s.append(el("p", "fm-ayuda pl-req-ctx", r.nota));
  };
  const cuentaReq = (seccion) => {
    const d = papel.obtener();
    const de = def.requerimientos.filter((r) => r.seccion === seccion);
    const hechos = de.filter((r) => (d.filas.find((x) => x.n === r.n) || {}).respuesta).length;
    return " · " + hechos + " de " + de.length + " respondidos";
  };
  /* En las listas largas (BA-12) cada sección va plegada y sus casillas se arman al abrirla. */
  const requerimientosPlegados = () =>
    [...new Set(def.requerimientos.map((r) => r.seccion))].map((g, i) => {
      const s = el("details", "fm-tarjeta pl-grupo");
      s.dataset.seccion = "requerimientos-" + (i + 1);
      const titulo = el("summary", "fm-tarjeta-t", g);
      const cuenta = el("span", "fm-ayuda", cuentaReq(g));
      cuenta.dataset.cuenta = g;
      titulo.append(cuenta);
      s.append(titulo);
      const abrir = () => {
        if (s.dataset.lleno) return;
        s.dataset.lleno = "1";
        def.requerimientos.filter((r) => r.seccion === g).forEach((r) => ponerRequerimiento(s, r));
      };
      if (f.abiertos.has(g)) {
        s.open = true;
        abrir();
      }
      s.addEventListener("toggle", () => {
        if (!s.isConnected) return;
        if (s.open) {
          f.abiertos.add(g);
          abrir();
        } else f.abiertos.delete(g);
      });
      return s;
    });
  const requerimientosBloque = () => {
    const s = sec(def.tituloRequerimientos || "Requerimientos", "requerimientos");
    let ultimaSeccion = "";
    def.requerimientos.forEach((r) => {
      if (r.seccion && r.seccion !== ultimaSeccion) {
        ultimaSeccion = r.seccion;
        s.append(el("h4", "pl-req-sec", r.seccion));
      }
      ponerRequerimiento(s, r);
    });
    s.append(el("p", "fm-ayuda", def.notaFinal));
    return s;
  };

  /* ---------- BA-02-1: tablas del formulario ---------- */
  const renglon = (t, i, fila) => {
    const caja = el("div", "pl-req pl-renglon");
    caja.dataset.tabla = t.id;
    caja.dataset.fila = fila.n;
    caja.append(el("p", "pl-req-t", tituloRenglon(t, i)));
    if (t.ayudas && t.ayudas[i]) caja.append(el("p", "fm-ayuda pl-req-ctx", t.ayudas[i]));
    const pista = el("p", "fm-ayuda");
    pista.dataset.zona = "pista";
    const poniendoPista = (x) => (pista.textContent = pistaDe(t, x));
    const analisis = def.analisis ? el("p", "fm-ayuda pl-analisis") : null;
    if (analisis) {
      analisis.dataset.zona = "analisis";
      analisis.textContent = def.analisis(t, fila, papel.obtener());
    }
    const despues = () => {
      const r = papel.obtener().tablas[t.id].find((x) => x.n === fila.n);
      poniendoPista(r);
      repintarResumen();
      repintarAnalisis();
      const n = abajo.querySelector("[data-cuenta='" + t.grupo + "']");
      if (n) n.textContent = cuentaDe(t.grupo);
    };
    const guardar = async (campos, al) => {
      const r = await papel.guardarCelda(t.id, fila.n, campos, { por: por() });
      if (!r.ok) {
        poner(r);
        return pintar();
      }
      f.aviso = null;
      if (al) al(r);
      despues();
    };
    /* BB-1: proceso, aseveraciones y riesgo de cada cuenta van plegados y se arman al abrirlos. */
    const casilla = (c, x) => {
      const l = el("label", "fm-check");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = x[c.k] === "X";
      cb.dataset.campo = "pl-" + t.id + "-" + fila.n + "-" + c.k;
      cb.addEventListener("change", () => guardar({ [c.k]: cb.checked ? "X" : "" }));
      l.append(cb, el("span", null, c.etiqueta));
      return l;
    };
    const poner1 = (destino, c, valores) => {
      if (c.tipo === "casilla") return destino.append(casilla(c, valores));
      const opciones = c.tipo === "sino" ? ["", ...SINO] : c.tipo === "riesgo" ? NIVELES : c.tipo === "opciones" ? ["", ...c.opciones] : null;
      const cifra = CIFRAS.includes(c.tipo);
      const ver = (v) => (cifra ? verNumero(v) : v);
      const x = campo({ id: "pl-" + t.id + "-" + fila.n + "-" + c.k, etiqueta: c.tipo === "porcentaje" ? c.etiqueta + " (%)" : c.etiqueta, tipo: opciones ? "select" : c.tipo === "area" ? "textarea" : "text", ...(opciones ? { opciones } : {}), valor: ver(valores[c.k]) });
      if (!opciones) x.ctrl.maxLength = c.largo || (c.tipo === "area" ? LARGOS.comentario : LARGOS.texto);
      if (cifra) x.ctrl.inputMode = "decimal";
      x.ctrl.addEventListener("change", () => guardar({ [c.k]: x.valor() }, (r) => cifra && (x.ctrl.value = ver(r.fila[c.k]))));
      destino.append(x.nodo);
    };
    t.campos.filter((c) => !c.mas).forEach((c) => poner1(caja, c, fila));
    if (analisis) caja.append(analisis);
    poniendoPista(fila);
    const mas = t.campos.filter((c) => c.mas);
    if (mas.length) {
      const d = el("details", "pl-det pl-mas");
      const clave = "mas:" + t.id + ":" + fila.n;
      d.append(el("summary", null, def.tituloMas || "Más datos"));
      if (t.nivel) d.append(pista);
      const abrir = () => {
        if (d.dataset.lleno) return;
        d.dataset.lleno = "1";
        const actual = papel.obtener().tablas[t.id].find((x) => x.n === fila.n);
        let conjunto = null;
        mas.forEach((c) => {
          if (!c.conjunto) return poner1(d, c, actual);
          if (!conjunto || conjunto.dataset.nombre !== c.conjunto) {
            conjunto = el("div", "pl-conjunto");
            conjunto.dataset.nombre = c.conjunto;
            conjunto.append(el("span", "fm-etiqueta", c.conjunto));
            d.append(conjunto);
          }
          poner1(conjunto, c, actual);
        });
      };
      if (f.abiertos.has(clave)) {
        d.open = true;
        abrir();
      }
      d.addEventListener("toggle", () => {
        if (!d.isConnected) return;
        if (d.open) {
          f.abiertos.add(clave);
          abrir();
        } else f.abiertos.delete(clave);
      });
      caja.append(d);
    } else if (t.formula || t.pista || t.nivel) caja.append(pista);
    return caja;
  };
  /* Lo que se calcula con varias casillas (variaciones, participación, totales) se refresca tras cada cambio. */
  const repintarAnalisis = () => {
    if (def.analisis) {
      const d = papel.obtener();
      abajo.querySelectorAll(".pl-renglon").forEach((caja) => {
        const z = caja.querySelector("[data-zona=analisis]");
        const t = def.tablas.find((x) => x.id === caja.dataset.tabla);
        if (z && t) z.textContent = def.analisis(t, d.tablas[t.id].find((x) => String(x.n) === caja.dataset.fila), d);
      });
    }
    const z = abajo.querySelector("[data-seccion=calculos]");
    if (z) z.replaceWith(calculosBloque());
  };
  const calculosBloque = () => {
    const s = el("details", "fm-tarjeta pl-grupo");
    s.dataset.seccion = "calculos";
    s.open = !f.abiertos.has("calculos-cerrado");
    s.addEventListener("toggle", () => {
      if (!s.isConnected) return;
      if (s.open) f.abiertos.delete("calculos-cerrado");
      else f.abiertos.add("calculos-cerrado");
    });
    const bloques = def.resumenVista(papel.obtener());
    s.append(el("summary", "fm-tarjeta-t", bloques.map((b) => b.titulo).join(" y ")));
    bloques.forEach((b) => {
      if (bloques.length > 1) s.append(el("h4", "pl-req-sec", b.titulo));
      if (b.matriz) return s.append(...matrizNodo(b.matriz));
      const tabla = el("table", "pl-tabla-calc");
      const cab = el("tr");
      b.columnas.forEach((c) => cab.append(el("th", null, c)));
      tabla.append(cab);
      b.filas.forEach((fila) => {
        const tr = el("tr");
        fila.forEach((c) => tr.append(el("td", null, c)));
        tabla.append(tr);
      });
      s.append(tabla);
    });
    return s;
  };
  const matrizNodo = (m) => {
    const g = el("div", "pl-matriz");
    g.dataset.zona = "matriz";
    m.filas.forEach((fi) => {
      g.append(el("div", null, fi));
      m.columnas.forEach((co) => {
        const c = m.celda(fi, co);
        const d = el("div", null, c.texto);
        d.style.background = c.color;
        d.title = "Impacto " + fi + ", probabilidad " + co;
        g.append(d);
      });
    });
    g.append(el("div"));
    m.columnas.forEach((co) => g.append(el("div", null, co)));
    return [g, el("p", "fm-ayuda", m.pie)];
  };
  /* En los papeles largos cada sección va plegada; la cuenta dice cuánto lleva escrito. */
  const cuentaDe = (grupo) => {
    const d = papel.obtener();
    const tablas = def.tablas.filter((t) => t.grupo === grupo);
    const n = tablas.reduce((s, t) => s + d.tablas[t.id].filter((x) => conDatos(def, t, x)).length, 0);
    // en los apartados de texto (BA-15) el original ya viene escrito: se dice cuántos se han cambiado
    if (tablas.some((t) => t.textos)) return n ? " · " + n + " cambio(s)" : " · con el texto original";
    return n ? " · " + n + " renglón(es) con datos" : " · sin datos";
  };
  const tablasBloques = () => {
    const d = papel.obtener();
    const grupos = [...new Set(def.tablas.map((t) => t.grupo))];
    const llenar = (s, g) =>
      def.tablas
        .filter((t) => t.grupo === g)
        .forEach((t) => {
          const filas = d.tablas[t.id];
          if (t.titulo !== g) s.append(el("h4", "pl-req-sec", t.titulo));
          if (t.guia) s.append(el("p", "fm-ayuda pl-req-ctx", t.guia));
          // en las tablas libres se muestran los renglones llenos y uno más; el resto aparece al pedirlo
          const llenos = filas.reduce((n, x, i) => (conDatos(def, t, x) ? i + 1 : n), 0);
          const ver = t.fija ? filas.length : Math.min(filas.length, Math.max(llenos, f.ver[t.id] || 1));
          filas.slice(0, ver).forEach((x, i) => s.append(renglon(t, i, x)));
          if (ver < filas.length) {
            const b = boton("Agregar renglón", "agregar-renglon", true);
            b.dataset.tabla = t.id;
            b.addEventListener("click", () => {
              f.ver[t.id] = ver + 1;
              pintar();
            });
            s.append(b);
          } else if (!t.fija) s.append(el("p", "fm-ayuda", "Son los " + filas.length + " renglones de la hoja original."));
          if (t.nota) s.append(el("p", "fm-ayuda pl-req-ctx", t.nota));
          (t.enlaces || []).forEach((x) => {
            const a = el("a", "fm-enlace", x.texto);
            a.href = x.url;
            a.target = "_blank";
            a.rel = "noopener";
            s.append(a);
          });
        });
    return grupos.map((g) => {
      const nombre = "tabla-" + def.tablas.find((t) => t.grupo === g).id;
      if (!def.plegable) {
        const s = sec(g, nombre);
        llenar(s, g);
        return s;
      }
      const s = el("details", "fm-tarjeta pl-grupo");
      s.dataset.seccion = nombre;
      const titulo = el("summary", "fm-tarjeta-t", g);
      const cuenta = el("span", "fm-ayuda", cuentaDe(g));
      cuenta.dataset.cuenta = g;
      titulo.append(cuenta);
      s.append(titulo);
      // el contenido se arma al abrir: así el panel no carga cientos de casillas de una vez
      const abrir = () => {
        if (s.dataset.lleno) return;
        s.dataset.lleno = "1";
        llenar(s, g);
      };
      if (f.abiertos.has(g)) {
        s.open = true;
        abrir();
      }
      s.addEventListener("toggle", () => {
        if (!s.isConnected) return;
        if (s.open) {
          f.abiertos.add(g);
          abrir();
        } else f.abiertos.delete(g);
      });
      return s;
    });
  };

  /* ---------- AA-09: documentos ---------- */
  const documentosBloque = () => {
    const s = sec("Documentos", "documentos");
    const d = papel.obtener();
    s.append(el("p", "fm-ayuda", def.descripcion));
    d.docs.forEach((x, i) => {
      const t = el("div", "pl-doc");
      t.dataset.doc = i;
      t.append(el("strong", null, x.referencia + " · " + x.nombre), el("span", "fm-ayuda", (x.anexo ? "Anexo: " + x.anexo + " · " : "") + (x.fecha ? fmt(x.fecha) : "sin fecha")));
      const ed = boton("Cambiar", "doc-editar", true);
      ed.addEventListener("click", () => {
        f.editDoc = i;
        pintar();
      });
      const q = boton("Quitar", "doc-quitar", true);
      q.addEventListener("click", async () => {
        poner(await papel.quitarDoc(i, { por: por() }));
        pintar();
      });
      t.append(ed, q);
      s.append(t);
    });
    if (f.editDoc != null || d.docs.length < def.maxDocs) {
      const prev = f.editDoc != null && f.editDoc >= 0 ? d.docs[f.editDoc] : { referencia: "", nombre: "", anexo: "", fecha: "" };
      const form = el("div", "pl-form");
      form.dataset.seccion = "form-doc";
      const r = campo({ id: "pl-doc-ref", etiqueta: "Referencia *", valor: prev.referencia });
      const n = campo({ id: "pl-doc-nombre", etiqueta: "Nombre del documento *", valor: prev.nombre });
      const a = campo({ id: "pl-doc-anexo", etiqueta: "Documento anexo (nombre o enlace)", valor: prev.anexo });
      const fe = campo({ id: "pl-doc-fecha", etiqueta: "Fecha", tipo: "date", valor: prev.fecha });
      const g = boton(f.editDoc != null ? "Guardar el cambio" : "Agregar el documento", "doc-guardar");
      g.addEventListener("click", async () => {
        const x = await papel.guardarDoc(f.editDoc != null ? f.editDoc : -1, { referencia: r.valor(), nombre: n.valor(), anexo: a.valor(), fecha: fe.valor() }, { por: por() });
        poner(x, "Documento guardado.");
        if (x.ok) f.editDoc = null;
        pintar();
      });
      form.append(r.nodo, n.nodo, a.nodo, fe.nodo, g);
      if (f.editDoc != null) {
        const x = boton("Cancelar", "doc-cancelar", true);
        x.addEventListener("click", () => {
          f.editDoc = null;
          pintar();
        });
        form.append(x);
      }
      s.append(form);
    } else s.append(el("p", "fm-ayuda", "Ya hay " + def.maxDocs + " documentos, que es el máximo de la hoja original."));
    const sin = el("label", "fm-check");
    const cb = el("input");
    cb.type = "checkbox";
    cb.dataset.campo = "pl-sin-otros";
    cb.checked = d.sinOtros;
    cb.addEventListener("change", async () => {
      poner(await papel.marcarSinOtros(cb.checked, { por: por() }));
      pintar();
    });
    sin.append(cb, el("span", null, "No hay otros requerimientos para este encargo"));
    s.append(sin);
    return s;
  };

  /* ---------- riesgos identificados ---------- */
  const riesgosBloque = () => {
    const s = sec("Riesgos identificados", "riesgos");
    const d = papel.obtener();
    d.riesgos.forEach((x, i) => {
      const t = el("div", "pl-doc");
      t.dataset.riesgo = i;
      t.append(el("strong", null, x.nivel + " · " + x.tipo), el("span", "fm-ayuda", x.descripcion + (x.control ? " — Control: " + x.control + (x.frecuencia ? " (" + x.frecuencia + ")" : "") : "") + (x.refPT ? " · Ref. " + x.refPT : "")));
      const ed = boton("Cambiar", "riesgo-editar", true);
      ed.addEventListener("click", () => {
        f.editRiesgo = i;
        pintar();
      });
      const q = boton("Quitar", "riesgo-quitar", true);
      q.addEventListener("click", async () => {
        poner(await papel.quitarRiesgo(i, { por: por() }));
        pintar();
      });
      t.append(ed, q);
      s.append(t);
    });
    if (f.editRiesgo != null || d.riesgos.length < MAX_RIESGOS) {
      const prev = f.editRiesgo != null && f.editRiesgo >= 0 ? d.riesgos[f.editRiesgo] : { descripcion: "", tipo: "", nivel: "", control: "", frecuencia: "", refPT: "" };
      const form = el("div", "pl-form");
      form.dataset.seccion = "form-riesgo";
      const de = campo({ id: "pl-r-desc", etiqueta: "Descripción del riesgo *", tipo: "textarea", valor: prev.descripcion });
      const ti = campo({ id: "pl-r-tipo", etiqueta: "Tipo de riesgo *", tipo: "select", opciones: ["", ...TIPOS_RIESGO], valor: prev.tipo });
      const ni = campo({ id: "pl-r-nivel", etiqueta: "Nivel de riesgo *", tipo: "select", opciones: ["", ...NIVELES], valor: prev.nivel });
      const co = campo({ id: "pl-r-control", etiqueta: "Control identificado", tipo: "textarea", valor: prev.control });
      const fr = campo({ id: "pl-r-frec", etiqueta: "Frecuencia del control", tipo: "select", opciones: ["", ...FRECUENCIAS], valor: prev.frecuencia });
      const rf = campo({ id: "pl-r-ref", etiqueta: "Ref. PT", valor: prev.refPT });
      const g = boton(f.editRiesgo != null ? "Guardar el cambio" : "Agregar el riesgo", "riesgo-guardar");
      g.addEventListener("click", async () => {
        const x = await papel.guardarRiesgo(f.editRiesgo != null ? f.editRiesgo : -1, { descripcion: de.valor(), tipo: ti.valor(), nivel: ni.valor(), control: co.valor(), frecuencia: fr.valor(), refPT: rf.valor() }, { por: por() });
        poner(x, "Riesgo guardado.");
        if (x.ok) f.editRiesgo = null;
        pintar();
      });
      form.append(de.nodo, ti.nodo, ni.nodo, co.nodo, fr.nodo, rf.nodo, g);
      if (f.editRiesgo != null) {
        const x = boton("Cancelar", "riesgo-cancelar", true);
        x.addEventListener("click", () => {
          f.editRiesgo = null;
          pintar();
        });
        form.append(x);
      }
      s.append(form);
    } else s.append(el("p", "fm-ayuda", "Ya hay " + MAX_RIESGOS + " riesgos, que es el máximo de la hoja original."));
    return s;
  };

  /* ---------- conclusión del socio (clasificación y declaraciones) ---------- */
  const conclusionBloque = () => {
    const s = sec("Conclusión del socio", "conclusion");
    const d = papel.obtener();
    s.append(el("p", "pl-req-t", def.clasificacion.pregunta));
    const c = campo({ id: "pl-clasif", etiqueta: "Clasificación del cliente", tipo: "select", opciones: ["", ...def.clasificacion.opciones], valor: d.clasificacion });
    c.ctrl.addEventListener("change", async () => {
      poner(await papel.guardarConclusion({ clasificacion: c.valor() }, { por: por() }));
      repintarResumen();
    });
    s.append(c.nodo);
    const marcas = [];
    def.declaraciones.forEach((t, i) => {
      const fila = el("label", "pl-decl");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = !!d.decl[i];
      cb.dataset.decl = i;
      marcas.push(cb);
      cb.addEventListener("change", async () => {
        poner(await papel.guardarConclusion({ decl: marcas.map((x) => x.checked) }, { por: por() }));
        repintarResumen();
      });
      fila.append(cb, el("span", null, t));
      s.append(fila);
    });
    return s;
  };

  /* ---------- BA-02-5: diagrama que se llena con lo de otros papeles ---------- */
  const cuadrosBloques = () => {
    const grupos = porRotulo(def, papel.obtener().compuesto);
    const secciones = [...new Set(grupos.map((g) => g.seccion))].map((nombre, i) => {
      const s = sec(nombre, "cuadros-" + (i + 1));
      grupos
        .filter((g) => g.seccion === nombre)
        .forEach((g) => {
          const caja = el("div", "pl-req pl-cuadro");
          caja.dataset.rotulo = g.rotulo;
          caja.append(el("p", "pl-req-t", g.rotulo));
          const t = el("p", g.texto ? "pl-cuadro-t" : "fm-ayuda", g.texto || "Pendiente: se completa en " + g.fuente + ".");
          caja.append(t, el("p", "fm-ayuda", "Viene de " + g.fuente));
          s.append(caja);
        });
      return s;
    });
    const origen = sec("Papeles de origen", "origen");
    origen.append(el("p", "fm-ayuda", "Los cuadros no se escriben aquí: para cambiar uno, corrija su papel de origen y el diagrama se actualiza solo."));
    const fila = el("div", "fm-acciones");
    fuentesDe(def).forEach((x) => {
      const b = boton("Abrir " + x, "abrir-origen", true);
      b.dataset.papel = x;
      b.addEventListener("click", () => window.AuditX && window.AuditX.panel && window.AuditX.panel.irA(x));
      fila.append(b);
    });
    origen.append(fila);
    return [origen, ...secciones];
  };

  /* ---------- observaciones finales ---------- */
  const finalBloque = () => {
    const s = sec(def.etiquetaFinal || "Observaciones finales", "final");
    const t = campo({ id: "pl-final", etiqueta: def.etiquetaFinal || "Observaciones finales", tipo: "textarea", valor: papel.obtener().final });
    t.ctrl.rows = 4;
    t.ctrl.maxLength = LARGOS.final;
    t.ctrl.addEventListener("change", async () => {
      poner(await papel.guardarFinal(t.valor(), { por: por() }));
      repintarResumen();
    });
    s.append(t.nodo);
    return s;
  };

  /* ---------- hoja de Excel ---------- */
  const hojaBloque = () => {
    const s = sec("Hoja de Excel «" + def.hoja + "»", "hoja");
    s.append(el("p", "fm-ayuda", def.compuestos ? "Crea la hoja con el diagrama del papel original (si no existe) y lo llena. Lo que se escriba en la hoja en " + def.etiquetaFinal.toLowerCase() + " se puede traer aquí; los cuadros del diagrama se reescriben con lo de sus papeles de origen." : "Crea la hoja con la plantilla del papel original (si no existe) y escribe en ella lo que hay aquí. Desde ahí se actualiza sola con cada cambio. Si alguien escribe en la hoja, aparece arriba el aviso para traerlo; nada se sobrescribe sin que usted lo decida."));
    const aviso = el("div");
    const ll = boton("Llevar a la hoja", "llevar-hoja");
    ll.addEventListener("click", async () => {
      ll.disabled = true;
      const r = await papel.llevarAHoja();
      ll.disabled = false;
      aviso.textContent = "";
      aviso.append(r.ok ? mensaje((r.creada ? "Se creó la hoja «" + def.hoja + "» con su plantilla. " : "") + "Hoja actualizada.", "ok") : mensaje(r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : r.motivo === "bloqueada" ? r.error : "No se pudo escribir la hoja: " + (r.error || r.motivo), r.motivo === "error" ? "error" : "aviso"));
    });
    const ab = boton("Abrir la hoja", "abrir-hoja", true);
    ab.addEventListener("click", async () => {
      const r = await papel.abrirHoja();
      aviso.textContent = "";
      aviso.append(r.ok ? mensaje("Hoja abierta.", "ok") : mensaje(r.motivo === "no-existe" ? "La hoja todavía no existe: pulse «Llevar a la hoja»." : r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo abrir la hoja.", "aviso"));
    });
    const fila = el("div", "fm-acciones");
    fila.append(ll, ab);
    s.append(fila, aviso);
    return s;
  };

  const pintar = () => {
    abajo.textContent = "";
    abajo.append(selectorUsuario());
    abajo.append(resumenBloque(), encargoBloque());
    if (f.aviso) abajo.append(mensaje(f.aviso.texto, f.aviso.tipo));
    if (def.requerimientos) abajo.append(guiaBloque(), ...(def.plegable ? [...requerimientosPlegados(), el("p", "fm-ayuda", def.notaFinal)] : [requerimientosBloque()]));
    if (def.tablas) abajo.append(guiaBloque(), ...(def.resumenVista ? [calculosBloque()] : []), ...tablasBloques());
    if (def.compuestos) abajo.append(...cuadrosBloques());
    if (def.clasificacion) abajo.append(conclusionBloque());
    if (def.maxDocs) abajo.append(documentosBloque());
    if (!def.compuestos && !def.sinRiesgos) abajo.append(riesgosBloque()); // el diagrama y el checklist BA-12 no llevan tabla de riesgos
    if (def.observaciones) abajo.append(finalBloque());
    abajo.append(hojaBloque());
  };

  const h = enCambios(abajo, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:proyecto-cambio", "auditx:flujo-cambio", "auditx:papel-lista-traido"]);
  papel.cargar().then(pintar);
  return { destruir: () => (ficha.destruir && ficha.destruir(), h.destruir()) };
};

export const montarAA04 = montarLista("AA-04");
export const montarAA09 = montarLista("AA-09");
export const montarAA051 = montarLista("AA-05-1");
export const montarAA052 = montarLista("AA-05-2");
export const montarAA06 = montarLista("AA-06");
export const montarAA07 = montarLista("AA-07");
