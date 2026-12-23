/*
 * AuditX — Bloque «Hoja de Excel» de los papeles tipo cuestionario (AA-01, AA-02, AA-03…)
 * Dos botones: «Llevar a la hoja» (crea la hoja con su plantilla si no existe y escribe lo del complemento) y «Abrir la hoja».
 */

import { el, mensaje } from "./ui.js";

export function bloqueHoja({ hoja, llevar, abrir }) {
  const s = el("section", "fm-tarjeta");
  s.dataset.seccion = "hoja";
  s.append(el("strong", "fm-tarjeta-t", "Hoja de Excel «" + hoja + "»"));
  s.append(
    el("p", "fm-ayuda", "Crea la hoja con la plantilla del papel original (si no existe) y escribe en ella lo que hay en el cuestionario. Desde ahí se actualiza sola con cada cambio. Si alguien escribe en la hoja, aparece arriba el aviso para traerlo; nada se sobrescribe sin que usted lo decida.")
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
    const r = await llevar();
    ll.disabled = false;
    aviso.textContent = "";
    aviso.append(
      r.ok
        ? mensaje((r.creada ? "Se creó la hoja «" + hoja + "» con su plantilla. " : "") + "Hoja actualizada.", "ok")
        : mensaje(r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : r.motivo === "bloqueada" ? r.error : "No se pudo escribir la hoja: " + (r.error || r.motivo), r.motivo === "error" ? "error" : "aviso")
    );
  });
  const ab = boton("Abrir la hoja", "abrir-hoja", true);
  ab.addEventListener("click", async () => {
    const r = await abrir();
    aviso.textContent = "";
    aviso.append(r.ok ? mensaje("Hoja abierta.", "ok") : mensaje(r.motivo === "no-existe" ? "La hoja todavía no existe: pulse «Llevar a la hoja»." : r.motivo === "fuera-de-excel" ? "Esto solo funciona dentro de Excel." : "No se pudo abrir la hoja.", "aviso"));
  });
  const fila = el("div", "fm-acciones");
  fila.append(ll, ab);
  s.append(fila, aviso);
  return s;
}
