/*
 * AuditX — TI · Tiempo Invertido, en los dos sentidos (M2-10)
 *
 * Lo que el equipo escribe en la hoja «TI - Tiempo Invertido» (horas por mes, horas presupuestadas, actividades)
 * llega al complemento con «Traer cambios de la hoja»; lo que se registra en el complemento (actividad nueva,
 * presupuesto, horas del mes) se escribe en la hoja al instante. Si la hoja tiene cambios sin traer, el complemento
 * no escribe en ella hasta que se traigan (así nadie pisa el trabajo del otro).
 * Los cálculos (horas por actividades, diferencias) son los mismos de las fórmulas de la hoja.
 * Evento emitido: «auditx:tiempo-cambio»
 */

import flujo from "./flujo.js";
import { crearAlmacen } from "./almacen.js";
import ti from "./hoja-ti.js";
import sincronia from "./sincronia.js";
import { firmaDatos, resumen, validarActividad, filaLibre, escrituraUsuarios, escrituraActividad, MAX_ACTIVIDADES, MAX_HORAS_MES, MAX_PRESUPUESTO } from "./tiempo-hoja.js";

/* global document */

export const Almacen = crearAlmacen({ namespace: "http://auditool.org/auditx/tiempo/v1", claveLocal: "auditx.tiempo.v1", raiz: "tiempo" });

export const ID_ENLACE = "ti";
export const ID_PAPEL = "ti-tiempo";
const MESES_TXT = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const TEXTO_BLOQUEO = "La hoja de Tiempo invertido tiene cambios que aún no se han traído. Tráigalos primero para no pisarlos.";

let datos = { usuarios: [], actividades: [], firmaHoja: null };
let cola = Promise.resolve();
const copia = (o) => JSON.parse(JSON.stringify(o));
const persistir = () => {
  const x = copia(datos);
  cola = cola.then(() => Almacen.guardar(x));
  return cola;
};
const avisar = () => document.dispatchEvent(new CustomEvent("auditx:tiempo-cambio"));

export async function iniciar() {
  const g = await Almacen.cargar();
  datos = {
    usuarios: g && Array.isArray(g.usuarios) ? g.usuarios : [],
    actividades: g && Array.isArray(g.actividades) ? g.actividades : [],
    firmaHoja: g && typeof g.firmaHoja === "string" ? g.firmaHoja : null,
  };
  sincronia.registrar({
    id: ID_ENLACE,
    etiqueta: "Tiempo invertido",
    hoja: ti.HOJA_TI,
    leer: () => ti.leerHoja(),
    firmar: firmaDatos,
    ultima: () => datos.firmaHoja,
    fijarUltima: (f) => {
      datos.firmaHoja = f;
      persistir();
    },
    vacio: (d) => !d.actividades.length && d.usuarios.every((u) => u.presupuesto == null && u.meses.every((x) => x == null)),
    aplicar: (d, op) => importar(d, op),
  });
  // Cuando el propio complemento escribió en la hoja (crearla, sumar usuarios): se toma sin pedir confirmación.
  // Solo se toma sin preguntar si la hoja es exactamente lo anterior + los auditores nuevos que escribió el complemento.
  // Cualquier otra diferencia (algo escrito a mano) queda como «cambios pendientes».
  document.addEventListener("auditx:ti-hoja-escrita", async () => {
    try {
      if (sincronia.pendiente(ID_ENLACE)) return;
      const r = await ti.leerHoja();
      if (!r.ok) return;
      if (datos.firmaHoja != null) {
        const previos = new Map(datos.usuarios.map((u) => [u.codigo, u]));
        const esperado = {
          usuarios: r.datos.usuarios.map((u) => previos.get(u.codigo) || u),
          actividades: datos.actividades,
        };
        const todosEstan = datos.usuarios.every((u) => r.datos.usuarios.some((x) => x.codigo === u.codigo));
        if (todosEstan && firmaDatos(esperado) === firmaDatos(r.datos)) {
          await sincronia.traer(ID_ENLACE, { silencioso: true });
          return;
        }
      }
      await sincronia.revisar(ID_ENLACE);
    } catch (e) {
      /* la próxima revisión lo resuelve */
    }
  });
}

export const datosActuales = () => copia(datos);
export const resumenActual = () => resumen(datos);
export const hayHoja = () => ti.existeHoja();
export const cambiosPendientes = () => sincronia.pendiente(ID_ENLACE);
export const vigilar = () => sincronia.vigilar();
export const revisarAhora = () => sincronia.revisar(ID_ENLACE);

/* Reemplaza lo guardado por lo que hay en la hoja. */
export async function importar(d, { por, silencioso = false } = {}) {
  datos.usuarios = copia(d.usuarios);
  datos.actividades = copia(d.actividades);
  await persistir();
  avisar();
  if (!silencioso) {
    await flujo.registrarCambio(ID_PAPEL, { por, resumen: "Se trajeron a Tiempo invertido los cambios hechos en la hoja." });
  }
}

/* Trae al complemento lo que se escribió en la hoja. { ok, avisos } */
export async function traerCambios({ por } = {}) {
  const r = await sincronia.traer(ID_ENLACE, { por });
  if (r && r.ok) await ti.resaltarEscritas();
  return r;
}

async function listoParaEscribir() {
  if (sincronia.bloqueado(ID_ENLACE)) return { ok: false, error: TEXTO_BLOQUEO };
  if (!(await ti.existeHoja())) return { ok: false, error: "Primero cree la hoja de Tiempo invertido (botón «Crear y abrir hoja»)." };
  return { ok: true };
}

