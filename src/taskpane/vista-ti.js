/*
 * AuditX — TI · Tiempo Invertido (M2-10)
 * El papel vive en su hoja de Excel y ahora la información va y viene:
 *   · Lo que se escribe en la hoja (horas por mes, presupuesto, actividades) se trae al complemento con un botón
 *     cuando aparece el aviso «La hoja tiene cambios».
 *   · Lo que se registra aquí (actividad, presupuesto, horas del mes) se escribe en la hoja al instante.
 */

import flujo from "./flujo.js";
import { montarFicha } from "./flujo-ficha.js";
import { el, campo, mensaje, enCambios } from "./ui.js";
import ti, { HOJA_TI, MAX_USUARIOS } from "./hoja-ti.js";
import tiempo from "./tiempo.js";
import { MESES } from "./tiempo-hoja.js";

/* global document */

const fmtH = (n) => (n == null ? "—" : String(Math.round(n * 100) / 100).replace(".", ",") + " h");
const fmtFechaHora = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) + " " + iso.slice(11) : "");

export const montarTI = (c) => {
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "hj");
  c.append(arriba, abajo);
  const f = montarFicha(arriba, "ti-tiempo", { simularContenido: false, cambioManual: false });
  let aviso = null;
  let existe = null;
  let borrador = { actividad: "", codigo: "", inicio: "", fin: "" };
  let verTodas = false;

  const por = () => (flujo.usuarioActual() ? flujo.usuarioActual().id : undefined);
  const decir = (t, k) => {
    aviso = { t, k };
    pintar();
  };

  const bloqueTraer = () => {
    const p = tiempo.cambiosPendientes();
    if (!p) return null;
    const b = el("div", "fm-tarjeta ti-cambios");
    b.dataset.zona = "cambios-hoja";
    b.append(el("strong", null, "La hoja tiene cambios"));
    b.append(el("p", "fm-ayuda", "Alguien escribió en «" + HOJA_TI + "» y el complemento todavía no lo tiene. Mientras no los traiga, el complemento no escribe en esa hoja."));
    if (p.avisos.length) {
      const d = el("details");
      d.append(el("summary", null, p.avisos.length + " aviso(s) sobre lo que se leyó"));
      const ul = el("ul", "fm-ayuda");
      p.avisos.slice(0, 15).forEach((x) => ul.append(el("li", null, x)));
      if (p.avisos.length > 15) ul.append(el("li", null, "… y " + (p.avisos.length - 15) + " más."));
      d.append(ul);
      b.append(d);
    }
    const traer = el("button", "fl-btn", "Traer cambios de la hoja");
    traer.type = "button";
    traer.dataset.accion = "traer-hoja";
    traer.addEventListener("click", async () => {
      traer.disabled = true;
      const r = await tiempo.traerCambios({ por: por() });
      decir(r.ok ? "Listo: el complemento ya tiene lo que decía la hoja." : "No se pudo leer la hoja.", r.ok ? "ok" : "aviso");
    });
    b.append(traer);
    return b;
  };

  const tarjetaAuditor = (fila, u) => {
    const t = el("div", "fm-tarjeta");
    t.dataset.codigo = u.codigo;
    const cab = el("div", "fm-tarjeta-t");
    cab.append(el("strong", null, u.nombre || u.codigo), el("span", "fm-ayuda", u.cargo));
    t.append(cab);
    const chips = el("div", "fm-chips");
    [
      "Presupuesto: " + fmtH(fila.presupuesto),
      "Por actividades: " + fmtH(fila.horasActividades),
      "Por mes: " + fmtH(fila.horasMes),
      fila.diferenciaPresupuesto == null ? null : (fila.diferenciaPresupuesto < 0 ? "Pasado del presupuesto: " + fmtH(-fila.diferenciaPresupuesto) : "Queda del presupuesto: " + fmtH(fila.diferenciaPresupuesto)),
    ]
      .filter(Boolean)
      .forEach((x) => chips.append(el("span", "fm-chip", x)));
    t.append(chips);
    const d = el("details");
    d.append(el("summary", null, "Presupuesto y horas por mes"));
    const form = el("div", "fm-form");
    const pres = campo({ id: "presupuesto-" + u.codigo, etiqueta: "Horas presupuestadas", tipo: "text", valor: u.presupuesto == null ? "" : String(u.presupuesto) });
    form.append(pres.nodo);
    const grid = el("div", "fm-fechas");
    const meses = MESES.map((m, i) => {
      const x = campo({ id: "mes-" + u.codigo + "-" + i, etiqueta: m, tipo: "text", valor: u.meses[i] == null ? "" : String(u.meses[i]) });
      grid.append(x.nodo);
      return x;
    });
    form.append(grid);
    const g = el("button", "fl-btn", "Guardar y llevar a la hoja");
    g.type = "button";
    g.dataset.accion = "guardar-auditor";
    g.addEventListener("click", async () => {
      g.disabled = true;
      const r = await tiempo.fijarUsuario(u.codigo, { presupuesto: pres.valor(), meses: meses.map((x) => x.valor()) }, { por: por() });
      decir(r.ok ? "Se guardó y se escribió en la hoja (" + (u.nombre || u.codigo) + ")." : r.error, r.ok ? "ok" : "aviso");
    });
    form.append(g);
    d.append(form);
    t.append(d);
    return t;
  };

  const formularioActividad = (usuarios) => {
    const g = el("div", "fm-form");
    g.append(el("h3", "cm-tit", "Registrar una actividad"));
    const act = campo({ id: "ti-actividad", etiqueta: "Actividad", tipo: "text", valor: borrador.actividad, requerido: true });
    const quien = campo({ id: "ti-auditor", etiqueta: "Auditor", tipo: "select", opciones: [""].concat(usuarios.map((u) => u.codigo)), valor: borrador.codigo, requerido: true });
    // el selector muestra «código · nombre»
    Array.from(quien.ctrl.options).forEach((o) => {
      const u = usuarios.find((x) => x.codigo === o.value);
      o.textContent = u ? u.codigo + " · " + (u.nombre || "") : "Elija…";
    });
    const ini = campo({ id: "ti-inicio", etiqueta: "Inicio", tipo: "datetime-local", valor: borrador.inicio, requerido: true });
    const fin = campo({ id: "ti-fin", etiqueta: "Finalización", tipo: "datetime-local", valor: borrador.fin, requerido: true });
    [act, quien, ini, fin].forEach((x) => {
      x.ctrl.addEventListener("input", () => {
        borrador = { actividad: act.valor(), codigo: quien.valor(), inicio: ini.valor(), fin: fin.valor() };
      });
      x.ctrl.addEventListener("change", () => {
        borrador = { actividad: act.valor(), codigo: quien.valor(), inicio: ini.valor(), fin: fin.valor() };
      });
    });
    g.append(act.nodo, quien.nodo, ini.nodo, fin.nodo);
    const b = el("button", "fl-btn", "Registrar y llevar a la hoja");
    b.type = "button";
    b.dataset.accion = "registrar-actividad";
    b.addEventListener("click", async () => {
      b.disabled = true;
      const r = await tiempo.registrarActividad({ actividad: act.valor(), codigo: quien.valor(), inicio: ini.valor(), fin: fin.valor() }, { por: por() });
      if (r.ok) borrador = { actividad: "", codigo: quien.valor(), inicio: "", fin: "" };
      decir(r.ok ? "Actividad registrada en el complemento y en la hoja (fila " + r.nueva.fila + ")." : r.error, r.ok ? "ok" : "aviso");
    });
    g.append(b);
    return g;
  };

  const listaActividades = (acts, usuarios) => {
    const w = el("div", "fm-form");
    w.append(el("h3", "cm-tit", "Actividades registradas (" + acts.length + ")"));
    if (!acts.length) {
      w.append(el("p", "fm-ayuda", "Todavía no hay actividades."));
      return w;
    }
    const orden = acts.slice().sort((a, b) => b.fila - a.fila);
    (verTodas ? orden : orden.slice(0, 15)).forEach((a) => {
      const t = el("div", "fm-tarjeta");
      t.dataset.fila = String(a.fila);
      const cab = el("div", "fm-tarjeta-t");
      cab.append(el("strong", null, a.actividad || "(sin descripción)"), el("span", "fm-ayuda", "fila " + a.fila));
      t.append(cab);
      const u = usuarios.find((x) => x.codigo === a.codigo);
      t.append(el("p", "fm-ayuda", (u ? u.codigo + " · " + u.nombre : a.codigo || "sin auditor") + " · " + (fmtFechaHora(a.inicio) || "sin inicio") + " → " + (fmtFechaHora(a.fin) || "sin fin")));
      const q = el("button", "fl-btn fl-btn-sec", "Quitar");
      q.type = "button";
      q.dataset.accion = "quitar-actividad";
      q.addEventListener("click", async () => {
        q.disabled = true;
        const r = await tiempo.quitarActividad(a.fila, { por: por() });
        decir(r.ok ? "Actividad quitada, también de la hoja." : r.error, r.ok ? "ok" : "aviso");
      });
      t.append(q);
      w.append(t);
    });
    if (orden.length > 15) {
      const m = el("button", "fl-btn fl-btn-sec", verTodas ? "Ver solo las últimas 15" : "Ver las " + orden.length);
      m.type = "button";
      m.addEventListener("click", () => {
        verTodas = !verTodas;
        pintar();
      });
      w.append(m);
    }
    return w;
  };

  const zonaBanner = el("div");
  const pintarBanner = () => {
    zonaBanner.textContent = "";
    const alerta = bloqueTraer();
    if (alerta) zonaBanner.append(alerta);
  };

  function pintar() {
    abajo.textContent = "";
    pintarBanner();
    if (arriba.previousSibling !== zonaBanner) arriba.before(zonaBanner); // el aviso, a la vista

    abajo.append(el("h3", "cm-tit", "Hoja de Excel"));
    abajo.append(el("p", "fm-ayuda", "Este papel se trabaja en la hoja «" + HOJA_TI + "»: horas por mes de cada auditor y registro de actividades con inicio y fin. " + (existe === false ? "Todavía no existe en este libro; se crea con la plantilla original." : "El complemento vigila la hoja: si alguien escribe en ella, aparece el aviso para traer los cambios. Lo que registre aquí se escribe en la hoja al instante.")));
    const b = el("button", "fl-btn", existe === false ? "Crear y abrir hoja" : "Abrir hoja");
    b.type = "button";
    b.dataset.accion = "abrir-hoja";
    b.addEventListener("click", async () => {
      b.disabled = true;
      const r = await ti.abrirOCrear();
      if (r.ok) {
        existe = true;
        decir(r.creada ? "Hoja «" + HOJA_TI + "» creada con la plantilla y abierta." + (r.aviso ? " " + r.aviso : "") : "Se abrió la hoja «" + HOJA_TI + "».", "ok");
      } else decir(r.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede crear la hoja." : "No se pudo crear o abrir la hoja. Revise la consola.", "aviso");
    });
    abajo.append(b);
    if (existe) {
      const s = el("button", "fl-btn fl-btn-sec", "Actualizar encabezado y usuarios");
      s.type = "button";
      s.dataset.accion = "sincronizar";
      s.title = "Pone al día entidad, período y responsables, y agrega a la tabla los usuarios nuevos. No toca horas ni actividades.";
      s.addEventListener("click", async () => {
        const r = await ti.sincronizar();
        decir(
          r.ok
            ? "Encabezado actualizado" + (r.agregados ? " y " + r.agregados + " usuario(s) agregado(s)" : "") + "." + (r.sinLugar ? " La plantilla solo tiene " + MAX_USUARIOS + " filas; " + r.sinLugar + " usuario(s) no cupieron." : "")
            : "No se pudo actualizar la hoja.",
          r.ok ? (r.sinLugar ? "aviso" : "ok") : "aviso"
        );
      });
      const rv = el("button", "fl-btn fl-btn-sec", "Revisar la hoja ahora");
      rv.type = "button";
      rv.dataset.accion = "revisar-hoja";
      rv.title = "Busca cambios hechos en la hoja, por si el aviso automático no apareció.";
      rv.addEventListener("click", async () => {
        const r = await tiempo.revisarAhora();
        decir(r.ok ? (r.alDia ? "La hoja y el complemento están al día." : "Hay cambios en la hoja; tráigalos con el botón de arriba.") : "No se pudo leer la hoja.", r.ok ? "ok" : "aviso");
      });
      const fila = el("div", "fm-acciones");
      fila.append(s, rv);
      abajo.append(fila);
    }
    if (aviso) abajo.append(mensaje(aviso.t, aviso.k));

    const d = tiempo.datosActuales();
    if (existe && d.usuarios.length) {
      const r = tiempo.resumenActual();
      abajo.append(el("h3", "cm-tit", "Horas por auditor"));
      abajo.append(el("p", "fm-ayuda", "Total presupuestado: " + fmtH(r.total.presupuesto) + " · por actividades: " + fmtH(r.total.horasActividades) + " · por mes: " + fmtH(r.total.horasMes) + "."));
      r.filas.forEach((fila, i) => abajo.append(tarjetaAuditor(fila, d.usuarios[i])));
      abajo.append(formularioActividad(d.usuarios));
      abajo.append(listaActividades(d.actividades, d.usuarios));
    } else if (existe) {
      abajo.append(mensaje("La hoja todavía no tiene auditores. Use «Actualizar encabezado y usuarios».", "aviso"));
    }
  }

  // Si la persona está escribiendo, solo se actualiza el aviso de arriba para no borrarle lo que lleva.
  const escribiendo = () => abajo.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  const repintar = () => (escribiendo() ? pintarBanner() : pintar());
  const rep = enCambios(abajo, repintar, ["auditx:sincronia-cambio", "auditx:tiempo-cambio"]);
  pintar();
  ti.existeHoja()
    .then((e) => {
      existe = e;
      pintar();
    })
    .catch(() => {});
  return {
    destruir: () => {
      if (f.destruir) f.destruir();
      rep.destruir();
    },
  };
};
