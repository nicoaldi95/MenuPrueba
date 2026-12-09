/*
 * AuditX — Definiciones de los papeles tipo «lista de verificación» (textos tomados de las hojas originales)
 * AA-04, AA-05-1 y AA-09. Los demás (AA-05-2, AA-06, AA-07) se agregan aquí con el mismo formato.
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
 },
 "AA-05-1": {
  "id": "AA-05-1",
  "hoja": "AA-05 NIA 510 Saldos Apertura",
  "codigo": "M3-04",
  "observaciones": true,
  "tituloHoja": "NIA 510: ENCARGOS INICIALES DE AUDITORÍA - SALDOS DE APERTURA",
  "titulo": "AA-05-1 Encargos iniciales de auditoría - Saldos de apertura (NIA 510)",
  "descripcion": "Este documento actúa como un instrumento de trabajo diseñado para registrar de manera estructurada los procedimientos aplicados por el auditor en relación con los saldos de apertura durante un encargo inicial de auditoría. \n\nSu contenido está organizado para permitir la trazabilidad del juicio profesional ejercido, la evidencia obtenida y las conclusiones alcanzadas conforme a lo exigido por la NIA 510.",
  "objetivo": "Obtener evidencia de auditoría suficiente y adecuada sobre si:\n\na) Los saldos de apertura contienen incorrecciones que puedan afectar materialmente los estados financieros del período actual, y\nb) Las políticas contables reflejadas en los saldos de apertura se han aplicado de manera uniforme en el período actual, o los cambios en dichas políticas han sido registrados, presentados y revelados adecuadamente conforme al marco de información financiera aplicable.",
  "alcance": "Este documento aplica a auditorías financieras en las que el auditor, al asumir un encargo por primera vez o tras un cambio de auditor, deba evaluar los saldos de apertura del período actual, conforme a los requerimientos establecidos en la NIA 510.",
  "instrucciones": [
   "1. Leer y analizar detenidamente cada uno de los requerimientos incluidos en el Checklist, considerando su aplicabilidad al encargo de auditoría.",
   "2.  Para cada requerimiento, el auditor debe indicar el nivel de cumplimiento observado conforme a la evidencia disponible:\n\nTotal: se cumple completamente.\n\nParcial: se cumple parcialmente o con limitaciones.\n\nNulo: no se ha cumplido.\n\nNo aplica: el requerimiento no es aplicable a la entidad auditada (se debe justificar).",
   "3. Nivel de riesgo: Seleccione el nivel del riesgo según el estado del requerimiento. Si desea personalizar la escala, ingrese al botón de \"Información del proyecto\" ubicado en \"Monitoreo y control\"\n\n4. REF. de P/T (papeles de trabajo): Relacione los documentos o archivos donde se respalda la evaluación (por ejemplo: entrevistas, bases de datos, informes públicos).\n\n5. Hecho por y fecha: El equipo responsable debe registrar su nombre y la fecha de diligenciamiento de cada sección.",
   "6. Comentarios adicionales: Utilice esta columna para explicar situaciones particulares, observaciones relevantes o justificaciones de respuestas “NO” o “N/A”."
  ],
  "preguntas": [
   {
    "q": "¿Por qué es importante auditar los saldos de apertura en un encargo inicial de auditoría financiera?",
    "a": "Porque los saldos de apertura pueden contener errores o ajustes no detectados que afecten de manera material los estados financieros del período actual. La auditoría de estos saldos proporciona una base fiable para emitir una opinión adecuada sobre los estados financieros auditados."
   },
   {
    "q": "¿Qué riesgos pueden surgir si los saldos de apertura no se verifican adecuadamente?",
    "a": "Pueden generarse riesgos de incorrección material no detectada en el período actual, comprometiendo la opinión del auditor y afectando la credibilidad de los estados financieros ante los usuarios."
   },
   {
    "q": "¿Qué debe hacer el auditor si detecta errores materiales en los saldos de apertura del ejercicio anterior?",
    "a": "Debe evaluar su impacto en los estados financieros actuales, aplicar procedimientos adicionales, comunicar los hallazgos a la dirección y a los encargados del gobierno, y considerar los efectos sobre la opinión del auditor, de acuerdo con la NIA 450 y la NIA 705."
   },
   {
    "q": "¿Qué evidencia se considera suficiente y adecuada respecto a los saldos de apertura?",
    "a": "Aquella que permita confirmar que los saldos han sido correctamente trasladados, que reflejan políticas contables consistentes y que cualquier cambio está debidamente revelado. Esto puede incluir revisión de documentación contable, entrevistas, y análisis comparativos."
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
  "respuestas": [
   "Cumplimiento Total",
   "Cumplimiento Parcial",
   "Cumplimiento Nulo",
   "N/A"
  ],
  "etiquetaRespuesta": "CUMPLIMIENTO",
  "justificar": [
   "Cumplimiento Nulo",
   "N/A"
  ],
  "negativas": [
   "Cumplimiento Nulo"
  ],
  "avisoNegativas": "el auditor debe evaluar el efecto sobre los saldos de apertura y su opinión (NIA 510, NIA 450 y NIA 705).",
  "notaFinal": "*Exponer la razón por la cual el auditor considera que no aplica (N/A)",
  "bandaFinal": "COMENTARIOS Y OBSERVACIONES FINALES:",
  "filasHoja": [
   {
    "fila": 14,
    "tipo": "seccion",
    "a": "1",
    "texto": "PROCEDIMIENTOS DE AUDITORÍA"
   },
   {
    "fila": 15,
    "tipo": "req",
    "n": 1
   },
   {
    "fila": 16,
    "tipo": "req",
    "n": 2
   },
   {
    "fila": 17,
    "tipo": "req",
    "n": 3
   },
   {
    "fila": 18,
    "tipo": "texto",
    "texto": "Si se identifica un error material en los estados financieros del período anterior que fue auditado sin salvedades por un auditor predecesor, el auditor actual deberá:"
   },
   {
    "fila": 19,
    "tipo": "req",
    "n": 4
   },
   {
    "fila": 20,
    "tipo": "texto",
    "texto": "a) Obtener evidencia de auditoría suficiente y adecuada sobre los saldos de apertura, con el fin de determinar si:"
   },
   {
    "fila": 21,
    "tipo": "req",
    "n": 5
   },
   {
    "fila": 22,
    "tipo": "req",
    "n": 6
   },
   {
    "fila": 23,
    "tipo": "req",
    "n": 7
   },
   {
    "fila": 24,
    "tipo": "texto",
    "texto": "b) Realizar uno o más de los siguientes procedimientos: "
   },
   {
    "fila": 25,
    "tipo": "req",
    "n": 8
   },
   {
    "fila": 26,
    "tipo": "req",
    "n": 9
   },
   {
    "fila": 27,
    "tipo": "req",
    "n": 10
   },
   {
    "fila": 28,
    "tipo": "texto",
    "texto": "Si el auditor concluye que los saldos de apertura contienen incorrecciones materiales no corregidas, deberá aplicar procedimientos adicionales, determinar el posible impacto sobre los estados financieros del período actual y comunicarlo conforme a lo establecido en la NIA 450."
   },
   {
    "fila": 29,
    "tipo": "seccion",
    "a": "2",
    "texto": "CONGRUENCIA DE POLÍTICAS CONTABLES"
   },
   {
    "fila": 30,
    "tipo": "req",
    "n": 11
   },
   {
    "fila": 31,
    "tipo": "seccion",
    "a": "3",
    "texto": "EVALUACIÓN DE LIMITACIONES"
   },
   {
    "fila": 32,
    "tipo": "req",
    "n": 12
   }
  ],
  "requerimientos": [
   {
    "n": 1,
    "fila": 15,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "Solicitar y realizar una entrevista con el auditor predecesor, con el fin de abordar los aspectos relevantes sobre los saldos de apertura, conforme a lo establecido en la NIA 510."
   },
   {
    "n": 2,
    "fila": 16,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "Revisar los estados financieros más recientes y, en su caso, el informe del auditor predecesor, a fin de identificar información relevante sobre los saldos de apertura, incluida su presentación y revelación conforme al marco contable aplicable."
   },
   {
    "n": 3,
    "fila": 17,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "Si los estados financieros del período anterior fueron auditados por un auditor predecesor, se debe verificar el tipo de opinión emitida y, en caso de que haya sido modificada, documentar las razones de dicha modificación."
   },
   {
    "n": 4,
    "fila": 19,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Comunicar la presentación errónea con el nivel apropiado de la administración y los encargos del gobierno.",
    "contexto": "Si se identifica un error material en los estados financieros del período anterior que fue auditado sin salvedades por un auditor predecesor, el auditor actual deberá:"
   },
   {
    "n": 5,
    "fila": 21,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Contienen incorrecciones que puedan afectar materialmente los estados financieros del período actual;",
    "contexto": "a) Obtener evidencia de auditoría suficiente y adecuada sobre los saldos de apertura, con el fin de determinar si:"
   },
   {
    "n": 6,
    "fila": 22,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Los saldos finales del período anterior han sido correctamente trasladados al período actual o, en su caso, han sido debidamente reexpresados;"
   },
   {
    "n": 7,
    "fila": 23,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Se han aplicado de manera uniforme las políticas contables pertinentes, y cualquier cambio ha sido adecuadamente registrado, presentado y revelado conforme al marco de información financiera aplicable."
   },
   {
    "n": 8,
    "fila": 25,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Revisar papeles de trabajo del auditor predecesor (si fueron auditados).",
    "contexto": "b) Realizar uno o más de los siguientes procedimientos: "
   },
   {
    "n": 9,
    "fila": 26,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Evaluar si los procedimientos de auditoría aplicados en el período actual proporcionan evidencia relevante respecto de los saldos de apertura."
   },
   {
    "n": 10,
    "fila": 27,
    "seccion": "1. PROCEDIMIENTOS DE AUDITORÍA",
    "texto": "• Aplicar procedimientos de auditoría específicos para obtener evidencia respecto de los saldos de apertura.",
    "nota": "Si el auditor concluye que los saldos de apertura contienen incorrecciones materiales no corregidas, deberá aplicar procedimientos adicionales, determinar el posible impacto sobre los estados financieros del período actual y comunicarlo conforme a lo establecido en la NIA 450."
   },
   {
    "n": 11,
    "fila": 30,
    "seccion": "2. CONGRUENCIA DE POLÍTICAS CONTABLES",
    "texto": "a) Obtener evidencia de auditoría suficiente y adecuada de que las políticas contables apropiadas han sido aplicadas de manera uniforme en los estados financieros del período actual, en coherencia con los saldos de apertura. Asimismo, en caso de cambios en dichas políticas, verificar que estos hayan sido debidamente registrados, presentados y revelados conforme al marco de información financiera aplicable."
   },
   {
    "n": 12,
    "fila": 32,
    "seccion": "3. EVALUACIÓN DE LIMITACIONES",
    "texto": "a) Evaluar si fue posible obtener evidencia suficiente y adecuada sobre los saldos de apertura. En caso contrario, el auditor debe considerar el impacto sobre su opinión, conforme a la NIA 705."
   }
  ],
  "riesgoPorDefecto": "MEDIO"
 }
};
