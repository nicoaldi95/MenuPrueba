/*
 * AuditX — Firmar PT (M2-04)
 * Bandeja de firmas de la persona que actúa: los papeles que le toca firmar como Preparó, Revisó,
 * Supervisó o Aprobó. Firmar exige confirmar; devolver exige explicar el motivo. Se puede firmar varios a la vez.
 * Cada firma queda en el historial del papel con nombre, cargo y fecha.
 */

import flujo from "./flujo.js";
import { el, mensaje, selectorUsuario, enCambios, campo } from "./ui.js";
import firmasHoja from "./firmas-hoja.js";

/* global window, document */

const FIRMAS = ["enviar", "visto-bueno", "firmar"];

function pendientes(yo) {
  return flujo
    .pendientesDe(yo.id)
    .map((f) => {
      const acs = flujo.acciones(f.id, yo.id).filter((a) => a.disponible);
      const firma = acs.find((a) => FIRMAS.includes(a.accion));
      const devolver = acs.find((a) => a.accion === "devolver");
      return firma ? { f, firma, devolver } : null;
    })
    .filter(Boolean);
}

let fechaFirma = ""; // fecha elegida para la firma (vacía = hoy)
let claveHoja = ""; // contraseña opcional con la que se protege la hoja al aprobar

const textoHoja = (r) => (r && r.ok === false ? " " + r.error : r && r.protegida ? " La hoja quedó protegida." : "");

async function conHoja(id, texto) {
  await firmasHoja.esperar();
  const r = firmasHoja.resultado(id);
  return { texto: texto + textoHoja(r), tipo: r && r.ok === false ? "aviso" : "ok" };
}

/* Fecha de la firma (como en el original: puede ser anterior, nunca posterior a hoy) y contraseña opcional de la hoja. */
function opcionesDeFirma(final) {
  const caja = el("div", "fm-form");
  const hoy = flujo.hoyISO();
  const f = campo({ id: "firma-fecha", etiqueta: "Fecha de la firma", tipo: "date", valor: fechaFirma || hoy });
  f.ctrl.max = hoy;
  f.ctrl.addEventListener("input", () => (fechaFirma = f.valor()));
  caja.append(f.nodo);
  if (final) {
    const k = campo({ id: "firma-clave", etiqueta: "Contraseña para proteger la hoja (opcional)", tipo: "password", valor: claveHoja, ayuda: "Al aprobar, la hoja del papel se protege. Si escribe una contraseña, anótela: no se puede recuperar." });
    k.ctrl.addEventListener("input", () => (claveHoja = k.valor()));
    caja.append(k.nodo);
  }
  return caja;
}

/* Imagen de la firma de cada persona (PNG o JPG, máximo 200 KB). Se inserta en la hoja del papel al firmar. */
function seccionFirmaDigital(yo, repintar) {
  const s = el("details", "es-docs-det");
  s.dataset.seccion = "firma-digital";
  s.append(el("summary", null, "Mi firma digital" + (flujo.persona(yo.id).firmaImagen ? " (cargada)" : " (sin cargar)")));
  const p = flujo.persona(yo.id);
  const msg = el("p", "fl-msg");
  msg.hidden = true;
  const dec = (t, tipo) => {
    msg.hidden = false;
    msg.dataset.tipo = tipo;
    msg.textContent = t;
  };
  if (p.firmaImagen) {
    const img = el("img");
    img.src = p.firmaImagen;
    img.alt = "Mi firma";
    img.style.maxWidth = "140px";
    img.style.maxHeight = "40px";
    s.append(img);
  }
  const f = el("input");
  f.type = "file";
  f.accept = "image/png,image/jpeg";
  f.dataset.campo = "firma-archivo";
  f.addEventListener("change", () => {
    const a = f.files && f.files[0];
    if (!a) return;
    const lector = new FileReader();
    lector.onload = async () => {
      const r = await flujo.guardarFirmaImagen(yo.id, String(lector.result), { por: yo.id });
      if (r.ok) repintar();
      else dec(r.error, "error");
    };
    lector.readAsDataURL(a);
  });
  s.append(el("p", "fm-ayuda", "Cargue una imagen PNG o JPG de su firma (máximo 200 KB)."), f);
  if (p.firmaImagen) {
    const q = el("button", "fl-btn fl-btn-sec", "Quitar mi firma");
    q.type = "button";
    q.dataset.accion = "quitar-firma";
    q.addEventListener("click", async () => {
      const r = await flujo.guardarFirmaImagen(yo.id, "", { por: yo.id });
      if (r.ok) repintar();
      else dec(r.error, "error");
    });
    s.append(q);
  }
  s.append(msg);
  return s;
}

