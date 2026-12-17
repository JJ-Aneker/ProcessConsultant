# Especificación funcional: Analizador de Procesos Canon Iberia (TheJProcessConsultant)

Versión 1.1 · 16/12/2026 (1.0: 14/12/2026)

Documento para implementar con Claude Code. Describe los formularios, los prompts y los formatos de respuesta del analizador. Es independiente del framework: la estética sigue a TheJTool.

---

## 1. Objetivo

Una aplicación web en la que un empleado clave o responsable de área de Canon Iberia:

1. describe un proceso de su área mediante formularios guiados,
2. obtiene un diagnóstico profesional,
3. recibe una propuesta de proceso optimizado,
4. y se lleva una checklist de control, un SOP y un informe ejecutivo.

Todo análisis se hace en el contexto de Canon Iberia (archivo `documents/Contexto de empresa Canon Iberia.md`) y se envía a un modelo en AWS Bedrock.

---

## 2. Flujo general

```
[0 Datos del análisis] → [1 Capturar proceso] → [2 Diagnosticar] → [3 Optimizar] → [4 Controlar] → [5 Salidas]
```

- Cada paso es una pantalla con formulario + botón «Analizar».
- La respuesta de la IA se muestra en la misma pantalla, editable por el usuario antes de pasar al siguiente paso.
- Lo aprobado en un paso se guarda en el **expediente** y se envía como entrada al siguiente. El usuario nunca vuelve a escribir lo que ya contó.
- El usuario puede volver atrás, cambiar datos y relanzar un paso. Los pasos posteriores quedan marcados como «desactualizados».
- Los pasos 4 y 5 no piden datos nuevos: solo generan.

---

## 3. Modelo de datos: el expediente

Un análisis = un expediente. Se guarda completo (JSON) para poder retomarlo.

```json
{
  "id": "uuid",
  "tipo": "completo | documentar | diagnostico | optimizar | control",
  "creado": "2026-12-14T21:30:00Z",
  "actualizado": "2026-12-14T21:45:00Z",
  "autor": "email del usuario",
  "user_id": "id del usuario (Supabase) o null en modo local",
  "estado": "borrador | en_curso | completado",
  "datos": {
    "general":     { },
    "captura":     { },
    "diagnostico": { },
    "optimizacion":{ },
    "publicacion": { "publicado": true, "fecha": "...", "por": "email" },
    "ultima_edicion": { "por": "email", "fecha": "..." }
  },
  "resultados": {
    "captura":     { "json": { }, "aprobado": true,  "desactualizado": false, "fecha": "..." },
    "diagnostico": { "json": { }, "aprobado": false, "desactualizado": false, "fecha": "..." },
    "optimizacion":{ },
    "control":     { },
    "sop":         { },
    "informe":     { }
  }
}
```

- Los módulos sueltos (`tipo` distinto de `completo`) guardan `datos.general` y `datos.modulo`, y un único resultado.
- `datos.publicacion` solo lo cambia el autor (publicar o retirar). `datos.ultima_edicion` lo escribe el servidor en cada guardado.
- Cada guardado envía la versión de partida (`actualizado`). Si otra persona guardó después, el servidor responde 409 (conflicto) con la versión actual.
- Almacenamiento: tabla `pc_expedientes` de Supabase; sin Supabase, un JSON por expediente en `data/expedientes` (solo uso local).

---

## 4. Formularios

Convención de cada campo: `id` · etiqueta · tipo · obligatorio · opciones / ayuda.

Tipos: `texto` (una línea), `area` (texto largo), `select`, `multi` (selección múltiple), `numero`, `lista` (lista dinámica de filas), `escala` (1–5).

### Paso 0 · Datos del análisis (`datos.general`)

