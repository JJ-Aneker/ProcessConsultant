-- ============================================================================
-- Nagare · Contexto de compañía editable (mejora 8, etapas 1 y 2)
-- Mismo proyecto Supabase que TheJTool. Ejecutar una vez en Supabase → SQL Editor.
--
-- Solo escribe y lee el backend con la clave de servicio. RLS activo y sin políticas:
-- con la clave pública nadie puede leer ni escribir estas tablas.
-- La columna «empresa» deja preparada la etapa 3 (varias empresas).
-- ============================================================================

-- 1) Historial de versiones del contexto (solo inserción).
--    La versión vigente de cada empresa es la de «version» más alta.
create table if not exists public.nagare_contexto_versiones (
  id               uuid primary key default gen_random_uuid(),
  empresa          text not null default 'canon-iberia',
  version          int  not null check (version > 0),
  secciones        jsonb not null check (jsonb_typeof(secciones) = 'array'),
  comentario       text check (comentario is null or char_length(comentario) <= 300),
  creado_por       uuid references auth.users (id) on delete set null,
  creado_por_email text,
  created_at       timestamptz not null default now(),
  unique (empresa, version)
);

create index if not exists nagare_contexto_versiones_vigente_idx
  on public.nagare_contexto_versiones (empresa, version desc);

-- El historial no se borra ni se modifica nunca: restaurar crea una versión nueva
create or replace function public.nagare_contexto_inmutable()
returns trigger language plpgsql as $$
begin
  raise exception 'El historial del contexto no se puede modificar ni borrar';
end $$;

drop trigger if exists nagare_contexto_versiones_inmutable on public.nagare_contexto_versiones;
create trigger nagare_contexto_versiones_inmutable
  before update or delete on public.nagare_contexto_versiones
  for each row execute function public.nagare_contexto_inmutable();

-- 2) Propuestas de cambio de cualquier usuario aprobado
create table if not exists public.nagare_contexto_propuestas (
  id                  uuid primary key default gen_random_uuid(),
  empresa             text not null default 'canon-iberia',
  seccion_id          text not null,
  texto               text not null check (char_length(texto) between 3 and 4000),
  propuesto_por       uuid references auth.users (id) on delete set null,
  propuesto_por_email text,
  estado              text not null default 'pendiente'
                      check (estado in ('pendiente', 'aplicada', 'descartada')),
  created_at          timestamptz not null default now(),
  resuelto_por        uuid references auth.users (id) on delete set null,
  resuelto_at         timestamptz
);

create index if not exists nagare_contexto_propuestas_estado_idx
  on public.nagare_contexto_propuestas (empresa, estado, created_at desc);

-- 3) Administradores del contexto de Nagare.
--    No se usa profiles.role porque ese rol es de TheJTool (lo comparten las dos apps).
create table if not exists public.nagare_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  empresa    text not null default 'canon-iberia',
  created_at timestamptz not null default now()
);

alter table public.nagare_contexto_versiones  enable row level security;
alter table public.nagare_contexto_propuestas enable row level security;
alter table public.nagare_admins              enable row level security;

-- 4) Alta de administradores: cambia la lista de correos y ejecuta este bloque
--    (también sirve más adelante para añadir otros). Los que no existan se ignoran.
insert into public.nagare_admins (user_id, empresa)
select u.id, 'canon-iberia'
from auth.users u
where lower(u.email) in (
  'cambia-esto@ejemplo.com'
)
on conflict (user_id) do nothing;

-- Comprobación: quién es administrador
-- select a.user_id, u.email, a.empresa from public.nagare_admins a join auth.users u on u.id = a.user_id;
