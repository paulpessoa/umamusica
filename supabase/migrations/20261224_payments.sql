-- Tabela de pagamentos Pix (Mercado Pago), carga dos pedidos antigos
-- e agregação financeira do painel admin. Pode rodar mais de uma vez.

set lock_timeout = '5s';

-- ── Pagamentos (um registro por Pix do Mercado Pago) ───────
-- Sem FK para orders: a limpeza apaga pedidos e o registro do pagamento fica.
create table if not exists public.payments (
  id text primary key, -- id do pagamento no Mercado Pago (só dígitos)
  order_id text not null,
  plan text, -- nulo = produto padrão
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'mismatch', 'refunded')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  refunded_at timestamptz
);
create index if not exists payments_order_idx on public.payments (order_id);

alter table public.payments enable row level security;
revoke all on table public.payments from public, anon, authenticated;
grant select, insert, update on table public.payments to service_role;

-- ── Coluna opcional em orders (nulo = regra atual) ─────────
alter table public.orders add column if not exists plan text;

-- ── Carga dos pagamentos antigos a partir de orders ────────
insert into public.payments (id, order_id, amount, status, created_at, approved_at)
select
  s.payment_id,
  s.order_id,
  case when s.pix_at < '2026-12-26 00:00:00-03'::timestamptz then 1.00 else 9.90 end,
  'approved',
  s.pix_at,
  s.pix_at
from (
  select distinct on (o.payment_id)
    o.payment_id,
    o.id::text as order_id,
    coalesce(o.payment_expires_at - interval '10 minutes', o.created_at, now()) as pix_at
  from public.orders o
  where o.payment_id ~ '^[0-9]+$'
    and (
      o.status in ('paid', 'lyrics_review', 'processing', 'completed', 'failed_safety')
      or (o.status = 'deleted' and o.audio_storage_path is not null)
    )
  order by o.payment_id, o.created_at asc, o.id asc
) s
on conflict (id) do nothing;

-- ── Resumo financeiro do admin (custos + receita aprovada) ─
create or replace function public.admin_finance(
  p_stage text default null,
  p_provider text default null,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns jsonb
language sql
stable
set search_path = public
as $$
  with filtered_costs as (
    select stage, input_tokens, output_tokens, api_cost
    from public.cost_logs
    where (p_stage is null or stage = p_stage)
      and (p_provider is null or provider = p_provider)
      and (p_from is null or created_at >= p_from)
      and (p_to is null or created_at <= p_to)
  ),
  cost_totals as (
    select
      coalesce(sum(api_cost), 0) as total_cost,
      coalesce(sum(input_tokens), 0) as total_input_tokens,
      coalesce(sum(output_tokens), 0) as total_output_tokens,
      count(*) filter (where stage = 'music_generation') as music_generations
    from filtered_costs
  ),
  by_stage as (
    select
      coalesce(nullif(stage, ''), 'unknown') as stage_key,
      coalesce(sum(api_cost), 0) as cost,
      count(*) as cnt
    from filtered_costs
    group by 1
  ),
  paid as (
    select
      coalesce(sum(amount), 0) as revenue,
      count(distinct order_id) as paid_orders
    from public.payments
    where status = 'approved'
      and (p_from is null or approved_at >= p_from)
      and (p_to is null or approved_at <= p_to)
  )
  select jsonb_build_object(
    'totalCost', cost_totals.total_cost,
    'totalInputTokens', cost_totals.total_input_tokens,
    'totalOutputTokens', cost_totals.total_output_tokens,
    'musicGenerations', cost_totals.music_generations,
    'byStage', coalesce(
      (
        select jsonb_object_agg(
          stage_key,
          jsonb_build_object('cost', cost, 'count', cnt)
        )
        from by_stage
      ),
      '{}'::jsonb
    ),
    'revenue', paid.revenue,
    'paidOrders', paid.paid_orders
  )
  from cost_totals, paid;
$$;

revoke execute on function public.admin_finance(text, text, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.admin_finance(text, text, timestamptz, timestamptz)
  to service_role;

reset lock_timeout;

-- ── Conferência ────────────────────────────────────────────
select status, count(*) as pagamentos, coalesce(sum(amount), 0) as total
from public.payments
group by status
order by status;

select
  count(*) filter (where o.status = 'failed') as failed_fora,
  count(*) filter (where o.status = 'deleted' and o.audio_storage_path is null) as deleted_sem_audio_fora,
  count(*) as total_fora
from public.orders o
where o.payment_id ~ '^[0-9]+$'
  and (
    o.status = 'failed'
    or (o.status = 'deleted' and o.audio_storage_path is null)
  )
  and not exists (select 1 from public.payments p where p.id = o.payment_id);

-- Rollback:
-- drop function if exists public.admin_finance(text, text, timestamptz, timestamptz);
-- drop table if exists public.payments;
-- alter table public.orders drop column if exists plan;
