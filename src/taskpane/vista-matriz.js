/*
 * AuditX — Vista de las matrices «MR-RN» y «MR-TS»: firma, resumen, registros y conclusiones del auditor.
 * Agregar o cambiar un riesgo se hace en «Asignar Nuevo Riesgo o Transacción Significativa»; aquí se escriben las conclusiones.
 */
import flujo from "./flujo.js";
import riesgos, { DESPUES } from "./riesgos.js";
import { MATRICES, evaluarMatriz } from "./matriz-riesgos.js";
import { montarFicha } from "./flujo-ficha.js";
import { avisoHoja } from "./vista-sinc.js";
import { el, campo, mensaje, enCambios } from "./ui.js";

/* global window, document */

const ELIJA = "Elija…";
const TODOS = "Todos";
const POR_VEZ = 20; // tarjetas que se muestran de entrada
const CONCLUSIONES = {
  "MR-RN": [["conclusion", "Conclusión", "textarea"]],
  "MR-TS": [
    ["refControles", "Referencia a PT de evaluación de controles", "text"],
    ["riesgoDespues", "Riesgo después de probar controles", "select"],
    ["difNoAjustadas", "Diferencias de auditoría no ajustadas", "textarea"],
    ["recomendaciones", "Recomendaciones", "textarea"],
    ["salvedades", "Salvedades o notas en la opinión", "textarea"],
    ["notas", "Notas del auditor", "textarea"],
  ],
};
const DATOS = {
  "MR-RN": [["Cuenta", (r) => [r.cuenta, r.cuentaNombre].filter(Boolean).join(" · ")], ["Ciclo del negocio", (r) => r.ciclo], ["Controles de la gerencia", (r) => r.controles], ["Cómo afecta los estados financieros", (r) => r.afecta]],
  "MR-TS": [["Sumaria", (r) => r.sumaria], ["Aseveraciones", (r) => r.aseveraciones.join(", ")], ["Señales", (r) => r.marcas.join(", ")], ["Pruebas", (r) => r.pruebas]],
};
const COMUNES = [
  ["Probabilidad e impacto", (r) => r.prob + " / " + r.impacto],
  ["Factores de riesgo inherente", (r) => r.factores.join(", ")],
  ["Consideraciones", (r) => r.consideraciones],
  ["Enfoque basado en controles", (r) => r.enfoque],
  ["Proceso", (r) => r.proceso],
  ["Fase", (r) => r.fase],
  ["Referencia a PT", (r) => r.refPT],
];

