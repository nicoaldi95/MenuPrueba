/*
 * AuditX — Sumarias
 *   M5-01 «Agregar Sumarias»            traer el balance de prueba (desde la hoja «Balance para Sumarias» o pegándolo)
 *   M5-02 «Configuración de Sumarias»   elegir nivel y corte, cargar el balance, asignar cuentas a sumarias y llevarlas a las hojas «Sum»
 *
 * La explicación del original está en sumarias.js.
 */

import flujo from "./flujo.js";
import sumarias, { SUMARIAS, CORTES, NIVELES, MAX_FILAS_BALANCE, MAX_FILAS_SUMARIA, filasDeTexto } from "./sumarias.js";
import hojas, { HOJA_BALANCE } from "./sumarias-hojas.js";
import { avisoHoja as avisoSumaria } from "./vista-sinc.js";
import riesgos from "./riesgos.js";
import { el, campo, mensaje, selectorUsuario, enCambios } from "./ui.js";

/* global document */

const URL_VIDEO = "https://www.auditool.org/blog/webinars1/video/q-agregar-y-configurar-sumarias";
const fmtNum = (n) => (n == null ? "—" : Number(n).toLocaleString("es-CO", { minimumFractionDigits: 0, maximumFractionDigits: 2 }));
const fmtFecha = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "sin fecha");

function cabecera(c, titulo, codigo) {
  c.textContent = "";
  c.classList.add("fl");
  const h = el("div", "fl-tit");
  h.append(el("span", "fl-codigo", codigo), el("span", "fl-nombre", titulo));
  c.append(h, selectorUsuario());
}

function bloque(titulo, clave) {
  const b = el("div", "fm-tarjeta");
  b.dataset.seccion = clave;
  const t = el("div", "fm-tarjeta-t");
  t.append(el("strong", null, titulo));
  b.append(t);
  return b;
}

function boton(texto, accion, sec = true) {
  const b = el("button", "fl-btn" + (sec ? " fl-btn-sec" : ""), texto);
  b.type = "button";
  b.dataset.accion = accion;
  return b;
}

function ponerAviso(caja, texto, tipo) {
  caja.textContent = "";
  if (texto) caja.append(mensaje(texto, tipo));
}

function enlaceVideo() {
  const p = el("p", "fm-ayuda");
  const a = el("a", null, "Ver el video explicativo");
  a.href = URL_VIDEO;
  a.target = "_blank";
  a.rel = "noopener";
  p.append(a);
  return p;
}

/* Lista de lo que salió mal al leer, en frases cortas. */
function problemas(a) {
  const l = [];
  if (a.demasiadas) l.push("El balance tiene más de " + MAX_FILAS_BALANCE + " filas; solo se revisan las primeras " + MAX_FILAS_BALANCE + ".");
  if (a.vacias.length) l.push("Hay filas con descripción o saldo pero sin cuenta (fila " + a.vacias.slice(0, 5).join(", ") + (a.vacias.length > 5 ? "…" : "") + ").");
  if (a.invalidas.length) l.push("El saldo de " + a.invalidas.length + " cuenta(s) no es un número (por ejemplo la " + a.invalidas[0].cuenta + ", fila " + a.invalidas[0].fila + ": «" + a.invalidas[0].saldo + "»).");
  if (a.repetidas.length) l.push(a.repetidas.length + " cuenta(s) repetida(s) (por ejemplo la " + a.repetidas[0].cuenta + ", fila " + a.repetidas[0].fila + ").");
  return l;
}

/* ===================================================================== M5-01 Agregar Sumarias */

