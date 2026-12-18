-- ============================================================================
-- Nagare · Solicitudes de demo (formulario público /solicitar-demo)
-- Mismo proyecto Supabase que TheJTool. Ejecutar una vez en Supabase → SQL Editor.
--
-- Solo escribe el backend (POST /api/demo) con la clave de servicio. RLS activo y sin
-- políticas: con la clave pública nadie puede leer ni escribir esta tabla.
-- ============================================================================

create table if not exists public.nagare_solicitudes_demo (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  nombre           text not null check (char_length(nombre) between 2 and 120),
  empresa          text not null check (char_length(empresa) between 2 and 160),
  email            text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono         text check (telefono is null or char_length(telefono) <= 30),
  mensaje          text check (mensaje is null or char_length(mensaje) <= 1000),
  acepta_privacidad boolean not null default false,
  origen           text,                        -- página desde la que se envió
  ip_hash          text,                        -- huella de la IP (sha-256), no la IP
  user_agent       text,
  -- Seguimiento del envío de correos y de la gestión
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
