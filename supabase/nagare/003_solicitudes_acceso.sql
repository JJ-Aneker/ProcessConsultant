-- ============================================================================
-- Nagare · Solicitudes de acceso (plan multiempresa, fase 4)
--
-- «Crear cuenta» pasa a «Solicitar acceso»: quien se registra indica su empresa y
-- queda pendiente (sin aprobar y sin empresa) hasta que un superadministrador o un
-- administrador de su empresa le da acceso. Las invitaciones entran ya aprobadas.
--
-- Se puede ejecutar varias veces. Lo aplica `npm run nagare:empresas`.
-- ============================================================================

alter table public.profiles
  add column if not exists empresa_solicitada text
  check (empresa_solicitada is null or char_length(empresa_solicitada) <= 160);

-- Alta automática del perfil: también guarda la empresa que indicó al solicitar acceso
create or replace function public.nagare_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, name, surname, empresa_solicitada)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'surname', ''),
    nullif(left(new.raw_user_meta_data ->> 'empresa', 160), '')
  )
  on conflict (user_id) do nothing;
  return new;
end $$;