export function montarSumariasAgregar(c) {
  let lectura = null; // { origen, analisis }

  const pintar = () => {
    cabecera(c, "Agregar Sumarias", "M5-01");
    c.append(el("p", "fm-ayuda", "Aquí se trae el balance de prueba del cliente (cuenta, descripción y saldo). Después, en «Configuración de Sumarias», se elige el nivel y el corte y se reparte en las sumarias."));

    /* --- paso 1 --- */
    const p1 = bloque("1. Poner el balance", "balance");
    p1.append(el("p", "fm-ayuda", "Abra la hoja «" + HOJA_BALANCE + "» (se crea si no existe) y pegue el balance en tres columnas: Cuenta, Descripción y Saldo. O pegue el texto en el cuadro de abajo."));
    const aviso1 = el("div");
    const bAbrir = boton("Abrir hoja «" + HOJA_BALANCE + "»", "abrir-hoja");
    bAbrir.addEventListener("click", async () => {
      bAbrir.disabled = true;
      const r = await hojas.abrirHojaBalance();
      bAbrir.disabled = false;
      if (r.ok) ponerAviso(aviso1, r.creada ? "Se creó la hoja «" + HOJA_BALANCE + "». Pegue allí el balance." : "Se abrió la hoja «" + HOJA_BALANCE + "».", "ok");
      else if (r.motivo === "fuera-de-excel") ponerAviso(aviso1, "Fuera de Excel no se puede abrir la hoja. Use el cuadro de texto.", "aviso");
      else ponerAviso(aviso1, "No se pudo abrir la hoja: " + (r.error || "error desconocido"), "error");
    });
    const acc1 = el("div", "fm-acciones");
    acc1.append(bAbrir);
    p1.append(acc1, aviso1);
    c.append(p1);

    /* --- paso 2 --- */
    const p2 = bloque("2. Leer el balance", "lectura-paso");
    const aviso2 = el("div");
    const bLeer = boton("Leer el balance de la hoja", "leer-hoja", false);
    bLeer.addEventListener("click", async () => {
      bLeer.disabled = true;
      const r = await hojas.leerHojaBalance();
      bLeer.disabled = false;
      if (!r.ok) {
        ponerAviso(aviso2, r.motivo === "no-existe" ? "La hoja «" + HOJA_BALANCE + "» no existe. Ábrala primero con el botón del paso 1." : r.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede leer la hoja. Use el cuadro de texto." : "No se pudo leer la hoja: " + (r.error || "error desconocido"), r.motivo === "error" ? "error" : "aviso");
        return;
      }
      leer("la hoja", r.filas);
    });
    const area = campo({ id: "pegar-balance", etiqueta: "O pegue aquí el balance (copiado de Excel: cuenta, descripción y saldo)", tipo: "textarea" });
    area.ctrl.rows = 4;
    const bTexto = boton("Leer el texto pegado", "leer-texto");
    bTexto.addEventListener("click", () => leer("el texto pegado", filasDeTexto(area.valor())));
    const acc2 = el("div", "fm-acciones");
    acc2.append(bLeer, bTexto);
    p2.append(acc2, area.nodo, aviso2);
    c.append(p2);

    function leer(origen, filas) {
      if (!filas.length) {
        ponerAviso(aviso2, "No se encontraron filas con datos en " + origen + ".", "aviso");
        return;
      }
      const analisis = sumarias.fijarPegado(filas);
      lectura = { origen, analisis };
      pintarLectura();
    }

    /* --- resultado de la lectura --- */
    const res = bloque("Lo que se leyó", "lectura");
    c.append(res);
    function pintarLectura() {
      res.textContent = "";
      const rt = el("div", "fm-tarjeta-t");
      rt.append(el("strong", null, "Lo que se leyó"));
      res.append(rt);
      if (!lectura) {
        res.append(el("p", "fl-vacio", sumarias.hayPegado() ? "Hay un balance leído en memoria. Pase a «Configuración de Sumarias»." : "Todavía no se ha leído ningún balance."));
        return;
      }
      const a = lectura.analisis;
      res.append(el("p", null, a.total + " filas leídas de " + lectura.origen + "."));
      const niveles = Object.keys(a.porNivel).sort((x, y) => x - y);
      if (niveles.length) {
        const t = el("div", "fm-ayuda");
        t.dataset.dato = "niveles";
        t.textContent = "Cuentas por número de caracteres: " + niveles.map((n) => n + " → " + a.porNivel[n]).join(" · ");
        res.append(t);
      }
      const pr = problemas(a);
      if (pr.length) {
        pr.forEach((x) => res.append(mensaje(x, "error")));
        res.append(el("p", "fm-ayuda", "Corrija la hoja (o el texto) y vuelva a leer. Con estos errores no se podrá cargar el balance."));
      } else {
        res.append(mensaje("El balance se ve bien. Siga con «Configuración de Sumarias» para elegir el nivel y el corte.", "ok"));
      }
    }
    pintarLectura();

    /* --- lo ya cargado --- */
    const e = sumarias.estado();
    if (e.cuentas) {
      const cargado = bloque("Ya cargado en el proyecto", "cargado");
      cargado.append(el("p", "fm-ayuda", "Cuentas de " + e.nivel + " caracteres · " + e.cuentas + " cuentas en total"));
      e.cortes.filter((k) => k.cargado).forEach((k) => cargado.append(el("p", null, k.corta + " (" + fmtFecha(k.fecha) + "): " + k.cuentas + " cuentas")));
      c.append(cargado);
    }
    c.append(enlaceVideo());
  };
  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config"]);
  pintar();
  return h;
}

/* ===================================================================== M5-02 Configuración de Sumarias */

export function montarSumariasConfig(c) {
  const f = { nivel: "", corte: "c1", fecha: "", matriz: false, texto: "", soloSin: false, mostrar: 40, borrar: "", confirmarBorrar: false };

  const avisos = SUMARIAS.map((s) => avisoSumaria("SUM-" + s.id)); // «La hoja tiene cambios», solo se ven los que aplican
  const ref = { sumaria: "", mostrar: 20 };

  /* ---------- Ref. y ajustes por cuenta ---------- */
  const pintarRefs = (z) => {
    z.textContent = "";
    const con = sumarias.resumen().filter((x) => x.cuentas > 0);
    if (!con.length) return;
    const b = bloque("Ref. y ajustes por cuenta", "refs");
    b.append(el("p", "fm-ayuda", "Lo mismo de las columnas Ref., Débitos y Créditos de las hojas «Sum». Se guarda aquí y la hoja se actualiza sola."));
    const rotulo = (x) => "Sum " + x.id + " · " + x.nombre;
    if (!con.some((x) => x.id === ref.sumaria)) ref.sumaria = "";
    const actual = con.find((x) => x.id === ref.sumaria);
    const sel = campo({ id: "su-ref-sumaria", etiqueta: "Sumaria", tipo: "select", opciones: ["Elija…", ...con.map(rotulo)], valor: actual ? rotulo(actual) : "Elija…" });
    sel.ctrl.addEventListener("change", () => {
      const x = con.find((y) => rotulo(y) === sel.valor());
      ref.sumaria = x ? x.id : "";
      ref.mostrar = 20;
      pintarRefs(z);
    });
    b.append(sel.nodo);
    if (actual) {
      const filas = sumarias.filasDeSumaria(actual.id);
      filas.slice(0, ref.mostrar).forEach((x) => {
        const t = el("div", "fm-tarjeta");
        t.dataset.cuenta = x.cuenta;
        t.append(el("strong", null, x.cuenta + " · " + (x.descripcion || "")));
        const n = sumarias.notaDe(x.cuenta);
        const k = [["ref1", "Ref. (columna E)"], ["ref2", "Ref. (columna G)"], ["debitos", "Ajustes: débitos"], ["creditos", "Ajustes: créditos"]].map(([clave, etiqueta]) => {
          const ca = campo({ id: "su-" + clave + "-" + x.cuenta, etiqueta, valor: String(n[clave]) });
          ca.ctrl.dataset.nota = clave;
          t.append(ca.nodo);
          return [clave, ca];
        });
        const av = el("div");
        const g = boton("Guardar", "guardar-nota");
        g.addEventListener("click", async () => {
          const r = await sumarias.guardarNota(x.cuenta, Object.fromEntries(k.map(([clave, ca]) => [clave, ca.valor()])));
          ponerAviso(av, r.ok ? "Guardado." : r.error, r.ok ? "ok" : "error");
        });
        t.append(g, av);
        b.append(t);
      });
      if (filas.length > ref.mostrar) {
        const mas = boton("Ver más cuentas (" + (filas.length - ref.mostrar) + ")", "mas-refs");
        mas.addEventListener("click", () => {
          ref.mostrar += 20;
          pintarRefs(z);
        });
        b.append(mas);
      }
    }
    z.append(b);
  };

  const pintar = () => {
    cabecera(c, "Configuración de Sumarias", "M5-02");
    c.append(...avisos);
    const yo = flujo.usuarioActual();
    c.append(el("p", "fm-ayuda", "Aquí se elige el nivel de las cuentas y el corte, se carga el balance, se asigna cada cuenta a su sumaria y se llevan los saldos a las hojas «Sum»."));
    ["estado", "carga", "asignar", "resumen", "refs"].forEach((n) => {
      const d = el("div");
      d.dataset.zona = n;
      c.append(d);
    });
    const zona = (n) => c.querySelector("[data-zona=" + n + "]");

    /* ---------- estado ---------- */
    const pintarEstado = () => {
      const z = zona("estado");
      z.textContent = "";
      const e = sumarias.estado();
      const b = bloque("Situación", "estado");
      b.append(el("p", "fm-ayuda", e.nivelFijo ? "Nivel de cuentas: " + e.nivel + " caracteres (queda fijo hasta borrar los balances)." : "Todavía no hay balance cargado."));
      CORTES.forEach((k) => {
        const x = e.cortes.find((y) => y.id === k.id);
        const l = el("div", "es-rol");
        l.dataset.corte = k.id;
        l.append(el("span", "es-rol-t", k.corta), el("span", null, x.cargado ? fmtFecha(x.fecha) + " · " + x.cuentas + " cuentas" : "sin cargar"));
        b.append(l);
      });
      if (e.cuentas) b.append(el("p", "fm-ayuda", e.sinSumaria ? e.sinSumaria + " de " + e.cuentas + " cuentas todavía sin sumaria." : "Todas las cuentas tienen sumaria."));
      if (e.aMatriz) b.append(el("p", "fm-ayuda", "Cortes marcados para la matriz de transacciones significativas (hoja «MR-TS»): " + CORTES.filter((k) => e.matrizCortes[k.id]).map((k) => k.corta).join(", ") + "."));
      if (e.eeff.anterior || e.eeff.auditado) b.append(el("p", "fm-ayuda", "Paquete de estados financieros (hoja «EEFF»): " + (e.eeff.anterior ? "año anterior (" + e.eeff.anterior + " cuentas)" : "falta el año anterior") + " · " + (e.eeff.auditado ? "balance auditado (" + e.eeff.auditado + " cuentas)" : "falta el balance del cierre (3.ª fecha)") + "."));
      z.append(b);
    };
    pintarEstado();

    /* ---------- cargar balance ---------- */
    const pintarCarga = () => {
      const z = zona("carga");
      z.textContent = "";
      const e = sumarias.estado();
      const b = bloque("1. Cargar el balance", "carga");
      const pegado = sumarias.hayPegado();
      b.append(el("p", "fm-ayuda", pegado ? "Hay un balance leído (desde «Agregar Sumarias»). Elija el nivel y el corte y cárguelo." : "Primero lea el balance en «Agregar Sumarias»."));
      const nivel = campo({ id: "su-nivel", etiqueta: "Nivel (cuántos caracteres tiene la cuenta)", tipo: "select", opciones: ["Elija…", ...NIVELES.map(String)], valor: e.nivelFijo ? String(e.nivel) : f.nivel || "Elija…", deshabilitado: e.nivelFijo });
      const corte = campo({ id: "su-corte", etiqueta: "Corte del balance", tipo: "select", opciones: CORTES.map((k) => k.etiqueta), valor: CORTES.find((k) => k.id === f.corte).etiqueta });
      const fecha = campo({ id: "su-fecha", etiqueta: "Fecha del corte", tipo: "date", valor: f.fecha || sumarias.fecha(f.corte) });
      const matriz = el("label", "fm-check");
      const cb = el("input");
      cb.type = "checkbox";
      cb.dataset.campo = "su-matriz";
      cb.checked = f.corte === "apertura" ? true : f.matriz;
      cb.disabled = f.corte === "apertura";
      matriz.append(cb, el("span", null, "Subir también a la matriz de transacciones significativas" + (f.corte === "apertura" ? " (siempre para el año anterior)" : "")));
      const aviso = el("div");
      const aplicar = () => {
        const k = CORTES.find((x) => x.etiqueta === corte.valor());
        f.corte = k.id;
        f.fecha = fecha.valor();
        f.matriz = cb.checked;
        f.nivel = nivel.valor() === "Elija…" ? "" : nivel.valor();
      };
      corte.ctrl.addEventListener("change", () => {
        aplicar();
        f.fecha = "";
        pintarCarga();
      });
      [nivel.ctrl, fecha.ctrl, cb].forEach((x) => x.addEventListener("change", aplicar));
      if (f.corte === "apertura") fecha.ctrl.disabled = false;
      const ir = boton("Cargar el balance en este corte", "cargar-balance", false);
      ir.disabled = !pegado;
      ir.addEventListener("click", async () => {
        aplicar();
        const n = Number(f.nivel);
        if (!NIVELES.includes(n)) return ponerAviso(aviso, "Elija el nivel de las cuentas.", "aviso");
        const ya = sumarias.estado().cortes.find((k) => k.id === f.corte);
        if (ya.cargado && !ir.dataset.confirmado) {
          ir.dataset.confirmado = "1";
          ir.textContent = "Ya hay un balance en este corte: pulse otra vez para reemplazarlo";
          return;
        }
        // se revisa de nuevo desde las filas leídas, con el nivel elegido
        const r = await sumarias.cargarBalance({ filas: sumarias.filasPegadas(), corte: f.corte, nivel: n, fecha: f.fecha, aMatriz: cb.checked, por: yo && yo.id });
        if (!r.ok) return ponerAviso(aviso, r.error, "error");
        const partes = [r.cargadas + " cuentas cargadas" + (r.reemplazo ? " (se reemplazó el balance anterior de este corte)" : "") + "."];
        if (r.ignoradas) partes.push(r.ignoradas + " cuentas de otros niveles no se tomaron.");
        if (r.sinSumaria) partes.push(r.sinSumaria + " cuentas sin sumaria (asígnelas abajo).");
        if (r.faltantes) partes.push(r.faltantes + " cuentas de otros cortes no están en este balance.");
        pintarEstado();
        pintarCarga();
        pintarAsignar();
        pintarResumen();
        const zb0 = c.querySelector("[data-seccion=borrar]");
        if (zb0) zb0.replaceWith(armarBorrar()); // para que el corte recién cargado aparezca en «Borrar»
        const z2 = zona("carga").querySelector("[data-zona-aviso]");
        if (z2) ponerAviso(z2, partes.join(" "), r.faltantes || r.sinSumaria ? "aviso" : "ok");
      });
      const avisoFinal = el("div");
      avisoFinal.dataset.zonaAviso = "1";
      b.append(nivel.nodo, corte.nodo, fecha.nodo, matriz, ir, aviso, avisoFinal);
      z.append(b);
    };
    pintarCarga();

    /* ---------- asignar ---------- */
    const pintarAsignar = () => {
      const z = zona("asignar");
      z.textContent = "";
      const b = bloque("2. Asignar cada cuenta a su sumaria", "asignar");
      const e = sumarias.estado();
      if (!e.cuentas) {
        b.append(el("p", "fl-vacio", "Cuando cargue un balance aparecerán aquí sus cuentas."));
        z.append(b);
        return;
      }
      b.append(el("p", "fm-ayuda", "Cada cuenta va a una de las 25 sumarias. Puede usar la sugerencia por el plan de cuentas y corregir lo que haga falta."));
      const aviso = el("div");
      const sug = boton("Sugerir sumaria por el plan de cuentas", "sugerir");
      sug.addEventListener("click", async () => {
        const r = await sumarias.sugerirTodas({ por: yo && yo.id });
        pintarEstado();
        pintarAsignar();
        pintarResumen();
        const a2 = zona("asignar").querySelector("[data-zona-aviso]");
        if (a2) ponerAviso(a2, r.n ? r.n + " cuentas asignadas." + (r.sinSugerencia ? " " + r.sinSugerencia + " quedaron sin sumaria: asígnelas a mano." : "") : r.sinSugerencia ? "No hubo sugerencias para las " + r.sinSugerencia + " cuentas sin sumaria: asígnelas a mano." : "Todas las cuentas ya tienen sumaria.", r.n ? "ok" : "aviso");
      });
      const buscar = campo({ id: "su-buscar", etiqueta: "Buscar cuenta o descripción", valor: f.texto });
      buscar.ctrl.type = "search";
      const solo = el("label", "fm-check");
      const cs = el("input");
      cs.type = "checkbox";
      cs.dataset.campo = "su-solo-sin";
      cs.checked = f.soloSin;
      solo.append(cs, el("span", null, "Ver solo las cuentas sin sumaria"));
      const lista = el("div", "es-lista");
      lista.dataset.lista = "cuentas";
      const masivo = el("div");
      const avisoFin = el("div");
      avisoFin.dataset.zonaAviso = "1";
      b.append(sug, buscar.nodo, solo, masivo, lista, aviso, avisoFin);
      z.append(b);

      const opciones = (sel, valor) => {
        const o0 = el("option", null, "— sin sumaria —");
        o0.value = "";
        sel.append(o0);
        SUMARIAS.forEach((s) => {
          const o = el("option", null, s.id + " · " + s.nombre);
          o.value = s.id;
          sel.append(o);
        });
        sel.value = valor;
      };

      const dibujar = () => {
        const items = sumarias.cuentas({ texto: f.texto, soloSinAsignar: f.soloSin });
        lista.textContent = "";
        masivo.textContent = "";
        if (items.length) {
          const fila = el("div", "su-masivo");
          const sel = el("select", "fl-select");
          sel.dataset.campo = "su-masivo";
          opciones(sel, "");
          sel.firstChild.textContent = "Elegir sumaria…";
          const ap = boton("Asignar las " + items.length + " cuentas de la lista", "asignar-visibles");
          ap.addEventListener("click", async () => {
            if (!sel.value) return ponerAviso(avisoFin, "Elija primero la sumaria.", "aviso");
            const r = await sumarias.asignar(items.map((x) => x.cuenta), sel.value, { por: yo && yo.id });
            ponerAviso(avisoFin, r.ok ? r.n + " cuentas asignadas a Sum " + sel.value + "." : r.error, r.ok ? "ok" : "error");
            pintarEstado();
            dibujar();
            pintarResumen();
          });
          fila.append(sel, ap);
          masivo.append(fila);
        }
        if (!items.length) lista.append(el("p", "fl-vacio", f.soloSin ? "No quedan cuentas sin sumaria." : "No hay cuentas con ese texto."));
        items.slice(0, f.mostrar).forEach((x) => {
          const it = el("div", "su-cuenta");
          it.dataset.cuenta = x.cuenta;
          const t = el("div", "su-cuenta-t");
          t.append(el("strong", null, x.cuenta), el("span", null, " " + x.descripcion));
          const sel = el("select", "fl-select");
          sel.dataset.campo = "su-sumaria";
          opciones(sel, x.sumaria);
          sel.addEventListener("change", async () => {
            const r = await sumarias.asignar([x.cuenta], sel.value, { por: yo && yo.id });
            if (!r.ok) ponerAviso(avisoFin, r.error, "error");
            pintarEstado();
            pintarResumen();
          });
          it.append(t, sel);
          lista.append(it);
        });
        if (items.length > f.mostrar) {
          const mas = boton("Mostrar más (" + (items.length - f.mostrar) + ")", "mas");
          mas.addEventListener("click", () => {
            f.mostrar += 40;
            dibujar();
          });
          lista.append(mas);
        }
      };
      buscar.ctrl.addEventListener("input", () => {
        f.texto = buscar.valor();
        f.mostrar = 40;
        dibujar();
      });
      cs.addEventListener("change", () => {
        f.soloSin = cs.checked;
        f.mostrar = 40;
        dibujar();
      });
      dibujar();
    };
    pintarAsignar();

    /* ---------- resumen ---------- */
    const pintarResumen = () => {
      const z = zona("resumen");
      z.textContent = "";
      const b = bloque("3. Resumen por sumaria", "resumen");
      const rs = sumarias.resumen().filter((x) => x.cuentas > 0);
      const cargados = CORTES.filter((k) => sumarias.estado().cortes.find((y) => y.id === k.id).cargado);
      if (!rs.length) b.append(el("p", "fl-vacio", "Todavía no hay cuentas asignadas a ninguna sumaria."));
      rs.forEach((x) => {
        const l = el("div", "su-res");
        l.dataset.sumaria = x.id;
        l.append(el("strong", null, "Sum " + x.id + " · " + x.nombre), el("span", "fm-ayuda", x.cuentas + (x.cuentas === 1 ? " cuenta" : " cuentas") + (x.cuentas > MAX_FILAS_SUMARIA ? " (la hoja admite " + MAX_FILAS_SUMARIA + ")" : "") + cargados.map((k) => " · " + k.corta + ": " + fmtNum(x.totales[k.id])).join("")));
        b.append(l);
      });
      z.append(b);
      pintarRefs(zona("refs"));
      if (typeof repintarLista === "function") repintarLista();
    };
    let repintarLista = null;
    pintarResumen();

    /* ---------- las 25 sumarias ---------- */
    const bl = bloque("Las 25 sumarias", "lista-sumarias");
    bl.append(el("p", "fm-ayuda", "Estado de cada hoja «Sum» en este libro. Puede abrirla o crearla vacía con su plantilla."));
    const avisoL = el("div");
    const filasL = el("div", "es-lista");
    const accL = el("div", "fm-acciones");
    const bTodas = boton("Crear las hojas que faltan", "crear-todas");
    accL.append(bTodas);
    bl.append(accL, avisoL, filasL);
    c.append(bl);
    let cacheEx = null;
    const pintarLista = async (consultar = true) => {
      if (consultar || !cacheEx) cacheEx = await hojas.hojasExistentes();
      const ex = cacheEx;
      filasL.textContent = "";
      const res = Object.fromEntries(sumarias.resumen().map((x) => [x.id, x]));
      if (!ex.ok) {
        ponerAviso(avisoL, ex.motivo === "fuera-de-excel" ? "Fuera de Excel no se puede saber qué hojas existen." : "No se pudo consultar las hojas del libro.", "aviso");
        bTodas.disabled = true;
      }
      SUMARIAS.forEach((s) => {
        const hay = ex.ok && ex.existentes.includes(s.id);
        const fila = el("div", "su-res");
        fila.dataset.sumariaHoja = s.id;
        fila.dataset.existe = hay ? "1" : "0";
        const r = res[s.id];
        fila.append(el("strong", null, "Sum " + s.id + " · " + s.nombre), el("span", "fm-ayuda", (ex.ok ? (hay ? "Hoja creada" : "Hoja sin crear") : "Hoja sin verificar") + " · " + r.cuentas + (r.cuentas === 1 ? " cuenta" : " cuentas")));
        const b = boton(hay ? "Abrir hoja" : "Crear hoja", hay ? "abrir-sumaria" : "crear-sumaria");
        b.disabled = !ex.ok;
        b.addEventListener("click", async () => {
          b.disabled = true;
          if (hay) {
            const o = await hojas.abrirHoja(s.id);
            ponerAviso(avisoL, o.ok ? "Se abrió la hoja de Sum " + s.id + "." : "No se pudo abrir la hoja de Sum " + s.id + ".", o.ok ? "ok" : "error");
            b.disabled = false;
          } else {
            const o = await hojas.crearHojas([s.id]);
            await pintarLista();
            ponerAviso(avisoL, o.ok ? "Se creó la hoja de Sum " + s.id + "." : "No se pudo crear la hoja de Sum " + s.id + ".", o.ok ? "ok" : "error");
          }
        });
        const acc = el("div", "fm-acciones");
        acc.append(b);
        fila.append(acc);
        filasL.append(fila);
      });
      if (ex.ok) bTodas.disabled = ex.existentes.length === SUMARIAS.length;
    };
    bTodas.addEventListener("click", async () => {
      bTodas.disabled = true;
      const o = await hojas.crearHojas();
      await pintarLista();
      ponerAviso(avisoL, o.ok ? "Se crearon " + o.creadas.length + " hojas (" + o.yaExistian.length + " ya existían)." : "No se pudieron crear: " + o.fallas.map((x) => "Sum " + x).join(", ") + ".", o.ok ? "ok" : "error");
    });
    repintarLista = () => pintarLista(false);
    pintarLista();

    /* ---------- llevar a las hojas ---------- */
    const bh = bloque("4. Llevar a las hojas «Sum»", "hojas");
    bh.append(el("p", "fm-ayuda", "Crea la hoja de cada sumaria que tenga cuentas (con su plantilla) o la actualiza. Ref. y Ajustes quedan en los dos sentidos: lo que escriba a mano en la hoja se avisa arriba. También lleva el balance al papel «EEFF- Paquete de Estados Fros» (año anterior y cierre) y, en los cortes marcados, a la matriz «MR-TS»."));
    const avisoH = el("div");
    const bEscribir = boton("Escribir en las hojas (sumarias, EEFF y matriz)", "escribir-hojas", false);
    bEscribir.addEventListener("click", async () => {
      if (!sumarias.estado().cuentas) return ponerAviso(avisoH, "Primero cargue un balance.", "aviso");
      bEscribir.disabled = true;
      const hayAsignadas = sumarias.resumen().some((x) => x.cuentas);
      const r = hayAsignadas ? await hojas.escribirEnHojas() : { ok: true, hojas: [] };
      bEscribir.disabled = false;
      pintarLista();
      if (!r.ok) return ponerAviso(avisoH, r.motivo === "fuera-de-excel" ? "Fuera de Excel no se pueden escribir las hojas." : "No se pudieron escribir las hojas.", r.motivo === "fuera-de-excel" ? "aviso" : "error");
      const buenas = r.hojas.filter((x) => !x.error);
      const malas = r.hojas.filter((x) => x.error);
      const sin = r.hojas.filter((x) => x.sinSitio.length);
      const partes = [hayAsignadas ? buenas.length + " hojas listas (" + buenas.filter((x) => x.creada).length + " creadas, " + buenas.filter((x) => !x.creada).length + " actualizadas)." : "Ninguna cuenta tiene sumaria todavía: no se escribieron hojas «Sum»."];
      if (sin.length) partes.push("En " + sin.map((x) => "Sum " + x.id).join(", ") + " no cupieron " + sin.reduce((a, x) => a + x.sinSitio.length, 0) + " cuentas (máximo " + MAX_FILAS_SUMARIA + " por hoja).");
      if (malas.length) partes.push("Con error: " + malas.map((x) => "Sum " + x.id + " (" + x.error + ")").join("; ") + ".");
      // Como el original: lo cargado también va al paquete de estados financieros y, si se marcó, a la matriz de transacciones significativas
      const ee = await hojas.escribirEEFF();
      if (ee.ok) partes.push("Papel «EEFF»: " + (ee.anterior ? "año anterior (" + ee.anterior + " cuentas)" : "falta el año anterior") + " · " + (ee.auditado ? "balance auditado (" + ee.auditado + " cuentas)" : "falta el balance del cierre") + (ee.creada ? " — se creó con su plantilla" : "") + ".");
      else if (ee.motivo === "error") partes.push("No se pudo escribir el papel EEFF.");
      const mx = await riesgos.subirBalanceAMatriz();
      if (mx.ok) partes.push("Matriz «MR-TS»: " + mx.cuentas + " cuentas (" + mx.nuevas + " nuevas)" + (mx.creada ? " — se creó con su plantilla" : "") + (mx.sinSitio.length ? "; no cupieron " + mx.sinSitio.length : "") + (mx.sinSumaria ? "; " + mx.sinSumaria + " cuentas sin sumaria no se subieron" : "") + ".");
      else if (mx.motivo === "sin-sumarias") partes.push("Matriz «MR-TS»: ninguna cuenta tiene sumaria todavía.");
      else if (mx.motivo === "error") partes.push("No se pudo escribir la matriz MR-TS.");
      ponerAviso(avisoH, partes.join(" "), malas.length || sin.length || (mx.sinSitio && mx.sinSitio.length) || ee.motivo === "error" || mx.motivo === "error" ? "aviso" : "ok");
    });
    bh.append(bEscribir, avisoH);
    c.append(bh);

    /* ---------- borrar ---------- */
    // se arma aparte porque hay que rehacerlo al cargar un balance
    function armarBorrar() {
      const bb = bloque("Borrar un balance cargado", "borrar");
      bb.append(el("p", "fm-ayuda", "Quita el balance de un corte (y vacía su columna en las hojas «Sum»). Si borra todos, vuelve a poder cambiar el nivel."));
      const cargadosB = sumarias.estado().cortes.filter((k) => k.cargado);
      if (!cargadosB.length) {
        bb.append(el("p", "fl-vacio", "No hay balances cargados."));
      } else {
        if (!cargadosB.some((k) => k.id === f.borrar)) f.borrar = cargadosB[0].id;
        const sel = campo({ id: "su-borrar-corte", etiqueta: "Corte a borrar", tipo: "select", opciones: cargadosB.map((k) => k.etiqueta), valor: cargadosB.find((k) => k.id === f.borrar).etiqueta });
        sel.ctrl.addEventListener("change", () => {
          f.borrar = cargadosB.find((k) => k.etiqueta === sel.valor()).id;
          f.confirmarBorrar = false;
          pintar();
        });
        bb.append(sel.nodo);
        if (!f.confirmarBorrar) {
          const pedir = boton("Borrar este corte", "borrar-pedir");
          pedir.addEventListener("click", () => {
            f.confirmarBorrar = true;
            pintar();
          });
          bb.append(pedir);
        } else {
          const k = cargadosB.find((x) => x.id === f.borrar);
          bb.append(mensaje("Se borrarán las " + k.cuentas + " cuentas del corte «" + k.corta + "» y su columna en las hojas «Sum». Esto no se puede deshacer.", "aviso"));
          const ok = boton("Sí, borrar", "borrar-confirmar", false);
          const no = boton("Cancelar", "borrar-cancelar");
          no.addEventListener("click", () => {
            f.confirmarBorrar = false;
            pintar();
          });
          ok.addEventListener("click", async () => {
            ok.disabled = true;
            const r = await sumarias.borrarCorte(f.borrar, { por: yo && yo.id });
            f.confirmarBorrar = false;
            let extra = "";
            if (r.ok) {
              const h = await hojas.limpiarCorteEnHojas(f.borrar);
              await hojas.limpiarCorteEEFF(f.borrar);
              await riesgos.limpiarCorteMatriz(f.borrar);
              extra = h.ok ? " Se vació la columna en " + h.hojas + " hojas." : h.motivo === "fuera-de-excel" ? " Fuera de Excel no se vaciaron las hojas." : " No se pudo vaciar la columna en algunas hojas (" + (h.fallas || []).join(", ") + ").";
              f.fecha = "";
            }
            pintar();
            const a = c.querySelector("[data-zona-borrado]");
            if (a) ponerAviso(a, r.ok ? "Se borró el balance (" + r.n + " cuentas)." + extra + (r.nivelLibre ? " Ya puede elegir otro nivel." : "") : r.error, r.ok ? "ok" : "error");
          });
          const fila = el("div", "fm-acciones");
          fila.append(ok, no);
          bb.append(fila);
        }
      }
      const zb = el("div");
      zb.dataset.zonaBorrado = "1";
      bb.append(zb);
      return bb;
    }
    c.append(armarBorrar(), enlaceVideo());
  };

  const h = enCambios(c, pintar, ["auditx:flujo-usuario", "auditx:flujo-config", "auditx:proyecto-cambio"]);
  // al traer de la hoja se refrescan las casillas
  const alCambiar = () => {
    const z = c.querySelector("[data-zona=refs]");
    if (!z) return document.removeEventListener("auditx:sincronia-cambio", alCambiar);
    if (!z.contains(document.activeElement)) pintarRefs(z);
  };
  document.addEventListener("auditx:sincronia-cambio", alCambiar);
  pintar();
  return h;
}
