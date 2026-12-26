-- Nagare · 004 · Configuración de cada empresa (plan multiempresa, fase 3)
--
-- Lo que antes estaba escrito para Canon Iberia (de quién depende, qué IA tiene aprobada,
-- las listas de áreas, funciones, países, sistemas y herramientas, la razón social del Word)
-- pasa a ser configuración de cada empresa.
--
-- La columna guarda solo lo que la empresa cambia: lo que no está, sale de su plantilla
-- (src/config/empresaConfig.js: CONFIG_CANON para canon-iberia, CONFIG_GENERICA para el
-- resto). Por eso Canon Iberia queda con '{}' y sigue exactamente igual.
--
-- Claves: descripcion, matriz, herramientasIa, razonSocial, direccion, web, interno (textos)
--         consideraciones, areas, funciones, paises, sistemas, herramientas (listas de textos)
--
-- Se puede aplicar antes de publicar el código: la versión anterior no la lee.

alter table nagare_empresas add column if not exists config jsonb not null default '{}'::jsonb;

alter table nagare_empresas drop constraint if exists nagare_empresas_config_objeto;
alter table nagare_empresas add constraint nagare_empresas_config_objeto check (jsonb_typeof(config) = 'object');
