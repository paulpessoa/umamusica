-- Cupom pessoal de uso único: only_email + single_use respeita max_uses.
-- Cupom pessoal antigo (single_use = false) continua sem limite.
-- O release_coupon já apaga o resgate e devolve o uso se a geração falhar.
-- Pode rodar mais de uma vez.
alter table public.coupons add column if not exists single_use boolean not null default false;

create or replace function public.claim_coupon(p_code text, p_user_id text, p_order_id text, p_email text)
 returns text
 language plpgsql
 set search_path to 'public'
as $function$
declare c public.coupons%rowtype;
begin
  select * into c from public.coupons where code = p_code for update;
  if not found then return 'not_found'; end if;
  if c.starts_at is not null and now() < c.starts_at then return 'not_started'; end if;
  if c.expires_at is not null and now() > c.expires_at then return 'expired'; end if;
  if c.only_email is not null then
    if lower(trim(p_email)) = any (string_to_array(lower(replace(c.only_email, ' ', '')), ',')) is not true then
      return 'not_yours';
    end if;
    if c.single_use then
      if c.current_uses >= c.max_uses then return 'exhausted'; end if;
      insert into public.coupon_redemptions (code, user_id, order_id) values (p_code, p_user_id, p_order_id);
    end if;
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
end $function$;
