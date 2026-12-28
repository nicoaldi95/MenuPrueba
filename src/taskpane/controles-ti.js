/*
 * AuditX — Evaluación de T.I. (BS-01 y BS-02): comprobaciones y resúmenes del panel.
 */
const hay = (x) => !!String(x || "").trim();
const nombres = (xs) => xs.slice(0, 4).join(", ") + (xs.length > 4 ? "…" : "");

/* BS-01: cada sección trae hasta dos controles; de cada uno se evalúa el diseño y después la eficacia operativa. */
const controles = (def, tablas) =>
  def.tablas
    .filter((t) => t.eval)
    .flatMap((t) =>
      (tablas[t.id] || []).map((f, i) => ({
        tabla: t.id,
        eval: t.eval,
        n: f.n,
        seccion: t.corto,
        nombre: t.corto + " control " + (i + 1),
        texto: f.control,
        diseno: tablas[t.eval][2 * i],
        eficacia: tablas[t.eval][2 * i + 1],
      }))
    );
export function revisarBS01(def, { tablas }) {
  const bloqueos = [];
  const avisos = [];
  const cs = controles(def, tablas);
  const descritos = cs.filter((c) => hay(c.texto));
  if (!descritos.length) bloqueos.push({ grupo: "Controles", texto: "Describa al menos un control de T.I. de la entidad.", destino: { tabla: cs[0].tabla, n: 1 } });
  const sin = descritos.filter((c) => !c.diseno.resultado);
  if (sin.length) bloqueos.push({ grupo: "Controles", texto: "Falta el resultado del diseño y la implantación: " + nombres(sin.map((c) => c.nombre)) + ".", destino: { tabla: sin[0].eval, n: sin[0].diseno.n } });
  const sueltos = cs.filter((c) => !hay(c.texto) && (c.diseno.resultado || c.eficacia.resultado));
  if (sueltos.length) avisos.push("Hay resultados sin el control descrito: " + nombres(sueltos.map((c) => c.nombre)) + ".");
  const vacias = [...new Set(cs.map((c) => c.seccion))].filter((s) => !descritos.some((c) => c.seccion === s));
  if (descritos.length && vacias.length) avisos.push("Secciones sin controles descritos: " + vacias.join(", ") + ". Si no aplican, explíquelo en las observaciones finales.");
  const malos = descritos.filter((c) => c.diseno.resultado === "Ineficaz" || c.eficacia.resultado === "Ineficaz");
  if (malos.length) avisos.push("Controles ineficaces: " + nombres(malos.map((c) => c.nombre)) + ". Evalúe su efecto en el enfoque de auditoría y si debe comunicarlo (NIA 265).");
  const raros = descritos.filter((c) => c.diseno.resultado === "Ineficaz" && c.eficacia.resultado === "Eficaz");
  if (raros.length) avisos.push("El diseño es ineficaz pero la operación figura como eficaz: " + nombres(raros.map((c) => c.nombre)) + ".");
  return { bloqueos, avisos, total: 1, hechas: descritos.length ? 1 : 0 };
}
export function resumenBS01(def, tablas) {
  const cs = controles(def, tablas).filter((c) => hay(c.texto));
  return [
    {
      titulo: "Controles evaluados",
      columnas: ["Control", "Diseño", "Eficacia"],
      filas: cs.length ? cs.map((c) => [c.nombre, c.diseno.resultado || "—", c.eficacia.resultado || "—"]) : [["Aún no hay controles descritos", "", ""]],
    },
  ];
}

/* BS-02: controles generales por área (¿existe el control?, ¿es eficaz?) y deficiencias encontradas. */
export function revisarBS02(def, { tablas }) {
  const bloqueos = [];
  const avisos = [];
  const cs = def.tablas.filter((t) => t.controles).flatMap((t) => tablas[t.id].map((f, i) => ({ t: t.id, f, nombre: t.etiquetas[i].replace(/^[a-z]\. /, "") })));
  const sin = cs.filter((c) => c.f.diseno === "SI" && !c.f.eficacia);
  if (sin.length) bloqueos.push({ grupo: "Entorno tecnológico", texto: "Falta evaluar la eficacia de: " + nombres(sin.map((c) => c.nombre)) + ".", destino: { tabla: sin[0].t, n: sin[0].f.n } });
  const fallas = cs.filter((c) => c.f.diseno === "NO" || c.f.eficacia === "Ineficaz");
  if (fallas.length && !tablas.def.some((f) => hay(f.texto))) avisos.push("Hay controles que no existen o son ineficaces (" + nombres(fallas.map((c) => c.nombre)) + ") y no se describió ninguna deficiencia en la sección 3.");
  return { bloqueos, avisos, total: 0, hechas: 0 };
}
