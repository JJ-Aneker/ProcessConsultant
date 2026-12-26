// Plantilla para empezar el contexto de una empresa nueva (fase 5 del plan multiempresa).
// Son preguntas: el administrador las sustituye por las respuestas antes de guardar. Lo
// que se guarda se envía a la IA en cada análisis, así que mejor corto y concreto.
// Las listas de los formularios y las herramientas de IA aprobadas van en «Configuración».

export const plantillaContexto = (nombre) => `# Contexto de ${nombre}

## A qué se dedica

Sustituye estas preguntas por las respuestas, en pocas líneas:

- ¿Qué vende o qué servicio presta la empresa, y a quién?
- ¿Cuántas personas trabajan, en qué países o sedes?
- ¿Depende de un grupo o de una casa matriz? ¿Qué decide ella y qué la empresa?

## Cómo se organiza

- Las áreas o departamentos principales y de qué se ocupa cada uno.
- Quién aprueba qué: descuentos, compras, contrataciones, excepciones.

## Áreas y funciones

| Área o función | Qué hace | Procesos clave |
| --- | --- | --- |
| Comercial | Ejemplo: vende a empresas a través de comerciales y distribuidores | Ofertas, pedidos |
| Administración | | Facturación, cobros |

## Sistemas

| Sistema | Para qué se usa | Quién lo usa |
| --- | --- | --- |
| ERP | Ejemplo: pedidos, facturación y stock | Administración, almacén |
| CRM | | Comercial |

## Clientes y canal

- Tipos de cliente (empresas, particulares, administración pública…) y cómo llegan.
- Si se vende a través de distribuidores o partners, qué hacen ellos y qué la empresa.

## Normas y restricciones

- Normas del grupo, de clientes o legales que condicionan los procesos (protección de datos, calidad, auditorías…).
- Lo que no se puede cambiar: sistemas corporativos, contratos, convenios.

## Glosario

| Término | Significado |
| --- | --- |
| Ejemplo: OT | Orden de trabajo |
`
