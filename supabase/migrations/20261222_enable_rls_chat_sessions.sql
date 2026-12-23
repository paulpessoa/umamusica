-- As conversas só são lidas e gravadas pelo servidor, com a service role key
-- (que ignora RLS). Sem políticas: a chave pública não acessa a tabela.
alter table public.chat_sessions enable row level security;
