-- ============================================================================
-- Nagare · Varias empresas (plan multiempresa, fase 1)
--
-- - nagare_empresas: cada empresa cliente. Se crean a mano (de momento).
-- - nagare_miembros: quién pertenece a cada empresa y con qué papel. Una persona
--   puede estar en varias (por ejemplo, un consultor externo).
-- - nagare_superadmins: quien gestiona la plataforma (empresas y miembros). Puede
--   entrar en cualquier empresa activa, como administrador.
-- - Cada análisis pertenece a una empresa (pc_expedientes.empresa). Las empresas no
--   comparten nada: análisis, biblioteca, contexto, propuestas y portadas van aparte.
--
-- Se puede ejecutar varias veces. Lo aplica `npm run nagare:empresas`.
-- ============================================================================

-- 1) Empresas -----------------------------------------------------------------
create table if not exists public.nagare_empresas (
  id         text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 60),
  nombre     text not null check (char_length(nombre) between 2 and 120),
  activa     boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.nagare_empresas enable row level security;

insert into public.nagare_empresas (id, nombre)
values ('canon-iberia', 'Canon Iberia')
on conflict (id) do nothing;

-- 2) Miembros -----------------------------------------------------------------
create table if not exists public.nagare_miembros (
  user_id    uuid not null references auth.users (id) on delete cascade,
  empresa    text not null references public.nagare_empresas (id) on delete cascade,
  rol        text not null default 'usuario' check (rol in ('usuario', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, empresa)
);

create index if not exists nagare_miembros_empresa_idx on public.nagare_miembros (empresa, rol);

alter table public.nagare_miembros enable row level security;

-- 3) Superadministradores -----------------------------------------------------
create table if not exists public.nagare_superadmins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.nagare_superadmins enable row level security;

-- 4) Cada análisis, de una empresa --------------------------------------------
alter table public.pc_expedientes
  add column if not exists empresa text references public.nagare_empresas (id);

update public.pc_expedientes set empresa = 'canon-iberia' where empresa is null;

-- Mientras haya código antiguo publicado (que no manda la empresa), los nuevos van a
-- Canon Iberia. El código nuevo siempre la indica.
alter table public.pc_expedientes alter column empresa set default 'canon-iberia';
alter table public.pc_expedientes alter column empresa set not null;

create index if not exists pc_expedientes_empresa_idx
  on public.pc_expedientes (empresa, tipo, updated_at desc);

-- 5) El contexto y las propuestas, enlazados a la empresa ---------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'nagare_contexto_versiones_empresa_fk') then
    alter table public.nagare_contexto_versiones
      add constraint nagare_contexto_versiones_empresa_fk
      foreign key (empresa) references public.nagare_empresas (id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'nagare_contexto_propuestas_empresa_fk') then
    alter table public.nagare_contexto_propuestas
      add constraint nagare_contexto_propuestas_empresa_fk
      foreign key (empresa) references public.nagare_empresas (id);
  end if;
end $$;

-- 6) Datos iniciales ----------------------------------------------------------
-- Todos los usuarios aprobados de hoy son de Canon Iberia; los administradores del
-- contexto (nagare_admins) pasan a ser administradores de la empresa.
-- Solo la primera vez (Canon Iberia sin miembros): al repetirlo, las cuentas aprobadas de
-- otras empresas no deben entrar en Canon Iberia.
insert into public.nagare_miembros (user_id, empresa, rol)
select p.user_id, 'canon-iberia', 'usuario'
from public.profiles p
where p.approved
  and not exists (select 1 from public.nagare_miembros m where m.empresa = 'canon-iberia')
on conflict (user_id, empresa) do nothing;

do $$
begin
  if to_regclass('public.nagare_admins') is not null then
    insert into public.nagare_miembros (user_id, empresa, rol)
    select a.user_id, a.empresa, 'admin' from public.nagare_admins a
    on conflict (user_id, empresa) do update set rol = 'admin';
  end if;
end $$;

-- nagare_admins se borra en 005, cuando el código publicado ya no la use.

-- Comprobación:
-- select e.nombre, u.email, m.rol from nagare_miembros m
--   join nagare_empresas e on e.id = m.empresa join auth.users u on u.id = m.user_id order by 1, 3, 2;
