-- Nagare · 005 · Quita la tabla antigua de administradores
--
-- nagare_admins (un único grupo de administradores del contexto) se sustituyó por el papel
-- «admin» de nagare_miembros (002_empresas.sql copió sus filas). El código publicado desde
-- la fase 2 del plan multiempresa ya no la usa.
--
-- Aplicar SOLO después de publicar ese código: la versión anterior aún la lee.

drop table if exists nagare_admins;
