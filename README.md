# TheJ Process Consultant · Analizador de procesos Canon Iberia

MVP según `documents/especificacion-analizador-procesos.md`. Estética de TheJTool (theJay).

Un responsable de área describe un proceso en 6 pasos guiados y la IA (AWS Bedrock), con el
contexto de `documents/Contexto de empresa Canon Iberia.md`, devuelve: proceso actual,
diagnóstico, proceso optimizado, checklist de control, SOP e informe ejecutivo.

## Arrancar en local

```powershell
npm install
copy .env.example .env    # solo la primera vez; luego edita .env
npm run dev
```

- Web: http://localhost:5180 (5173 = TheJTool, 5174 = Mebuki)
- Backend: http://localhost:3010

`npm run dev` arranca los dos a la vez.

### Bedrock: misma clave y método que TheJTool

Usuario IAM `bedrock-api` (clave + secreto), región `eu-south-2`, API Converse y modelos
`eu.anthropic.*`, igual que `TheJTool/api/_lib/bedrockClient.js`.

La app tiene su propio `.env` (copia de `.env.example`), con los mismos valores que TheJTool:

- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` y las tres de Supabase
  (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`).
- Opcional: `ENV_DESDE=../TheJTool/.env` toma de ahí las claves que falten en este `.env`.
- `BEDROCK_MODEL_ID` admite los nombres cortos de TheJTool (`claude-sonnet-5-5`,
  `claude-opus-5-5`, `claude-haiku-5-5`…) o un id completo. Por defecto, `claude-sonnet-5-5`.
- `BEDROCK_MOCK=true` → no llama a Bedrock; devuelve un ejemplo fijo. Para probar la interfaz sin coste.

Cada llamada queda en `logs/llamadas.log` con tokens, tiempo y coste estimado en USD.

## Estructura

```
server/
  app.js       API (expedientes + /api/analisis/:id/paso/:paso); la usa también Vercel
  index.js     servidor local (API + frontend compilado)
  auth.js      login: token de Supabase o email en local
  store*.js    análisis en Supabase (pc_expedientes) o en archivos (data/)
  prompts.js   instrucciones de sistema y prompts por paso (sección 5 de la especificación)
  schemas.js   esquemas JSON de respuesta + validación (sección 6)
  bedrock.js   llamada Converse, limpieza de ```, validación Ajv y un reintento
  logger.js    logs/llamadas.log (paso, modelo, tokens, ms, validación)
  mock.js      respuestas de ejemplo del modo simulado
src/
  config/formularios.js   campos de los pasos 0-3
  config/pasos.jsx        pasos, requisitos y estados
  views/Expediente.jsx    asistente de 6 pasos
  views/Expedientes.jsx   lista: buscar, duplicar, borrar
  components/resultados/  tarjetas y tablas editables de cada resultado
  utils/exportMarkdown.js exportación a Markdown
```

## Páginas públicas (Nagare)

El producto se presenta como **Nagare · The Process Consultant** (`nagare.aneker.es`).

| Ruta | Qué muestra |
|---|---|
| `/` | Landing pública (`src/pages/Landing/`). Con sesión abierta redirige a `/inicio`. |
| `/entrar` | Iniciar sesión. Admite `?volver=/ruta` para volver a donde se quería ir. |
| `/crear-cuenta` | Registro con Supabase `signUp`; la cuenta queda pendiente de aprobación. |
| `/inicio` y resto | La aplicación. Sin sesión lleva a `/entrar?volver=…`. |

- La identidad de las páginas públicas está en `src/styles/nagare-tokens.css` y `landing.css`
  (Sora + Inter, tema claro/oscuro propio). La app interna sigue con `design-tokens.css`.
- La landing no llama a la IA ni menciona clientes: el ejemplo del hero es estático
  (`src/pages/Landing/data/heroDemo.js`).
- Logo (versión piloto) en `public/brand/`: `nagare-logo.svg|png` y `-dark` (completo, con la
  palabra en vertical), `nagare-simbolo.svg` y `-dark` (solo el panel con las ondas), favicon,
  apple-touch-icon e imagen Open Graph (1200×630). En la web se dibuja con `LogoSimbolo` y
  `LogoPalabra` (`src/pages/Landing/Marca.jsx`, geometría en `logoNagare.js`) y toma los
  colores de `nagare-tokens.css`.
- «Solicitar una demo» lleva a `/solicitar-demo`: guarda la solicitud en `nagare_solicitudes_demo` y envía la confirmación desde `hola@aneker.es` (ver `server/demo.js`).

## Login y datos

- **Con Supabase** (el mismo proyecto que TheJTool): login con email y contraseña,
  solo usuarios aprobados (`profiles.approved`), y los análisis se guardan en la tabla
  `pc_expedientes`. Antes de usarlo, ejecuta una vez
  `supabase/migrations/20261215_process_consultant.sql` en Supabase → SQL Editor.
- **Sin Supabase** (solo en local): se entra con el email y los análisis van a `data/`.
- En Vercel el modo sin Supabase está bloqueado, para que la app no quede abierta.

## Publicar en Vercel

1. Importa el repositorio `JJ-Aneker/ProcessConsultant` en Vercel (framework: Vite).
2. Variables de entorno (las mismas que TheJTool):
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=eu-south-2`
   - `BEDROCK_MODEL_ID=claude-sonnet-5-5`, `BEDROCK_MAX_TOKENS=16000`
