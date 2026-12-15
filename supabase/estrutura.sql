-- Estrutura do banco do Estoque (já aplicada no projeto Supabase "Estoque").
-- Guardada aqui como documentação. Não rode de novo num banco que já tem estas tabelas.

create table public.documentos (
  colecao text not null,
  id text not null,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  primary key (colecao, id)
);

create table public.usuarios_estoque (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  papel text not null default 'leitor' check (papel in ('editor','leitor')),
  criado_em timestamptz not null default now()
);

alter table public.documentos enable row level security;
alter table public.usuarios_estoque enable row level security;

create policy "ler o proprio papel" on public.usuarios_estoque
  for select to authenticated using (user_id = (select auth.uid()));

create policy "usuarios cadastrados leem" on public.documentos
  for select to authenticated
  using (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid())));

create policy "editores inserem" on public.documentos
  for insert to authenticated
  with check (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));

create policy "editores atualizam" on public.documentos
  for update to authenticated
  using (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'))
  with check (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));

create policy "editores apagam" on public.documentos
  for delete to authenticated
  using (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));

revoke all on public.documentos from anon;
revoke all on public.usuarios_estoque from anon;
grant select, insert, update, delete on public.documentos to authenticated;
grant select on public.usuarios_estoque to authenticated;

create or replace function public.tg_documentos_atualizado()
returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end; $$;

create trigger documentos_atualizado before update on public.documentos
  for each row execute function public.tg_documentos_atualizado();

alter publication supabase_realtime add table public.documentos;
