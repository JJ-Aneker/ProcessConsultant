-- Nagare · 006 · Consumo de IA por empresa, límite mensual y perfil de inferencia
--
-- - nagare_consumo: una fila por llamada a la IA (paso del análisis, herramienta o asistente):
--   quién, de qué empresa, tokens, tiempo y coste estimado en USD con los precios de lista.
--   No guarda el contenido de la llamada. Las que fallan también cuentan: gastan tokens.
-- - nagare_empresas.limite_mensual_usd: al llegar, la IA deja de responder en esa empresa
--   hasta el mes siguiente (null: sin límite).
-- - nagare_empresas.perfil_inferencia: perfil de inferencia de aplicación de Bedrock
--   (ARN) con la etiqueta nagare-empresa=<id>. Las llamadas de la empresa van por él y en la
--   factura de AWS su gasto sale separado. perfil_modelo: modelo con el que se creó.
-- Solo los lee y escribe el servidor (clave de servicio): RLS activado y sin políticas.

create table if not exists public.nagare_consumo (
  id bigint generated always as identity primary key,
  empresa text not null references public.nagare_empresas(id) on delete cascade,
  user_id uuid,
  email text,
  paso text not null,
  expediente_id uuid,
  modelo text not null,
  perfil boolean not null default false,
  tokens_in integer not null default 0,
  tokens_out integer not null default 0,
  ms integer not null default 0,
  coste_usd numeric(12, 5) not null default 0,
  resultado text not null default 'ok' check (resultado in ('ok', 'validacion', 'error')),
  created_at timestamptz not null default now()
);
create index if not exists nagare_consumo_empresa_fecha on public.nagare_consumo (empresa, created_at desc);
alter table public.nagare_consumo enable row level security;

-- Totales por empresa y mes (los usan la pantalla Empresas y la comprobación del límite)
create or replace view public.nagare_consumo_mensual
with (security_invoker = true) as
select empresa,
       date_trunc('month', created_at at time zone 'Europe/Madrid')::date as mes,
       count(*)::int as llamadas,
       count(*) filter (where resultado <> 'ok')::int as fallidas,
       sum(tokens_in)::bigint as tokens_in,
       sum(tokens_out)::bigint as tokens_out,
       sum(coste_usd)::numeric(12, 5) as coste_usd
from public.nagare_consumo
group by 1, 2;

alter table public.nagare_empresas add column if not exists limite_mensual_usd numeric(10, 2)
  check (limite_mensual_usd is null or limite_mensual_usd >= 0);
alter table public.nagare_empresas add column if not exists perfil_inferencia text;
alter table public.nagare_empresas add column if not exists perfil_modelo text;
