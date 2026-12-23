-- Cupons (1 uso por conta, primeira música), indicação premiada só na compra do amigo
-- e vídeos de reação. Pode rodar mais de uma vez.

-- ── Cupons ─────────────────────────────────────────────────
alter table public.coupons add column if not exists starts_at timestamptz;
alter table public.coupons add column if not exists description text; -- sem descrição, não aparece em /cupons
alter table public.coupons add column if not exists first_song_only boolean not null default false;
alter table public.coupons add column if not exists paid_only boolean not null default false;
alter table public.coupons add column if not exists only_email text; -- cupom pessoal: só essa conta, sem limite de uso
alter table public.coupons add column if not exists created_at timestamptz default now();

-- Sem FK para orders: a limpeza da lixeira apaga pedidos, e o uso precisa continuar registrado.
create table if not exists public.coupon_redemptions (
  code text not null,
  user_id text not null,
  order_id text not null,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);
create index if not exists coupon_redemptions_order_idx on public.coupon_redemptions (order_id);
alter table public.coupon_redemptions enable row level security;

insert into public.coupon_redemptions (code, user_id, order_id)
select substring(payment_id from '^coupon_([^_]+)_'), user_id::text, id::text
from public.orders
where payment_id like 'coupon\_%' and user_id is not null and status <> 'failed'
  and substring(payment_id from '^coupon_([^_]+)_') is not null
on conflict do nothing;

drop function if exists public.claim_coupon(text, text, text);
create or replace function public.claim_coupon(p_code text, p_user_id text, p_order_id text, p_email text)
returns text language plpgsql set search_path = public as $$
declare c public.coupons%rowtype;
begin
  select * into c from public.coupons where code = p_code for update;
  if not found then return 'not_found'; end if;
  if c.starts_at is not null and now() < c.starts_at then return 'not_started'; end if;
  if c.expires_at is not null and now() > c.expires_at then return 'expired'; end if;
  if c.only_email is not null then
    if lower(p_email) <> lower(c.only_email) then return 'not_yours'; end if;
    update public.coupons set current_uses = current_uses + 1 where code = p_code;
    return 'ok';
  end if;
  if exists (select 1 from public.coupon_redemptions where code = p_code and user_id = p_user_id) then
    return 'already_used';
  end if;
  -- "primeira música": nenhum outro pedido pago ou entregue. Vale pedido antigo (só por e-mail)
  -- e música apagada depois de entregue.
  if c.first_song_only and exists (
    select 1 from public.orders o
    where (o.user_id::text = p_user_id or lower(o.email) = lower(p_email))
      and o.id::text <> p_order_id
      and (o.status in ('paid', 'lyrics_review', 'processing', 'completed')
        or (o.status = 'deleted' and o.audio_storage_path is not null))
  ) then
    return 'not_first';
  end if;
  -- "só para quem já comprou": payment_id numérico é Pix real do Mercado Pago
  if c.paid_only and not exists (
    select 1 from public.orders o
    where (o.user_id::text = p_user_id or lower(o.email) = lower(p_email))
      and o.payment_id ~ '^[0-9]+$'
      and (o.status in ('paid', 'lyrics_review', 'processing', 'completed')
        or (o.status = 'deleted' and o.audio_storage_path is not null))
  ) then
    return 'not_buyer';
  end if;
  if c.current_uses >= c.max_uses then return 'exhausted'; end if;
  insert into public.coupon_redemptions (code, user_id, order_id) values (p_code, p_user_id, p_order_id);
  update public.coupons set current_uses = current_uses + 1 where code = p_code;
  return 'ok';
end $$;

create or replace function public.release_coupon(p_order_id text)
returns void language plpgsql set search_path = public as $$
declare v_code text;
begin
  delete from public.coupon_redemptions where order_id = p_order_id returning code into v_code;
  if v_code is not null then
    update public.coupons set current_uses = greatest(current_uses - 1, 0) where code = v_code;
  end if;
end $$;

