# Estoque do escritório — Filadélfia

Controle de estoque do escritório (material de escritório, copa e café, limpeza, informática).
Funciona no navegador, no celular ou no computador, com login por pessoa e dados na nuvem (Supabase).

## Como usar
- Abra o endereço do site, entre com o e-mail e a senha criados pelo responsável.
- No celular, abra o site e use "Adicionar à tela inicial" para virar um ícone.
- Dois tipos de acesso: **editor** (lança entradas e saídas, aprova requisições, faz inventário) e **leitor** (só consulta).

## Dar acesso a uma pessoa
1. Supabase → **Authentication → Users → Add user → Create new user**. Informe e-mail e senha e marque **Auto Confirm User**.
2. Supabase → **SQL Editor**, rode (troque o e-mail e o papel):

```sql
insert into public.usuarios_estoque (user_id, email, papel)
select id, email, 'editor'   -- ou 'leitor'
from auth.users where email = 'pessoa@filadelfiacontabil.com.br'
on conflict (user_id) do update set papel = excluded.papel;
```

3. Para tirar o acesso: `delete from public.usuarios_estoque where email = 'pessoa@filadelfiacontabil.com.br';`

Desligue o cadastro livre em **Authentication → Sign In / Providers → Allow new users to sign up**.
Mesmo com ele ligado, quem não estiver em `usuarios_estoque` não vê nenhum dado.

## Carregar dados de um arquivo
Entre como editor e use **Importar** (rodapé da página) com um arquivo `estoque-dados.json`.
**Baixar backup** (rodapé) salva uma cópia de tudo. Guarde backups fora do repositório.

## Estrutura do projeto
- `index.html` — o site (gerado; não edite à mão).
- `fonte/app-base.html` — o app; `fonte/supabase-shim.js` — login e dados online; `fonte/montar.py` — gera o `index.html`.
- `vendor/supabase.js` — biblioteca do Supabase (v2.120.0).
- `supabase/estrutura.sql` — tabelas e regras de segurança do banco.

Para regenerar após mudar `fonte/`: `cd fonte && python3 -I montar.py`.

## Segurança
- O repositório é público; os dados ficam no Supabase, protegidos por login e por regras no banco (RLS).
- A chave que está no código é a chave pública (`publishable`), feita para ficar no navegador. Nunca coloque a chave `service_role` nem a senha do banco aqui.