/* Aplica un cambio en memoria, lo escribe en la hoja y lo deja sincronizado. Si la hoja falla, deshace. */
async function cambiar(hacer, escribir, resumenTexto, por) {
  const antes = copia(datos);
  const r = hacer();
  if (!r.ok) return r;
  try {
    const w = await escribir(r);
    if (!w.ok) throw new Error(w.motivo || "hoja");
    await sincronia.alinear(ID_ENLACE);
  } catch (e) {
    datos = antes;
    return { ok: false, error: "No se pudo escribir en la hoja de Tiempo invertido; no se guardó el cambio." };
  }
  await persistir();
  avisar();
  await flujo.registrarCambio(ID_PAPEL, { por, resumen: resumenTexto(r) });
  return { ok: true, ...r };
}

export async function registrarActividad({ actividad, codigo, inicio, fin }, { por } = {}) {
  const l = await listoParaEscribir();
  if (!l.ok) return l;
  const v = validarActividad({ actividad, codigo, inicio, fin }, datos.usuarios);
  if (!v.ok) return v;
  return cambiar(
    () => {
      const fila = filaLibre(datos.actividades);
      if (fila == null) return { ok: false, error: "El registro de actividades está lleno (" + MAX_ACTIVIDADES + " filas)." };
      const nueva = { fila, ...v.valor };
      datos.actividades.push(nueva);
      datos.actividades.sort((a, b) => a.fila - b.fila);
      return { ok: true, nueva };
    },
    (r) => ti.escribirActividad(escrituraActividad(r.nueva)),
    (r) => "Actividad registrada: " + r.nueva.actividad + ".",
    por
  );
}

export async function quitarActividad(fila, { por } = {}) {
  const l = await listoParaEscribir();
  if (!l.ok) return l;
  return cambiar(
    () => {
      const i = datos.actividades.findIndex((a) => a.fila === fila);
      if (i < 0) return { ok: false, error: "Esa actividad ya no está en el registro." };
      const [q] = datos.actividades.splice(i, 1);
      return { ok: true, quitada: q };
    },
    () => ti.escribirActividad({ ...escrituraActividad(null), fila }),
    (r) => "Actividad quitada: " + r.quitada.actividad + ".",
    por
  );
}

const aNumero = (v, max) => {
  if (v === "" || v == null) return { ok: true, valor: null };
  const n = Number(String(v).replace(",", ".").trim());
  if (!isFinite(n) || n < 0 || n > max) return { ok: false, error: "Escriba un número entre 0 y " + max + "." };
  return { ok: true, valor: Math.round(n * 100) / 100 };
};

async function cambiarUsuario(codigo, aplicar, texto, por) {
  const l = await listoParaEscribir();
  if (!l.ok) return l;
  const u0 = datos.usuarios.find((u) => u.codigo === codigo);
  if (!u0) return { ok: false, error: "Ese auditor no está en la tabla de la hoja." };
  return cambiar(
    () => {
      const u = datos.usuarios.find((x) => x.codigo === codigo);
      const r = aplicar(u);
      return r && r.ok === false ? r : { ok: true, usuario: u };
    },
    (r) => ti.escribirUsuarios(escrituraUsuarios({ usuarios: [r.usuario] })),
    () => texto,
    por
  );
}

export async function fijarPresupuesto(codigo, horas, { por } = {}) {
  const n = aNumero(horas, MAX_PRESUPUESTO);
  if (!n.ok) return n;
  return cambiarUsuario(codigo, (u) => void (u.presupuesto = n.valor), "Se fijó el presupuesto de horas de " + codigo + ".", por);
}

export async function fijarMes(codigo, mes, horas, { por } = {}) {
  if (!Number.isInteger(mes) || mes < 0 || mes > 11) return { ok: false, error: "Mes no válido." };
  const n = aNumero(horas, MAX_HORAS_MES);
  if (!n.ok) return n;
  return cambiarUsuario(codigo, (u) => void (u.meses[mes] = n.valor), "Se anotaron horas del mes " + (mes + 1) + " de " + codigo + ".", por);
}

/* Presupuesto y horas de todos los meses de un auditor, en una sola escritura. meses: arreglo de 12 (vacío = sin dato). */
export async function fijarUsuario(codigo, { presupuesto, meses }, { por } = {}) {
  const p = aNumero(presupuesto, MAX_PRESUPUESTO);
  if (!p.ok) return { ok: false, error: "Presupuesto: " + p.error };
  if (!Array.isArray(meses) || meses.length !== 12) return { ok: false, error: "Faltan los 12 meses." };
  const m = [];
  for (let i = 0; i < 12; i++) {
    const n = aNumero(meses[i], MAX_HORAS_MES);
    if (!n.ok) return { ok: false, error: MESES_TXT[i] + ": " + n.error };
    m.push(n.valor);
  }
  return cambiarUsuario(
    codigo,
    (u) => {
      u.presupuesto = p.valor;
      u.meses = m;
    },
    "Se actualizaron el presupuesto y las horas por mes de " + codigo + ".",
    por
  );
}

/* Solo para pruebas. */
export function _reiniciar() {
  datos = { usuarios: [], actividades: [], firmaHoja: null };
}

export default { iniciar, datosActuales, resumenActual, hayHoja, cambiosPendientes, vigilar, revisarAhora, importar, traerCambios, registrarActividad, quitarActividad, fijarPresupuesto, fijarMes, fijarUsuario, ID_ENLACE, _reiniciar };
