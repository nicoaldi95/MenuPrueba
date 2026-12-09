/*
 * AuditX — Plan de capacitación de AA-08 (pantalla)
 *
 * Es la parte de la hoja AA-08 que tiene 4 planes (uno por cargo) de 32 temas cada uno: habilidades blandas y capacitación técnica.
 * Por cada tema se anota si es obligatorio para el cargo, cuándo se programó, su estado, cuándo se ejecutó, la institución, la fecha
 * de culminación, si se entregó el certificado original y el riesgo de incumplimiento. Abajo está el cuadro resumen del original.
 * La hoja «AA-08 Est. Equipo» se crea con la plantilla original y se llena desde aquí.
 */

import flujo from "./flujo.js";
import PAPELES from "./papel-lista.js";
import { temasDelPlan } from "./plan-capacitacion.js";
import { bloqueHoja } from "./bloque-hoja.js";
import { el, campo, mensaje, enCambios } from "./ui.js";

/* global document */

const corto = { "Socio de Auditoría": "Socio", "Gerente de Auditoría": "Gerente", "Auditor Senior/Supervisor": "Senior", "Auditor Junior/Asistente": "Junior" };

export function montarPlanCapacitacion(cont) {
  const papel = PAPELES["AA-08"];
  const def = papel.def;
  const P = def.plan;
  const temas = temasDelPlan(def);
  const st = { cargo: 0, filtro: "", aviso: null, abiertos: new Set() };
  const por = () => (flujo.usuarioActual() ? flujo.usuarioActual().id : "");

  const pintar = () => {
    cont.textContent = "";
    cont.append(el("h3", "cm-tit", "Plan de capacitación y desarrollo profesional"));
    const z = el("div");
    cont.append(z);
    z.append(estadoBloque(), organigramaBloque(), cargoBloque(), resumenBloque());
    cont.append(
      bloqueHoja({
        hoja: def.hoja,
        llevar: () => papel.llevarAHoja(),
        abrir: () => papel.abrirHoja(),
      })
    );
  };

  const tarjeta = (titulo, nombre) => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = nombre;
    s.append(el("strong", "fm-tarjeta-t", titulo));
    return s;
  };

  const estadoBloque = () => {
    const s = tarjeta("Avance del plan", "plan-estado");
    const r = papel.resumen();
    const pct = r.total ? Math.round((r.hechas / r.total) * 100) : 0;
    const barra = el("div", "pl-barra");
    const relleno = el("div", "pl-relleno");
    relleno.style.width = pct + "%";
    barra.append(relleno);
    const linea = el("p", "fm-ayuda", r.hechas + " de " + r.total + " capacitaciones obligatorias realizadas (" + pct + " %) · " + P.estados.map((e) => e + " " + r.por[e]).join(" · "));
    linea.dataset.zona = "plan-avance";
    s.append(barra, linea);
    papel.evaluar().avisos.forEach((a) => s.append(mensaje(a, "aviso")));
    if (st.aviso) s.append(mensaje(st.aviso.texto, st.aviso.tipo));
    return s;
  };
  const repintarEstado = () => {
    ["plan-estado", "plan-resumen"].forEach((n) => {
      const z = cont.querySelector("[data-seccion=" + n + "]");
      if (z) z.replaceWith(n === "plan-estado" ? estadoBloque() : resumenBloque());
    });
  };

  const organigramaBloque = () => {
    const s = tarjeta("Organigrama del equipo", "plan-organigrama");
    const c = campo({ id: "pc-org", etiqueta: "Referencia del papel de trabajo (Ref. PT)", valor: papel.obtener().refOrganigrama, ayuda: "En la hoja va junto a «Organigrama:». La imagen del organigrama se pega en la hoja." });
    c.ctrl.addEventListener("change", async () => {
      const r = await papel.guardarOrganigrama(c.valor(), { por: por() });
      st.aviso = r.ok ? null : { texto: r.error, tipo: "error" };
      repintarEstado();
    });
    s.append(c.nodo);
    return s;
  };

  const cargoBloque = () => {
    const s = tarjeta("Plan por cargo", "plan-cargo");
    const sel = campo({ id: "pc-cargo", etiqueta: "Cargo dentro del equipo de auditoría", tipo: "select", opciones: P.cargos, valor: P.cargos[st.cargo] });
    sel.ctrl.addEventListener("change", () => {
      st.cargo = P.cargos.indexOf(sel.valor());
      st.abiertos.clear();
      pintar();
    });
    s.append(sel.nodo);
    const d = papel.obtener();
    let grupoActual = "";
    temas.forEach((t, i) => {
      if (t.grupo !== grupoActual) {
        grupoActual = t.grupo;
        s.append(el("h4", "pl-req-sec", grupoActual.trim()));
      }
      const x = d.plan[st.cargo][i];
      const det = el("details", "pl-det pc-tema");
      det.dataset.tema = i;
      det.open = st.abiertos.has(i);
      det.addEventListener("toggle", () => (det.open ? st.abiertos.add(i) : st.abiertos.delete(i)));
      const resumen = el("summary", null, i + 1 + ". " + t.nombre + (x.aplica ? " ✱" : "") + " · " + x.estado);
      det.append(resumen);
      const guardar = async (k, valor) => {
        const r = await papel.guardarPlan(st.cargo, i, { [k]: valor }, { por: por() });
        if (r.ok) {
          st.aviso = null;
          resumen.textContent = i + 1 + ". " + t.nombre + (r.fila.aplica ? " ✱" : "") + " · " + r.fila.estado;
        } else {
          st.aviso = { texto: r.error, tipo: "error" };
          pintar(); // vuelve a mostrar el valor guardado
          return;
        }
        repintarEstado();
      };
      const c = (id, k, etiqueta, tipo, opciones, ayuda) => {
        const f = campo({ id, etiqueta, tipo, opciones, valor: x[k], ayuda: ayuda || "" });
        f.ctrl.addEventListener("change", () => guardar(k, f.valor()));
        return f.nodo;
      };
      const meses = ["", ...P.meses];
      const caja = el("label", "fm-campo pc-aplica");
      const chk = el("input");
      chk.type = "checkbox";
      chk.checked = x.aplica;
      chk.dataset.campo = "pc-aplica";
      chk.addEventListener("change", () => guardar("aplica", chk.checked));
      caja.append(chk, el("span", null, " Obligatoria para este cargo (X)"));
      det.append(
        caja,
        c("pc-mes", "mes", "Programada: mes", "select", meses),
        c("pc-anio", "anio", "Programada: año", "text"),
        c("pc-estado", "estado", "Estado", "select", P.estados),
        c("pc-ejmes", "ejMes", "Ejecutada: mes", "select", meses),
        c("pc-ejanio", "ejAnio", "Ejecutada: año", "text"),
        c("pc-inst", "institucion", "Institución educativa", "text"),
        c("pc-fin", "fechaFin", "Fecha de culminación", "date"),
        c("pc-cert", "certificado", "Certificado original entregado", "select", ["", "SI", "NO"]),
        c("pc-riesgo", "riesgo", "Riesgo de incumplimiento", "select", P.niveles)
      );
      s.append(det);
    });
    return s;
  };

  const resumenBloque = () => {
    const s = tarjeta("Cuadro resumen del plan", "plan-resumen");
    const filtro = campo({ id: "pc-filtro", etiqueta: "Riesgo de incumplimiento", tipo: "select", opciones: ["Todos", ...P.niveles], valor: st.filtro || "Todos" });
    filtro.ctrl.addEventListener("change", () => {
      st.filtro = filtro.valor() === "Todos" ? "" : filtro.valor();
      const z = cont.querySelector("[data-seccion=plan-resumen]");
      if (z) z.replaceWith(resumenBloque());
    });
    s.append(filtro.nodo);
    const r = papel.resumenPlan({ riesgo: st.filtro });
    const t = el("table", "eq-tabla");
    t.dataset.zona = "plan-tabla";
    const cab = el("tr");
    cab.append(el("th", null, "Cuenta de estado"), ...P.cargos.map((c) => el("th", null, corto[c] || c)));
    t.append(cab);
    const fila = (nombre, vals, fuerte) => {
      const tr = el("tr", fuerte ? "eq-fuerte" : "");
      tr.append(el("td", null, nombre), ...vals.map((v) => el("td", null, String(v))));
      t.append(tr);
    };
    r.categorias.forEach((c) => {
      fila(c.nombre.trim(), c.total, true);
      c.estados.forEach((e) => fila(e.estado, e.valores, false));
    });
    fila("Total general", r.totales, true);
    s.append(t, el("p", "fm-ayuda", "Cuenta todas las capacitaciones de cada cargo, igual que la tabla dinámica del original."));
    return s;
  };

  pintar();
  return enCambios(cont, pintar, ["auditx:flujo-usuario", "auditx:flujo-config"]);
}
