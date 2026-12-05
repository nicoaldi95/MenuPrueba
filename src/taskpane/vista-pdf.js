/*
 * AuditX — Generar PDF (M2-11, propuesto)
 * Ficha de firmas de un papel o de todos los que están en el flujo.
 * El PDF del libro completo con la API de Office queda como prueba experimental.
 */

import flujo from "./flujo.js";
import { pdfDeFichas } from "./historial.js";
import { descargarPdf, pdfDelLibro, pdfDeLaHojaActiva, restaurarHojas, hojasPendientesDeRestaurar } from "./pdf.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";

export function montarPdf(c) {
  let aviso = null;
  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M2-11 (propuesto)"), el("span", "fl-nombre", "Generar PDF"));
    c.append(h, selectorUsuario());
    /* --- hoja activa (como el original) --- */
    const ha = el("div", "fm-tarjeta");
    ha.dataset.seccion = "hoja-activa";
    const hat = el("div", "fm-tarjeta-t");
    hat.append(el("strong", null, "PDF de la hoja que tiene abierta"));
    ha.append(hat);
    ha.append(el("p", "fm-ayuda", "Genera el PDF de la hoja activa, respetando su área de impresión. El nombre sugerido lleva el de la hoja, la fecha y la hora. Por unos segundos se ocultan las demás hojas visibles y luego se muestran de nuevo."));
    const pend = hojasPendientesDeRestaurar();
    if (pend.length) {
      ha.append(mensaje("Quedaron " + pend.length + " hojas ocultas de una exportación anterior. Restáurelas para volver a verlas.", "aviso"));
      const rb = el("button", "fl-btn", "Restaurar hojas visibles");
      rb.type = "button";
      rb.dataset.accion = "restaurar-hojas";
      rb.addEventListener("click", async () => {
        const r = await restaurarHojas();
        aviso = r.ok ? { t: "Se volvieron a mostrar " + r.restauradas + " hojas.", k: "ok" } : { t: r.motivo === "fuera-de-excel" ? "Solo funciona dentro de Excel." : "No se pudieron restaurar: " + (r.error || "error"), k: "error" };
        pintar();
      });
      ha.append(rb);
    }
    const bh = el("button", "fl-btn", "Generar PDF de la hoja activa");
    bh.type = "button";
    bh.dataset.accion = "hoja-activa";
    bh.addEventListener("click", async () => {
      bh.disabled = true;
      bh.textContent = "Generando…";
      const r = await pdfDeLaHojaActiva();
      if (r.ok) {
        descargarPdf(r.bytes, r.nombre);
        aviso = { t: "PDF de «" + r.hoja + "» generado (" + Math.round(r.bytes.length / 1024) + " KB) como «" + r.nombre + "». Revise que traiga solo esa hoja." + (r.restauro ? "" : " Atención: no se pudieron volver a mostrar todas las hojas; use «Restaurar hojas visibles»."), k: r.restauro ? "ok" : "aviso" };
      } else {
        aviso = { t: r.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede generar el PDF de una hoja." : (r.error || "No se pudo generar el PDF.") + (r.restauro === false ? " Use «Restaurar hojas visibles»." : ""), k: r.motivo === "fuera-de-excel" || r.motivo === "protegido" || r.motivo === "pendientes" ? "aviso" : "error" };
      }
      pintar();
    });
    ha.append(bh);
    c.append(ha);
    if (aviso) c.append(mensaje(aviso.t, aviso.k));

    c.append(el("h3", null, "Ficha de firmas"));
    const papeles = flujo.papeles();
    const sel = campo({ id: "pdf-papel", etiqueta: "Papel", tipo: "select", opciones: ["Todos los papeles del flujo", ...papeles.map((p) => p.id + " " + p.etiqueta.replace(/^AA-\S+\s*/, ""))] });
    c.append(sel.nodo);
    c.append(el("p", "fm-ayuda", "La ficha trae el estado, los responsables y el historial completo: quién elaboró, revisó y firmó, con fecha y comentarios."));
    const b = el("button", "fl-btn", "Generar y descargar PDF");
    b.type = "button";
    b.dataset.accion = "generar";
    b.addEventListener("click", () => {
      const v = sel.valor();
      const ids = v.startsWith("Todos") ? papeles.map((p) => p.id) : [v.split(" ")[0]];
      const ok = descargarPdf(pdfDeFichas(ids), ids.length === 1 ? "ficha-" + ids[0] + ".pdf" : "fichas-de-firmas.pdf");
      aviso = ok ? { t: "Se generó el PDF. Si no ve la descarga, revise el bloqueo de descargas.", k: "ok" } : { t: "No se pudo generar el PDF.", k: "error" };
      pintar();
    });
    c.append(b);

    const exp = el("details", "fl-bloque");
    exp.append(el("summary", null, "Libro completo (experimental)"));
    exp.append(el("p", "fm-ayuda", "Usa la función de Office que exporta todo el libro a PDF. No permite elegir hojas y con 295 hojas puede tardar mucho. Solo funciona dentro de Excel."));
    const e = el("button", "fl-btn fl-btn-sec", "Probar PDF del libro");
    e.type = "button";
    e.dataset.accion = "libro";
    e.addEventListener("click", async () => {
      e.disabled = true;
      e.textContent = "Generando…";
      try {
        const bytes = await pdfDelLibro();
        descargarPdf(bytes, "libro-auditx.pdf");
        aviso = { t: "PDF del libro generado (" + Math.round(bytes.length / 1024) + " KB).", k: "ok" };
      } catch (err) {
        aviso = { t: err.message === "fuera-de-excel" ? "Fuera de Excel no se puede generar el PDF del libro." : "No se pudo generar el PDF del libro: " + err.message, k: err.message === "fuera-de-excel" ? "aviso" : "error" };
      }
      pintar();
    });
    exp.append(e);
    c.append(exp);
  };
  const h = enCambios(c, pintar, ["auditx:flujo-usuario"]);
  pintar();
  return h;
}