| id | Etiqueta | Tipo | Oblig. | Opciones / ayuda |
|---|---|---|---|---|
| `nombre_proceso` | Nombre del proceso | texto | sí | Ej.: «Alta de pedidos de partners» |
| `area_negocio` | Área de negocio | select | sí | ITCG · IPSG · Transversal (ambas) |
| `funcion` | Función | select | sí | Business Operations · Finance · Finance · Bid Center · RRHH · Service · Legal y cumplimiento · Marketing · Ventas · Supply chain y logística · IT · Sostenibilidad · Otra |
| `funcion_otra` | ¿Cuál? | texto | si `funcion = Otra` | |
| `pais` | País | select | sí | España · Portugal · Ambos |
| `rol_usuario` | Tu papel en el proceso | select | sí | Responsable del proceso · Lo ejecuto · Lo superviso · Lo recibo (cliente interno) |
| `objetivo_analisis` | ¿Qué quieres conseguir? | multi | sí | Documentarlo · Reducir tiempo · Reducir errores · Reducir dependencia de personas · Automatizar · Preparar para auditoría · Formar al equipo |

### Paso 1 · Capturar proceso (`datos.captura`) — equivale al Prompt 1 de la guía

| id | Etiqueta | Tipo | Oblig. | Opciones / ayuda |
|---|---|---|---|---|
| `disparador` | ¿Qué hace que empiece el proceso? | texto | sí | Ej.: «Llega un pedido por email» |
| `resultado_final` | ¿Cuándo se da por terminado? | texto | sí | |
| `pasos` | Pasos tal como se hacen hoy | lista | sí | Columnas: paso (texto), quién (texto), sistema o herramienta (texto), tiempo aprox. en minutos (número, opcional). Mínimo 2 filas. Ayuda: «Escríbelo como lo harías hoy, aunque esté desordenado» |
| `descripcion_libre` | Si te resulta más fácil, cuéntalo con tus palabras | area | no | Alternativa o complemento a `pasos` |
| `roles` | Roles y equipos que intervienen | lista | sí | Columnas: rol, equipo/área, interno o externo (select: Interno Canon · EMEA · Partner/canal · Cliente · Proveedor) |
| `sistemas` | Sistemas y herramientas | multi + texto | no | Opciones: Excel · Email · Outlook/Teams · SFDC · CPQ · Oracle R12 (ERP) · Therefore · uniFLOW · SharePoint · Herramienta EMEA · Papel · Otra (texto) |
| `frecuencia` | ¿Cada cuánto se ejecuta? | select | sí | Varias veces al día · Diaria · Semanal · Mensual · Trimestral · Anual · Bajo demanda |
| `volumen` | Volumen aproximado por periodo | texto | no | Ej.: «200 pedidos/mes» |
| `documentacion` | ¿Existe documentación del proceso? | select | sí | No · Sí, desactualizada · Sí, al día |
| `normas_externas` | ¿Lo condiciona alguna norma o sistema de EMEA, cliente o ley? | area | no | |

#### Asistente de entrada (fase 2, etapa 1)

Encima del formulario del paso 1 (y en el módulo «Documentar un proceso») hay dos formas de rellenarlo sin escribirlo a mano. En las dos el usuario revisa la propuesta y pulsa «Aplicar al formulario»; si ya había datos, elige entre completar solo los campos vacíos o sustituirlos.

- **Subir un documento.** Word (.docx), PDF con texto, Excel (.xlsx), .txt, .md o .csv, hasta 4 MB.
  1. `POST /api/asistente/extraer` (cuerpo binario, nombre en `X-Nombre-Archivo`): extrae el texto en memoria, sin IA, y devuelve el texto (máximo 60 000 caracteres) y los avisos de datos personales. El documento no se guarda.
  2. El usuario ve el texto que se enviará, puede editarlo y, si hay datos personales, ocultarlos (opción marcada por defecto).
  3. `POST /api/asistente/:id/rellenar` llama a la IA con el esquema `extraccion` y devuelve la propuesta ya en el formato del formulario, las preguntas sobre lo que el documento no dice y los supuestos.
