-- Mantém a API no Render (plano free) acordada usando pg_cron + pg_net.
-- Janela: a cada 10 min, das 07h à 00h de Brasília (o cron usa UTC).
-- ~530 h/mês das 750 h grátis do Render (a cota é dividida por workspace).
-- Conferir:  select status_code, created from net._http_response order by created desc limit 5;
-- Desfazer:  select cron.unschedule('umamusica-keep-awake');
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'umamusica-keep-awake',
  '*/10 0-2,10-23 * * *',
  $$ select net.http_get(
       url := 'https://umamusica-api.onrender.com/api/health',
       timeout_milliseconds := 90000
     ); $$
);
