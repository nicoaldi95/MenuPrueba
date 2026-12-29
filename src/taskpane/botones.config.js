/*
 * AuditX — Tabla de configuración de botones (Monitoreo y Control, Accesos, Pre-Planificación, Planificación)
 *
 * Esta tabla es lo único que describe el menú: el panel (panel.js) la lee y dibuja todo.
 * Agregar, renombrar o mover un botón es editar una fila; no hay que tocar el HTML.
 * Reemplaza a los 10 manejadores idénticos del VBA y a los getLabel de «Personalizar Botones».
 *
 * Campos de cada entrada
 *   tipo      "boton" | "menu"           (un menu contiene "hijos")
 *   id        identificador estable      (lo usan los eventos y el flujo)
 *   etiqueta  texto que ve el usuario    (los nombres de AA-xx salen de «Personalizar Botones»)
 *   accion    "flujo"     vista propia del complemento (se desarrolla en estos 8 días)
 *             "hoja"      abre la hoja actual del libro desde el panel (la función no cambia todavía)
 *             "enlace"    abre una dirección web
 *             "pendiente" aparece en el panel, sin función; se desarrolla después del 20 de noviembre
 *   hoja      nombre de la hoja del libro (para "hoja", y como referencia en los papeles AA)
 *   codigo    código del documento maestro (M1–M10); los marcados «propuesto» no están en ese documento
 *   previsto  día en que se desarrolla (solo para "flujo")
 *   enFlujo   true: el papel participa en elaborar → revisar → firmar
 *   nuevo     true: opción que no existe en el Ribbon actual
 *   grupo     título que se muestra encima de la opción (los separadores de la cinta)
 *   prefijo   código con el que empieza la etiqueta, cuando no coincide con el id
 *   permiso   id de acción de la matriz de permisos: la opción solo se ve si el perfil del usuario la tiene
 */

export const AJUSTES = {
  fechaCorte: "20 de noviembre",
  paqueteInicial: "monitoreo", // el flujo empieza en Monitoreo y Control
};

