/*
 * AuditX — AA-01 Cuestionario de aceptación del cliente, conectado al flujo (M3-01)
 * Arriba la ficha del flujo (quién elabora / revisa / firma, cuándo y cómo); debajo, el cuestionario y, al final,
 * el bloque que lleva las respuestas a la hoja «AA-01 Cuestionario Acept.» (con la plantilla del original).
 */

import { montarFicha } from "./flujo-ficha.js";
import aa01 from "./aa01.js";
import { llevarAHojaAA01, abrirHojaAA01, HOJA_AA01 } from "./aa01-hoja.js";
import { el, mensaje } from "./ui.js";

function bloqueHoja() {
  const s = el("section", "fm-tarjeta");
  s.dataset.seccion = "hoja";
  s.append(el("strong", "fm-tarjeta-t", "Hoja de Excel «" + HOJA_AA01 + "»"));
  s.append(
    el("p", "fm-ayuda", "Crea la hoja con la plantilla del papel original (si no existe) y escribe en ella las respuestas del cuestionario. También se actualiza sola al firmar. Si cambió la hoja a mano, al llevar de nuevo se reemplaza con lo del complemento.")
  );
  const aviso = el("div");
  const boton = (txt, accion, sec) => {
    const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), txt);
    b.type = "button";
    b.dataset.accion = accion;
    return b;
  };
  const ll = boton("Llevar a la hoja", "llevar-hoja");
  ll.addEventListener("click", async () => {
    ll.disabled = true;
    const r = await llevarAHojaAA01();
    ll.disabled = false;
    aviso.textContent = "";
    aviso.append(
      r.ok
        ? mensaje((r.creada ? "Se creó la hoja «" + HOJA_AA01 + "» con su plantilla. " : "") + "Hoja actualizada.", "ok")
        : mensaje(r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo escribir la hoja: " + (r.error || r.motivo), r.motivo === "fuera-de-excel" ? "aviso" : "error")
    );
  });
  const ab = boton("Abrir la hoja", "abrir-hoja", true);
  ab.addEventListener("click", async () => {
    const r = await abrirHojaAA01();
    aviso.textContent = "";
    aviso.append(r.ok ? mensaje("Hoja abierta.", "ok") : mensaje(r.motivo === "no-existe" ? "La hoja todavía no existe: pulse «Llevar a la hoja»." : r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo abrir la hoja.", "aviso"));
  });
  const fila = el("div", "fm-acciones");
  fila.append(ll, ab);
  s.append(fila, aviso);
  return s;
}

export function montarAA01(c) {
  c.textContent = "";
  const arriba = el("div");
  const abajo = el("div", "aa-contenedor");
  const hoja = el("div", "pl");
  c.append(arriba, abajo, hoja);
  const f = montarFicha(arriba, "AA-01", { simularContenido: false });
  const q = aa01.montar(abajo);
  hoja.append(bloqueHoja());
  return { destruir: () => (f.destruir && f.destruir(), q.destruir()) };
}
