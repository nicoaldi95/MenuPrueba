/*
 * AuditX — Aviso «La hoja tiene cambios» de un papel o planilla (se pone encima de su pantalla)
 * Se actualiza solo cuando cambia la hoja y ofrece las dos salidas: traer lo de la hoja o dejar lo del complemento.
 */

/* global document */

import { el, mensaje } from "./ui.js";
import flujo from "./flujo.js";
import sincronia from "./sincronia.js";
import sincPapel, { MOTIVO_ILEGIBLE } from "./sincronia-papel.js";

const lista = (avisos) => {
  const d = el("details");
  d.append(el("summary", null, avisos.length + " aviso(s) sobre lo que se leyó"));
  const ul = el("ul", "fm-ayuda");
  avisos.slice(0, 15).forEach((x) => ul.append(el("li", null, x)));
  if (avisos.length > 15) ul.append(el("li", null, "… y " + (avisos.length - 15) + " más."));
  d.append(ul);
  return d;
};

export function avisoHoja(id) {
  const zona = el("div", "pl");
  zona.dataset.zona = "aviso-hoja";
  let resultado = null;
  let confirmar = false;

  const boton = (texto, accion, secundario) => {
    const b = el("button", "fl-btn" + (secundario ? " fl-btn-sec" : ""), texto);
    b.type = "button";
    b.dataset.accion = accion;
    return b;
  };

  const pintar = () => {
    zona.textContent = "";
    zona.style.display = "none"; // sin nada que decir no ocupa espacio
    const def = sincronia.enlace(id);
    const p = sincronia.pendiente(id);
    const malos = sincPapel.ilegibles(id);
    const primera = !!p && sincPapel.sinReferencia(id);
    if (resultado) {
      zona.style.display = "";
      zona.append(mensaje(resultado.texto, resultado.tipo));
    }
    if (!def || (!p && !malos.length)) return;
    const b = el("div", "fm-tarjeta ti-cambios");
    b.dataset.zona = "cambios-hoja";
    zona.style.display = "";
    b.append(el("strong", null, !p ? "Hay datos en la hoja que no se pudieron leer" : primera ? "La hoja y el complemento no coinciden" : "La hoja tiene cambios"));
    b.append(
      el(
        "p",
        "fm-ayuda",
        !p
          ? MOTIVO_ILEGIBLE
          : (primera
              ? "«" + def.hoja + "» dice algo distinto a lo del complemento. Revise cuál está al día antes de elegir."
              : "Lo que se escribió en «" + def.hoja + "» todavía no está en el complemento.") +
            " Mientras tanto no se sobrescribe la hoja" + (sincPapel.firmable(id) ? " ni se puede firmar." : ".")
      )
    );
    const avisos = (p ? p.avisos : malos).concat(sincPapel.notas(id));
    if (avisos.length) b.append(lista(avisos));
    const fila = el("div", "fm-acciones");
    if (p) {
      const traer = boton("Traer cambios de la hoja", "traer-hoja");
      traer.addEventListener("click", async () => {
        traer.disabled = true;
        const yo = flujo.usuarioActual();
        let r;
        try {
          r = await sincronia.traer(id, { por: yo ? yo.id : undefined });
        } catch (e) {
          r = { ok: false, error: e.message };
        }
        resultado = r.ok ? { texto: "Listo: el complemento ya tiene lo que decía la hoja.", tipo: "ok" } : { texto: r.error || "No se pudo leer la hoja.", tipo: "aviso" };
        pintar();
      });
      fila.append(traer);
    }
    const dejar = boton(confirmar ? "Confirmar: borrar lo escrito en la hoja" : "Dejar lo del complemento", "descartar-hoja", true);
    dejar.addEventListener("click", async () => {
      if (!confirmar) {
        confirmar = true;
        pintar();
        return;
      }
      confirmar = false;
      dejar.disabled = true;
      const r = await sincPapel.descartar(id);
      resultado = r && r.ok ? { texto: "La hoja quedó con lo del complemento.", tipo: "ok" } : { texto: (r && r.error) || "No se pudo escribir la hoja.", tipo: "aviso" };
      pintar();
    });
    fila.append(dejar);
    b.append(fila);
    zona.append(b);
  };

  const alCambiar = (e) => {
    if (!zona.isConnected) {
      document.removeEventListener("auditx:sincronia-cambio", alCambiar);
      return;
    }
    if (((e.detail || {}).id || id) !== id) return;
    if (sincronia.pendiente(id) || sincPapel.ilegibles(id).length) resultado = null;
    confirmar = false;
    pintar();
  };
  document.addEventListener("auditx:sincronia-cambio", alCambiar);
  pintar();
  return zona;
}