export const PAQUETES = [
  /* ------------------------------------------------------------------ */
  {
    id: "monitoreo",
    nombre: "Monitoreo y Control",
    corto: "Monitoreo y Control",
    entradas: [
      {
        tipo: "menu", id: "menu1", etiqueta: "Usuarios y Firma de Auditoría",
        hijos: [
          { tipo: "boton", id: "usuarios", etiqueta: "Usuarios y Perfiles", accion: "flujo", codigo: "M1-01", previsto: "Mié 11 nov" },
          { tipo: "boton", id: "info-proyecto", etiqueta: "Información del proyecto", accion: "flujo", codigo: "M2-01", previsto: "Mié 11 nov" },
          { tipo: "boton", id: "crear-empresas", etiqueta: "Crear otras empresas", accion: "flujo", codigo: "M2-01" },
        ],
      },
      {
        tipo: "menu", id: "menu2", etiqueta: "Configurar Empresa",
        hijos: [
          { tipo: "boton", id: "empresa", etiqueta: "Configurar Empresa", accion: "flujo", codigo: "M2-01", previsto: "Mié 11 nov" },
          { tipo: "boton", id: "onedrive", etiqueta: "Carpeta OneDrive", accion: "flujo", codigo: "M2-01", previsto: "Mié 11 nov" },
          { tipo: "boton", id: "personalizar", etiqueta: "Personalizar Botones", accion: "flujo", codigo: "M1-02", previsto: "Mar 10 nov", permiso: "personalizar-botones" },
          { tipo: "boton", id: "logo", etiqueta: "Cambiar logo de los papeles de trabajo", accion: "flujo", codigo: "M1-02", previsto: "Mié 26 nov", permiso: "personalizar-botones" },
          { tipo: "boton", id: "actualizar-pt", etiqueta: "Actualizar Información de los Papeles de Trabajo", accion: "flujo", codigo: "M2-08" },
        ],
      },
      {
        tipo: "menu", id: "menu55", etiqueta: "Tiempo y cronograma",
        hijos: [
          { tipo: "boton", id: "ti-tiempo", etiqueta: "TI-Tiempo Invertido", accion: "flujo", hoja: "TI - Tiempo Invertido", codigo: "M2-10", enFlujo: true },
          { tipo: "boton", id: "cronograma", etiqueta: "CR-Cronograma Auditoría", accion: "flujo", codigo: "M8-07", previsto: "Vie 13 nov" },
        ],
      },
      {
        tipo: "menu", id: "menu3", etiqueta: "Gestión de Tareas",
        hijos: [
          { tipo: "boton", id: "tareas-asignar", etiqueta: "Asignar Tareas", accion: "flujo", codigo: "M8-02" },
          { tipo: "boton", id: "tareas-consultar", etiqueta: "Consultar y Responder Tareas", accion: "flujo", codigo: "M8-03" },
          { tipo: "boton", id: "tareas-kanban", etiqueta: "Kanban de Tareas", accion: "flujo", codigo: "M10-02" },
          { tipo: "boton", id: "tareas-dashboard", etiqueta: "Dashboard de Tareas", accion: "flujo", codigo: "M10-01" },
        ],
      },
      { tipo: "boton", id: "indice", etiqueta: "Índice de papeles de trabajo", accion: "flujo", hoja: "Indice", codigo: "M2-02", previsto: "Jue 12 nov" },
      { tipo: "boton", id: "dashboard-proyecto", etiqueta: "Dashboard del Proyecto", accion: "flujo", hoja: "Dashboard Proyecto", codigo: "M10-01", previsto: "Vie 13 nov" },
      {
        tipo: "menu", id: "menu56", etiqueta: "Alertas",
        hijos: [
          { tipo: "boton", id: "alertas", etiqueta: "Listado de Alertas", accion: "flujo", hoja: "Listado Alertas", codigo: "M10-03", previsto: "Vie 13 nov" },
          { tipo: "boton", id: "alertas-doc", etiqueta: "Documentación de Alertas", accion: "flujo", hoja: "Listado Alertas", codigo: "M10-03", previsto: "Vie 13 nov" },
        ],
      },
      { tipo: "boton", id: "comunicaciones", etiqueta: "Registro de comunicaciones", accion: "flujo", codigo: "M2-11 (propuesto)" },
      {
        tipo: "menu", id: "menu58", etiqueta: "Status PT y control de firmas",
        hijos: [
          { tipo: "boton", id: "estatus-firmas", etiqueta: "Estatus de Firmas PT", accion: "flujo", hoja: "Estatus PT Auditoria", codigo: "M2-02", previsto: "Jue 12 nov" },
          { tipo: "boton", id: "pendientes-firma", etiqueta: "Papeles pendientes de firma", accion: "flujo", hoja: "Estatus PT Auditoria", codigo: "M2-02 / M8-04", previsto: "Jue 12 nov" },
          { tipo: "boton", id: "firmados", etiqueta: "Papeles firmados", accion: "flujo", hoja: "Estatus PT Auditoria", codigo: "M2-02", previsto: "Jue 12 nov" },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "accesos",
    nombre: "Accesos",
    corto: "Accesos",
    entradas: [
      { tipo: "boton", id: "firmar-pt", etiqueta: "Firmar PT", accion: "flujo", codigo: "M2-04", previsto: "Mar 17 nov" },
      { tipo: "boton", id: "historial", etiqueta: "Historial del papel (quién y cómo)", accion: "flujo", codigo: "M2-02", previsto: "Mar 17 nov", nuevo: true },
      { tipo: "boton", id: "comentarios-pt", etiqueta: "Comentarios PT", accion: "flujo", codigo: "M2-05" },
      {
        tipo: "menu", id: "menu5", etiqueta: "Sumarias",
        hijos: [
          { tipo: "boton", id: "sumarias-agregar", etiqueta: "Agregar Sumarias", accion: "flujo", codigo: "M5-01" },
          { tipo: "boton", id: "sumarias-config", etiqueta: "Configuración de Sumarias", accion: "flujo", codigo: "M5-02" },
        ],
      },
      {
        tipo: "menu", id: "menu57", etiqueta: "Adjuntar Archivos y Crear PDF",
        hijos: [
          { tipo: "boton", id: "adjuntar", etiqueta: "Adjuntar archivo / Registrar comunicación", accion: "flujo", codigo: "M2-11 (propuesto)" },
          { tipo: "boton", id: "pdf", etiqueta: "Generar PDF", accion: "flujo", codigo: "M2-11 (propuesto)", previsto: "Mar 17 nov" },
        ],
      },
      {
        tipo: "menu", id: "menu6", etiqueta: "Riesgos",
        hijos: [
          { tipo: "boton", id: "riesgo-nuevo", etiqueta: "Asignar Nuevo Riesgo o Transacción Significativa", accion: "flujo", codigo: "M4-05" },
          { tipo: "boton", id: "riesgo-biblioteca", etiqueta: "Biblioteca de Riesgos", accion: "flujo", codigo: "M1-03" },
        ],
      },
      {
        tipo: "menu", id: "menu7", etiqueta: "Hallazgos y Planes de acción",
        hijos: [
          { tipo: "boton", id: "hallazgo", etiqueta: "Agregar un nuevo hallazgo", accion: "flujo", codigo: "M7-01" },
          { tipo: "boton", id: "planes", etiqueta: "Planes de acción", accion: "flujo", codigo: "M7-03" },
        ],
      },
      { tipo: "boton", id: "demo", etiqueta: "Cargar proyecto de demostración", accion: "flujo", codigo: "M1-04 (propuesto)", nuevo: true, permiso: "crear-usuario", ayuda: "Carga un encargo ficticio completo para mostrar el complemento. Solo el Socio." },
      { tipo: "boton", id: "marcas", etiqueta: "Marcas de Auditoría", accion: "flujo", codigo: "M1-02" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "preplanificacion",
    nombre: "Pre-Planificación",
    corto: "Pre-Planificación",
    entradas: [
      { tipo: "boton", id: "guia", etiqueta: "Guía Pre-Planificación", accion: "enlace", url: "https://www.auditool.org/inicio/auditoria-externa/planificacion/113-bp-guia-metodologia-de-la-pre-planificacion-de-auditoria-basada-en-normas-internacionales-de-auditoria", codigo: "M1-05" },
      {
        tipo: "menu", id: "menu8", etiqueta: "Programas Pre-Planificación",
        hijos: [
          { tipo: "boton", id: "AA-01", ayuda: "Este documento le permite obtener información del cliente suficiente para determinar si la firma está en capacidad y cuenta con los recursos para atender el encargo", etiqueta: "AA-01 Cuestionario Aceptación del Cliente", accion: "flujo", hoja: "AA-01 Cuestionario Acept.", codigo: "M3-01", previsto: "Mié 18 nov", enFlujo: true },
          { tipo: "boton", id: "AA-02", ayuda: "Este documento permite revisar si existen las condiciones para aceptar la continuidad o declinar el encargo", etiqueta: "AA-02 Cuestionario Continuidad del Cliente", accion: "flujo", hoja: "AA-02 Cuestionario Contin.", codigo: "M3-01", enFlujo: true },
          { tipo: "boton", id: "AA-03", ayuda: "Este documento le permite validar el cumplimiento de los requisitos para desarrollar el proceso inicial de auditoría", etiqueta: "AA-03 Verificación Compromisos del Equipo de Auditoría", accion: "flujo", hoja: "AA-03 Verif. Compromisos Equipo", codigo: "M3-02", enFlujo: true },
          { tipo: "boton", id: "AA-04", ayuda: "Este documento permite evaluar cada uno de los términos del encargo de auditoría", etiqueta: "AA-04 Acuerdo de los términos del encargo de auditoría", accion: "flujo", hoja: "AA-04 Acuerdos de Encargo", codigo: "M3-03", enFlujo: true },
          {
            tipo: "menu", id: "menu9", etiqueta: "AA-05 Saldos de apertura",
            hijos: [
              { tipo: "boton", id: "AA-05-1", ayuda: "Este documento permite obtener evidencia suficiente y adecuada sobre los saldos de apertura (NIA 510) en encargos iniciales de auditoría.", etiqueta: "AA-05-1 Encargos Iniciales de Auditoría - Saldos de Apertura (NIA 510)", accion: "flujo", hoja: "AA-05 NIA 510 Saldos Apertura", codigo: "M3-04", enFlujo: true },
              { tipo: "boton", id: "AA-05-2", ayuda: "Programa de auditoría para obtener evidencia sobre los saldos iniciales en encargos iniciales de auditoría.", etiqueta: "AA-05-2 Programa de auditoría para saldos iniciales", accion: "flujo", hoja: "AA-05-2 Programa Saldos Inicial", codigo: "M3-04", enFlujo: true },
            ],
          },
          { tipo: "boton", id: "AA-06", ayuda: "Diligencia el siguiente documento sobre las consultas o investigaciones realizadas tanto a clientes, directivos y acciones, para fundamentar la decisión de continuar o aceptar un cliente", etiqueta: "AA-06 Consulta: Base de Datos", accion: "flujo", hoja: "AA-06 Consulta Bases de Datos", codigo: "M3-06 (propuesto)", enFlujo: true },
          { tipo: "boton", id: "AA-07", ayuda: "Este documento permite dar revisión a la gestión de calidad por parte de las firmas sobre la realización de servicios relacionados", etiqueta: "AA-07 Gestión de Calidad", accion: "flujo", hoja: "AA-07 Control de Calidad", codigo: "M3-05", enFlujo: true },
          { tipo: "boton", id: "AA-08", etiqueta: "AA-08 Estructura del equipo de auditoría y asignación de responsabilidades", accion: "flujo", hoja: "AA-08 Est. Equipo", codigo: "M3-05", enFlujo: true },
          { tipo: "boton", id: "AA-09", ayuda: "Este documento permite ingresar información no contenida en el botón de PT Pre-planificación", etiqueta: "AA-09 Otros Requerimientos", accion: "flujo", hoja: "AA-09 Otros Requerimientos", codigo: "M3-06 (propuesto)", enFlujo: true },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    id: "planificacion",
    nombre: "Planificación",
    corto: "Planificación",
    plegado: true, // son muchas opciones: los grupos empiezan cerrados, como los menús de la cinta
    entradas: [
      { tipo: "boton", id: "guia-planificacion", etiqueta: "Guía Planificación", accion: "enlace", url: "https://www.auditool.org/inicio/auditoria-externa/planificacion/433-b-guia-metodologia-de-la-planificacion-de-auditoria-basada-en-normas-internacionales-de-auditoria" },
      {
        tipo: "menu", id: "planif-pt", etiqueta: "PT de Planificación",
        hijos: [
          { tipo: "boton", id: "BA-01", etiqueta: "BA-01 Actividades Preliminares", accion: "flujo", hoja: "BA-01 Actividades Preliminares", codigo: "BA-01", enFlujo: true, grupo: "Etapa Inicial", ayuda: "Verificar el cumplimiento de las actividades que deben ejecutarse antes de abordar algún trabajo, de manera que se atiendan debidamente las principales normas profesionales" },
          {
            tipo: "menu", id: "planif-ba02", etiqueta: "BA-02 Entendimiento de la entidad",
            hijos: [
              { tipo: "boton", id: "BA-02-1", etiqueta: "BA-02-1 Alcance de la auditoría", accion: "flujo", hoja: "BA-02-1 Alcance de Auditoría", codigo: "BA-02-1", enFlujo: true, ayuda: "Documentar la información relevante para que el equipo de auditoría adquiera el conocimiento general de la entidad" },
              { tipo: "boton", id: "BA-02-2", etiqueta: "BA-02-2 Análisis del modelo de negocio", accion: "flujo", hoja: "BA-02-2 Análisis Modelo Negocio", codigo: "BA-02-2", enFlujo: true, ayuda: "Documentar la información relevante para que el equipo de auditoría adquiera el conocimiento general de la entidad" },
              { tipo: "boton", id: "BA-02-3", etiqueta: "BA-02-3 Industria y ambiente de la entidad", accion: "flujo", hoja: "BA-02-3 Industria y Ambiente", codigo: "BA-02-3", enFlujo: true, ayuda: "Documentar la información relevante para que el equipo de auditoría adquiera el conocimiento general de la entidad" },
              { tipo: "boton", id: "BA-02-4", etiqueta: "BA-02-4 Políticas y prácticas contables", accion: "flujo", hoja: "BA-02-4 Políticas Contables", codigo: "BA-02-4", enFlujo: true, ayuda: "Documentar la información relevante para que el equipo de auditoría adquiera el conocimiento general de la entidad" },
              { tipo: "boton", id: "BA-02-5", etiqueta: "BA-02-5 Modelo de negocio del cliente", accion: "flujo", hoja: "BA-02-5 Modelo de Negocio", codigo: "BA-02-5", enFlujo: true, ayuda: "Documentar la información relevante para que el equipo de auditoría adquiera el conocimiento general de la entidad" },
              { tipo: "boton", id: "BA-02-6", etiqueta: "BA-02-6 Checklist sobre el entorno tributario", accion: "flujo", hoja: "BA-02-6 Checklist Entorno Trib", codigo: "BA-02-6", enFlujo: true, ayuda: "Documente la comprensión del entorno tributario sobre el grado de cumplimiento de normatividad vigente tributaria" },
            ],
          },
          {
            tipo: "menu", id: "planif-ba03", etiqueta: "BA-03 Discusión del equipo de auditoría",
            hijos: [
              { tipo: "boton", id: "BA-03-1", etiqueta: "BA-03-1 Discusión inicial", accion: "flujo", hoja: "BA-03-1 Discusión Inicial", codigo: "BA-03-1", enFlujo: true, ayuda: "Al inicio de la auditoría se debe sostener una reunión con el equipo de auditoría que participará en el trabajo" },
              { tipo: "boton", id: "BA-03-2", etiqueta: "BA-03-2 Discusión final", accion: "flujo", hoja: "BA-03-2 Discusión Final", codigo: "BA-03-2", enFlujo: true, ayuda: "Al final de la auditoría se debe sostener una reunión con el equipo de auditoría que participará en el trabajo" },
            ],
          },
          { tipo: "boton", id: "BA-05", etiqueta: "BA-05 Resumen de actas", accion: "flujo", hoja: "BA-05 Resumen de Actas", codigo: "BA-05", enFlujo: true, grupo: "Resúmenes", ayuda: "Documentar las actas de forma resumida y efectuar un seguimiento a las acciones tomadas por la administración para dar cumplimiento a lo ordenado por la Asamblea de Acciónistas (aplica para S.A.), Junta de Socios (aplica para Ltda.), y Junta Directiva" },
          { tipo: "boton", id: "BA-06", etiqueta: "BA-06 Resumen de contratos", accion: "flujo", hoja: "BA-06 Resumen de contratos", codigo: "BA-06", enFlujo: true, ayuda: "Documentar un resumen de los principales contratos que tiene la compañía con clientes y proveedores, con el fin de detectar situaciones que puedan generar riesgos para la compañía y que puedan tener impacto significativo en los estados financieros" },
          { tipo: "boton", id: "BA-07", etiqueta: "BA-07 Resumen de correspondencia", accion: "flujo", hoja: "BA-07 Resumen Correspondencia", codigo: "BA-07", enFlujo: true, ayuda: "Documentar un resumen de las comunicaciones con entidades de vigilancia y control, con el fin de detectar situaciones que puedan generar riesgos para la compañía y que puedan tener impacto significativo en los estados financieros" },
          { tipo: "boton", id: "BA-09", etiqueta: "BA-09 Resumen de los Estatutos de la Organización", accion: "flujo", hoja: "BA-09 Resumen de Estatutos", codigo: "BA-09", enFlujo: true, ayuda: "Documentar un resumen de los estatutos de la organización, con el fin de detectar situaciones que puedan generar riesgos para la compañía y que puedan tener impacto significativo en los estados financieros" },
          { tipo: "boton", id: "BA-10", etiqueta: "BA-10 Uso de trabajo por terceros", accion: "flujo", hoja: "BA-10 Uso Trabajo de Terceros", codigo: "BA-10", enFlujo: true, grupo: "Otros Papeles", ayuda: "Documentar la evaluación sobre la objetividad, idoneidad y competencia del trabajo que tenga impacto en los estados financieros y que sea desarrollado por terceros" },
          { tipo: "boton", id: "BA-12", etiqueta: "BA-12 Checklist Sistema de Control Interno", accion: "flujo", hoja: "BA-13 Checklist Control Interno", codigo: "BA-12", enFlujo: true, ayuda: "Diligencie la lista de verificación sobre el sistema de control de la entidad y sobre cada uno de los componentes" },
          { tipo: "boton", id: "BA-13", etiqueta: "BA-13 Asuntos identificados en auditorías de años anteriores", accion: "flujo", hoja: "BA-16 Asuntos Años Anteriores", codigo: "BA-13", enFlujo: true, ayuda: "En este documento podrá documentar aquellos asuntos a considerar del período anterior" },
          { tipo: "boton", id: "BA-13-OR", etiqueta: "BA-13 Otros Requerimientos", accion: "flujo", hoja: "BA-17 Otros Requerimientos", codigo: "BA-13", enFlujo: true, ayuda: "Este documento permite que ingrese información que no se encuentra dentro de este botón", prefijo: "BA-13" },
        ],
      },
      {
        tipo: "menu", id: "planif-cuestionarios", etiqueta: "Cuestionarios",
        hijos: [
          { tipo: "boton", id: "BA-08-1", etiqueta: "BA-08-1 Cuestionario de auditoría para el proceso de recursos humanos", accion: "flujo", hoja: "BA-08-1 Cuestionario RRHH", codigo: "BA-08-1", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de recursos humanos que los mitigan" },
          { tipo: "boton", id: "BA-08-2", etiqueta: "BA-08-2 Cuestionario de auditoría para el proceso de compras", accion: "flujo", hoja: "BA-08-2 Cuestionario Compras", codigo: "BA-08-2", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la gerencia de ventas que los mitigan" },
          { tipo: "boton", id: "BA-08-3", etiqueta: "BA-08-3 Cuestionario de auditoría para el proceso de inventarios y logística", accion: "flujo", hoja: "BA-08-3 Cuestionario Inv-Log ", codigo: "BA-08-3", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de inventarios y logística que los mitigan" },
          { tipo: "boton", id: "BA-08-4", etiqueta: "BA-08-4 Cuestionario de auditoría para el proceso de producción", accion: "flujo", hoja: "BA-08-4 Cuestionario Producc.", codigo: "BA-08-4", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de producción que los mitigan" },
          { tipo: "boton", id: "BA-08-5", etiqueta: "BA-08-5 Cuestionario de auditoría para el proceso de tesorería", accion: "flujo", hoja: "BA-08-5 Cuestionario Tesorería", codigo: "BA-08-5", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la tesorería que los mitigan" },
          { tipo: "boton", id: "BA-08-6", etiqueta: "BA-08-6 Cuestionario de auditoría para el proceso contable", accion: "flujo", hoja: "BA-08-6 Cuestionario Contable", codigo: "BA-08-6", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de contabilidad que los mitigan" },
          { tipo: "boton", id: "BA-08-7", etiqueta: "BA-08-7 Cuestionario de auditoría para el proceso de ventas o comercial", accion: "flujo", hoja: "BA-08-7 Cuestionario Comercial", codigo: "BA-08-7", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la gerencia de ventas que los mitigan" },
          { tipo: "boton", id: "BA-08-8", etiqueta: "BA-08-8 Cuestionario de auditoría para el proceso de cartera", accion: "flujo", hoja: "BA-08-8 Cuestionario Cartera", codigo: "BA-08-8", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de cartera que los mitigan" },
          { tipo: "boton", id: "BA-08-9", etiqueta: "BA-08-9 Cuestionario de auditoría para el proceso de tecnología", accion: "flujo", hoja: "BA-08-9 Cuestionario Tecnolog", codigo: "BA-08-9", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas del área de tecnología que los mitigan" },
          { tipo: "boton", id: "BA-08-10", etiqueta: "BA-08-10 Cuestionario de auditoría para el proceso legal", accion: "flujo", hoja: "BA-08-10 Cuestionario Legal", codigo: "BA-08-10", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas del área legal que los mitigan" },
          { tipo: "boton", id: "BA-08-11", etiqueta: "BA-08-11 Cuestionario de auditoría para el proceso gestión de proyectos", accion: "flujo", hoja: "BA-08-11 Cuest. G. Proyectos", codigo: "BA-08-11", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de gestión de proyectos que los mitigan" },
          { tipo: "boton", id: "BA-08-12", etiqueta: "BA-08-12 Cuestionario de auditoría para el proceso de publicidad", accion: "flujo", hoja: "BA-08-12 Cuest. Publicidad", codigo: "BA-08-12", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas del área de publicidad que los mitigan" },
          { tipo: "boton", id: "BA-08-13", etiqueta: "BA-08-13 Cuestionario de auditoría para la segunda linea", accion: "flujo", hoja: "BA-08-13 Cuestionario S. Linea", codigo: "BA-08-13", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la segunda linea que los mitigan" },
          { tipo: "boton", id: "BA-08-14", etiqueta: "BA-08-14 Cuestionario de auditoría para la junta directiva", accion: "flujo", hoja: "BA-08-14 Cuestionario J. Direc", codigo: "BA-08-14", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la junta directiva que los mitigan" },
          { tipo: "boton", id: "BA-08-15", etiqueta: "BA-08-15 Cuestionario de auditoría para la gerencia general", accion: "flujo", hoja: "BA-08-15 Cuestionario G.General", codigo: "BA-08-15", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas de la gerencia general que los mitigan" },
          { tipo: "boton", id: "BA-08-16", etiqueta: "BA-08-16 Cuestionario de auditoría para el comité de auditoría", accion: "flujo", hoja: "BA-08-16 Cuestionario Comite", codigo: "BA-08-16", enFlujo: true, ayuda: "Obtener un entendimiento del funcionamiento de la organización, sus debilidades, oportunidades, fortalezas y amenazas, con el fin de identificar riesgos de negocio, fraude y procesos, y las respuestas del comité de auditoría que los mitigan" },
        ],
      },
      {
        tipo: "menu", id: "planif-fraude", etiqueta: "Eval. del Riesgo de Fraude",
        hijos: [
          { tipo: "boton", id: "BA-11-2", etiqueta: "BA-11-2 Lista de chequeo fraude", accion: "flujo", hoja: "BA-11-2 Checklst Fraude", codigo: "BA-11-2", enFlujo: true, ayuda: "Documentar las respuestas a los riesgos significativos de fraude identificados que puedan tener efecto en la preparación y emisión de reportes" },
          { tipo: "boton", id: "BA-11-3", etiqueta: "BA-11-3 Respuesta a los riesgos de fraude identificados", accion: "flujo", hoja: "BA-11-3 Resp. Riesgos de Fraude", codigo: "BA-11-3", enFlujo: true, ayuda: "Documentar las respuestas a los riesgos significativos de fraude identificados que puedan tener efecto en la preparación y emisión de reportes" },
        ],
      },
      { tipo: "boton", id: "BA-15", etiqueta: "BA-15 Modelo de estrategia", accion: "flujo", hoja: "BA-15 Modelo de Estrategia", codigo: "BA-15", enFlujo: true, ayuda: "Documente las decisiones de estrategia y planificación para la ejecución de la auditoría" },
      {
        tipo: "menu", id: "planif-analitica", etiqueta: "Analítica",
        hijos: [
          { tipo: "boton", id: "BB", etiqueta: "BB Revisión Analítica Inicial", accion: "flujo", hoja: "BB Revisión Analitica Inicial", codigo: "BB", enFlujo: true, ayuda: "El propósito de este papel de trabajo es documentar las variaciones significativas en los estados financieros preliminares, con el fin de identificar riesgos adicionales a los ya identificados" },
          { tipo: "boton", id: "BB-1", etiqueta: "BB-1 Revisión Analítica", accion: "flujo", hoja: "BB-1 Revisión Analítica Inicial", codigo: "BB-1", enFlujo: true, ayuda: "Acá podrá ingresar la información financiera para realizar los análisis horizontal y vertical" },
          { tipo: "boton", id: "BB-2", etiqueta: "BB-2 Indicadores Financieros - Analítica Inicial", accion: "flujo", hoja: "BB-2 Ind. Fros. Analítica ini.", codigo: "BB-2", enFlujo: true, ayuda: "Encuentre un documento con los indicadores financieros y un dashboard sobre la analítica inicial" },
        ],
      },
      {
        tipo: "menu", id: "planif-especiales", etiqueta: "Programas Especiales",
        hijos: [
          { tipo: "boton", id: "BE-01", etiqueta: "BE-01 Evaluación de Organizaciones que prestan servicios a la entidad Auditada (NIA 402)", accion: "flujo", hoja: "BE-03 Eval. organizaciones Serv", codigo: "BE-01", enFlujo: true, ayuda: "Este papel de trabajo permite obtener evidencia de auditoría suficiente y adecuada sobre la evaluación de las organizaciones que prestan servicios a la entidad auditada" },
          { tipo: "boton", id: "BE-02", etiqueta: "BE-02 Identificación y valoración de los riesgos de incorrección material (NIA 315)", accion: "flujo", hoja: "BE-02 Riesgos Incorr. Material", codigo: "BE-02", enFlujo: true, ayuda: "Este papel de trabajo permite obtener evidencia de auditoría suficiente y adecuada sobre la identificación y valoración de los riesgos de incorrección material" },
          { tipo: "boton", id: "BE-03", etiqueta: "BE-03 Consideraciones especiales - Auditorías de EEFF de grupos (NIA 600)", accion: "flujo", hoja: "BE-07 Auditorías de grupos", codigo: "BE-03", enFlujo: true, ayuda: "Este papel de trabajo permite obtener evidencia de auditoría suficiente y adecuada sobre las consideraciones especiales (Auditorías de EEFF de grupos)" },
        ],
      },
      {
        tipo: "menu", id: "planif-auditores-internos", etiqueta: "Evaluación de Auditores Internos",
        hijos: [
          { tipo: "boton", id: "BD-01", etiqueta: "BD-01 Utilización del trabajo de los Auditores Internos (NIA 610)", accion: "flujo", hoja: "BD-01 Auditores Internos", codigo: "BD-01", enFlujo: true, ayuda: "Documente la utilización del trabajo de auditores internos en el encargo" },
          { tipo: "boton", id: "BD-02", etiqueta: "BD-02 Checklist para conocer la función de auditoría interna de la entidad", accion: "flujo", hoja: "BD-02 Checklist Aud Interna", codigo: "BD-02", enFlujo: true, ayuda: "Complete este checklist para determinar el conocimiento de la función de auditoría interna de la entidad" },
          { tipo: "boton", id: "BD-03", etiqueta: "BD-03 Evaluación de auditores internos", accion: "flujo", hoja: "BD-03 Evaluacion Aud Internos", codigo: "BD-03", enFlujo: true, ayuda: "Evalúe a los auditores internos a través de este documento" },
        ],
      },
      {
        tipo: "menu", id: "planif-expertos", etiqueta: "Evaluación de Auditores Expertos Externos",
        hijos: [
          { tipo: "boton", id: "BG-01", etiqueta: "BG-01 Utilización del trabajo de un auditor experto (NIA 620)", accion: "flujo", hoja: "BG-01 Uso Auditor Experto", codigo: "BG-01", enFlujo: true, ayuda: "Documente la utilización del trabajo de un auditor experto en el encargo" },
          { tipo: "boton", id: "BG-02", etiqueta: "BG-02 Evaluación de auditores expertos externos", accion: "flujo", hoja: "BG-02 Evaluacion Auditores Exp.", codigo: "BG-02", enFlujo: true, ayuda: "Evalúe a los auditores expertos externos a través de este documento" },
        ],
      },
      {
        tipo: "menu", id: "planif-ti", etiqueta: "Evaluación de T.I.",
        hijos: [
          { tipo: "boton", id: "BS-01", etiqueta: "BS-01 Evaluación de T.I.", accion: "flujo", hoja: "BS-01 Evaluación T.I.", codigo: "BS-01", enFlujo: true, ayuda: "Evaluación del entorno de Tecnologías de Información en la empresa" },
          { tipo: "boton", id: "BS-02", etiqueta: "BS-02 Comprensión general del ambiente informático", accion: "flujo", hoja: "BS-02 Comprension Ambiente Inf", codigo: "BS-02", enFlujo: true, ayuda: "Evaluación del entorno de Tecnologías de Información en la empresa" },
        ],
      },
      {
        tipo: "menu", id: "planif-enfoque", etiqueta: "Enfoque de Auditoría Planeado",
        hijos: [
          { tipo: "boton", id: "B-FRI", etiqueta: "B-FRI Checklist factores de riesgos inherentes", accion: "flujo", hoja: "B-FRI Checklist Riesgos Inheren", codigo: "B-FRI", enFlujo: true, grupo: "Matrices de planificación", ayuda: "Determine los factores de riesgos inherentes para determinar las incorrecciones materiales en los estados financiero" },
          { tipo: "boton", id: "MR-RN", etiqueta: "MR-RN Matriz de riesgos de negocio", accion: "flujo", hoja: "MR-RN Matriz Riesgo de Negocio", codigo: "MR-RN", enFlujo: true, ayuda: "Encuentre la matriz de riesgos de negocio y/o de fraude. Recuerde que este PT se completa a través del botón 'Agregar Riesgo' ubicado en 'Accesos'" },
          { tipo: "boton", id: "MR-TS", etiqueta: "MR-TS M. de Transacciones significativas", accion: "flujo", hoja: "MR-TS M.Transac. Significativas", codigo: "MR-TS", enFlujo: true, ayuda: "Encuentre la matriz de transacciones significativas. Recuerde que este PT se completa a través del botón 'Agregar Riesgo' ubicado en 'Accesos'" },
          { tipo: "boton", id: "MC-TS", etiqueta: "MC-TS Mapa de calor - Transacciones significativas", accion: "flujo", hoja: "MC-TS Mapa Transac. Signific", codigo: "MC-TS", enFlujo: true, ayuda: "Visualice el mapa de calor de las transacciones significativas según lo ingresado en la matriz de transacciones significativas" },
          { tipo: "boton", id: "MC-RN", etiqueta: "MC-RN Mapa de calor - Riesgos de negocio", accion: "flujo", hoja: "MC-RN Mapa Riesgos Negocio", codigo: "MC-RN", enFlujo: true, ayuda: "Visualice el mapa de calor de los riesgos de negocio y/o fraude según lo ingresado en la matriz de transacciones significativas" },
          { tipo: "boton", id: "B-EP", etiqueta: "B-EP Otros asuntos del enfoque de auditoría planeado", accion: "pendiente", grupo: "Otros Asuntos", ayuda: "En este papel de trabajo podrá documentar otros aspectos sobre el enfoque de auditoría planeado" },
          { tipo: "boton", id: "BA-14", etiqueta: "BA-14 Asuntos y decisiones críticas", accion: "pendiente", ayuda: "Documente el resumen de los asuntos, las decisiones estratégicas, las circunstancias consideradas y la decisión para dar respuesta a los asuntos" },
          { tipo: "boton", id: "presentacion-gerencia", etiqueta: "Presentación a la gerencia", accion: "pendiente", ayuda: "Documente el resumen de los asuntos, las decisiones estratégicas, las circunstancias consideradas y la decisión para dar respuesta a los asuntos" },
        ],
      },
      {
        tipo: "menu", id: "planif-herramientas", etiqueta: "Herramientas Opcionales",
        hijos: [
          { tipo: "boton", id: "HO-1", etiqueta: "HO-1 PESTEL", accion: "pendiente" },
          { tipo: "boton", id: "HO-2", etiqueta: "HO-2 FODA", accion: "pendiente" },
          { tipo: "boton", id: "HO-3", etiqueta: "HO-3 Balanced Scorecard", accion: "pendiente" },
          { tipo: "boton", id: "HO-4", etiqueta: "HO-4 5 Fuerzas de Porter", accion: "pendiente" },
          { tipo: "boton", id: "HO-5", etiqueta: "HO-5 Cadena de Valor", accion: "pendiente" },
          { tipo: "boton", id: "HO-6", etiqueta: "HO-6 BCG", accion: "pendiente" },
          {
            tipo: "menu", id: "planif-coso", etiqueta: "HO-7 Checklist COSO",
            hijos: [
              { tipo: "boton", id: "HO-7-1", etiqueta: "HO-7-1 Principios del entorno de control", accion: "pendiente" },
              { tipo: "boton", id: "HO-7-2", etiqueta: "HO-7-2 Principios de Evaluación de riesgo", accion: "pendiente" },
              { tipo: "boton", id: "HO-7-3", etiqueta: "HO-7-3 Principios de Actividades de control", accion: "pendiente" },
              { tipo: "boton", id: "HO-7-4", etiqueta: "HO-7-4 Principios de Información y comunicación", accion: "pendiente" },
              { tipo: "boton", id: "HO-7-5", etiqueta: "HO-7-5 Principios de Seguimiento", accion: "pendiente" },
            ],
          },
        ],
      },
      { tipo: "boton", id: "BF", etiqueta: "BF Lista de chequeo de la planificación de la auditoría", accion: "pendiente", ayuda: "Encuentre un checklist sobre la planificación de acuerdo a lo ingresado en los demás documentos que componen la fase de planificación de AuditX" },
      { tipo: "boton", id: "conclusion-planificacion", etiqueta: "Conclusión de la Planificación", accion: "pendiente", ayuda: "Haga clic sobre este botón para determinar si confía en los controles de la entidad, al confiar se habilitará la sección de controles, de lo contraría esta se bloqueará y podrá continuar con la fase de sustantivas" },
    ],
  },
];

/*
 * Elementos del Ribbon actual que NO se dibujan en el panel (se eliminan).
 * Se dejan aquí para que quede constancia de qué los reemplaza.
 */
export const RETIRADOS = [
  { paquete: "planificacion", id: "adjuntos-planificacion", etiqueta: "Ver Documentos Adjuntos - Planificación", reemplazo: "Biblioteca de SharePoint del encargo (M2-11, propuesto)" },
  { paquete: "preplanificacion", id: "adjuntos", etiqueta: "Ver Doc Adjuntos — Preplanificación", reemplazo: "Biblioteca de SharePoint del encargo (M2-11, propuesto)" },
  { paquete: "preplanificacion", id: "modelo-carta", etiqueta: "Modelo Carta de Encargo de Auditoría (ya comentado en el Ribbon)", reemplazo: "La carta de encargo de AA-04 (M3-03)" },
];
