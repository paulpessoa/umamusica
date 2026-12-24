-- Origem da primeira visita (utm), gravada no cadastro e somada em /admin/custos.
-- Pode rodar mais de uma vez.
alter table public.users
  add column if not exists utm_source text,
  add column if not exists utm_campaign text;
