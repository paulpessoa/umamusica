-- POST /api/feedback devolve 500. A tabela public.feedback foi criada fora do
-- repositório, então a causa ainda é uma HIPÓTESE: um CHECK antigo em category
-- ou reason_category que não aceita os valores atuais (song_rating,
-- account_deletion, deletion, chat_deletion / like, dislike, ...).
--
-- Antes de rodar, confira:
--   select conname, pg_get_constraintdef(oid)
--   from pg_constraint where conrelid = 'public.feedback'::regclass;
--
-- Só remove CHECKs que citam essas duas colunas. Se não houver nenhum, não faz
-- nada (e a causa é outra).
do $$
declare
  c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.feedback'::regclass
      and con.contype = 'c'
      and exists (
        select 1
        from pg_attribute a
        where a.attrelid = con.conrelid
          and a.attnum = any (con.conkey)
          and a.attname in ('category', 'reason_category')
      )
  loop
    execute format('alter table public.feedback drop constraint %I', c.conname);
    raise notice 'constraint removida: %', c.conname;
  end loop;
end $$;
