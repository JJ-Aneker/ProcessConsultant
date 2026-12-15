-- ============================================================================
-- TheJ Process Consultant · Analizador de procesos
-- Tabla de análisis (expedientes). Mismo proyecto Supabase que TheJTool.
-- Ejecutar una vez en Supabase → SQL Editor.
-- ============================================================================

create table if not exists public.pc_expedientes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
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

-- El backend usa la clave de servicio, pero se deja RLS activo por seguridad:
-- con la clave pública cada usuario solo vería lo suyo.
alter table public.pc_expedientes enable row level security;

drop policy if exists "pc_expedientes_own" on public.pc_expedientes;
create policy "pc_expedientes_own" on public.pc_expedientes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