export const montarMatriz = (id) => (c) => {
  const m = MATRICES[id];
  const esNegocio = m.tipo === "negocio";
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "pl");
  c.append(arriba, avisoHoja(id), abajo);
  const ficha = montarFicha(arriba, id, { simularContenido: false });
  const f = { filtro: TODOS, abiertos: new Set(), cuantos: POR_VEZ, propio: false };
  const por = () => (flujo.usuarioActual() || {}).id || "";
  const boton = (texto, accion, sec) => {
    const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), texto);
    b.type = "button";
    b.dataset.accion = accion;
    return b;
  };
  const alFormulario = (clave) => {
    riesgos.prepararFormulario({ pestana: m.tipo, id: clave || "" });
    window.AuditX.panel.irA("riesgo-nuevo");
  };

  const zonaResumen = el("section", "fm-tarjeta");
  zonaResumen.dataset.seccion = "resumen";
  const pintarResumen = () => {
    const e = evaluarMatriz(id);
    zonaResumen.textContent = "";
    zonaResumen.append(el("strong", "fm-tarjeta-t", m.titulo));
    zonaResumen.append(el("p", "fm-ayuda", e.total + (esNegocio ? " riesgo(s)" : " cuenta(s)") + " · " + e.significativos + " significativo(s)."));
    if (e.total) zonaResumen.append(el("p", "fm-ayuda", "Resultado: " + e.niveles.map(([n, k]) => n + " " + k).join(" · ")));
    if (e.bloqueos.length) {
      const d = el("details", "pl-det");
      d.dataset.zona = "pendientes";
      d.append(el("summary", null, "Pendientes para firmar (" + e.bloqueos.length + ")"));
      e.bloqueos.forEach((b) => d.append(el("p", "fm-ayuda", "• " + b)));
      zonaResumen.append(d);
    }
    e.avisos.forEach((a) => zonaResumen.append(mensaje(a, "aviso")));
    const n = boton(esNegocio ? "Agregar riesgo" : "Agregar transacción", "agregar");
    n.addEventListener("click", () => alFormulario());
    zonaResumen.append(n);
  };

  const tarjeta = (r) => {
    const clave = m.clave(r);
    const t = el("details", "fm-tarjeta");
    t.dataset.id = clave;
    t.open = f.abiertos.has(clave);
    const s = el("summary", "fm-tarjeta-t");
    const pill = el("span", "rs-pill", (r.evaluacion || "Sin evaluar") + " · " + r.resultado);
    pill.dataset.eval = r.evaluacion;
    s.append(el("strong", null, m.nombre(r) + " · " + (esNegocio ? r.riesgo || r.descripcion.slice(0, 70) : r.cuentaNombre || "")), document.createTextNode(" "), pill);
    t.append(s);
    let lleno = false;
    const llenar = () => {
      if (lleno) return;
      lleno = true;
      if (esNegocio) t.append(el("p", "fm-ayuda", r.descripcion));
      [...DATOS[id], ...COMUNES].forEach(([rotulo, de]) => {
        const v = de(r);
        if (!v) return;
        const p = el("p", "fm-ayuda");
        p.append(el("strong", null, rotulo + ": "), document.createTextNode(v));
        t.append(p);
      });
      const estado = el("div");
      CONCLUSIONES[id].forEach(([k, etiqueta, tipo]) => {
        const x = campo({ id: "mz-" + clave + "-" + k, etiqueta, tipo, valor: r[k] || (tipo === "select" ? ELIJA : ""), ...(tipo === "select" ? { opciones: [ELIJA, ...DESPUES] } : {}) });
        x.ctrl.addEventListener("change", async () => {
          const actual = m.lista().find((y) => m.clave(y) === clave);
          const v = x.valor() === ELIJA ? "" : x.valor();
          f.propio = true; // no se repinta la lista: quien escribe sigue en la casilla siguiente
          const res = actual ? await m.guardar(actual, { [k]: v }, por()) : { ok: false, error: "Ese registro ya no existe." };
          f.propio = false;
          estado.textContent = "";
          estado.append(mensaje(res.ok ? "Guardado." : res.error, res.ok ? "ok" : "error"));
          pintarResumen();
        });
        t.append(x.nodo);
      });
      const b = boton("Cambiar este registro", "cambiar", true);
      b.addEventListener("click", () => alFormulario(clave));
      t.append(estado, b);
    };
    if (t.open) llenar();
    t.addEventListener("toggle", () => {
      if (t.open) llenar();
      f.abiertos[t.open ? "add" : "delete"](clave);
    });
    return t;
  };

  const listaBloque = () => {
    const s = el("section", "fl-hist");
    s.dataset.seccion = "lista";
    const todos = m.lista();
    if (!todos.length) {
      s.append(el("p", "fm-ayuda", esNegocio ? "Todavía no hay riesgos de negocio. Se agregan con el botón de arriba, tomados de la biblioteca o escritos." : "Todavía no hay transacciones evaluadas. Las cuentas salen de las sumarias cargadas."));
      return s;
    }
    const filtro = campo({ id: "mz-filtro", etiqueta: "Mostrar", tipo: "select", opciones: [TODOS, "Significativos", "Con pendientes"], valor: f.filtro });
    filtro.ctrl.addEventListener("change", () => {
      f.filtro = filtro.valor();
      f.cuantos = POR_VEZ;
      pintar();
    });
    const pendiente = (r) => !r.evaluacion || (r.evaluacion === "Significativo" && !String(r.refPT || "").trim());
    const xs = todos.filter((r) => f.filtro === TODOS || (f.filtro === "Significativos" ? r.evaluacion === "Significativo" : pendiente(r)));
    s.append(filtro.nodo, el("p", "fm-ayuda", xs.length + " de " + todos.length + " registro(s)."));
    xs.slice(0, f.cuantos).forEach((r) => s.append(tarjeta(r)));
    if (xs.length > f.cuantos) {
      const b = boton("Mostrar más (" + (xs.length - f.cuantos) + ")", "mas", true);
      b.addEventListener("click", () => {
        f.cuantos += POR_VEZ;
        pintar();
      });
      s.append(b);
    }
    return s;
  };

  const avisoLlevar = el("div");
  const hojaBloque = () => {
    const s = el("section", "fm-tarjeta");
    s.dataset.seccion = "hoja";
    s.append(el("strong", "fm-tarjeta-t", "Hoja de Excel «" + m.hoja + "»"), el("p", "fm-ayuda", "Crea la hoja con la plantilla del original (si no existe) y escribe la matriz. Después se actualiza sola; si alguien escribe en la hoja, el aviso para traerlo sale arriba."));
    const b = boton("Llevar a la hoja", "llevar-hoja");
    b.addEventListener("click", async () => {
      b.disabled = true;
      const x = await m.llevar();
      b.disabled = false;
      avisoLlevar.textContent = "";
      const sinSitio = x.sinSitio && x.sinSitio.length ? " Sin espacio para: " + x.sinSitio.join(", ") + "." : "";
      avisoLlevar.append(x.ok ? mensaje((x.creada ? "Se creó la hoja. " : "") + "Hoja actualizada con " + x.filas + " registro(s)." + sinSitio, sinSitio ? "aviso" : "ok") : mensaje(x.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : x.motivo === "bloqueada" ? x.error : "No se pudo escribir la hoja: " + (x.error || x.motivo), x.motivo === "error" ? "error" : "aviso"));
    });
    s.append(b, avisoLlevar);
    return s;
  };

  const pintar = () => {
    if (f.propio) return;
    abajo.textContent = "";
    pintarResumen();
    abajo.append(zonaResumen, listaBloque(), hojaBloque());
  };
  pintar();
  const h = enCambios(abajo, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:riesgos-cambio", "auditx:sumarias-cambio"]);
  return { destruir: () => (ficha.destruir && ficha.destruir(), h.destruir()) };
};
