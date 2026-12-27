/*
 * AuditX — Biblioteca de Riesgos (M1-03)
 * Consultar los riesgos por industria, categoría y ciclo del negocio; agregar riesgos nuevos; llevar el listado a la hoja «Biblioteca de Riesgos».
 */

import flujo, { hoyISO } from "./flujo.js";
import biblioteca, { INDUSTRIAS, OTRO, HOJA_BIBLIOTECA, LARGOS } from "./biblioteca.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";
import { avisoHoja as avisoDeHoja } from "./vista-sinc.js";

const URL_VIDEO = "https://www.auditool.org/blog/webinars1/video/ab-biblioteca-de-riesgos";
const TODAS = "Todas";

export function montarBiblioteca(c) {
  const f = { industria: "", categoria: "", ciclo: "", texto: "", mostrar: 25, abierto: false, borrador: null, quitando: null };
  let aviso = null;
  let avisoHoja = null;

  const hojaAviso = avisoDeHoja("BIBLIOTECA");
  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M1-03"), el("span", "fl-nombre", "Biblioteca de Riesgos"));
    c.append(h, selectorUsuario(), hojaAviso);
    const yo = flujo.usuarioActual();
    const fijada = biblioteca.industriaDelEncargo();
    if (fijada && !f.industria) f.industria = fijada;

    c.append(el("p", "fm-ayuda", biblioteca.total() + " riesgos en la biblioteca (" + biblioteca.totalPropios() + " agregados por el equipo). Consulte por industria, categoría y ciclo del negocio, o agregue uno nuevo."));
    if (aviso) c.append(mensaje(aviso.texto, aviso.tipo));

    /* --- industria del encargo --- */
    const enc = el("div", "fm-tarjeta");
    enc.dataset.seccion = "industria-encargo";
    const ind = campo({ id: "bib-industria-encargo", etiqueta: "Industria del encargo", tipo: "select", opciones: ["Sin definir", ...INDUSTRIAS], valor: fijada || "Sin definir", ayuda: "Si la define, los riesgos nuevos se agregan a esa industria (como en el original)." });
    ind.ctrl.addEventListener("change", async () => {
      const r = await biblioteca.fijarIndustria(ind.valor() === "Sin definir" ? "" : ind.valor(), { por: yo && yo.id });
      aviso = r.ok ? null : { texto: r.error, tipo: "error" };
      if (r.ok) {
        f.industria = ind.valor() === "Sin definir" ? "" : ind.valor();
        f.categoria = "";
        f.ciclo = "";
      }
      pintar();
    });
    enc.append(ind.nodo);
    c.append(enc);

    /* --- consulta --- */
    const sec = el("section", "fl-hist");
    sec.dataset.seccion = "consulta";
    const fi = campo({ id: "bib-industria", etiqueta: "Industria", tipo: "select", opciones: [TODAS, ...INDUSTRIAS], valor: f.industria || TODAS });
    const cats = biblioteca.categorias(f.industria);
    if (f.categoria && !cats.includes(f.categoria)) f.categoria = "";
    const fc = campo({ id: "bib-categoria", etiqueta: "Categoría", tipo: "select", opciones: [TODAS, ...cats], valor: f.categoria || TODAS });
    const cis = biblioteca.ciclos(f.industria, f.categoria);
    if (f.ciclo && !cis.includes(f.ciclo)) f.ciclo = "";
    const fy = campo({ id: "bib-ciclo", etiqueta: "Ciclo del negocio", tipo: "select", opciones: [TODAS, ...cis], valor: f.ciclo || TODAS });
    const ft = campo({ id: "bib-texto", etiqueta: "Buscar", valor: f.texto });
    ft.ctrl.type = "search";
    fi.ctrl.addEventListener("change", () => {
      f.industria = fi.valor() === TODAS ? "" : fi.valor();
      f.categoria = "";
      f.ciclo = "";
      f.mostrar = 25;
      pintar();
    });
    fc.ctrl.addEventListener("change", () => {
      f.categoria = fc.valor() === TODAS ? "" : fc.valor();
      f.ciclo = "";
      f.mostrar = 25;
      pintar();
    });
    fy.ctrl.addEventListener("change", () => {
      f.ciclo = fy.valor() === TODAS ? "" : fy.valor();
      f.mostrar = 25;
      pintar();
    });
    ft.ctrl.addEventListener("input", () => {
      f.texto = ft.valor();
      f.mostrar = 25;
      dibujar();
    });
    sec.append(fi.nodo, fc.nodo, fy.nodo, ft.nodo);
    const cuenta = el("p", "fm-ayuda");
    cuenta.dataset.dato = "cuenta";
    const acc = el("div", "fm-acciones");
    const lista = el("div", "es-lista");
    lista.dataset.lista = "riesgos";
    const zonaHoja = el("div");
    sec.append(cuenta, acc, zonaHoja, lista);
    c.append(sec);

    function dibujar() {
      const items = biblioteca.buscar({ industria: f.industria, categoria: f.categoria, ciclo: f.ciclo, texto: f.texto });
      cuenta.textContent = items.length + (items.length === 1 ? " riesgo" : " riesgos");
      lista.textContent = "";
      acc.textContent = "";
      const bh = el("button", "fl-btn fl-btn-sec", "Llevar a la hoja de Excel");
      bh.type = "button";
      bh.dataset.accion = "bib-hoja";
      bh.disabled = !items.length;
      bh.addEventListener("click", async () => {
        bh.disabled = true;
        const r = await biblioteca.llevarAHoja(items);
        bh.disabled = false;
        avisoHoja = r.ok ? { texto: "Hoja «" + HOJA_BIBLIOTECA + "» " + (r.creada ? "creada" : "actualizada") + " con " + r.filas + " riesgos.", tipo: "ok" } : { texto: r.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede escribir la hoja." : "No se pudo escribir la hoja: " + (r.error || "error"), tipo: r.motivo === "fuera-de-excel" ? "aviso" : "error" };
        zonaHoja.textContent = "";
        zonaHoja.append(mensaje(avisoHoja.texto, avisoHoja.tipo));
      });
      acc.append(bh);
      if (!items.length) lista.append(el("p", "fl-vacio", "No hay riesgos con ese filtro."));
      items.slice(0, f.mostrar).forEach((x) => {
        const it = el("details", "fm-tarjeta");
        it.dataset.riesgo = x.id;
        const s = el("summary");
        s.append(el("strong", null, x.riesgo));
        it.append(s);
        it.append(el("div", "fm-ayuda", [x.industria, x.categoria, x.ciclo].filter(Boolean).join(" · ")));
        if (x.descripcion) it.append(el("p", null, x.descripcion));
        if (x.negocio) {
          it.append(el("div", "fm-etiqueta", "Riesgo de negocio y/o fraude significativo"));
          it.append(el("p", null, x.negocio));
        }
        if (x.implicaciones) {
          it.append(el("div", "fm-etiqueta", "Implicaciones en los estados financieros / cuentas"));
          it.append(el("p", null, x.implicaciones));
        }
        if (x.propio) {
          it.append(el("div", "fm-ayuda", "Agregado por " + x.registro.por.nombre + " el " + hoyISO(new Date(x.registro.fecha)).split("-").reverse().join("/")));
          if (biblioteca.puedeQuitar(x, yo && yo.id)) {
            if (f.quitando === x.id) {
              const si = el("button", "fl-btn", "Sí, quitar de la biblioteca");
              si.type = "button";
              si.dataset.accion = "bib-quitar-confirmar";
              si.addEventListener("click", async () => {
                const r = await biblioteca.quitar(x.id, { por: yo && yo.id });
                f.quitando = null;
                aviso = r.ok ? { texto: "Se quitó el riesgo «" + x.riesgo + "».", tipo: "ok" } : { texto: r.error, tipo: "error" };
                pintar();
              });
              it.append(si);
            } else {
              const q = el("button", "fl-btn fl-btn-sec", "Quitar");
              q.type = "button";
              q.dataset.accion = "bib-quitar";
              q.addEventListener("click", () => {
                f.quitando = x.id;
                f.abierto = f.abierto;
                dibujar();
                const d = lista.querySelector("[data-riesgo='" + x.id + "']");
                if (d) d.open = true;
              });
              it.append(q);
            }
          }
        }
        lista.append(it);
      });
      if (items.length > f.mostrar) {
        const mas = el("button", "fl-btn fl-btn-sec", "Mostrar más (" + (items.length - f.mostrar) + ")");
        mas.type = "button";
        mas.dataset.accion = "bib-mas";
        mas.addEventListener("click", () => {
          f.mostrar += 25;
          dibujar();
        });
        lista.append(mas);
      }
    }
    dibujar();

    /* --- agregar --- */
    const ag = el("details", "fl-bloque");
    ag.dataset.seccion = "agregar-riesgo";
    ag.open = f.abierto;
    ag.addEventListener("toggle", () => (f.abierto = ag.open));
    ag.append(el("summary", null, "Agregar un riesgo a la biblioteca"));
    const b = f.borrador || { industria: fijada || "", categoria: "", categoriaNueva: "", ciclo: "", cicloNuevo: "", riesgo: "", descripcion: "", negocio: "", implicaciones: "" };
    const nInd = campo({ id: "nr-industria", etiqueta: "Industria", tipo: "select", opciones: ["Elija…", ...INDUSTRIAS], valor: fijada || b.industria || "Elija…", deshabilitado: !!fijada });
    const nCat = campo({ id: "nr-categoria", etiqueta: "Categoría", tipo: "select", opciones: ["Elija…"], valor: "Elija…" });
    const nCatN = campo({ id: "nr-categoria-nueva", etiqueta: "Categoría nueva", valor: b.categoriaNueva });
    const nCic = campo({ id: "nr-ciclo", etiqueta: "Ciclo del negocio", tipo: "select", opciones: ["Elija…"], valor: "Elija…" });
    const nCicN = campo({ id: "nr-ciclo-nuevo", etiqueta: "Ciclo del negocio nuevo", valor: b.cicloNuevo });
    const nRie = campo({ id: "nr-riesgo", etiqueta: "Riesgo", valor: b.riesgo, requerido: true });
    const nDes = campo({ id: "nr-descripcion", etiqueta: "Breve descripción del riesgo", tipo: "textarea", valor: b.descripcion, requerido: true });
    const nNeg = campo({ id: "nr-negocio", etiqueta: "Riesgo de negocio y/o fraude significativo", tipo: "textarea", valor: b.negocio });
    const nImp = campo({ id: "nr-implicaciones", etiqueta: "Implicaciones en los estados financieros / cuentas", tipo: "textarea", valor: b.implicaciones });
    const llenarSelect = (ctrl, opciones, valor) => {
      ctrl.textContent = "";
      ["Elija…", ...opciones, OTRO].forEach((o) => {
        const op = el("option", null, o);
        op.value = o;
        if (o === valor) op.selected = true;
        ctrl.append(op);
      });
    };
    const refrescar = () => {
      const industria = nInd.valor() === "Elija…" ? "" : nInd.valor();
      llenarSelect(nCat.ctrl, industria ? biblioteca.categorias(industria) : [], b.categoria);
      const cat = nCat.valor() === "Elija…" || nCat.valor() === OTRO ? "" : nCat.valor();
      llenarSelect(nCic.ctrl, industria ? biblioteca.ciclos(industria, cat) : [], b.ciclo);
      nCatN.nodo.hidden = nCat.valor() !== OTRO;
      nCicN.nodo.hidden = nCic.valor() !== OTRO;
    };
    const guardarBorrador = () => {
      const vacio = (x) => (x === "Elija…" ? "" : x);
      f.borrador = { industria: vacio(nInd.valor()), categoria: vacio(nCat.valor()), categoriaNueva: nCatN.valor(), ciclo: vacio(nCic.valor()), cicloNuevo: nCicN.valor(), riesgo: nRie.valor(), descripcion: nDes.valor(), negocio: nNeg.valor(), implicaciones: nImp.valor() };
      Object.assign(b, f.borrador);
    };
    nInd.ctrl.addEventListener("change", () => {
      b.categoria = "";
      b.ciclo = "";
      guardarBorrador();
      b.categoria = "";
      b.ciclo = "";
      refrescar();
    });
    nCat.ctrl.addEventListener("change", () => {
      guardarBorrador();
      b.ciclo = "";
      refrescar();
    });
    [nCic, nCicN, nCatN, nRie, nDes, nNeg, nImp].forEach((x) => x.ctrl.addEventListener(x.ctrl.tagName === "SELECT" ? "change" : "input", guardarBorrador));
    nCic.ctrl.addEventListener("change", refrescar);
    refrescar();
    const zonaAg = el("div");
    const ir = el("button", "fl-btn", "Agregar a la biblioteca");
    ir.type = "button";
    ir.dataset.accion = "bib-agregar";
    ir.addEventListener("click", async () => {
      guardarBorrador();
      const d = f.borrador;
      const r = await biblioteca.agregar({ industria: d.industria, categoria: d.categoria, categoriaNueva: d.categoriaNueva, ciclo: d.ciclo, cicloNuevo: d.cicloNuevo, riesgo: d.riesgo, descripcion: d.descripcion, negocio: d.negocio, implicaciones: d.implicaciones }, { por: yo && yo.id });
      if (!r.ok) {
        zonaAg.textContent = "";
        zonaAg.append(mensaje(r.error, "error"));
        return;
      }
      f.borrador = null;
      f.abierto = false;
      aviso = { texto: "Se agregó el riesgo «" + r.riesgo.riesgo + "» a la biblioteca" + (r.categoriaNueva ? " (con una categoría nueva)" : "") + (r.cicloNuevo ? " (con un ciclo del negocio nuevo)" : "") + ".", tipo: "ok" };
      pintar();
    });
    const lim = el("button", "fl-btn fl-btn-sec", "Limpiar");
    lim.type = "button";
    lim.dataset.accion = "bib-limpiar";
    lim.addEventListener("click", () => {
      f.borrador = null;
      f.abierto = true;
      pintar();
    });
    const fila = el("div", "fm-acciones");
    fila.append(ir, lim);
    ag.append(nInd.nodo, nCat.nodo, nCatN.nodo, nCic.nodo, nCicN.nodo, nRie.nodo, nDes.nodo, nNeg.nodo, nImp.nodo, fila, zonaAg);
    c.append(ag);
    const p = el("p", "fm-ayuda");
    const a = el("a", null, "Ver el video explicativo");
    a.href = URL_VIDEO;
    a.target = "_blank";
    a.rel = "noopener";
    p.append(a);
    c.append(p);
  };
  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:biblioteca-cambio"]);
  pintar();
  return h;
}
