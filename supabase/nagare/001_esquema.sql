-- ============================================================================
-- Nagare · Esquema del proyecto Supabase PROPIO (separado de TheJTool)
--
-- Reúne en un solo archivo lo que en el proyecto de TheJTool estaba repartido en
-- supabase/migrations/ (análisis, solicitudes de demo, contexto y administradores),
-- más lo que antes ponía TheJTool: la tabla de perfiles y su alta automática.
--
-- Se puede ejecutar varias veces sin romper nada. Lo aplica el script
-- `npm run nagare:migrar` (o se pega en Supabase → SQL Editor).
--
-- Solo lee y escribe el backend, con la clave de servicio. RLS activo en todas las
-- tablas: con la clave pública nadie ve nada, salvo su propio perfil y sus análisis.
-- ============================================================================

-- 1) Perfiles ---------------------------------------------------------------
--    Uno por usuario de auth.users. «approved» decide si puede entrar en la app.
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  name       text,
  surname    text,
  approved   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_propio" on public.profiles;
create policy "profiles_propio" on public.profiles
  for select using (user_id = auth.uid());

-- Alta automática del perfil (sin aprobar) cuando alguien crea su cuenta.
-- El nombre y los apellidos llegan en los metadatos de signUp (CrearCuenta.jsx).
create or replace function public.nagare_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, name, surname)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'surname', '')
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists nagare_nuevo_usuario on auth.users;
create trigger nagare_nuevo_usuario
  after insert on auth.users
  for each row execute function public.nagare_nuevo_usuario();

-- ¿Está aprobada la cuenta? La llama la pantalla de entrar (Entrar.jsx) con la clave
-- pública, justo después de iniciar sesión. Solo responde por la propia cuenta.
create or replace function public.is_user_approved(user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select p.approved from public.profiles p
    where p.user_id = is_user_approved.user_id and p.user_id = auth.uid()
  ), false)
$$;

revoke all on function public.is_user_approved(uuid) from public, anon;
grant execute on function public.is_user_approved(uuid) to authenticated;

-- 2) Análisis (expedientes) -------------------------------------------------
create table if not exists public.pc_expedientes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  autor       text,
  tipo        text not null default 'completo'
              check (tipo in ('completo', 'documentar', 'diagnostico', 'optimizar', 'control')),
  estado      text not null default 'borrador'
              check (estado in ('borrador', 'en_curso', 'completado')),
  datos       jsonb not null default '{}'::jsonb,
  resultados  jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists pc_expedientes_user_idx
  on public.pc_expedientes (user_id, tipo, updated_at desc);

alter table public.pc_expedientes enable row level security;

drop policy if exists "pc_expedientes_own" on public.pc_expedientes;
create policy "pc_expedientes_own" on public.pc_expedientes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 3) Solicitudes de demo (formulario público /solicitar-demo) ---------------
create table if not exists public.nagare_solicitudes_demo (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  nombre           text not null check (char_length(nombre) between 2 and 120),
  empresa          text not null check (char_length(empresa) between 2 and 160),
  email            text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono         text check (telefono is null or char_length(telefono) <= 30),
  mensaje          text check (mensaje is null or char_length(mensaje) <= 1000),
  acepta_privacidad boolean not null default false,
  origen           text,
  ip_hash          text,
  user_agent       text,
  correo_confirmacion boolean not null default false,
  correo_aviso        boolean not null default false,
  error_correo        text,
  estado           text not null default 'nueva'
                   check (estado in ('nueva', 'contactada', 'agendada', 'hecha', 'descartada')),
  notas            text
);

create index if not exists nagare_solicitudes_demo_fecha_idx
  on public.nagare_solicitudes_demo (created_at desc);
create index if not exists nagare_solicitudes_demo_email_idx
  on public.nagare_solicitudes_demo (lower(email), created_at desc);

alter table public.nagare_solicitudes_demo enable row level security;

-- 4) Contexto de compañía ---------------------------------------------------
--    Historial solo de inserción: la versión vigente es la de «version» más alta.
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

create or replace function public.nagare_contexto_inmutable()
returns trigger language plpgsql as $$
begin
  raise exception 'El historial del contexto no se puede modificar ni borrar';
end $$;

drop trigger if exists nagare_contexto_versiones_inmutable on public.nagare_contexto_versiones;
create trigger nagare_contexto_versiones_inmutable
  before update or delete on public.nagare_contexto_versiones
  for each row execute function public.nagare_contexto_inmutable();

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

-- 5) Administradores del contexto -------------------------------------------
create table if not exists public.nagare_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  empresa    text not null default 'canon-iberia',
  created_at timestamptz not null default now()
);

alter table public.nagare_contexto_versiones  enable row level security;
alter table public.nagare_contexto_propuestas enable row level security;
alter table public.nagare_admins              enable row level security;

-- 6) Portadas de documento (Storage) ----------------------------------------
--    Bucket público, una carpeta por usuario. Mismo nombre que en TheJTool para no
--    cambiar el código.
insert into storage.buckets (id, name, public)
values ('document-uploads', 'document-uploads', true)
on conflict (id) do nothing;