3. Despliega. Toda la API va en una función (`api/index.js`) con 300 s de límite
   (`vercel.json`), que incluye el documento de contexto de empresa.

Después, en Supabase → Authentication → URL Configuration, añade a **Redirect URLs**
`https://nagare.aneker.es/**` (y la URL de Vercel si se usa) para que funcionen los enlaces
de correo: confirmación de alta y recuperar contraseña. No cambies **Site URL**: es la de
TheJTool, que comparte el proyecto de Supabase.

Dominio: `nagare.aneker.es` está asignado al proyecto `processconsultant` de Vercel. En el DNS
de `aneker.es` (Nominalia) hace falta un `CNAME nagare → ac52a1ec27ae5d5e.vercel-dns-016.com.`

## Exportar a Word

El botón «Exportar Word» (en el expediente y en las herramientas sueltas) genera el
.docx en el navegador con el estilo del Document Generator de TheJTool. Las portadas
son las mismas: las PNG del bucket `document-uploads` de Supabase (`/api/portadas`).
Se pueden elegir, subir una nueva, usar la de por defecto o ninguna. Los gráficos se
incluyen como imágenes con la paleta ejecutiva. Al abrir el documento, Word pide
actualizar campos para rellenar el índice.

## Biblioteca de procesos

En el menú, «Biblioteca de procesos» reúne tus análisis completos y los que otros han
publicado (interruptor «Publicar en la biblioteca» en cada análisis). Tiene un panel de
dirección con filtros, patrones que se repiten entre áreas y comparación de procesos.
Los análisis publicados los puede abrir y editar cualquier usuario en el mismo editor
(formularios, resultados de IA, aprobaciones) o duplicarlos; solo el autor puede retirarlos
o borrarlos. Cada guardado lleva la versión de partida (`base`): si otra persona guardó
después, el servidor responde 409 y el editor pregunta qué versión conservar. La publicación
y la última edición se guardan en `datos.publicacion` y `datos.ultima_edicion`: no hace
falta migrar la tabla.

## Asistente de entrada (fase 2, etapa 1)

En el paso 1 y en «Documentar un proceso», el formulario de captura se puede rellenar
subiendo un documento (Word, PDF con texto, Excel o texto, hasta 4 MB) o con una entrevista
guiada. Los documentos se leen en memoria y no se guardan; los datos personales que se
detectan se ocultan antes de enviarlos a la IA. Detalle en la especificación (sección 4,
paso 1). Código: `server/documentos.js`, `server/captura-form.js`,
`src/components/EntradaAsistida.jsx` y `src/utils/datosSensibles.js`.

## Ayuda y manual

- Botón «?» fijo abajo a la derecha en todas las pantallas (o tecla F1): abre un panel con
  la ayuda de la pantalla actual y, dentro de un análisis, del paso en el que estás.
- «Manual de uso» en el menú lateral (`/ayuda`): todos los temas en una página, con índice.
- Todo el texto está en `src/config/ayuda.js`. Si cambia una pantalla, actualiza su tema ahí.

## Documentos

- `documents/Contexto de compañía y del proceso de análisis.docx`
- `documents/Plan de la fase 2 - Analizador de procesos.docx`
- `documents/material-comercial/`: presentación, catálogo en PDF y capturas para
  presentar la herramienta internamente (las capturas usan datos de ejemplo).

Se generan con el estilo del Document Generator de TheJTool. El contexto que usa la IA
sigue siendo el `.md`: si cambia, hay que actualizar también el Word.

## Pendiente (fuera de este MVP)

- Login corporativo (Entra ID / SSO).
- Exportar a PDF.
- Lo de la sección 11 de la especificación.
