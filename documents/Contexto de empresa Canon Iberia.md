# Contexto de empresa: Canon Iberia

<!--
RESPALDO. La versión vigente del contexto está en la app: «Contexto de la compañía» (/contexto),
con historial de versiones en Supabase (nagare_contexto_versiones). Este archivo solo se usa
cuando no hay Supabase o aún no hay versiones, y es el origen de «npm run contexto:importar».
Los cambios hechos en la app no se copian aquí: descarga el .md desde la app si lo necesitas.
-->

Dec 14, 2026 · @JJ

## Para qué sirve

Este documento da al analizador de procesos el contexto de Canon Iberia, para que sus diagnósticos hablen de esta empresa y no de una pyme genérica. Se carga como conocimiento base antes de analizar cualquier proceso.

- **Quién usa el analizador:** empleados clave y responsables de área que necesitan analizar sus procesos.
- **Ámbito:** Canon Iberia, es decir, Canon España y Canon Portugal.
- **Fuentes:** información pública (webs de Canon y prensa sectorial) más lo que aportan los propios usuarios. Lo marcado como pendiente debe completarse con información interna.

## Qué es Canon Iberia

Canon Iberia es la organización nacional de ventas (NSO) de Canon para España y Portugal: vende, comercializa y da servicio, pero no fabrica ni investiga. Agrupa dos sociedades con una sola dirección.

