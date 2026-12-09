/*
 * AuditX — Definiciones de los papeles tipo «lista de verificación» (textos tomados de las hojas originales)
 * AA-04, AA-05-1, AA-05-2, AA-06 y AA-09. El otro (AA-07) se agregan aquí con el mismo formato.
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
    "texto": "Si se identifica un error material en los estados financieros del período anterior que fue auditado sin salvedades por un auditor predecesor, el auditor actual deberá:",
    "fusion": "B"
   },
   {
    "fila": 19,
    "tipo": "req",
    "n": 4
   },
   {
    "fila": 20,
    "tipo": "texto",
    "texto": "a) Obtener evidencia de auditoría suficiente y adecuada sobre los saldos de apertura, con el fin de determinar si:",
    "fusion": "C"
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
    "texto": "b) Realizar uno o más de los siguientes procedimientos: ",
    "fusion": "C"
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
    "texto": "Si el auditor concluye que los saldos de apertura contienen incorrecciones materiales no corregidas, deberá aplicar procedimientos adicionales, determinar el posible impacto sobre los estados financieros del período actual y comunicarlo conforme a lo establecido en la NIA 450.",
    "fusion": "B",
    "suelto": true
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
  "riesgoPorDefecto": "MEDIO",
  "diseno": {
   "desc": "I3:I10",
   "instr": [
    "I12:I13",
    "I14:I16",
    "I17:I20",
    "I21"
   ],
   "preg": "I22",
   "resp": "I23:I25",
   "nota": 34,
   "band": 36,
   "riesgos": {
    "cab": 38,
    "ini": 39,
    "n": 12
   },
   "bandFinal": 52,
   "final": "A53:G58"
  }
 },
 "AA-05-2": {
  "id": "AA-05-2",
  "hoja": "AA-05-2 Programa Saldos Inicial",
  "codigo": "M3-04",
  "observaciones": true,
  "tituloHoja": "PROGRAMA DE AUDITORÍA PARA SALDOS INICIALES",
  "titulo": "AA-05-2 Programa de auditoría para saldos iniciales",
  "descripcion": "Este programa de auditoría constituye una guía estructurada de procedimientos diseñados para obtener evidencia suficiente y adecuada sobre los saldos iniciales de los estados financieros. Incluye acciones específicas para evaluar la razonabilidad, existencia, valuación, presentación y revelación de activos, pasivos y patrimonio al inicio del período auditado. \n\nEl documento permite al auditor identificar diferencias materiales entre registros contables y documentos fuente, verificar la consistencia de políticas contables aplicadas, y determinar si los saldos de apertura se han traspasado correctamente del período anterior.",
  "objetivo": "Obtener evidencia de auditoría suficiente y adecuada sobre los saldos iniciales de las cuentas del balance general y las transacciones del período anterior. El objetivo es verificar que los saldos de apertura no contienen incorrecciones materiales que afecten los estados financieros del período actual, y que las políticas contables han sido aplicadas de forma uniforme con respecto a los períodos anteriores.\n\nAsimismo, se busca obtener seguridad de que los activos, pasivos y cuentas de capital han sido presentados razonablemente al cierre del ejercicio, conforme a los principios contables aplicables, y que dichos principios han sido aplicados de forma consistente con el período anterior.",
  "alcance": "Este documento se aplica a auditorías financieras correspondientes a encargos iniciales, ya sea que la entidad no haya sido auditada previamente o haya cambiado de auditor. Proporciona una guía de procedimientos recomendados para obtener evidencia suficiente sobre la existencia, integridad y correcta valuación de activos y pasivos significativos, así como su presentación conforme a los principios contables aplicables.",
  "instrucciones": [
   "1. Leer y analizar detenidamente cada uno de los requerimientos incluidos en el Checklist, considerando su aplicabilidad al encargo de auditoría.",
   "2. Para cada requerimiento, el auditor debe indicar el nivel de cumplimiento observado conforme a la evidencia disponible:\n\nTotal: se cumple completamente.\n\nParcial: se cumple parcialmente o con limitaciones.\n\nNulo: no se ha cumplido.\n\nNo aplica: el requerimiento no es aplicable a la entidad auditada (se debe justificar).",
   "3. Nivel de riesgo: Seleccione el nivel del riesgo según el estado del requerimiento. Si desea personalizar la escala, ingrese al botón de \"Información del proyecto\" ubicado en \"Monitoreo y control\"\n\n4. REF. de P/T (papeles de trabajo): Relacione los documentos o archivos donde se respalda la evaluación (por ejemplo: entrevistas, bases de datos, informes públicos).\n\n5. Hecho por y fecha: El equipo responsable debe registrar su nombre y la fecha de diligenciamiento de cada sección.",
   "6. Comentarios adicionales: Utilice esta columna para explicar situaciones particulares, observaciones relevantes o justificaciones de respuestas “NO” o “N/A”."
  ],
  "preguntas": [
   {
    "q": "¿Por qué es relevante auditar los saldos iniciales en un encargo inicial de auditoría?",
    "a": "Los saldos iniciales pueden contener errores o desviaciones no corregidas que afecten materialmente los estados financieros del período actual. Además, su correcta transferencia y presentación es esencial para garantizar la comparabilidad y la integridad de los informes financieros. Su revisión permite al auditor formarse una base para emitir una opinión confiable."
   },
   {
    "q": "¿Qué fuentes de evidencia puede considerar el auditor para verificar los saldos de apertura?",
    "a": "Entre las fuentes se incluyen: papeles de trabajo del auditor predecesor, entrevistas con el auditor anterior, estados financieros del año anterior, registros contables, conciliaciones bancarias, inventarios físicos y otras pruebas sustantivas aplicadas al período actual que brinden evidencia sobre los saldos iniciales."
   },
   {
    "q": "¿Qué debe hacer el auditor si no puede obtener evidencia suficiente sobre los saldos iniciales?",
    "a": "En caso de no poder obtener evidencia suficiente y adecuada, el auditor debe considerar emitir una opinión con salvedades o una denegación de opinión, de acuerdo con la NIA 705. Además, debe evaluar el impacto de esta limitación en la posibilidad de emitir una opinión sin reservas."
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
  "avisoNegativas": "el auditor debe aplicar procedimientos adicionales y evaluar el efecto sobre los saldos de apertura y su opinión.",
  "notaFinal": "*Exponer la razón por la cual el auditor considera que no aplica (N/A)",
  "bandaFinal": "COMENTARIOS Y OBSERVACIONES FINALES:",
  "diseno": {
   "desc": "I3:I10",
   "instr": [
    "I12",
    "I13:I16",
    "I17:I20",
    "I21"
   ],
   "preg": "I22",
   "resp": "I23:I24",
   "nota": 69,
   "band": 71,
   "riesgos": {
    "cab": 73,
    "ini": 74,
    "n": 12
   },
   "bandFinal": 87,
   "final": "A88:G93",
   "descBanda": "I2"
  },
  "filasHoja": [
   {
    "fila": 14,
    "tipo": "seccion",
    "a": "1",
    "texto": "EFECTIVO Y EQUIVALENTE"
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
    "tipo": "req",
    "n": 4
   },
   {
    "fila": 19,
    "tipo": "seccion",
    "a": "2",
    "texto": "CUENTAS POR COBRAR"
   },
   {
    "fila": 20,
    "tipo": "req",
    "n": 5
   },
   {
    "fila": 21,
    "tipo": "req",
    "n": 6
   },
   {
    "fila": 22,
    "tipo": "req",
    "n": 7
   },
   {
    "fila": 23,
    "tipo": "req",
    "n": 8
   },
   {
    "fila": 24,
    "tipo": "req",
    "n": 9
   },
   {
    "fila": 25,
    "tipo": "req",
    "n": 10
   },
   {
    "fila": 26,
    "tipo": "seccion",
    "a": "3",
    "texto": "INVENTARIOS"
   },
   {
    "fila": 27,
    "tipo": "req",
    "n": 11
   },
   {
    "fila": 28,
    "tipo": "req",
    "n": 12
   },
   {
    "fila": 29,
    "tipo": "req",
    "n": 13
   },
   {
    "fila": 30,
    "tipo": "req",
    "n": 14
   },
   {
    "fila": 31,
    "tipo": "seccion",
    "a": "4",
    "texto": "PROPIEDAD, PLANTA Y EQUIPO"
   },
   {
    "fila": 32,
    "tipo": "req",
    "n": 15
   },
   {
    "fila": 33,
    "tipo": "req",
    "n": 16
   },
   {
    "fila": 34,
    "tipo": "req",
    "n": 17
   },
   {
    "fila": 35,
    "tipo": "req",
    "n": 18
   },
   {
    "fila": 36,
    "tipo": "req",
    "n": 19
   },
   {
    "fila": 37,
    "tipo": "req",
    "n": 20
   },
   {
    "fila": 38,
    "tipo": "req",
    "n": 21
   },
   {
    "fila": 39,
    "tipo": "req",
    "n": 22
   },
   {
    "fila": 40,
    "tipo": "req",
    "n": 23
   },
   {
    "fila": 41,
    "tipo": "seccion",
    "a": "5",
    "texto": "DEUDA"
   },
   {
    "fila": 42,
    "tipo": "req",
    "n": 24
   },
   {
    "fila": 43,
    "tipo": "req",
    "n": 25
   },
   {
    "fila": 44,
    "tipo": "req",
    "n": 26
   },
   {
    "fila": 45,
    "tipo": "req",
    "n": 27
   },
   {
    "fila": 46,
    "tipo": "req",
    "n": 28
   },
   {
    "fila": 47,
    "tipo": "req",
    "n": 29
   },
   {
    "fila": 48,
    "tipo": "req",
    "n": 30
   },
   {
    "fila": 49,
    "tipo": "req",
    "n": 31
   },
   {
    "fila": 50,
    "tipo": "seccion",
    "a": "6",
    "texto": "CUENTAS POR PAGAR"
   },
   {
    "fila": 51,
    "tipo": "req",
    "n": 32
   },
   {
    "fila": 52,
    "tipo": "req",
    "n": 33
   },
   {
    "fila": 53,
    "tipo": "req",
    "n": 34
   },
   {
    "fila": 54,
    "tipo": "req",
    "n": 35
   },
   {
    "fila": 55,
    "tipo": "req",
    "n": 36
   },
   {
    "fila": 56,
    "tipo": "seccion",
    "a": "7",
    "texto": "CAPITAL CONTABLE"
   },
   {
    "fila": 57,
    "tipo": "req",
    "n": 37
   },
   {
    "fila": 58,
    "tipo": "req",
    "n": 38
   },
   {
    "fila": 59,
    "tipo": "req",
    "n": 39
   },
   {
    "fila": 60,
    "tipo": "req",
    "n": 40
   },
   {
    "fila": 61,
    "tipo": "req",
    "n": 41
   },
   {
    "fila": 62,
    "tipo": "seccion",
    "a": "8",
    "texto": "OTROS PROCEDIMIENTOS TRANSVERSALES"
   },
   {
    "fila": 63,
    "tipo": "req",
    "n": 42
   },
   {
    "fila": 64,
    "tipo": "req",
    "n": 43
   },
   {
    "fila": 65,
    "tipo": "req",
    "n": 44
   },
   {
    "fila": 66,
    "tipo": "req",
    "n": 45
   },
   {
    "fila": 67,
    "tipo": "req",
    "n": 46
   }
  ],
  "requerimientos": [
   {
    "n": 1,
    "fila": 15,
    "seccion": "1. EFECTIVO Y EQUIVALENTE",
    "texto": "Se obtiene un resumen detallado de los saldos de efectivo con base en los libros contables y conciliaciones bancarias al inicio del período."
   },
   {
    "n": 2,
    "fila": 16,
    "seccion": "1. EFECTIVO Y EQUIVALENTE",
    "texto": "Se examinan las conciliaciones bancarias iniciales, verificando que las partidas conciliatorias mayores coincidan con los saldos según los estados de cuenta bancarios y los registros contables."
   },
   {
    "n": 3,
    "fila": 17,
    "seccion": "1. EFECTIVO Y EQUIVALENTE",
    "texto": "Se solicitan confirmaciones externas de saldos bancarios iniciales cuando son significativos, de acuerdo con los procedimientos establecidos en la NIA 505."
   },
   {
    "n": 4,
    "fila": 18,
    "seccion": "1. EFECTIVO Y EQUIVALENTE",
    "texto": "Se realizan pruebas de corte sobre ingresos, desembolsos y transferencias de efectivo cercanas a la fecha de apertura, con el fin de verificar su correcta imputación contable."
   },
   {
    "n": 5,
    "fila": 20,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se examina el análisis de antigüedad de las cuentas por cobrar, cotejando los saldos listados (por total y antigüedad) con el saldo registrado en el mayor general, a fin de validar integridad y clasificación adecuada."
   },
   {
    "n": 6,
    "fila": 21,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se obtienen y revisan las listas de documentos por cobrar, investigando partidas inusuales o significativas, y comparándolas con los registros del libro mayor de cuentas por cobrar y el mayor general."
   },
   {
    "n": 7,
    "fila": 22,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se examinan los cobros posteriores al cierre del balance general para validar la existencia y recuperabilidad de las cuentas por cobrar significativas."
   },
   {
    "n": 8,
    "fila": 23,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se examinan transacciones inusuales o significativas con partes relacionadas, tales como ejecutivos, directores, accionistas y compañías vinculadas, evaluando su adecuada revelación y registro."
   },
   {
    "n": 9,
    "fila": 24,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se evalúa la suficiencia de la provisión para cuentas incobrables mediante el análisis de antigüedad de saldos, cobros posteriores, comportamiento histórico y ajustes relevantes realizados con posterioridad."
   },
   {
    "n": 10,
    "fila": 25,
    "seccion": "2. CUENTAS POR COBRAR",
    "texto": "Se revisan notas de crédito y ajustes aplicados en un período posterior razonable, con el propósito de evaluar la razonabilidad de las provisiones para descuentos, devoluciones, garantías u otros conceptos relacionados."
   },
   {
    "n": 11,
    "fila": 27,
    "seccion": "3. INVENTARIOS",
    "texto": "Se concilian las cantidades registradas en recepción, producción y embarque durante el período con los saldos iniciales y finales del inventario, para verificar su razonabilidad y consistencia."
   },
   {
    "n": 12,
    "fila": 28,
    "seccion": "3. INVENTARIOS",
    "texto": "Se concilian los registros de inventario correspondientes a un período inmediatamente anterior y posterior al inicio del ejercicio, con los registros de movimientos de inventario (recepción, producción y embarque), para validar la integridad de los saldos iniciales."
   },
   {
    "n": 13,
    "fila": 29,
    "seccion": "3. INVENTARIOS",
    "texto": "Se revisan datos operativos y estadísticas disponibles sobre volumen, rotación y niveles promedio de existencias, y se relacionan con los saldos iniciales del inventario para evaluar su razonabilidad."
   },
   {
    "n": 14,
    "fila": 30,
    "seccion": "3. INVENTARIOS",
    "texto": "Se realizan entrevistas o discusiones con el personal responsable del conteo físico del inventario y los procedimientos de corte, para entender los controles implementados y evaluar la confiabilidad del recuento inicial."
   },
   {
    "n": 15,
    "fila": 32,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se obtiene y examina las cédulas por categorías principales que resuman, por un período razonable, las adiciones de cada año y otros cambios en las cuentas de activos y en las respectivas cuentas de depreciación y amortización"
   },
   {
    "n": 16,
    "fila": 33,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se Inspeccionan físicamente los activos significativos. \nEste procedimiento es importante, más aún si los registros y sus controles sobre esos activos y cuentas no son satisfactorios"
   },
   {
    "n": 17,
    "fila": 34,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se determinan las bases sobre las cuales han sido registradas las adiciones y retiros, comparándolos con los documentos soporte"
   },
   {
    "n": 18,
    "fila": 35,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se inspecciona la evidencia de propiedad, tal como escrituras, facturas de impuestos, facturas de compra, pólizas de títulos por propiedad real, y certificados de registro para vehículos"
   },
   {
    "n": 19,
    "fila": 36,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se evalúa el criterio contable utilizado para clasificar las adiciones entre activos capitalizables y gastos del período, verificando su adecuada aplicación."
   },
   {
    "n": 20,
    "fila": 37,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se obtiene y analiza un resumen de contratos de arrendamiento financiero significativos, verificando sus condiciones principales, y si fueron clasificados y registrados adecuadamente según la normativa contable aplicable."
   },
   {
    "n": 21,
    "fila": 38,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se revisa la razonabilidad de las políticas de depreciación y amortización utilizadas, evaluando la vida útil estimada, métodos aplicados y exactitud de los cálculos."
   },
   {
    "n": 22,
    "fila": 39,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se verifica si la gerencia ha evaluado las pérdidas por deterioro de valor de activos, y si los ajustes han sido registrados al valor razonable estimado."
   },
   {
    "n": 23,
    "fila": 40,
    "seccion": "4. PROPIEDAD, PLANTA Y EQUIPO",
    "texto": "Se verifica que los activos identificados para su venta o liquidación estén registrados al menor valor entre su valor en libros y su valor razonable menos costos de venta."
   },
   {
    "n": 24,
    "fila": 42,
    "seccion": "5. DEUDA",
    "texto": "Se obtiene un análisis de las cuentas de deuda desde su origen, incluyendo una cédula detallada de adiciones, retiros y saldos por período, con énfasis en los movimientos más significativos."
   },
   {
    "n": 25,
    "fila": 43,
    "seccion": "5. DEUDA",
    "texto": "Se obtienen copias de los acuerdos y contratos de préstamos para las deudas pendientes al comienzo del período; anotar los términos, condiciones y restricciones"
   },
   {
    "n": 26,
    "fila": 44,
    "seccion": "5. DEUDA",
    "texto": "Se verifica que las nuevas deudas a largo plazo se hayan registrado de acuerdo con los términos contractuales, soportadas en copias autorizadas y evidencia documental válida."
   },
   {
    "n": 27,
    "fila": 45,
    "seccion": "5. DEUDA",
    "texto": "Se revisan los documentos cancelados y los registros de pagos en efectivo que soportan los pagos de obligaciones durante el período bajo análisis"
   },
   {
    "n": 28,
    "fila": 46,
    "seccion": "5. DEUDA",
    "texto": "Se analiza el tratamiento contable aplicado en ejercicios anteriores respecto de garantías, opciones u otros elementos relacionados, evaluando su consistencia y revelación adecuada."
   },
   {
    "n": 29,
    "fila": 47,
    "seccion": "5. DEUDA",
    "texto": "Se establece que los intereses devengados al comienzo del período, habían sido registrados a esa fecha"
   },
   {
    "n": 30,
    "fila": 48,
    "seccion": "5. DEUDA",
    "texto": "Se determina si la deuda había sido clasificada apropiadamente entre obligaciones a largo y corto plazo"
   },
   {
    "n": 31,
    "fila": 49,
    "seccion": "5. DEUDA",
    "texto": "Se han evaluado cláusulas restrictivas (covenants) o condiciones que, si no se cumplen, pueden acelerar el pago de la deuda o reclasificarla como corriente"
   },
   {
    "n": 32,
    "fila": 51,
    "seccion": "6. CUENTAS POR PAGAR",
    "texto": "Se obtienen y examinan listados de cuentas por pagar y resúmenes de los pasivos acumulados. Se investigan los saldos deudores, saldos antiguos y partidas inusuales, comparando los listados con el mayor general y el libro auxiliar de proveedores."
   },
   {
    "n": 33,
    "fila": 52,
    "seccion": "6. CUENTAS POR PAGAR",
    "texto": "Se examina el soporte documental (facturas, notas de recepción, órdenes de compra) que respalda las cuentas por pagar registradas."
   },
   {
    "n": 34,
    "fila": 53,
    "seccion": "6. CUENTAS POR PAGAR",
    "texto": "Se buscan los pasivos no registrados remitiéndose a los desembolsos de caja, a las facturas de proveedores y a otra evidencia de pasivos registrados al principio del período corriente"
   },
   {
    "n": 35,
    "fila": 54,
    "seccion": "6. CUENTAS POR PAGAR",
    "texto": "Se examinan los cálculos de los pasivos acumulados, especialmente aquéllos por ausencias compensadas, pensiones, y aportes de la distribución de utilidades"
   },
   {
    "n": 36,
    "fila": 55,
    "seccion": "6. CUENTAS POR PAGAR",
    "texto": "Se comparan los pasivos acumulados entre el inicio y el cierre del período para evaluar la consistencia, y determinar si las provisiones reconocidas en el período anterior fueron revertidas, liquidadas o ajustadas adecuadamente."
   },
   {
    "n": 37,
    "fila": 57,
    "seccion": "7. CAPITAL CONTABLE",
    "texto": "Se analiza cada cuenta de patrimonio del período bajo auditoría, revisando documentación legal como actas corporativas, estatutos, escrituras, acuerdos de socios y otros documentos que respalden cambios en el capital."
   },
   {
    "n": 38,
    "fila": 58,
    "seccion": "7. CAPITAL CONTABLE",
    "texto": "Se confirman las acciones autorizadas y emitidas con el agente y registro de transferencia; y el número de acciones autorizadas con el secretario de consejo"
   },
   {
    "n": 39,
    "fila": 59,
    "seccion": "7. CAPITAL CONTABLE",
    "texto": "Se comparan los registros detallados en los libros de acciones con las cuentas del mayor con el fin de validar exactitud, integridad y ocurrencia de los movimientos registrados."
   },
   {
    "n": 40,
    "fila": 60,
    "seccion": "7. CAPITAL CONTABLE",
    "texto": "Se revisan reorganizaciones, fusiones y combinaciones reveladas en el capital contable, evaluando su adecuada contabilización conforme al marco normativo aplicable, incluyendo posibles efectos en el valor razonable de activos y pasivos adquiridos."
   },
   {
    "n": 41,
    "fila": 61,
    "seccion": "7. CAPITAL CONTABLE",
    "texto": "Se verifican restricciones legales, contractuales o estatutarias sobre la distribución de dividendos o utilidades."
   },
   {
    "n": 42,
    "fila": 63,
    "seccion": "8. OTROS PROCEDIMIENTOS TRANSVERSALES",
    "texto": "Se evalúa si existen indicios de fraude relacionados con los saldos de apertura, tales como ajustes manuales injustificados, registros duplicados, partidas compensatorias inusuales o conciliaciones sin soporte válido. Se consideran las evaluaciones del riesgo de fraude del período actual y su relación con saldos iniciales."
   },
   {
    "n": 43,
    "fila": 64,
    "seccion": "8. OTROS PROCEDIMIENTOS TRANSVERSALES",
    "texto": "Se obtiene una manifestación escrita de la gerencia que confirme que los saldos de apertura no contienen errores materiales, que reflejan adecuadamente las políticas contables aplicadas, y que toda la información relevante ha sido proporcionada al auditor."
   },
   {
    "n": 44,
    "fila": 65,
    "seccion": "8. OTROS PROCEDIMIENTOS TRANSVERSALES",
    "texto": "Se revisan las revelaciones incluidas en los estados financieros relacionadas con los saldos de apertura, cambios en políticas contables, correcciones de errores y otros aspectos relevantes que afectan la comparabilidad con el período anterior."
   },
   {
    "n": 45,
    "fila": 66,
    "seccion": "8. OTROS PROCEDIMIENTOS TRANSVERSALES",
    "texto": "Se verifica que las políticas contables aplicadas en los saldos de apertura sean consistentes con las utilizadas en el período actual. En caso de cambios, se revisa que los efectos hayan sido debidamente registrados, presentados y revelados."
   },
   {
    "n": 46,
    "fila": 67,
    "seccion": "8. OTROS PROCEDIMIENTOS TRANSVERSALES",
    "texto": "Se revisa si las contingencias y provisiones reconocidas en los estados financieros del período anterior han sido adecuadamente reversadas, mantenidas o ajustadas en los saldos de apertura, de conformidad con las evidencias disponibles al inicio del período."
   }
  ],
  "riesgoPorDefecto": "MEDIO"
 },
 "AA-06": {
  "id": "AA-06",
  "hoja": "AA-06 Consulta Bases de Datos",
  "codigo": "M3-06 (propuesto)",
  "observaciones": true,
  "tituloHoja": "CONSULTA BASE DE DATOS",
  "titulo": "AA-06 Consulta: Base de Datos",
  "descripcion": "Este documento proporciona una estructura que guía al auditor en la verificación de listas de control (como OFAC, Interpol y antecedentes judiciales), la revisión de motores de búsqueda abiertos, redes sociales, y la recopilación de percepciones de terceros calificados. Con base en esta revisión, se debe emitir una conclusión fundamentada sobre el nivel de riesgo del cliente, la cual respalda la decisión profesional de aceptar o continuar con un encargo de auditoría.",
  "objetivo": "Obtener información objetiva y verificable sobre el cliente, sus directivos y accionistas, mediante consultas a terceros, bases de datos públicas o especializadas, con el fin de sustentar adecuadamente la decisión de aceptación inicial o continuación del encargo de auditoría, en cumplimiento de las políticas de control de calidad establecidas por la firma.",
  "alcance": "Este procedimiento aplica a todos los clientes potenciales o recurrentes que contraten servicios de auditoría de estados financieros. Su aplicación es obligatoria como parte de los procesos de evaluación previa a la aceptación o continuidad del cliente, y debe emplearse de forma complementaria a los cuestionarios AA-01 (clientes nuevos) y AA-02 (continuidad de clientes recurrentes).",
  "instrucciones": [
   "1. Leer y analizar detenidamente cada uno de los requerimientos incluidos en el Checklist, considerando su aplicabilidad al encargo de auditoría.",
   "2. Para cada requerimiento, el auditor en la columna “RESPUESTA”, por medio de las listas desplegables podrá seleccionar una de las siguientes opciones:\n\n• SÍ: Si se ha verificado el cumplimiento del requerimiento.\n\n• NO: Si no se ha cumplido o existe un hallazgo que requiere acción.\n\n• N/A (No aplica): Cuando el requerimiento no sea relevante para el cliente o encargo específico.",
   "3. Nivel de riesgo: Seleccione el nivel del riesgo según el estado del requerimiento. Si desea personalizar la escala, ingrese al botón de \"Información del proyecto\" ubicado en \"Monitoreo y control\"\n\n4. REF. de P/T (papeles de trabajo): Relacione los documentos o archivos donde se respalda la evaluación (por ejemplo: entrevistas, bases de datos, informes públicos).\n\n5. Hecho por y fecha: El equipo responsable debe registrar su nombre y la fecha de diligenciamiento de cada sección.",
   "6. Comentarios adicionales: Utilice esta columna para explicar situaciones particulares, observaciones relevantes o justificaciones de respuestas “NO” o “N/A”."
  ],
  "preguntas": [
   {
    "q": "¿Por qué es importante consultar bases de datos externas antes de aceptar o continuar con un cliente?",
    "a": "Porque permite identificar información relevante sobre el cliente, sus directivos o accionistas que pueda representar un riesgo legal, reputacional o ético. Estas consultas ayudan a evitar relaciones comerciales con personas incluidas en listas de sanciones, buscadas por autoridades, o con antecedentes que comprometan la integridad del auditor o la independencia profesional."
   },
   {
    "q": "¿Cómo deben considerarse los resultados adversos identificados en estas consultas?",
    "a": "Deben tratarse como alertas que requieren aclaración inmediata con el cliente o fuentes adicionales. Si los hallazgos no pueden resolverse satisfactoriamente o si son de alta gravedad (como vínculos con actividades ilícitas), deben conducir a una conclusión de riesgo alto y posiblemente a la no aceptación o terminación del encargo."
   },
   {
    "q": "¿La información obtenida en redes sociales o búsquedas en internet es válida como evidencia?",
    "a": "Sí, siempre que sea pertinente, verificable y documentada adecuadamente. Esta información puede aportar contexto sobre la reputación pública del cliente, sus prácticas comerciales o posibles conflictos. No sustituye a fuentes oficiales, pero complementa la evaluación de riesgo."
   },
   {
    "q": "¿Qué rol juega el juicio profesional en la interpretación de los hallazgos?",
    "a": "Es clave. El auditor debe ejercer un juicio informado para valorar si los hallazgos comprometen la integridad, la independencia o la reputación de la firma, y si existen amenazas no mitigables. Este juicio debe quedar respaldado en evidencia objetiva y en la adecuada documentación de los procedimientos realizados."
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
  "notaFinal": "Los puntos anteriores constituyen una guía mínima de aspectos a verificar. Cualquier verificación adicional fortalecerá la base para una conclusión responsable. La aceptación o renovación del cliente debe sustentarse en evidencia suficiente, confiable y documentada.",
  "bandaFinal": "OBSERVACIONES FINALES",
  "clasificacion": {
   "pregunta": "Con base en el conocimiento obtenido durante las consultas realizadas y en los factores evaluados previamente, el cliente debe ser clasificado como:",
   "opciones": [
    "De alto riesgo",
    "De riesgo moderado",
    "De bajo riesgo"
   ]
  },
  "declaraciones": [
   "Estoy satisfecho con los resultados de las consultas realizadas a las bases de datos públicas, los cuales son favorables y satisfacen el objetivo del procedimiento.",
   "En los casos en que se identificaron aspectos que pudieran indicar alguna situación adversa, se llevaron a cabo aclaraciones directamente con el personal clave del cliente.",
   "A la fecha de la consulta, no tengo conocimiento de algún asunto que pudiera ser de exposición publica, sobre el cliente y sus directivos.",
   "Estoy satisfecho de que se ha obtenido información suficiente para sustentar una decisión informada sobre la aceptación del encargo."
  ],
  "requerimientos": [
   {
    "n": 1,
    "fila": 17,
    "seccion": "PRELIMINARES",
    "texto": "¿Se han completado de forma satisfactoria los procedimientos contenidos en los cuestionarios AA-01 y AA-02?"
   },
   {
    "n": 2,
    "fila": 26,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿El resultado de la consulta a las bases de datos, en su conjunto, respalda razonablemente una decisión afirmativa para aceptar al nuevo cliente o renovar la continuidad?\n\n(Nota: la consulta debe abarcar tanto a la entidad legal como a sus principales directivos y accionistas).",
    "contexto": "Las siguientes bases de datos públicas deben ser consultadas como mínimo, y los resultados deben ser documentados en el archivo de auditoría:\na. Oficina de Control de Activos Extranjeros de Estados Unidos (Ofac)\nb. Listado de los más buscados de Interpol\nc. Antecedentes Judiciales: Policía Nacional  (Colombia)\nEn función del sector, la jurisdicción o el nivel de riesgo, la firma podrá complementar esta revisión con bases de datos privadas (con costo), según su política interna de aceptación y continuidad de clientes."
   },
   {
    "n": 3,
    "fila": 27,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Se ha obtenido información por parte de terceros independientes (por ejemplo, bancos, asesores legales, inversionistas o aseguradoras) que sustente una conclusión favorable respecto del cliente y su dirección?\n\nLos terceros a consultar pueden ser:\n\na. Bancos\nc. Asesores legales\nd. Inversionistas\ne. Asegurador\n\n⚠️ Si alguno de los resultados es adverso, debe reportarse al socio responsable. Aunque se intente aclarar con el cliente u otra fuente, el resultado negativo constituye una alerta roja o señal de riesgo alto."
   },
   {
    "n": 4,
    "fila": 30,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Se efectuó una consulta en fuentes abiertas (por ejemplo, internet, redes sociales, motores de búsqueda) sobre la entidad, sus directivos y sus accionistas?\n\nEl propósito es identificar noticias sobre el cliente, por cuanto más publico resulte el cliente y sus directivos, más noticias abundarán.\n\nIncluso, las redes sociales son portadoras de buena parte de la información, los perfiles de los directivos usualmente se encuentran disponibles al acceso del público en general.  Es importante obtener el nombre completo y el documento de identificación del individuo a consultar."
   },
   {
    "n": 5,
    "fila": 32,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Se ha recibido información relevante sobre el cliente, sus directivos o su entorno a través de terceros profesionales (auditores predecesores, contadores anteriores, colegas de otras firmas, etc.)?\n\nEn ocasiones, las compañías cubren una zona geográfica en donde se hacen conocidas por el entorno, usualmente tenemos colegas en diferentes lugares, no se debe descartar hacer las consultas a estos colegas, puede resultar de gran ayuda realizarlas."
   },
   {
    "n": 6,
    "fila": 33,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Se identifican riesgos relevantes relacionados con aspectos ambientales, sociales o de gobernanza (ESG), que pudieran comprometer la reputación o sostenibilidad del cliente a largo plazo?"
   },
   {
    "n": 7,
    "fila": 34,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Existen antecedentes del cliente sobre sanciones locales, inhabilidades contractuales o sanciones fiscales que puedan impedir legalmente la contratación del servicio de auditoría?"
   },
   {
    "n": 8,
    "fila": 35,
    "seccion": "RESULTADOS DE LA CONSULTA A LAS BASES DE DATOS",
    "texto": "¿Se han identificado relaciones, vínculos o situaciones que podrían constituir un conflicto de interés con otros clientes de la firma, personas clave del equipo o partes relacionadas?"
   }
  ],
  "riesgoPorDefecto": "MEDIO"
 }
};