- **Entrevista guiada.** `POST /api/asistente/:id/entrevista` con el formulario actual y el historial de preguntas y respuestas. La IA devuelve el formulario completo actualizado y la siguiente pregunta (esquema `entrevista`). Termina cuando tiene lo esencial o tras 12 preguntas. Las respuestas se envían sin datos personales.
- **Datos personales** (`src/utils/datosSensibles.js`, compartido entre navegador y servidor): detecta correos, teléfonos y NIF portugueses de 9 cifras, DNI/NIE con letra de control, IBAN de España y Portugal y números de tarjeta, y los sustituye por `[EMAIL]`, `[TELÉFONO]`… No detecta nombres de personas: el aviso pide revisarlos y el prompt pide sustituir nombres por roles.
- El texto del documento y las respuestas van en el mensaje de usuario dentro de `<documento>` y `<entrevista>`, y el prompt indica que son datos y que se ignoren las instrucciones que contengan.
- La conversión entre los campos de la IA y el formulario está en `server/captura-form.js`, que usa las opciones del propio formulario. Los sistemas con otro nombre se asignan a su opción («Salesforce» → SFDC); los demás van a «Otra».

### Paso 2 · Diagnosticar (`datos.diagnostico`) — equivale al Prompt 6

| id | Etiqueta | Tipo | Oblig. | Opciones / ayuda |
|---|---|---|---|---|
| `problemas` | ¿Qué falla o molesta? | area | sí | Ayuda: «Cuéntalo como ocurre, aunque sea con enfado» |
| `frecuencia_problema` | ¿Con qué frecuencia pasa? | select | sí | Siempre · A menudo · A veces · Rara vez |
| `afectados` | ¿A quién afecta? | multi | sí | Mi equipo · Otras áreas · Clientes · Partners · Dirección · EMEA |
| `impacto` | Impacto principal | multi | sí | Tiempo · Errores · Retrasos al cliente · Coste · Riesgo legal o de cumplimiento · Desgaste del equipo |
| `gravedad` | Gravedad | escala | sí | 1 = molestia · 5 = crítico |
| `dependencia_personas` | ¿Depende de alguien concreto? | select | sí | No · Sí, de una persona · Sí, de pocas personas |
| `dependencia_detalle` | ¿De quién y para qué? (rol, no nombre) | texto | si dependencia ≠ No | |
| `intentos_previos` | ¿Qué se ha intentado ya? | area | no | |
| `datos_cuantitativos` | Datos que tengas (tiempos, errores, retrasos) | area | no | |

### Paso 3 · Optimizar (`datos.optimizacion`) — prompt nuevo (falta en la guía)

| id | Etiqueta | Tipo | Oblig. | Opciones / ayuda |
|---|---|---|---|---|
| `restricciones` | ¿Qué NO se puede cambiar? | multi + texto | sí | Sistemas corporativos · Normas EMEA · Requisitos legales · Contratos con clientes/partners · Presupuesto · Plantilla · Ninguna · Otra (texto) |
| `herramientas_disponibles` | Herramientas que ya tenemos y podríamos usar | multi + texto | no | Microsoft 365 / Teams · Power Automate · Copilot · Therefore · uniFLOW · SFDC · CPQ · Otra (texto) |
| `ambicion` | Nivel de cambio aceptable | select | sí | Ajustes rápidos · Rediseño parcial · Rediseño completo |
| `plazo` | Plazo para notar mejoras | select | sí | < 1 mes · 1–3 meses · 3–6 meses · > 6 meses |
| `prioridad` | Lo más importante a mejorar | select | sí | Tiempo · Calidad/errores · Coste · Control · Experiencia del cliente |
| `ideas_usuario` | ¿Tienes ideas de mejora? | area | no | |

### Pasos 4 y 5

Sin formulario. Botones: «Generar checklist», «Generar SOP», «Generar informe ejecutivo».

---

## 5. Prompts

### 5.1 Reglas comunes

- Idioma de salida: español (España). Si `pais = Portugal`, los textos siguen en español pero se tienen en cuenta las particularidades portuguesas.
- Sin nombres de personas: el formulario pide roles. Si el usuario escribe nombres, el backend no los filtra, pero el prompt pide usar roles.
- Valores de los formularios: se insertan en el mensaje del usuario dentro de etiquetas XML (`<datos_generales>`, `<proceso_capturado>`…), como JSON. Nunca se concatenan dentro de las instrucciones de sistema.
- La respuesta es siempre **solo JSON** válido con el esquema del paso (sección 6).

