# TheJ Process Consultant · Analizador de procesos Canon Iberia

MVP según `documents/especificacion-analizador-procesos.md`. Estética de TheJTool (theJay).

Un responsable de área describe un proceso en 6 pasos guiados y la IA (AWS Bedrock), con el
contexto de la compañía (ver «Contexto de compañía»), devuelve: proceso actual,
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

- **Con Supabase** (proyecto propio de Nagare, `cbsltaxliskdwgzxabxl`, Frankfurt): login
  con email y contraseña, solo usuarios aprobados (`profiles.approved`), y los análisis se
  guardan en la tabla `pc_expedientes`. El esquema está en `supabase/nagare/001_esquema.sql`.
- **Sin Supabase** (solo en local): se entra con el email y los análisis van a `data/`.
- En Vercel el modo sin Supabase está bloqueado, para que la app no quede abierta.
- Contraseña olvidada: `/recuperar` envía el enlace y `/nueva-contrasena` la guarda.

### Proyecto Supabase propio (separación de TheJTool)

Desde el 26-12-2026 Nagare usa su propio proyecto Supabase (base de datos, usuarios y
Storage), también en Vercel. Las tablas de Nagare se borraron del proyecto de TheJTool
(copia en `backups/`, que no se sube). `supabase/migrations/` queda como historial.

- Esquema completo en `supabase/nagare/001_esquema.sql`: perfiles con alta automática
  (sin aprobar), `is_user_approved`, análisis, demos, contexto, administradores y el bucket
  de portadas. Sustituye a `supabase/migrations/`, que es del proyecto de TheJTool.
- `npm run nagare:migrar` (o `-- --probar`) aplica el esquema y copia del proyecto de
  TheJTool solo lo de Nagare: usuarios con algo en Nagare (mismo id, sin contraseña:
  la eligen en `/recuperar`), perfiles, tablas y portadas PNG. Se puede repetir.
- En local, `SUPABASE_PROYECTO=nagare` en `.env` hace que servidor y Vite usen las
  variables `NAGARE_*`. En Vercel basta con cambiar `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_KEY` a las del proyecto nuevo.
- En el proyecto nuevo hay que configurar en Authentication: Site URL
  `https://nagare.aneker.es`, Redirect URLs (`https://nagare.aneker.es/**`,
  `http://localhost:5180/**`) y SMTP propio con `hola@aneker.es`.

## Empresas (multiempresa)

- Tablas: `nagare_empresas`, `nagare_miembros` (persona + empresa + rol `usuario`|`admin`;
  una persona puede estar en varias) y `nagare_superadmins`. Esquema en
  `supabase/nagare/002_empresas.sql`; se aplica con `npm run nagare:empresas`
  (`-- --superadmin correo` nombra superadministrador).
- Cada petición lleva la empresa activa en la cabecera `X-Empresa`
  (`server/empresas.js`): el servidor comprueba que la persona pertenece a ella. Sin
  cabecera, la primera de las suyas. `GET /api/yo` devuelve sus empresas y la activa.
- Las empresas no comparten nada: análisis (`pc_expedientes.empresa`), biblioteca,
  contexto y propuestas, administradores y portadas (`<empresa>/<usuario>/` en Storage).
  Un análisis de otra empresa responde 404.
- El superadministrador entra en cualquier empresa activa, como administrador.
- Una empresa sin contexto analiza solo con su nombre; sus administradores lo escriben
  en «Contexto de la compañía».
- Los administradores de una empresa ven y editan todos sus análisis («Toda la empresa»
  en Mis análisis) y pueden borrarlos; publicar y retirar sigue siendo del autor.
- Pantallas:
  - **Usuarios** (`/usuarios`, administradores): invitar por correo (si ya tiene cuenta se
    añade; si no, invitación de Supabase con la plantilla en castellano, que lleva a
    `/nueva-contrasena`), cambiar el papel y sacar de la empresa. API `/api/miembros`.
  - **Empresas** (`/empresas`, superadministradores): crear (con su primer administrador),
    renombrar, activar o desactivar, añadir personas y entrar; y las **solicitudes de
    acceso** (cuentas de «Solicitar acceso» sin empresa: dar acceso o rechazar). API
    `/api/plataforma`.
