/*
 * AuditX — Plan de capacitación de AA-08 (funciones puras compartidas por el papel y por la hoja)
 */

/* ---- Plan de capacitación (AA-08): un plan por cargo, con los mismos temas en cada uno ---- */
export const ANIOS = { min: 2000, max: 2100 };
export const temasDelPlan = (def) => def.plan.grupos.flatMap((g) => g.temas.map((nombre) => ({ grupo: g.nombre, nombre })));
export const filaPlan = (def, c, t) => ({ aplica: !!def.plan.aplica[c][t], mes: "", anio: "", estado: def.plan.estadoPorDefecto, ejMes: "", ejAnio: "", institucion: "", fechaFin: "", certificado: "", riesgo: def.plan.nivelPorDefecto });
export const planInicial = (def) => def.plan.cargos.map((_, c) => temasDelPlan(def).map((_, t) => filaPlan(def, c, t)));

/* Cuadro resumen del original (la tabla dinámica de las filas 206 a 216): por categoría y estado, una columna por cargo; opcionalmente filtrado por riesgo. */
export function resumenPlan(def, d, { riesgo = "" } = {}) {
  const temas = temasDelPlan(def);
  const n = def.plan.cargos.length;
  const cuenta = (grupo, estado) => def.plan.cargos.map((_, c) => d.plan[c].filter((f, t) => temas[t].grupo === grupo && (!estado || f.estado === estado) && (!riesgo || f.riesgo === riesgo)).length);
  const categorias = def.plan.grupos.map((g) => ({ nombre: g.nombre, total: cuenta(g.nombre, ""), estados: def.plan.estados.map((e) => ({ estado: e, valores: cuenta(g.nombre, e) })) }));
  const totales = Array.from({ length: n }, (_, c) => categorias.reduce((a, x) => a + x.total[c], 0));
  return { categorias, totales };
}