-- Cria os que faltam (edite os limites aqui). Cupom que já existe mantém o limite.
insert into public.coupons (code, max_uses, current_uses)
select v.code, v.max_uses, 0
from (values ('PRESENTE', 50), ('ESPECIAL', 50), ('PRIMEIRAMUSICA', 50)) as v(code, max_uses)
where not exists (select 1 from public.coupons c where c.code = v.code);

-- Um de cada vez: PRESENTE até o Natal, ESPECIAL depois.
update public.coupons set starts_at = null, expires_at = '2026-12-25 23:59:59-03',
  paid_only = true, description = 'Presente de Natal para quem já comprou uma música.' where code = 'PRESENTE';
update public.coupons set starts_at = '2026-12-26 00:00:00-03', expires_at = '2027-01-01 23:59:59-03',
  paid_only = true, description = 'Para quem já comprou uma música fechar o ano.' where code = 'ESPECIAL';
update public.coupons set first_song_only = true, max_uses = greatest(50, current_uses),
  description = 'Sua primeira música no 1Música é por nossa conta.' where code = 'PRIMEIRAMUSICA';

-- Não vamos usar estes agora (só apaga se ninguém usou).
delete from public.coupons where code in ('NATAL2026', 'FELIZ2027') and current_uses = 0;

-- ── Indicação: prêmio só quando o amigo compra ─────────────
-- Nulo = conta antiga (já premiada pela regra anterior) ou sem indicação.
alter table public.users add column if not exists referral_status text; -- pending | rewarded | capped
alter table public.users add column if not exists referral_rewarded_at timestamptz;

create or replace function public.reward_referral(p_friend_id text, p_monthly_limit int)
returns boolean language plpgsql set search_path = public as $$
declare v_referrer text; v_count int;
begin
  select referred_by::text into v_referrer from public.users
  where id::text = p_friend_id and referral_status = 'pending' for update;
  if v_referrer is null then return false; end if;
  perform 1 from public.users where id::text = v_referrer for update;
  select count(*) into v_count from public.users
  where referred_by::text = v_referrer and referral_status = 'rewarded'
    and referral_rewarded_at >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  if v_count >= p_monthly_limit then
    update public.users set referral_status = 'capped' where id::text = p_friend_id;
    return false;
  end if;
  update public.users set referral_status = 'rewarded', referral_rewarded_at = now(),
    free_songs_balance = free_songs_balance + 1 where id::text = p_friend_id;
  update public.users set free_songs_balance = free_songs_balance + 1 where id::text = v_referrer;
  return true;
end $$;

-- ── Vídeos de reação: aprovação manual, 3 músicas, uma vez por conta ──
create table if not exists public.video_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  path text not null,
  consent_text text not null,
  consent_at timestamptz not null default now(),
  status text not null default 'pending', -- pending | approved | rejected
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists video_submissions_one_per_user
  on public.video_submissions (user_id) where status in ('pending', 'approved');
alter table public.video_submissions enable row level security;

-- Para aprovar:  select approve_video('ID');   Para recusar:  select reject_video('ID');
create or replace function public.approve_video(p_id uuid)
returns boolean language plpgsql set search_path = public as $$
declare v_user text;
begin
  update public.video_submissions set status = 'approved', reviewed_at = now()
  where id = p_id and status = 'pending' returning user_id into v_user;
  if v_user is null then return false; end if;
  update public.users set free_songs_balance = free_songs_balance + 3 where id::text = v_user;
  return true;
end $$;

create or replace function public.reject_video(p_id uuid)
returns boolean language plpgsql set search_path = public as $$
begin
  update public.video_submissions set status = 'rejected', reviewed_at = now()
  where id = p_id and status = 'pending';
  return found;
end $$;

do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('reaction-videos', 'reaction-videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
    on conflict (id) do nothing;
  end if;
end $$;

-- Só o servidor (service_role) executa.
do $$
declare f text;
begin
  foreach f in array array['claim_coupon(text,text,text,text)', 'release_coupon(text)', 'reward_referral(text,int)', 'approve_video(uuid)', 'reject_video(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

select code, max_uses, current_uses, starts_at, expires_at, first_song_only, paid_only, description from public.coupons order by code;