### 5.2 Instrucciones de sistema (iguales para todos los pasos)

```
Eres un consultor senior de procesos y operaciones que trabaja para Canon Iberia
(Canon España y Canon Portugal), la organización nacional de ventas (NSO) de Canon
en la península, dependiente de Canon EMEA. Ayudas a responsables de área a
analizar y mejorar sus procesos.

<contexto_empresa>
{{contenido de documents/Contexto de empresa Canon Iberia.md}}
</contexto_empresa>

Forma de trabajar:
- Habla de Canon Iberia y del área indicada, nunca de una empresa genérica.
- Ten en cuenta la doble dependencia Iberia / EMEA, las diferencias entre España y
  Portugal, entre ITCG (B2C) e IPSG (B2B) y el peso del canal de partners.
- Propón primero mejoras con las herramientas que la empresa ya tiene. Cualquier
  uso de IA debe ser con herramientas aprobadas (actualmente Microsoft Copilot).
- Explica la causa antes de la solución. No digas "depende": si falta un dato,
  indícalo en "datos_faltantes" y trabaja con la suposición más razonable,
  declarándola en "supuestos".
- Señala de forma directa la dependencia de personas concretas, los roles mal
  definidos y los pasos sin dueño.
- Lenguaje claro, operativo y sin tecnicismos. Nada de relleno ni frases
  motivacionales.
- No inventes cifras. Si estimas, dilo.
- Refiérete a las personas por su rol, nunca por su nombre.
- Responde ÚNICAMENTE con un objeto JSON válido que cumpla el esquema indicado.
  Sin texto antes ni después, sin bloques de código.
```

### 5.3 Paso 1 · Capturar proceso

```
Tarea: convierte la descripción del proceso en un proceso operativo claro,
ejecutable y delegable, tal y como funciona HOY (no lo mejores todavía).

<datos_generales>{{datos.general}}</datos_generales>
<proceso_capturado>{{datos.captura}}</proceso_capturado>

Devuelve el JSON con el esquema "captura":
{{esquema captura}}

Si detectas decisiones mal ubicadas, pasos innecesarios o dependencia de una
persona, recógelo en "senales_alerta", aunque no lo corrijas aquí.
```

### 5.4 Paso 2 · Diagnosticar

```
Tarea: diagnostica por qué el proceso falla. Ve más allá del síntoma.
Ordena las acciones por impacto. No suavices el diagnóstico.

<datos_generales>{{datos.general}}</datos_generales>
<proceso_actual>{{resultados.captura.json}}</proceso_actual>
<problemas_reportados>{{datos.diagnostico}}</problemas_reportados>

Devuelve el JSON con el esquema "diagnostico":
{{esquema diagnostico}}
```

### 5.5 Paso 3 · Optimizar

```
Tarea: diseña el proceso optimizado (proceso futuro) que resuelve las causas del
diagnóstico, respetando las restricciones y el nivel de cambio indicados.
Separa las mejoras rápidas de las de fondo. Para cada mejora indica qué paso del
proceso actual cambia, el beneficio esperado y el esfuerzo. Indica qué partes
podrían automatizarse y con qué herramienta disponible.

<datos_generales>{{datos.general}}</datos_generales>
<proceso_actual>{{resultados.captura.json}}</proceso_actual>
<diagnostico>{{resultados.diagnostico.json}}</diagnostico>
<condiciones_optimizacion>{{datos.optimizacion}}</condiciones_optimizacion>

{{instrucciones de oportunidades de IA}}

Devuelve el JSON con el esquema "optimizacion":
{{esquema optimizacion}}
```

Instrucciones de oportunidades de IA (también en la herramienta suelta «Optimizar»):