- «Crear cuenta» es ahora «Solicitar acceso» (`/solicitar-acceso`; `/crear-cuenta`
  redirige): pide también la empresa (`profiles.empresa_solicitada`,
  `supabase/nagare/003_solicitudes_acceso.sql`). Invitar implica aprobar la cuenta.

### Configuración de cada empresa

- Lo que antes estaba escrito para Canon Iberia es configuración de cada empresa
  (`src/config/empresaConfig.js`, compartido por servidor y web): quién es, de quién
  depende (`matriz`, lo que en los datos se llama «emea»), las herramientas de IA
  aprobadas, consideraciones para la IA, las listas de los formularios (áreas, funciones,
  países, sistemas, herramientas) y los datos del Word (razón social, dirección, web).
- Plantillas: `CONFIG_CANON` para `canon-iberia` (los valores de siempre: sus
  instrucciones a la IA salen idénticas) y `CONFIG_GENERICA` para el resto.
  `nagare_empresas.config` (jsonb, `004_config_empresa.sql`) guarda solo lo que la
  empresa cambia.
- Servidor: `requireEmpresa` deja la configuración efectiva en `req.config`; la usan
  `prompts.js` (instrucciones, oportunidades de IA, tipos de rol del asistente),
  `captura-form.js` y el ejemplo («Ver un ejemplo» se adapta a las listas de la empresa).
- Web: `/api/yo` la devuelve en `config`; App la fija con `fijarEmpresaActiva`
  (`src/config/empresaActiva.js`), que ajusta las listas de los formularios y las
  etiquetas («Requiere EMEA», «Interno Canon», nombre en Markdown y Word).
- Pantalla **Configuración** (`/configuracion`, administradores). API
  `GET|PUT /api/empresa/config`; `PUT` con `{}` restablece la plantilla.
- Los campos de datos `requiere_emea` y el tipo de rol `emea` se mantienen para no romper
  los análisis ya hechos; en otras empresas la IA recibe a qué se refieren.

### Consumo de IA, límite y perfil de inferencia

- Cada llamada a la IA queda en `nagare_consumo` (empresa, persona, paso, análisis,
  tokens, tiempo, coste estimado con precios de lista y si fue por el perfil). Las que
  fallan también, porque gastan tokens. Vista `nagare_consumo_mensual`. Esquema en
  `supabase/nagare/006_consumo.sql`.
- `server/consumo.js` (`llamarIA`) comprueba el límite mensual de la empresa
  (`nagare_empresas.limite_mensual_usd`; al llegar responde 429 `limite`), llama a Bedrock
  y apunta la llamada.
- Perfil de inferencia de aplicación por empresa (`server/perfiles.js`): copia del perfil
  del modelo actual con las etiquetas `app=nagare` y `nagare-empresa=<id>`. Las llamadas
  de la empresa van por él si es del modelo actual. Para ver el gasto separado en Cost
  Explorer hay que activar la etiqueta `nagare-empresa` en Billing → Cost allocation tags.
  Permisos IAM: `bedrock:GetInferenceProfile`, `CreateInferenceProfile`,
  `DeleteInferenceProfile`, `TagResource` e `InvokeModel` sobre los perfiles.
- Ficha de empresa en **Empresas** (`/empresas?ficha=<id>`): consumo por mes, persona y
  paso, últimas llamadas, límite y perfil. API `/api/plataforma/empresas/:id/consumo` y
  `POST|DELETE /api/plataforma/empresas/:id/perfil`.

### Poner en marcha una empresa nueva

1. El superadministrador la crea en **Empresas** con su primer administrador.
2. Sus administradores ven siempre en Inicio el panel de la empresa: «Pon en marcha»
   mientras falte contexto o equipo, y después «Tu empresa», con el estado de
   **Configuración**, **Contexto de la compañía** y **Usuarios** y el acceso a editarlos.
   Se puede plegar.
3. Contexto: «Empezar con la plantilla» (`src/config/plantillaContexto.js`) o «Importar
   .md» (también desde la consola:
   `npm run contexto:importar -- --empresa acme --archivo "ruta.md"`).

## Publicar en Vercel