export function montarFirmar(c) {
  let aviso = null;
  let confirmando = null; // id del papel, o "lote"
  let devolviendo = null; // id del papel
  let borradorNota = "";
  const marcados = new Set();
  let todoRoles = null; // id del papel con «firmar todos los roles» en confirmación
  fechaFirma = "";
  claveHoja = "";

  const pintar = () => {
    c.textContent = "";
    c.classList.add("fl");
    const h = el("div", "fl-tit");
    h.append(el("span", "fl-codigo", "M2-04"), el("span", "fl-nombre", "Firmar papeles de trabajo"));
    c.append(h, selectorUsuario());
    const yo = flujo.usuarioActual();
    c.append(el("p", "fm-ayuda", "Su firma queda en el historial del papel con su nombre, cargo, fecha y hora."));
    if (aviso) c.append(mensaje(aviso.t, aviso.k));
    if (flujo.puede(yo.id, "firma-digital")) c.append(seccionFirmaDigital(yo, pintar));

    const lista = pendientes(yo);
    [...marcados].forEach((id) => !lista.some((x) => x.f.id === id) && marcados.delete(id));
    const rotulo = (x) => "Firmar como " + flujo.nombreRol(x.firma.rol);

    if (!lista.length) {
      c.append(el("p", "fl-vacio", "No tiene papeles por firmar en este momento."));
      c.append(el("p", "fm-ayuda", "Aparecen aquí los papeles que otra persona le envió a revisión o firma, y los que usted ya elaboró y puede firmar como preparó."));
      return;
    }

    /* --- firma por lote --- */
    if (lista.length > 1) {
      const lote = el("div", "fm-form");
      const sel = el("div", "fm-acciones");
      const todos = el("button", "fl-btn fl-btn-sec", marcados.size === lista.length ? "Quitar selección" : "Marcar todos");
      todos.type = "button";
      todos.dataset.accion = "marcar-todos";
      todos.addEventListener("click", () => {
        if (marcados.size === lista.length) marcados.clear();
        else lista.forEach((x) => marcados.add(x.f.id));
        pintar();
      });
      sel.append(todos);
      if (marcados.size) {
        const b = el("button", "fl-btn", "Firmar seleccionados (" + marcados.size + ")");
        b.type = "button";
        b.dataset.accion = "lote";
        b.addEventListener("click", () => {
          confirmando = "lote";
          pintar();
        });
        sel.append(b);
      }
      lote.append(sel);
      if (confirmando === "lote") {
        const q = el("div", "fm-form");
        q.append(el("p", "fl-msg", "Confirmo mi firma, " + yo.nombre + " (" + yo.cargo + "), en " + marcados.size + (marcados.size === 1 ? " papel." : " papeles.")));
        q.append(opcionesDeFirma(false));
        const acc = el("div", "fm-acciones");
        const ok = el("button", "fl-btn", "Confirmar firma");
        ok.type = "button";
        ok.dataset.accion = "confirmar-lote";
        ok.addEventListener("click", async () => {
          let hechos = 0;
          const fallos = [];
          for (const x of lista.filter((y) => marcados.has(y.f.id))) {
            const r = await flujo.ejecutar(x.f.id, x.firma.accion, { por: yo.id, fecha: fechaFirma || undefined });
            if (r.ok) hechos++;
            else fallos.push(x.f.id + ": " + r.error);
          }
          await firmasHoja.esperar();
          marcados.clear();
          fechaFirma = "";
          confirmando = null;
          aviso = fallos.length ? { t: "Se firmaron " + hechos + ". No se pudo firmar: " + fallos.join(" · "), k: "error" } : { t: "Se firmaron " + hechos + (hechos === 1 ? " papel." : " papeles."), k: "ok" };
          pintar();
        });
        const no = el("button", "fl-btn fl-btn-sec", "Cancelar");
        no.type = "button";
        no.addEventListener("click", () => {
          confirmando = null;
          pintar();
        });
        acc.append(ok, no);
        q.append(acc);
        lote.append(q);
      }
      c.append(lote);
    }

    /* --- tarjetas --- */
    const cont = el("div", "es-lista");
    lista.forEach((x) => {
      const f = x.f;
      const t = el("div", "fm-tarjeta");
      t.dataset.papel = f.id;
      const l1 = el("div", "fm-tarjeta-t");
      const nom = el("span", "es-nom");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = marcados.has(f.id);
      cb.dataset.campo = "marca-" + f.id;
      cb.setAttribute("aria-label", "Marcar " + f.id);
      cb.addEventListener("change", () => {
        if (cb.checked) marcados.add(f.id);
        else marcados.delete(f.id);
        pintar();
      });
      nom.append(cb, document.createTextNode(" "), el("strong", null, f.id + " "), document.createTextNode(f.etiqueta.replace(/^AA-\S+\s*/, "")));
      const pill = el("span", "fl-estado", f.estado);
      l1.append(nom, pill);
      t.append(l1);
      flujo.rolesActivos().forEach((r) => {
        const fila = el("div", "es-rol");
        fila.dataset.hecho = f.pasos[r.id] ? "1" : "";
        fila.append(el("span", "es-rol-t", (f.pasos[r.id] ? "✓ " : "· ") + r.nombre), el("span", null, f.asignados[r.id] ? flujo.persona(f.asignados[r.id]).nombre : "Sin asignar"));
        t.append(fila);
      });

      if (confirmando === f.id) {
        t.append(el("p", "fl-msg", "Confirmo mi firma como " + flujo.nombreRol(x.firma.rol) + ": " + yo.nombre + " (" + yo.cargo + ")."));
        t.append(opcionesDeFirma(x.firma.accion === "firmar"));
        const acc = el("div", "fm-acciones");
        const ok = el("button", "fl-btn", "Confirmar firma");
        ok.type = "button";
        ok.dataset.accion = "confirmar";
        ok.addEventListener("click", async () => {
          if (x.firma.accion === "firmar") firmasHoja.poner(f.id, claveHoja);
          const r = await flujo.ejecutar(f.id, x.firma.accion, { por: yo.id, fecha: fechaFirma || undefined });
          if (r.ok) {
            confirmando = null;
            fechaFirma = "";
            claveHoja = "";
            const h = await conHoja(f.id, f.id + ": firmado como " + flujo.nombreRol(x.firma.rol) + ".");
            aviso = { t: h.texto, k: h.tipo };
          } else aviso = { t: r.error, k: "error" };
          pintar();
        });
        const no = el("button", "fl-btn fl-btn-sec", "Cancelar");
        no.type = "button";
        no.addEventListener("click", () => {
          confirmando = null;
          pintar();
        });
        acc.append(ok, no);
        t.append(acc);
      } else if (todoRoles === f.id) {
        t.append(el("p", "fl-msg", "Como Auditor Independiente / Revisor Fiscal firmo todos los roles de este papel: " + yo.nombre + " (" + yo.cargo + ")."));
        t.append(opcionesDeFirma(true));
        const acc = el("div", "fm-acciones");
        const ok = el("button", "fl-btn", "Confirmar firma de todos los roles");
        ok.type = "button";
        ok.dataset.accion = "confirmar-todo";
        ok.addEventListener("click", async () => {
          firmasHoja.poner(f.id, claveHoja);
          const r = await flujo.firmarTodo(f.id, { por: yo.id, fecha: fechaFirma || undefined });
          if (r.ok) {
            await firmasHoja.esperar();
            todoRoles = null;
            fechaFirma = "";
            claveHoja = "";
            const h = await conHoja(f.id, f.id + ": firmado en todos los roles.");
            aviso = { t: h.texto, k: h.tipo };
          } else aviso = { t: r.error, k: "error" };
          pintar();
        });
        const no = el("button", "fl-btn fl-btn-sec", "Cancelar");
        no.type = "button";
        no.addEventListener("click", () => {
          todoRoles = null;
          pintar();
        });
        acc.append(ok, no);
        t.append(acc);
      } else if (devolviendo === f.id) {
        const nota = el("textarea", "fl-nota");
        nota.rows = 3;
        nota.placeholder = "Motivo de la devolución (queda en el historial)";
        nota.value = borradorNota;
        nota.dataset.campo = "nota-" + f.id;
        nota.addEventListener("input", () => (borradorNota = nota.value));
        t.append(nota);
        const acc = el("div", "fm-acciones");
        const ok = el("button", "fl-btn", "Devolver");
        ok.type = "button";
        ok.dataset.accion = "confirmar-devolver";
        ok.addEventListener("click", async () => {
          const r = await flujo.ejecutar(f.id, "devolver", { por: yo.id, nota: borradorNota });
          if (r.ok) {
            devolviendo = null;
            borradorNota = "";
            const h = await conHoja(f.id, f.id + ": devuelto con comentario.");
            aviso = { t: h.texto.replace(" La hoja quedó protegida.", ""), k: h.tipo };
          } else aviso = { t: r.error, k: "error" };
          pintar();
        });
        const no = el("button", "fl-btn fl-btn-sec", "Cancelar");
        no.type = "button";
        no.addEventListener("click", () => {
          devolviendo = null;
          borradorNota = "";
          pintar();
        });
        acc.append(ok, no);
        t.append(acc);
      } else {
        const acc = el("div", "fm-acciones");
        const b = el("button", "fl-btn", rotulo(x));
        b.type = "button";
        b.dataset.accion = "firmar";
        b.addEventListener("click", () => {
          confirmando = f.id;
          devolviendo = null;
          aviso = null;
          pintar();
        });
        acc.append(b);
        if (x.devolver) {
          const d = el("button", "fl-btn fl-btn-sec", "Devolver…");
          d.type = "button";
          d.dataset.accion = "devolver";
          d.addEventListener("click", () => {
            devolviendo = f.id;
            confirmando = null;
            aviso = null;
            pintar();
          });
          acc.append(d);
        }
        if (yo.perfil === "independiente") {
          const tt = el("button", "fl-btn fl-btn-sec", "Firmar todos los roles");
          tt.type = "button";
          tt.dataset.accion = "firmar-todo";
          tt.addEventListener("click", () => {
            todoRoles = f.id;
            confirmando = null;
            devolviendo = null;
            pintar();
          });
          acc.append(tt);
        }
        const v = el("button", "fl-link", "Ver ficha");
        v.type = "button";
        v.addEventListener("click", () => window.AuditX.panel.abrirPapel(f.id));
        acc.append(v);
        t.append(acc);
      }
      cont.append(t);
    });
    c.append(cont);
  };
  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:flujo-cambio"]);
  pintar();
  return h;
}