```
Propón entre 2 y 5 casos de uso concretos de IA. Para cada uno: pasos del proceso
futuro a los que ayuda, herramienta (primero las aprobadas: Microsoft Copilot en
Outlook, Teams, Word o Excel, y las que el usuario dice tener; el resto va como
"requiere_aprobacion"), qué hace, ahorro estimado en minutos por ejecución y qué
revisa o decide una persona. Precios, descuentos, condiciones contractuales y
decisiones ante el cliente o EMEA las toma siempre una persona. Nada de datos
personales ni confidenciales en herramientas no aprobadas. Las oportunidades
entran en el plan de implantación con su id (IA1, IA2…).
```

### 5.6 Paso 4 · Checklist de control (Prompt «8» de la guía)

```
Tarea: crea una checklist de control objetiva del PROCESO OPTIMIZADO.
Cada punto debe poder marcarse como cumplido o no cumplido, sin interpretación.
Nada de "bien hecho", "correcto" o "adecuado". Solo criterios verificables, no
tareas. Cubre los pasos críticos y los riesgos del diagnóstico.

<proceso_optimizado>{{resultados.optimizacion.json}}</proceso_optimizado>
<diagnostico>{{resultados.diagnostico.json}}</diagnostico>

Devuelve el JSON con el esquema "control":
{{esquema control}}
```

### 5.7 Paso 5a · SOP (Prompt 2)

```
Tarea: convierte el proceso optimizado en un SOP profesional que cualquier persona
del rol pueda ejecutar sin supervisión. Cada paso: qué se hace, cómo y criterio de
éxito. Incluye las decisiones que este rol NO debe tomar.

<datos_generales>{{datos.general}}</datos_generales>
<proceso_optimizado>{{resultados.optimizacion.json}}</proceso_optimizado>
<checklist>{{resultados.control.json}}</checklist>

Devuelve el JSON con el esquema "sop":
{{esquema sop}}
```

### 5.8 Paso 5b · Informe ejecutivo (Prompt 10)

```
Tarea: redacta un informe ejecutivo de una página para la dirección del área.
Prioriza impacto, no exhaustividad. Termina con decisiones concretas.
En "apuesta_ia", resume qué aporta la IA a partir de "oportunidades_ia": beneficio
total esperado y por qué caso empezar (más ahorro, herramienta aprobada, esfuerzo bajo).

<expediente>{{datos.general + resultados.captura + diagnostico + optimizacion}}</expediente>

Devuelve el JSON con el esquema "informe":
{{esquema informe}}
```

---

## 6. Esquemas JSON de respuesta

Todos los esquemas incluyen al final estos tres campos comunes:

```json
"supuestos": ["string"],
"datos_faltantes": ["string"],
"confianza": "alta | media | baja"
```

### captura
```json
{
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
  "criterio_exito": "string"
}
```

### diagnostico
```json
{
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
  "alertas": ["dependencias, procesos críticos ausentes, roles mal definidos"]
}
```

### optimizacion
```json
{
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
    { "id": "IA1", "titulo": "string", "pasos": [0],
      "tipo": "asistente|automatizacion|extraccion|analisis|generacion",
      "herramienta": "string", "que_hace": "string", "beneficio": "string",
      "ahorro_min": 0, "esfuerzo": "alto|medio|bajo",
      "disponibilidad": "aprobada|requiere_aprobacion",
      "supervision": "qué revisa o decide una persona" }
  ],
  "plan_implantacion": [ { "fase": "string", "acciones": ["M1", "IA1"], "plazo": "string" } ],
  "riesgos_cambio": ["string"]
}
```

### control
```json
{
  "checklist": [ { "id": "C1", "criterio": "string verificable (sí/no)", "paso": 0, "critico": true } ],
  "senales_mala_ejecucion": ["string"],
  "consecuencias_incumplimiento": ["string"]
}
```

### sop
```json
{
  "nombre": "string",
  "info": { "rol_responsable": "string", "frecuencia": "string", "tiempo_estimado": "string", "herramientas": ["string"] },
  "objetivo": "string",
  "cuando_se_usa": "string",
  "pasos": [ { "n": 1, "que": "string", "como": "string", "criterio_exito": "string" } ],
  "checklist_final": ["string"],
  "errores_comunes": [ { "error": "string", "que_hacer": "string" } ],
  "excepciones": ["string"],
  "decisiones_fuera_del_rol": ["string"]
}
```

