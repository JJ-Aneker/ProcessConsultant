// Esquemas de respuesta de la IA (sección 6 de la especificación).
// - EJEMPLOS: lo que se envía al modelo dentro del prompt.
// - SCHEMAS: lo que valida Ajv al recibir la respuesta.

const COMUNES_EJEMPLO = `,
  "supuestos": ["string"],
  "datos_faltantes": ["string"],
  "confianza": "alta | media | baja"`

export const EJEMPLOS = {
  captura: `{
  "objetivo": "qué problema evita y qué resultado asegura",
  "disparador": "string",
  "fin": "string",
  "pasos": [
    { "n": 1, "accion": "string", "rol": "string", "sistema": "string",
      "entrada": "string", "salida": "string", "tiempo_min": 0, "decision": false }
  ],
  "roles": [ { "rol": "string", "responsabilidad": "string", "tipo": "interno|emea|partner|cliente|proveedor" } ],
  "puntos_criticos": ["string"],
  "senales_alerta": [ { "tipo": "dependencia_persona|decision_mal_ubicada|paso_innecesario|sin_dueno|otro", "detalle": "string" } ],
  "criterio_exito": "string"${COMUNES_EJEMPLO}
}`,
  diagnostico: `{
  "resumen": "qué está pasando realmente, en 2-3 frases",
  "causas": [
    { "causa": "string", "capa": "proceso|rol|decision|comunicacion|sistema|externa",
      "evidencia": "string", "como_genera_problema": "string" }
  ],
  "origen": "qué decisiones del pasado han llevado aquí",
  "acciones": [
    { "prioridad": 1, "accion": "string", "causa_que_resuelve": "string",
      "impacto": "alto|medio|bajo", "esfuerzo": "alto|medio|bajo", "responsable_sugerido": "rol" }
  ],
  "riesgo_90_dias": "qué pasa si no se corrige",
  "alertas": ["dependencias, procesos críticos ausentes, roles mal definidos"]${COMUNES_EJEMPLO}
}`,
  optimizacion: `{
  "resumen": "string",
  "proceso_futuro": [
    { "n": 1, "accion": "string", "rol": "string", "sistema": "string", "tiempo_min": 0,
      "automatizable": false, "herramienta": "string", "cambio": "nuevo|modificado|igual" }
  ],
  "pasos_eliminados": [ { "paso_actual": 0, "motivo": "string" } ],
  "mejoras": [
    { "id": "M1", "tipo": "rapida|fondo", "descripcion": "string", "pasos_afectados": [0],
      "beneficio": "string", "esfuerzo": "alto|medio|bajo", "plazo": "string",
      "requiere_emea": false }
  ],
  "comparativa": {
    "pasos_antes": 0, "pasos_despues": 0,
    "tiempo_antes_min": 0, "tiempo_despues_min": 0,
    "estimado": true
  },
  "oportunidades_ia": [
    { "id": "IA1", "titulo": "nombre corto del caso de uso", "pasos": [0],
      "tipo": "asistente|automatizacion|extraccion|analisis|generacion",
      "herramienta": "string", "que_hace": "string", "beneficio": "string",
      "ahorro_min": 0, "esfuerzo": "alto|medio|bajo",
      "disponibilidad": "aprobada|requiere_aprobacion",
      "supervision": "qué revisa o decide una persona" }
  ],
  "plan_implantacion": [ { "fase": "string", "acciones": ["M1", "IA1"], "plazo": "string" } ],
  "riesgos_cambio": ["string"]${COMUNES_EJEMPLO}
}`,
  control: `{
  "checklist": [ { "id": "C1", "criterio": "string verificable (sí/no)", "paso": 0, "critico": true } ],
  "senales_mala_ejecucion": ["string"],
  "consecuencias_incumplimiento": ["string"]${COMUNES_EJEMPLO}
}`,
  sop: `{
  "nombre": "string",
  "info": { "rol_responsable": "string", "frecuencia": "string", "tiempo_estimado": "string", "herramientas": ["string"] },
  "objetivo": "string",
  "cuando_se_usa": "string",
  "pasos": [ { "n": 1, "que": "string", "como": "string", "criterio_exito": "string" } ],
  "checklist_final": ["string"],
  "errores_comunes": [ { "error": "string", "que_hacer": "string" } ],
  "excepciones": ["string"],
  "decisiones_fuera_del_rol": ["string"]${COMUNES_EJEMPLO}
}`,
  informe: `{
  "titulo": "string",
  "resumen_ejecutivo": "string",
  "que_funciona": ["string"],
  "que_no_funciona": ["string"],
  "decisiones_ahora": [ { "decision": "string", "por_que": "string" } ],
  "decisiones_pueden_esperar": ["string"],
  "riesgos_30_90_dias": ["string"],
  "apuesta_ia": "qué aporta la IA a este proceso y por qué caso empezar, en 2-3 frases"${COMUNES_EJEMPLO}
}`
}

