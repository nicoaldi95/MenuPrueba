/*
 * AuditX — Definiciones de los papeles tipo «lista de verificación» (textos tomados de las hojas originales)
 * AA-04 y AA-09. Los demás (AA-05-1, AA-05-2, AA-06, AA-07) se agregan aquí con el mismo formato.
 */

export const DEFS = {
 "AA-04": {
  "id": "AA-04",
  "hoja": "AA-04 Acuerdos de Encargo",
  "codigo": "M3-03",
  "observaciones": true,
  "tituloHoja": "ACUERDOS DE LOS TÉRMINOS DEL ENCARGO DE AUDITORÍA",
  "titulo": "AA-04 Acuerdo de los términos del encargo de auditoría",
  "descripcion": "El documento AA-04 Acuerdos de Encargo contiene una lista de verificación estructurada para registrar y evaluar los aspectos clave relacionados con la aceptación o continuación de un encargo de auditoría. Está compuesto por una serie de requerimientos alineados con los principios de la NIA 210, que incluyen la evaluación del marco de información financiera, el acceso a la información y el reconocimiento formal de responsabilidades por parte de la dirección.\n\nAdemás, permite evidenciar el cumplimiento o incumplimiento de requisitos mediante comentarios escritos, promoviendo la trazabilidad de decisiones tomadas antes del inicio formal de la auditoría.",
  "objetivo": "El auditor acepta o continúa un encargo de auditoría únicamente cuando se ha establecido, de forma documentada, que:\n\na) Se han verificado las condiciones previas necesarias para el desarrollo del encargo;\nb) Existe una comprensión mutua entre el auditor, la dirección y, cuando corresponda, los responsables del gobierno de la entidad, respecto a los términos del encargo, de conformidad con los requerimientos de la NIA 210.",
  "alcance": "Este documento es aplicable a todos los encargos de auditoría de estados financieros, sin distinción del tipo o tamaño de la entidad auditada. El auditor deberá evaluar cada uno de los requerimientos establecidos en él, asegurando su cumplimiento previo al inicio de los procedimientos de auditoría, conforme a lo dispuesto en la NIA 210.",
  "notaFinal": "Si el auditor no puede aceptar un cambio y la dirección no le permite continuar con el encargo original: renunciará, si lo permiten las disposiciones legales o reglamentarias; y determinará si existe alguna obligación de informar de ello a otras partes (gobierno, propietarios o reguladoras).",
  "instrucciones": [
   "1. Leer y analizar detenidamente cada uno de los requerimientos incluidos en el Checklist, considerando su aplicabilidad al encargo de auditoría.",
   "2. Para cada requerimiento, el auditor en la columna “RESPUESTA”, por medio de las listas desplegables podrá seleccionar una de las siguientes opciones:\n\n• SÍ: Si se ha verificado el cumplimiento del requerimiento.\n\n• NO: Si no se ha cumplido o existe un hallazgo que requiere acción.\n\n• N/A (No aplica): Cuando el requerimiento no sea relevante para el cliente o encargo específico.",
   "3. Nivel de riesgo: Seleccione el nivel del riesgo según el estado del requerimiento. Si desea personalizar la escala, ingrese al botón de \"Información del proyecto\" ubicado en \"Monitoreo y control\"\n\n4. REF. de P/T (papeles de trabajo): Relacione los documentos o archivos donde se respalda la evaluación (por ejemplo: entrevistas, bases de datos, informes públicos).\n\n5. Hecho por y fecha: El equipo responsable debe registrar su nombre y la fecha de diligenciamiento de cada sección.",
   "6. Comentarios adicionales: Utilice esta columna para explicar situaciones particulares, observaciones relevantes o justificaciones de respuestas “NO” o “N/A”."
  ],
  "enlaces": [
   {
    "texto": "Modelo Carta de Encargo de Auditoría",
    "url": "https://www.auditool.org/documentos/auditoria-externa/administracion/135-ad-20-modelo-carta-de-encargo-de-auditoria"
   },
   {
    "texto": "Modelo de Código de Ética para firmas de Auditoría",
    "url": "https://www.auditool.org/documentos/auditoria-externa/administracion/121-ac-12-modelo-de-codigo-de-etica-para-firmas-de-auditoria"
   },
   {
    "texto": "Modelo Evaluación de Desempeño del Equipo de Auditoría Externa",
    "url": "https://www.auditool.org/documentos/auditoria-externa/administracion/1745-ab-14-evaluaciones-periodicas-de-desempeno"
   }
  ],
  "preguntas": [
   {
    "q": "¿Qué se entiende por condiciones previas para un encargo de auditoría y por qué son esenciales para su aceptación?",
    "a": "Las condiciones previas incluyen el uso de un marco de información financiera aceptable y la aceptación por parte de la dirección de sus responsabilidades. Estas son fundamentales para que el auditor tenga la base adecuada para desarrollar su trabajo con independencia y alcance suficiente."
   },
   {
    "q": "¿Qué debe contener una carta de encargo de auditoría?",
    "a": "La carta debe especificar: objetivos del encargo, alcance de la auditoría, responsabilidades de la dirección y del auditor, identificación del marco de información financiera aplicable, y referencia a las NIA que guiarán el trabajo."
   },
   {
    "q": "¿Por qué es importante documentar los términos del encargo incluso en auditorías recurrentes?",
    "a": "Porque las circunstancias pueden cambiar entre Períodos, y es responsabilidad del auditor evaluar si es necesario reiterar o modificar los acuerdos para evitar malentendidos con la entidad auditada."
   },
   {
    "q": "¿Qué consecuencias podría tener la ausencia de un acuerdo formalizado en un encargo de auditoría?",
    "a": "La ausencia de un acuerdo formal puede generar ambigüedades respecto a las responsabilidades del auditor y de la dirección, lo que puede derivar en malentendidos, limitaciones al alcance del trabajo, o incluso disputas legales."
   },
   {
    "q": "¿Cuándo se considera necesario emitir una nueva carta de encargo en auditorías recurrentes?",
    "a": "Una nueva carta puede ser necesaria cuando hay cambios en la dirección, en el marco normativo, en el alcance del encargo, en la estructura del grupo empresarial, o cuando se ha producido un evento significativo que afecte la naturaleza de la auditoría."
   },
   {
    "q": "¿Qué sucede si, en medio del encargo, la dirección pretende modificar unilateralmente los términos previamente acordados?",
    "a": "El auditor debe evaluar si existe una justificación razonable y si puede aceptar los nuevos términos sin comprometer su independencia ni los objetivos de la auditoría. Si no es así, y no se alcanza un nuevo acuerdo mutuo por escrito, el auditor puede considerar la terminación anticipada del encargo"
   },
   {
    "q": "¿Se puede adaptar este documento a clientes de distintos sectores o tamaños?",
    "a": "Sí. El documento está diseñado con flexibilidad para ser adaptado por materialidad, complejidad o riesgos específicos del cliente. Si bien debe completarse en todas las auditorías, algunos requerimientos pueden marcarse como “No aplica” siempre que exista una justificación técnica clara."
   },
   {
    "q": "¿Puedo modificar el contenido del documento?",
    "a": "Si, puede realizar cualquier tipo de modificación en el documento según usted lo desee teniendo en cuenta NO modificar el encabezado"
   }
  ],
  "requerimientos": [
   {
    "n": 1,
    "texto": "¿En el caso de auditorías recurrentes, el auditor evalúa si existen cambios que justifiquen la revisión de los términos del encargo, y si es necesario, recuerda a la entidad los términos previamente acordados?"
   },
   {
    "n": 2,
    "texto": "¿El marco de información financiera aplicable es considerado aceptable para efectos del encargo?"
   },
   {
    "n": 3,
    "texto": "¿El auditor obtiene confirmación, de que la dirección reconoce y comprende su responsabilidad de preparar los EEFF conforme al marco de información financiera aplicable?"
   },
   {
    "n": 4,
    "texto": "¿Se tiene acceso ilimitado y autorizado por parte de la dirección para la realización de entrevistas y consultas a las personas de la entidad para obtener la suficiente evidencia de auditoría según especificaciones del auditor?"
   },
   {
    "n": 5,
    "texto": "¿La dirección se rehúsa a reconocer su responsabilidad de proporcionar las manifestaciones escritas necesarias?\n\nDe ser así, el auditor deberá en formato escrito evidenciar la decisión de no aceptar continuar con el encargo de auditoría"
   },
   {
    "n": 6,
    "texto": "Si las condiciones previas no se cumplen, el auditor discute los aspectos necesarios con la dirección antes de aceptar el encargo."
   },
   {
    "n": 7,
    "texto": "¿Se determina que no es aceptable el marco de referencia, o no se alcanzó el acuerdo de confirmación de responsabilidad de la dirección?\n\nDe ser así, salvo a disposición legal o reglamentaria, el auditor no debe continuar con el encargo"
   },
   {
    "n": 8,
    "texto": "¿El auditor hacer constar en una carta de encargo u otra forma adecuada por escrito: objetivos, alcance, responsabilidad del auditor y de la dirección?"
   },
   {
    "n": 9,
    "texto": "¿Se ha confirmado que la dirección no impondrá restricciones que puedan limitar el alcance de la auditoría?"
   },
   {
    "n": 10,
    "texto": "¿El auditor ha considerado si existen disposiciones legales o reglamentarias específicas que rigen el encargo de auditoría y afectan los términos?"
   },
   {
    "n": 11,
    "texto": "El auditor no acepta modificaciones a los términos del encargo de auditoría sin existencia de una justificación razonable y previamente acordada con la dirección"
   },
   {
    "n": 12,
    "texto": "¿Se solicitaron cambios de términos?\n\nDe ser así, el auditor y la dirección harán constar los nuevos términos en una carta de encargo u otra forma adecuada escrito."
   },
   {
    "n": 13,
    "texto": "¿El auditor ha determinado si debe comunicar los términos del encargo a los responsables del gobierno de la entidad, además de la dirección?"
   },
   {
    "n": 14,
    "texto": "¿El auditor ha documentado adecuadamente los términos acordados del encargo en la carta u otro medio formal?"
   }
  ],
  "riesgoPorDefecto": "MEDIO"
 },
 "AA-09": {
  "id": "AA-09",
  "hoja": "AA-09 Otros Requerimientos",
  "codigo": "M3-06 (propuesto)",
  "maxDocs": 5,
  "tituloHoja": "OTROS REQUERIMIENTOS",
  "titulo": "AA-09 Otros Requerimientos",
  "descripcion": "En este papel de trabajo, se podrá documentar otros asuntos relacionados con Programas de pre-planificación, no relacionados en este botón."
 }
};