| Sociedad | Sede | Papel |
| --- | --- | --- |
| Canon España, S.A.U. | Avenida de Europa 6, La Moraleja, Alcobendas (Madrid) | Sede de Iberia y Open Innovation Center para clientes ([fuente](https://www.interempresas.net/Graficas/659268-La-Comunidad-de-Madrid-visita-la-sede-central-de-Canon-en-Japon.html)) |
| Canon Portugal, S.A. | Lagoas Park, Porto Salvo, Oeiras (Lisboa) | Mercado portugués ([fuente](https://empresite.jornaldenegocios.pt/CANON-PORTUGAL.html)) |

**Cómo encaja en el grupo:**

1. **Canon Inc. (Japón):** organiza el negocio en cuatro grupos por industria: impresión, imagen, médico e industrial ([Canon Story](https://Global.Canon/en/corporate/pdf/pdf/canon-story-2023-2024-e.pdf)).
2. **Canon EMEA (Canon Europe Ltd., Londres, y Canon Europa N.V., Amstelveen):** gestiona ventas y marketing de Europa, Oriente Medio y África, y aporta en torno a una cuarta parte de los ingresos mundiales ([Canon Europe](https://canon-europe.com/about_us/corporate-information)).
3. **NSO (Canon Iberia):** ejecuta en el país las estrategias de las unidades de negocio europeas.

**Consecuencia para los procesos:** la organización es matricial. Por ejemplo, la dirección financiera de Iberia reporta a la vicepresidencia de Finanzas de Canon EMEA ([fuente](https://www.alimarket.es/electro/noticia_amp/385138/elena-bernal--nueva-directora-financiera-para-canon-iberia)), y el equipo legal de Iberia forma parte del equipo legal de EMEA ([fuente](https://www.legal500.com/gc-powerlist/?p=14368)). Muchos procesos tienen un dueño local y una norma o un sistema europeo.

## Áreas de negocio: ITCG e IPSG

El negocio se reparte en dos grandes grupos con clientes, canales y ritmos distintos. Un mismo tipo de proceso (por ejemplo, gestionar un pedido) puede funcionar de forma muy diferente en cada uno.

|  | ITCG | IPSG |
| --- | --- | --- |
| Nombre | Imaging Technologies & Communications Group | Integrated Printing & Services Group (antes Digital Printing & Solutions, renombrado en enero de 2026) ([fuente](https://www.canon-europe.com/press-centre/press-releases/2026/01/canon-emea-appoints-peter-saak-to-lead-integrated-printing-services-group/)) |
| Cliente principal | Consumidor y profesional de la imagen (B2C) | Empresas y administraciones (B2B) |
| Oferta | Cámaras EOS y objetivos RF, compactas, vídeo y cámaras PTZ, impresoras domésticas y fotográficas, escáneres, cámaras de red ([canon.es](https://canon.es/ctc.html)) | Impresión de oficina (multifunción), impresión de producción, gran formato, software (uniFLOW, Therefore) y servicios gestionados y profesionales ([Canon Europe](https://canon-europe.com/business/services/software-as-a-service)) |
| Cómo llega al cliente | Distribuidores, mayoristas y grandes superficies de electrónica, más la tienda online propia | Venta directa (incluidas grandes cuentas) y red de partners y mayoristas especializados |
| Rasgos típicos de sus procesos | Volumen alto, campañas y promociones, inventario y logística, devoluciones y garantías | Ciclo de venta largo, ofertas y contratos, instalación, contratos de servicio, proyectos de software |

Según la prensa, ITCG busca abrirse a nuevos sectores verticales con línea completa de producto ([fuente](https://www.alimarket.es/electro/noticia_amp/353754/juan-felipe-obreo--nuevo-country-director-de-itcg-de-canon-en-iberia)), e IPSG une la tecnología de impresión con servicios de valor añadido para la gestión documental ([fuente](https://www.digitalprintermag.co.uk/?p=129411)).

## Funciones transversales

Además de ITCG e IPSG hay funciones de soporte. Algunas están dentro de cada área de negocio y otras dan servicio a las dos. La columna de ejemplos orienta al analizador; la lista real debe confirmarse con cada área.

| Función | Qué cubre (orientativo) | Procesos típicos a analizar |
| --- | --- | --- |
| Ventas | Responsabilidad comercial: oportunidades, ofertas y cierre de ventas. Se apoya en **Sales Administration** y en **Preventa**. Trabaja en SFDC y CPQ | Preparación de ofertas, aprobación de precios y descuentos, configuración técnica, previsión de ventas |
| Business Operations | Parte administrativa y operación de los sistemas: del pedido a la factura en el ERP (Oracle R12) | Alta de pedidos en el ERP, facturación |
| Finance | Contabilidad, control de gestión, tesorería, reporting a EMEA. Incluye el departamento **Bid Center** | Facturación, cierre mensual, aprobación de gastos, cobros |
| Bid Center (departamento de Finance) | Apoyo a Ventas en operaciones especiales: Tender, licitaciones con pliegos y RFP complejas. Incluye las tareas de **Tender Desk**: pedir y gestionar las ayudas económicas de EMEA (fondos Tender) para operaciones concretas | Preparación de respuestas a pliegos y RFP, solicitud y seguimiento de ayudas Tender a EMEA, coordinación de la oferta con Ventas, Preventa y Legal |
| RRHH | Personas, selección, formación | Contratación, onboarding, evaluación, bajas |
| Service | Servicio técnico y soporte a clientes B2B y B2C | Incidencias, intervenciones in situ, reparaciones, garantías |
| Legal y cumplimiento | Contratos, propiedad intelectual, protección de datos | Revisión de contratos, revisión legal de pliegos y licitaciones públicas |
| Marketing | Campañas, marca, eventos, canal | Lanzamientos, campañas, gestión de leads |
| Supply chain y logística | Stock, almacén, transporte | Reposición, envíos, devoluciones |
| IT | Sistemas internos y puesto de trabajo | Altas de usuario, peticiones de cambio |
| Sostenibilidad | Impacto ambiental y reporting ESG | Recogida de datos ambientales, informes |

## Rasgos que afectan a los procesos

El analizador debe tener en cuenta estas condiciones antes de proponer cambios, porque limitan lo que un responsable local puede decidir.

- **Doble dependencia (local y EMEA):** un cambio en un proceso puede necesitar visto bueno europeo, sobre todo si toca sistemas, políticas o reporting comunes.
- **Dos países, una organización:** idioma, fiscalidad, legislación laboral y clientes distintos en España y Portugal. Un proceso único puede necesitar variantes por país.
- **Dos modelos de negocio:** B2C (volumen, canal, campañas) y B2B (contratos, proyectos, servicio). No se deben trasladar soluciones de uno a otro sin adaptarlas.
- **Peso del canal:** gran parte de la actividad pasa por partners, distribuidores y mayoristas. Muchos procesos tienen pasos fuera de Canon que no se controlan directamente.
- **Sistemas corporativos:** existen herramientas comunes de grupo que el área no puede cambiar por su cuenta. Las mejoras deben buscar primero lo que ya ofrecen esas herramientas.
- **Herramientas de IA permitidas:** el uso de IA en producción debe ajustarse a las herramientas aprobadas por la empresa (actualmente Microsoft Copilot).
- **Gestión documental y flujos de trabajo:** el gestor documental y de workflows de la empresa es **Therefore**, no SharePoint. Las mejoras que impliquen archivar documentos, aprobaciones o flujos documentales deben proponerse primero en Therefore.
- **Cultura corporativa:** la filosofía de Canon es Kyosei, «vivir y trabajar juntos por el bien común», con foco en sostenibilidad ([fuente](https://www.zawya.com/en/press-release/companies-news/canon-emea-appoints-peter-saak-to-lead-integrated-printing-and-services-group-bwoqlrs9)).

## Sistemas conocidos

| Sistema | Para qué se usa |
| --- | --- |
| SFDC (Salesforce) | CRM del área de Ventas. Aquí se registran y trabajan las oportunidades y se preparan las ofertas a cliente. |
| CPQ | Herramienta del área de Ventas. Cuando una oportunidad pasa a ser venta, se transfiere de SFDC a CPQ, donde se suelen hacer las aprobaciones de producto y precio. |
| Oracle R12 | ERP. Lo opera Business Operations: la parte administrativa desde el pedido hasta la factura. |
| Therefore | Gestor documental y de flujos de trabajo de la empresa (en lugar de SharePoint). |
| Oracle MDM (Master Data Management) | Alta y mantenimiento de los datos maestros: clientes, proveedores, artículos, etc. Hay equipos de MDM distintos para IPSG y para ITCG, porque cada área de negocio tiene sus propios clientes y productos. Los demás sistemas (SFDC, CPQ, Oracle R12) trabajan con estos maestros. |
| Oracle Demantra | Planificación de la demanda (previsiones de venta). Lo usa sobre todo Business Planning y también los PBD (Product Business Developers) de Marketing de producto, principalmente en el negocio ITCG. |

**Orden del ciclo comercial:**

1. **Ventas (SFDC):** oportunidad y oferta al cliente.
2. **Ventas (CPQ):** la oportunidad se gana y pasa a venta; aprobaciones de producto y precio.
3. **Business Operations (Oracle R12):** pedido, gestión administrativa y factura.

**Datos maestros:** antes de vender a un cliente nuevo, comprar a un proveedor nuevo o vender un artículo nuevo, el maestro tiene que existir en Oracle MDM. El alta la hace el equipo de MDM del área de negocio que corresponda (IPSG o ITCG), así que un maestro que falta o está mal puede bloquear o retrasar los procesos comerciales y administrativos.

Ventas es responsable de la venta y cuenta con el apoyo de Sales Administration y de Preventa. En las operaciones especiales (Tender, pliegos, RFP complejas) interviene además **Bid Center**, un departamento de Finance que coordina la respuesta y, cuando hace falta, pide a EMEA una ayuda económica con fondos Tender (tareas de Tender Desk). Business Operations no vende: se encarga de la parte administrativa y de operar con los sistemas.

## Glosario

| Término | Significado |
| --- | --- |
| NSO | National Sales Organization: filial de ventas de un país o región (aquí, Canon Iberia) |
| EMEA | Europa, Oriente Medio y África: la región de Canon de la que depende Iberia |
| ITCG | Imaging Technologies & Communications Group: negocio de imagen, sobre todo B2C |
| IPSG | Integrated Printing & Services Group: negocio de impresión, software y servicios B2B |
| B2B / B2C | Venta a empresas / venta a consumidor |
| MFP | Equipo multifunción de oficina (imprime, copia, escanea) |
| LFP | Large Format Printing: impresión de gran formato |
| Partner / canal | Empresa externa que revende o da servicio con productos Canon |
| uniFLOW | Software de Canon para gestionar impresión y escaneo |
| Therefore | Software de Canon de gestión documental y flujos de trabajo; es el gestor documental y de workflows que usa la propia empresa |
| SFDC | Salesforce, el CRM: oportunidades y ofertas |
| CPQ | Configure, Price, Quote: recibe de SFDC las oportunidades ganadas; aprobaciones de producto y precio |
| Oracle R12 | ERP de la empresa: del pedido a la factura (Business Operations) |
| MDM | Master Data Management (Oracle): alta y mantenimiento de maestros de clientes, proveedores y artículos; equipos separados para IPSG e ITCG |
| Demantra | Oracle Demantra: planificación de la demanda y previsiones de venta; lo usan sobre todo Business Planning y los PBD de Marketing de producto, principalmente en ITCG |
| Business Planning | Equipo que planifica la demanda y las previsiones de venta (principal usuario de Demantra) |
| PBD | Product Business Developer: responsable de negocio de producto en Marketing de producto, sobre todo en ITCG; también trabaja con Demantra |
| Sales Administration | Equipo de apoyo administrativo al área de Ventas |
| Preventa | Equipo técnico de apoyo a Ventas: configuraciones y soluciones para las ofertas |
| Bid Center | Departamento de Finance que apoya a Ventas en operaciones especiales (Tender, pliegos, RFP complejas). En otras empresas se le llama Deal Desk |
| Tender Desk | Tareas del Bid Center para pedir y gestionar ayudas económicas de EMEA (fondos Tender) a operaciones concretas |
| Tender | Operación especial, normalmente grande o competida, que puede recibir una ayuda económica de EMEA |
| Pliego | Documento de condiciones de una licitación (pública o privada) al que hay que responder |
| RFP | Request for Proposal: petición formal de propuesta de un cliente |
| Kyosei | Filosofía corporativa de Canon |

## Pendiente de completar con información interna

La web no cuenta cómo funciona Canon Iberia por dentro. Para que el analizador sea preciso, faltan estos datos:

- [ ] Organigrama actual de Iberia: direcciones, áreas dentro de ITCG e IPSG y funciones compartidas
- [ ] Plantilla aproximada por área y por país
- [ ] Sistemas principales (servicio técnico, RRHH…) y quién los gobierna (Iberia o EMEA). Ya conocidos: SFDC, CPQ, Oracle R12, Oracle MDM, Oracle Demantra y Therefore (ver «Sistemas conocidos»)
- [ ] Indicadores (KPI) clave de cada área
- [ ] Políticas internas que limitan los cambios (compras, aprobaciones, seguridad de la información)
- [ ] Lista de procesos críticos por área, como punto de partida del análisis
- [ ] Términos y siglas internas que usa la gente en el día a día

## Fuentes

Información pública consultada el 14/12/2026: webs de Canon Europe, Canon España y Canon Global, y prensa sectorial (Alimarket, Interempresas, Digital Printer, Legal 500, Executive Digest). Los enlaces están junto a cada dato.
