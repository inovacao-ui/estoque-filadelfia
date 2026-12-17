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

-- ===== Primeiro acesso por código (aplicado depois) =====
-- Os códigos NÃO ficam aqui: só o hash, gravado direto no banco.
create table public.convites (
  papel text primary key check (papel in ('editor','leitor')),
  codigo_hash text not null,
  ativo boolean not null default true
);
alter table public.convites enable row level security;
revoke all on public.convites from anon, authenticated;

create table public.convite_tentativas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  erros int not null default 0
);
alter table public.convite_tentativas enable row level security;
revoke all on public.convite_tentativas from anon, authenticated;

create or replace function public.resgatar_convite(p_codigo text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_papel text; v_erros int; v_email text;
begin
  if v_uid is null then return 'nao_autenticado'; end if;
  select u.papel into v_papel from public.usuarios_estoque u where u.user_id = v_uid;
  if v_papel is not null then return v_papel; end if;
  insert into public.convite_tentativas(user_id) values (v_uid) on conflict do nothing;
  select t.erros into v_erros from public.convite_tentativas t where t.user_id = v_uid for update;
  if v_erros >= 5 then return 'bloqueado'; end if;
  select c.papel into v_papel from public.convites c
   where c.ativo and c.codigo_hash = encode(extensions.digest(upper(trim(coalesce(p_codigo,''))), 'sha256'), 'hex')
   order by (c.papel = 'editor') desc limit 1;
  if v_papel is null then
    update public.convite_tentativas set erros = erros + 1 where user_id = v_uid;
    return 'invalido';
  end if;
  select email into v_email from auth.users where id = v_uid;
  insert into public.usuarios_estoque(user_id, email, papel) values (v_uid, v_email, v_papel);
  delete from public.convite_tentativas where user_id = v_uid;
  return v_papel;
end; $$;
revoke execute on function public.resgatar_convite(text) from public, anon;
grant execute on function public.resgatar_convite(text) to authenticated;

-- ===== Primeiro editor automático (aplicado depois) =====
-- Na função resgatar_convite, logo após ler o papel atual da pessoa:
--   perform pg_advisory_xact_lock(727001);
--   se ainda não existe nenhum editor em usuarios_estoque, quem chamou vira editor e a função retorna 'editor'.
-- (A função completa e atualizada está no banco; veja o histórico de migrações do projeto.)

-- Sugestões de melhoria (botão "Sugerir melhoria" no rodapé)
create table public.sugestoes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email text,
  tipo text not null check (tipo in ('problema','melhoria','outro')),
  texto text not null check (char_length(texto) between 3 and 2000),
  status text not null default 'nova' check (status in ('nova','resolvida')),
  criado_em timestamptz not null default now()
);
create index sugestoes_user_idx on public.sugestoes(user_id);
alter table public.sugestoes enable row level security;
revoke all on public.sugestoes from anon;
grant select, insert, update, delete on public.sugestoes to authenticated;
-- cadastrados enviam; cada um vê as suas; editores veem, resolvem e apagam todas
create policy "cadastrados enviam" on public.sugestoes for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid())));
create policy "ver proprias ou editor" on public.sugestoes for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));
create policy "editores atualizam" on public.sugestoes for update to authenticated
  using (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'))
  with check (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));
create policy "editores apagam" on public.sugestoes for delete to authenticated
  using (exists (select 1 from public.usuarios_estoque u where u.user_id = (select auth.uid()) and u.papel = 'editor'));

-- Papel "solicitante" (requisições de material)
-- usuarios_estoque.papel e convites.papel aceitam: editor | leitor | solicitante
-- "editores e leitores leem": veem tudo
-- "solicitantes leem o permitido": produtos de escritorio/informatica e os próprios pedidos (dados->>'userId')
-- "solicitantes enviam pedido": insert em colecao='requisicoes', userId = auth.uid(), status='pendente', motivo >= 5 caracteres