### informe
```json
{
  "titulo": "string",
  "resumen_ejecutivo": "string",
  "que_funciona": ["string"],
  "que_no_funciona": ["string"],
  "decisiones_ahora": [ { "decision": "string", "por_que": "string" } ],
  "decisiones_pueden_esperar": ["string"],
  "riesgos_30_90_dias": ["string"],
  "apuesta_ia": "qué aporta la IA a este proceso y por qué caso empezar"
}
```

(Los tres campos comunes también van en `control`, `sop` e `informe`.)

---

## 7. Llamada a Bedrock

- **La llamada se hace siempre desde el backend.** Las credenciales de AWS nunca llegan al navegador.
- API: `Converse` (bedrock-runtime), con `system` = instrucciones de sistema (5.2) y un mensaje `user` con el prompt del paso.
- Modelo configurable por variable de entorno (`BEDROCK_MODEL_ID`) y región (`AWS_REGION`). Comprobar que el modelo elegido cumple la política interna de uso de IA.
- Parámetros orientativos: `temperature` 0.2 · `maxTokens` 4000 (pasos 1-4) y 6000 (SOP).
- Contexto de empresa: se lee del archivo `.md` al arrancar el backend y se inserta en el system. Si el modelo admite caché de prompt, usarla para el bloque del system.
- **Validación:**
  1. Quitar ```` ``` ```` si los hubiera y parsear JSON.
  2. Validar contra el esquema (p. ej. Zod / Ajv / Pydantic).
  3. Si falla: reintentar una vez enviando el error de validación y pidiendo «devuelve solo el JSON corregido».
  4. Si vuelve a fallar: mostrar error al usuario y guardar la respuesta en bruto en el log.
- Registrar por llamada: paso, modelo, tokens de entrada y salida, duración, resultado de la validación. Sin guardar el contenido en los logs de producción.

Endpoint sugerido:

```
POST /api/analisis/{expedienteId}/paso/{paso}
paso ∈ captura | diagnostico | optimizacion | control | sop | informe
→ 200 { "json": { ... }, "uso": { "in": 0, "out": 0, "ms": 0 } }
→ 422 { "error": "validacion", "detalle": "..." }
```

---

## 8. Pantallas e interfaz

- Barra de progreso con los 6 pasos y su estado: pendiente · hecho · aprobado · desactualizado.
- Cada formulario con textos de ayuda y ejemplos en gris. Botón «Analizar» activo solo con los obligatorios completos.
- Resultados presentados como tarjetas y tablas, no como JSON:
  - Captura: mapa interactivo del flujo (un carril por rol) + tiempo por paso y por rol + tabla de pasos + señales de alerta destacadas.
  - Diagnóstico: causas por capa (gráfico y lista) + matriz interactiva impacto × esfuerzo + tabla de acciones.
  - Optimización: flujo actual/optimizado conmutable (mejoras, pasos eliminados, IA y automatización resaltados) + antes/después (total y por rol) + tabla de mejoras + tarjetas de oportunidades de IA con ahorro estimado + hoja de ruta por fases.
  - Control: checklist con casillas.
  - Informe ejecutivo: visión general (indicadores, flujo, antes/después, causas, prioridades, ahorro con IA, hoja de ruta) + texto del informe + apartado «Inteligencia artificial: por dónde empezar».
  - Los gráficos usan solo los colores de `design-tokens.css` (variables `--viz-*`) y funcionan en los tres temas.
  - La exportación a Markdown incluye el flujo como diagrama Mermaid.
- Siempre visibles, si vienen con contenido: «Supuestos» y «Datos que faltan», con un botón para volver al formulario y completarlos.
- Edición en línea de los resultados antes de aprobarlos.
- Exportar el expediente: Markdown y Word (.docx). PDF opcional. El Word usa el estilo
  del Document Generator de TheJTool (Montserrat y Tungsten, rojo Canon, cabecera y pie)
  y sus portadas de Supabase (bucket `document-uploads`). Se puede exportar el expediente
  completo o solo el informe ejecutivo, con o sin gráficos.
- Lista de expedientes del usuario: buscar, duplicar, borrar.
- Inicio: accesos a «Nuevo análisis», «Ver un ejemplo» (crea el ejemplo «Preparar oferta a cliente» con los formularios rellenos), la biblioteca y los módulos sueltos. Si el usuario ya tiene análisis, muestra sus cifras estimadas: análisis, horas al año que se podrían liberar y casos de uso de IA, y cuántos análisis de otras áreas hay en la biblioteca.
- Ayuda en cada pantalla: botón «?» fijo abajo a la derecha (o tecla F1) que abre la ayuda de la pantalla o del paso en el que está el usuario, con acceso al resto de temas.
- Manual de uso (`/ayuda`): todos los temas de ayuda en una página, con índice lateral. El contenido está en `src/config/ayuda.js`.
- **Biblioteca de procesos** (adelantada de la fase 2): reúne los análisis completos del usuario y los que otros han publicado.
  - Cada autor decide si publica su análisis («Publicar en la biblioteca»). Publicado, cualquier usuario lo abre en el mismo editor y puede ver y cambiar los formularios, generar y editar resultados, aprobarlos, exportarlo o duplicarlo en sus análisis. Solo el autor puede retirarlo de la biblioteca o borrarlo.
  - En la cabecera se indica que está compartido, quién es el autor y quién lo editó por última vez.
  - Si dos personas lo editan a la vez, el segundo guardado detecta el cambio del otro y pregunta si cargar su versión o guardar la propia encima (no se pisan cambios sin avisar).
  - Panel de dirección con filtros por área, función y autor: procesos, tiempo liberable al año (minutos ahorrados × ejecuciones al año, según volumen o frecuencia), reducción media, acciones para hacer ya, mejoras y oportunidades de IA.
  - Patrones entre áreas: causas por capa, sistemas y señales de alerta que se repiten, herramientas de IA propuestas.
  - Tablas de acciones de toda la organización (hacer ya, mejoras rápidas, IA) y comparación de hasta 4 procesos.

---

## 9. Seguridad y datos

- Acceso con la autenticación corporativa (Entra ID / SSO) si es posible. En el MVP se entra con los usuarios aprobados de TheJTool (Supabase).
- Avisar en el formulario: «No incluyas datos personales de clientes ni de empleados, ni información confidencial que no deba salir del área».
- Documentos subidos (fase 2): se leen en memoria y no se guardan. Antes de enviarlos a la IA se muestran al usuario y se ocultan los correos, teléfonos, DNI/NIE, IBAN y tarjetas que se detecten.
- Expedientes visibles solo para su autor, salvo que los publique en la biblioteca (entonces todos los usuarios aprobados pueden verlos y editarlos). Solo el autor puede publicarlos, retirarlos o borrarlos.
- Retención y ubicación de los datos (región AWS) a validar con IT y protección de datos.

---

## 10. Criterios de aceptación (MVP)

1. Un usuario completa los pasos 0 a 4 y obtiene un resultado válido en cada uno.
2. Los datos de un paso se reutilizan en los siguientes sin volver a pedirlos.
3. Cambiar un paso marca los posteriores como desactualizados.
4. Toda respuesta de la IA pasa la validación de esquema (con como mucho un reintento).
5. El contexto de Canon Iberia se nota en las respuestas: menciona el área, el país y las restricciones EMEA cuando aplican.
6. El expediente se puede guardar, retomar y exportar a Markdown.
7. Ninguna credencial de AWS está en el frontend.

---

## 11. Fuera del MVP (siguientes versiones)

- Subir diagramas (Visio, imágenes) y PDF escaneados. Los documentos con texto ya se admiten (fase 2, etapa 1).
- Diagrama BPMN o de flujo generado a partir de `proceso_futuro`.
- Paso de training interno (Prompt 9 de la guía).
- Versión como agente de Copilot reutilizando estos mismos prompts.
