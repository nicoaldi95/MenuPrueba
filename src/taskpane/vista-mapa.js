/*
 * AuditX — Vista de los mapas de calor «MC-RN» y «MC-TS»: firma, mapa (se toca una casilla para ver qué hay en ella) y resumen.
 */
import riesgos, { ESCALA } from "./riesgos.js";
import { MAPAS, registros, enCelda, colorDe, llevarMapa } from "./mapas-calor.js";
import { montarFicha } from "./flujo-ficha.js";
import { el, mensaje, enCambios } from "./ui.js";

/* global window */

const POR_CASILLA = 3;

export const montarMapa = (id) => (c) => {
  const m = MAPAS[id];
  const esNegocio = id === "MC-RN";
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "pl");
  c.append(arriba, abajo);
  const ficha = montarFicha(arriba, id, { simularContenido: false });
  let elegida = null; // { impacto, prob }
  const aviso = el("div");
  const boton = (texto, accion, sec, alTocar) => {
    const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), texto);
    b.type = "button";
    b.dataset.accion = accion;
    b.addEventListener("click", alTocar);
    return b;
  };
  const ir = (x) => window.AuditX.panel.irA(x);

  const mapaBloque = (rs) => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = "mapa";
    s.append(el("strong", "fm-tarjeta-t", "Mapa de calor"));
    const g = el("div", "pl-matriz");
    [...ESCALA].reverse().forEach((i) => {
      g.append(el("div", null, i));
      ESCALA.forEach((p) => {
        const xs = enCelda(rs, i, p);
        const d = el(xs.length ? "button" : "div", xs.length ? "mc-casilla" : null, xs.slice(0, POR_CASILLA).map(m.corto).join(", ") + (xs.length > POR_CASILLA ? " +" + (xs.length - POR_CASILLA) : ""));
        d.style.background = colorDe(i, p);
        d.dataset.casilla = i + "/" + p;
        d.title = "Impacto " + i + ", probabilidad " + p;
        if (xs.length) {
          d.type = "button";
          const abierta = !!elegida && elegida.impacto === i && elegida.prob === p;
          d.setAttribute("aria-pressed", String(abierta));
          d.setAttribute("aria-label", d.title + ": " + xs.length + " registro(s)");
          d.addEventListener("click", () => {
            elegida = abierta ? null : { impacto: i, prob: p };
            pintar();
          });
        }
        g.append(d);
      });
    });
    g.append(el("div"));
    ESCALA.forEach((p) => g.append(el("div", null, p)));
    s.append(g, el("p", "fm-ayuda", "Filas: impacto. Columnas: probabilidad. Toque una casilla con registros para ver cuáles son."));
    const xs = elegida ? enCelda(rs, elegida.impacto, elegida.prob) : [];
    if (xs.length) {
      const z = el("div");
      z.dataset.zona = "casilla";
      z.append(el("h4", "pl-req-sec", "Impacto " + elegida.impacto + ", probabilidad " + elegida.prob));
      xs.forEach((r) => {
        const b = el("button", "fl-link", m.nombre(r));
        b.type = "button";
        b.addEventListener("click", () => {
          riesgos.prepararFormulario({ pestana: esNegocio ? "negocio" : "transaccion", id: esNegocio ? r.id : r.cuenta });
          ir("riesgo-nuevo");
        });
        const p = el("p");
        p.append(b);
        z.append(p);
      });
      s.append(z);
    }
    return s;
  };

  const resumenBloque = (rs) => {
    const s = el("details", "fm-tarjeta pl-grupo");
    s.dataset.seccion = "resumen";
    s.append(el("summary", "fm-tarjeta-t", "Resumen (" + rs.length + ")"));
    rs.forEach((r) => {
      const v = m.renglon(r);
      const p = el("p", "fm-ayuda");
      p.append(el("strong", null, m.nombre(r) + " · " + r.resultado));
      m.columnas.slice(1, -1).forEach((k, i) => v[i + 1] && p.append(el("br"), k + ": " + v[i + 1]));
      s.append(p);
    });
    return s;
  };

  const pintar = () => {
    const rs = registros(id);
    abajo.textContent = "";
    if (!rs.length) abajo.append(mensaje("El mapa está vacío: se llena solo con los registros de la matriz «" + m.matriz + "».", "aviso"));
    abajo.append(mapaBloque(rs));
    if (rs.length) abajo.append(resumenBloque(rs));
    const h = el("section", "fm-tarjeta");
    h.dataset.seccion = "hoja";
    h.append(el("strong", "fm-tarjeta-t", "Hoja de Excel «" + m.hoja + "»"), el("p", "fm-ayuda", "Dibuja el mapa y su resumen en la hoja. Después se actualiza sola cuando cambia la matriz; por eso no conviene escribir a mano en ella."));
    const fila = el("div", "fm-acciones");
    const b = boton("Llevar a la hoja", "llevar-hoja", false, async () => {
      b.disabled = true;
      const x = await llevarMapa(id);
      b.disabled = false;
      aviso.textContent = "";
      aviso.append(x.ok ? mensaje((x.creada ? "Se creó la hoja. " : "") + "Mapa actualizado con " + x.filas + " registro(s).", "ok") : mensaje(x.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo dibujar la hoja: " + (x.error || x.motivo), x.motivo === "error" ? "error" : "aviso"));
    });
    fila.append(b, boton("Ir a la matriz", "ir-matriz", true, () => ir(m.matriz)));
    h.append(fila, aviso);
    abajo.append(h);
  };
  pintar();
  const h = enCambios(abajo, pintar, ["auditx:riesgos-cambio"]);
  return { destruir: () => (ficha.destruir && ficha.destruir(), h.destruir()) };
};