// ---- Esquemas Ajv ----
const str = { type: 'string' }
const strArr = { type: 'array', items: str }
const num = { type: ['number', 'null'] }
const bool = { type: 'boolean' }
const nivel = { type: 'string', enum: ['alto', 'medio', 'bajo'] }
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required })
const arr = (items) => ({ type: 'array', items })

const comunes = {
  supuestos: strArr,
  datos_faltantes: strArr,
  confianza: { type: 'string', enum: ['alta', 'media', 'baja'] }
}

const conComunes = (properties) => obj({ ...properties, ...comunes })

export const SCHEMAS = {
  captura: conComunes({
    objetivo: str,
    disparador: str,
    fin: str,
    pasos: { ...arr(obj({ n: { type: 'number' }, accion: str, rol: str, sistema: str, entrada: str, salida: str, tiempo_min: num, decision: bool }, ['n', 'accion', 'rol'])), minItems: 1 },
    roles: arr(obj({ rol: str, responsabilidad: str, tipo: { type: 'string', enum: ['interno', 'emea', 'partner', 'cliente', 'proveedor'] } })),
    puntos_criticos: strArr,
    senales_alerta: arr(obj({ tipo: { type: 'string', enum: ['dependencia_persona', 'decision_mal_ubicada', 'paso_innecesario', 'sin_dueno', 'otro'] }, detalle: str })),
    criterio_exito: str
  }),
  diagnostico: conComunes({
    resumen: str,
    causas: { ...arr(obj({ causa: str, capa: { type: 'string', enum: ['proceso', 'rol', 'decision', 'comunicacion', 'sistema', 'externa'] }, evidencia: str, como_genera_problema: str })), minItems: 1 },
    origen: str,
    acciones: { ...arr(obj({ prioridad: { type: 'number' }, accion: str, causa_que_resuelve: str, impacto: nivel, esfuerzo: nivel, responsable_sugerido: str })), minItems: 1 },
    riesgo_90_dias: str,
    alertas: strArr
  }),
  optimizacion: conComunes({
    resumen: str,
    proceso_futuro: { ...arr(obj({ n: { type: 'number' }, accion: str, rol: str, sistema: str, tiempo_min: num, automatizable: bool, herramienta: str, cambio: { type: 'string', enum: ['nuevo', 'modificado', 'igual'] } }, ['n', 'accion', 'rol', 'cambio'])), minItems: 1 },
    pasos_eliminados: arr(obj({ paso_actual: { type: 'number' }, motivo: str })),
    mejoras: arr(obj({ id: str, tipo: { type: 'string', enum: ['rapida', 'fondo'] }, descripcion: str, pasos_afectados: arr({ type: 'number' }), beneficio: str, esfuerzo: nivel, plazo: str, requiere_emea: bool }, ['id', 'tipo', 'descripcion', 'beneficio', 'esfuerzo'])),
    comparativa: obj({ pasos_antes: num, pasos_despues: num, tiempo_antes_min: num, tiempo_despues_min: num, estimado: bool }, ['pasos_antes', 'pasos_despues']),
    oportunidades_ia: arr(obj({
      id: str,
      titulo: str,
      pasos: arr({ type: 'number' }),
      tipo: { type: 'string', enum: ['asistente', 'automatizacion', 'extraccion', 'analisis', 'generacion'] },
      herramienta: str,
      que_hace: str,
      beneficio: str,
      ahorro_min: num,
      esfuerzo: nivel,
      disponibilidad: { type: 'string', enum: ['aprobada', 'requiere_aprobacion'] },
      supervision: str
    }, ['id', 'titulo', 'tipo', 'herramienta', 'que_hace', 'beneficio', 'esfuerzo', 'disponibilidad', 'supervision'])),
    plan_implantacion: arr(obj({ fase: str, acciones: strArr, plazo: str })),
    riesgos_cambio: strArr
  }),
  control: conComunes({
    checklist: { ...arr(obj({ id: str, criterio: str, paso: num, critico: bool }, ['id', 'criterio', 'critico'])), minItems: 1 },
    senales_mala_ejecucion: strArr,
    consecuencias_incumplimiento: strArr
  }),
  sop: conComunes({
    nombre: str,
    info: obj({ rol_responsable: str, frecuencia: str, tiempo_estimado: str, herramientas: strArr }),
    objetivo: str,
    cuando_se_usa: str,
    pasos: { ...arr(obj({ n: { type: 'number' }, que: str, como: str, criterio_exito: str })), minItems: 1 },
    checklist_final: strArr,
    errores_comunes: arr(obj({ error: str, que_hacer: str })),
    excepciones: strArr,
    decisiones_fuera_del_rol: strArr
  }),
  informe: conComunes({
    titulo: str,
    resumen_ejecutivo: str,
    que_funciona: strArr,
    que_no_funciona: strArr,
    decisiones_ahora: arr(obj({ decision: str, por_que: str })),
    decisiones_pueden_esperar: strArr,
    riesgos_30_90_dias: strArr,
    apuesta_ia: str
  })
}