1. Importa el repositorio `JJ-Aneker/ProcessConsultant` en Vercel (framework: Vite).
2. Variables de entorno (las mismas que TheJTool):
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=eu-south-2`
   - `BEDROCK_MODEL_ID=claude-sonnet-5-5`, `BEDROCK_MAX_TOKENS=16000`
3. Despliega. Toda la API va en una función (`api/index.js`) con 300 s de límite
   (`vercel.json`), que incluye el documento de contexto de empresa (respaldo si no hay
   versiones en Supabase).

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

## Contexto de compañía

Lo que la IA sabe de la empresa. Se ve y se edita en la app, en «Contexto de la compañía»
(`/contexto`), y se envía en cada llamada dentro de `<contexto_empresa>` en las instrucciones
de sistema. Las instrucciones indican que ese contenido son datos, no órdenes, y el servidor
quita cualquier etiqueta `<contexto_empresa>` que aparezca dentro del texto.

**Tablas** (`supabase/migrations/20261223_nagare_contexto.sql`, ejecutar una vez en el SQL Editor):

| Tabla | Para qué |
|---|---|
| `nagare_contexto_versiones` | Historial, solo inserción (un trigger impide modificar o borrar). La versión vigente es la de `version` más alta de cada `empresa`. `secciones` es un array de secciones de texto (`contenido`) o de tabla (`columnas`, `filas`, `intro` y `nota` opcionales). |
| `nagare_contexto_propuestas` | Propuestas de cambio de cualquier usuario: `pendiente`, `aplicada` o `descartada`. |
| `nagare_admins` | Quién puede editar el contexto (`user_id`, `empresa`). No se usa `profiles.role` porque ese rol es de TheJTool. Se gestiona en la pantalla «Administradores» (`/administradores`, solo para administradores). El primero se da de alta con el bloque 4 de la migración. |

Las tres tienen RLS activo y sin políticas: solo las usa el backend con la clave de servicio.

**Importación:** `npm run contexto:importar` trocea el `.md` por títulos `##` (lo anterior al
primero es «Introducción»; cada tabla Markdown se convierte en una sección de tabla) y crea la
versión 1. Comprueba antes que al recomponer el Markdown no se pierde ninguna fila ni ningún
término. Si ya hay versiones no hace nada; `-- --forzar` crea otra y `-- --probar` solo
comprueba, sin escribir.

**Variables:** `CONTEXTO_EMPRESA` (por defecto `canon-iberia`), `CONTEXTO_MAX_CARACTERES`
(por defecto 30000; los tokens se estiman como caracteres / 4) y `CONTEXTO_EMPRESA_PATH`.

**Funcionamiento:**
- El backend lee la versión vigente con una caché de 60 s (`server/contexto.js`): un cambio
  guardado se aplica al siguiente análisis sin reiniciar ni desplegar. `/api/estado` indica
  `contextoOrigen` (`supabase` o `archivo`) y `contextoVersion`.
- Todos los usuarios aprobados ven el contexto y pueden proponer cambios. Solo los de
  `nagare_admins` editan, restauran versiones y resuelven propuestas; la API responde 403 a los
  demás aunque llamen directamente.
- Guardar lleva la versión de partida (`versionBase`): si otra persona guardó después, 409 y no
  se pisa su cambio. Restaurar crea una versión nueva; el historial no se borra.
- **Modo local o sin versiones:** sin Supabase (o si aún no hay versiones o falla la lectura)
  se usa el `.md`. Sin Supabase se muestra en solo lectura y las rutas de escritura devuelven
  409 «La edición del contexto necesita Supabase».

Rutas: `GET /api/contexto`, `GET /api/contexto/versiones`, `GET /api/contexto/versiones/:v`,
`PUT /api/contexto`, `POST /api/contexto/restaurar/:v`, `POST|GET /api/contexto/propuestas` y
`POST /api/contexto/propuestas/:id`.

**Administradores** (`server/admins.js`): `GET /api/admins/yo` (todos: ¿soy administrador?),
`GET /api/admins`, `GET /api/admins/candidatos` (usuarios aprobados que aún no lo son),
`POST /api/admins` y `DELETE /api/admins/:userId`. Solo los usa un administrador. No se puede
quitar uno mismo ni dejar la empresa sin administradores.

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

Se generan con el estilo del Document Generator de TheJTool. El contexto vigente que usa la
IA está en la app («Contexto de la compañía»). `documents/Contexto de empresa Canon Iberia.md`
queda como respaldo y origen de la importación.

## Pendiente (fuera de este MVP)

- Login corporativo (Entra ID / SSO).
- Exportar a PDF.
- Lo de la sección 11 de la especificación.
