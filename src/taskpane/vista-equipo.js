/*
 * AuditX — Equipo del encargo (AA-08 Estructura del equipo y asignación de responsabilidades)
 *
 * Une lo que dice la hoja AA-08 (roles y responsabilidades por cargo) con lo que ya sabe el flujo:
 * quién es cada persona, qué papeles le tocan ahora y qué comentarios tiene abiertos.
 * El plan de capacitación (4 planes de 32 temas) está en vista-capacitacion.js y se muestra debajo del equipo.
 */

import flujo, { ESTADO } from "./flujo.js";
import comentarios from "./comentarios.js";
import { montarFicha } from "./flujo-ficha.js";
import { DEFS } from "./papeles-lista-defs.js";
import { montarPlanCapacitacion } from "./vista-capacitacion.js";
import { el, enCambios } from "./ui.js";

export const CARGOS = DEFS["AA-08"].cargos;

function cargoDe(p) {
  const c = (p.cargo || "").toLowerCase();
  if (c.includes("socio")) return 0;
  if (c.includes("gerente")) return 1;
  if (c.includes("senior") || c.includes("supervisor")) return 2;
  return 3;
}

export function carga(pid) {
  const fichas = flujo.listar();
  const mios = fichas.filter((f) => Object.values(f.asignados).includes(pid));
  return {
    asignados: mios.length,
    aTurno: flujo.pendientesDe(pid).length,
    firmados: mios.filter((f) => f.estado === ESTADO.FIRMADO).length,
    comentarios: comentarios.listar({ estado: "abierto", para: pid }).length,
  };
}

function lista(titulo, items) {
  const d = el("div", "eq-lista");
  d.append(el("strong", null, titulo));
  const ul = el("ul");
  items.forEach((t) => ul.append(el("li", null, t)));
  d.append(ul);
  return d;
}

export function montarEquipoBloque(cont) {
  const pintar = () => {
    cont.textContent = "";
    cont.append(el("h3", "cm-tit", "Equipo del encargo"));
    const personas = flujo.personas(true);
    CARGOS.forEach((cg, i) => {
      const caja = el("details", "fl-bloque eq-cargo");
      caja.dataset.cargo = cg.cargo;
      const gente = personas.filter((p) => cargoDe(p) === i);
      caja.open = gente.length > 0;
      caja.append(el("summary", null, cg.cargo + " · " + (gente.length ? gente.map((p) => p.nombre).join(", ") : "sin asignar")));
      gente.forEach((p) => {
        const k = carga(p.id);
        const fila = el("div", "eq-persona");
        fila.dataset.persona = p.id;
        fila.append(el("strong", null, p.nombre));
        fila.append(el("span", "fm-ayuda", p.roles.map((r) => flujo.nombreRol(r)).join(" · ")));
        fila.append(el("span", "eq-carga", "A su turno: " + k.aTurno + " · Asignados: " + k.asignados + " · Firmados: " + k.firmados + " · Comentarios abiertos: " + k.comentarios));
        caja.append(fila);
      });
      caja.append(lista("Responsabilidades principales", cg.resp), lista("Supervisión y revisión del trabajo", cg.sup), lista("Toma de decisiones clave", cg.dec));
      cont.append(caja);
    });
    const huerfanas = personas.filter((p) => cargoDe(p) === 3 && !/junior|asistente/i.test(p.cargo));
    if (huerfanas.length) cont.append(el("p", "fm-ayuda", "Sin cargo reconocido en AA-08: " + huerfanas.map((p) => p.nombre + " (" + p.cargo + ")").join(", ") + ". Se ubican como auditor junior/asistente."));
  };
  pintar();
  return enCambios(cont, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:flujo-cambio", "auditx:comentarios-cambio"]);
}

/* Vista de AA-08: ficha del flujo arriba y, debajo, el equipo. */
export function montarEquipo(c) {
  const arriba = el("div");
  const abajo = el("div", "eq");
  const plan = el("div", "eq-plan");
  c.textContent = "";
  c.append(arriba, abajo, plan);
  const f = montarFicha(arriba, "AA-08");
  const e = montarEquipoBloque(abajo);
  const p = montarPlanCapacitacion(plan);
  return { destruir: () => (f.destruir && f.destruir(), e.destruir(), p && p.destruir && p.destruir()) };
}