// ---- Asistente de entrada (fase 2, etapa 1): rellenar el formulario de captura ----
// Mismos campos que el formulario de captura, con nombres que la IA entiende bien.
import { OPCIONES } from './captura-form.js'

const enumVacio = (opciones) => ({ type: 'string', enum: [...opciones, ''] })
const lista = (o) => o.join('|')
// Los tipos de rol dependen de la empresa: prompts.js cambia esta marca por su lista, y el
// esquema acepta cualquier texto (captura-form.js descarta lo que no esté en la lista).
export const MARCA_TIPOS_ROL = '__TIPOS_ROL__'

const CAMPOS_EJEMPLO = `{
    "disparador": "qué hace que empiece el proceso",
    "resultado_final": "cuándo se da por terminado",
    "pasos": [ { "paso": "qué se hace", "quien": "rol", "sistema": "string", "tiempo_min": 0 } ],
    "roles": [ { "rol": "string", "equipo": "string", "tipo": "${MARCA_TIPOS_ROL}" } ],
    "sistemas": ["string"],
    "frecuencia": "${lista(OPCIONES.frecuencia)}",
    "volumen": "string",
    "documentacion": "${lista(OPCIONES.documentacion)}",
    "normas_externas": "string",
    "notas": "excepciones, atajos y otros detalles que no encajan arriba"
  }`

EJEMPLOS.extraccion = `{
  "campos": ${CAMPOS_EJEMPLO}${COMUNES_EJEMPLO}
}`

EJEMPLOS.entrevista = `{
  "campos": ${CAMPOS_EJEMPLO},
  "siguiente_pregunta": "string, vacío si has terminado",
  "por_que": "qué dato buscas con la pregunta, en pocas palabras",
  "terminado": false
}`

const CAMPOS_SCHEMA = obj({
  disparador: str,
  resultado_final: str,
  pasos: arr(obj({ paso: str, quien: str, sistema: str, tiempo_min: num }, ['paso'])),
  roles: arr(obj({ rol: str, equipo: str, tipo: str }, ['rol'])),
  sistemas: strArr,
  frecuencia: enumVacio(OPCIONES.frecuencia),
  volumen: str,
  documentacion: enumVacio(OPCIONES.documentacion),
  normas_externas: str,
  notas: str
}, ['disparador', 'resultado_final', 'pasos', 'roles'])

SCHEMAS.extraccion = conComunes({ campos: CAMPOS_SCHEMA })
SCHEMAS.entrevista = obj({ campos: CAMPOS_SCHEMA, siguiente_pregunta: str, por_que: str, terminado: bool }, ['campos', 'siguiente_pregunta', 'terminado'])
