# Estoque do escritório — Filadélfia

Controle de estoque do escritório (material de escritório, copa e café, limpeza, informática).
Funciona no navegador, no celular ou no computador, com login por pessoa e dados na nuvem (Supabase).

## Como usar
- Abra o endereço do site, entre com o e-mail e a senha criados pelo responsável.
- No celular, abra o site e use "Adicionar à tela inicial" para virar um ícone.
- Dois tipos de acesso: **editor** (lança entradas e saídas, aprova requisições, faz inventário) e **leitor** (só consulta).

## Dar acesso a uma pessoa (primeiro acesso por código)
O setor guarda **dois códigos de acesso**: um de **editor** e um de **leitor**. Eles ficam no banco só como hash; não estão neste repositório.

0. **A primeira pessoa a criar login no sistema vira editor automaticamente, sem código.** Depois que existe um editor, essa regra se encerra e todos os outros precisam do código.
1. A pessoa abre o site, clica em **Primeiro acesso? Criar meu login**, informa e-mail, senha (mínimo 8 caracteres) e o código.
   - Só é aceito e-mail terminado em **@filadelfiacontabil.com.br** (bloqueado no banco por um gatilho em `auth.users` e também na tela).
2. O código define o papel. Errar o código 5 vezes bloqueia aquela pessoa.
3. Quem já criou o login mas ainda não tem acesso vê uma tela para digitar o código depois.

**Configuração única no Supabase** (Authentication → Sign In / Providers):
- Deixe **Allow new users to sign up** ligado.
- Em **Email**, desligue **Confirm email** (assim a pessoa entra na hora, sem depender de e-mail de confirmação).

**Trocar um código** (rode no SQL Editor; o código novo vale na hora):
```sql
update public.convites
set codigo_hash = encode(extensions.digest(upper(trim('NOVO-CODIGO-AQUI')), 'sha256'), 'hex')
where papel = 'editor';   -- ou 'leitor'
```
Desligar um código: `update public.convites set ativo = false where papel = 'leitor';`

**Mudar o papel ou tirar o acesso de alguém:**
```sql
update public.usuarios_estoque set papel = 'leitor' where email = 'pessoa@filadelfiacontabil.com.br';
delete from public.usuarios_estoque where email = 'pessoa@filadelfiacontabil.com.br';
```
Quem for removido continua com login, mas sem acesso aos dados; para impedir de vez, apague o usuário em Authentication → Users.

**Liberar manualmente** (sem código): crie o usuário em Authentication → Users e rode
```sql
insert into public.usuarios_estoque (user_id, email, papel)
select id, email, 'editor' from auth.users where email = 'pessoa@filadelfiacontabil.com.br'
on conflict (user_id) do update set papel = excluded.papel;
```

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

## Esqueci a senha

Na tela de entrada há o link **Esqueci minha senha**: a pessoa digita o e-mail, recebe um link, toca nele e cria uma nova senha.

Requisitos no painel do Supabase:
- **Authentication > URL Configuration**: *Site URL* = `https://inovacao-ui.github.io/estoque-filadelfia/` e a mesma URL em *Redirect URLs*.
- O remetente padrão do Supabase só entrega e-mail a endereços da equipe do projeto e tem limite de poucos e-mails por hora. Para qualquer pessoa receber o link, configure um SMTP próprio em *Authentication > Emails > SMTP Settings*.

Redefinir a senha pelo administrador (sem e-mail), no SQL Editor do Supabase:

```sql
update auth.users
set encrypted_password = crypt('SENHA-TEMPORARIA-AQUI', gen_salt('bf')), updated_at = now()
where email = 'pessoa@filadelfiacontabil.com.br';
```

Depois a pessoa entra com a senha temporária.

## Sugestões de melhoria

Todo usuário com acesso vê **Sugerir melhoria** no rodapé: escolhe o tipo (problema, ideia, outro), descreve e envia. Os editores veem **Ver sugestões** no rodapé, podem marcar como resolvida, reabrir ou apagar. Os dados ficam na tabela `sugestoes` do Supabase (Table Editor).

## Requisições de material (protótipo)

Papel novo: **solicitante**. A pessoa cria o login (nome completo, e-mail, senha e o código de solicitante) e vê só a tela de requisições:
- escolhe produtos de **escritório e informática** (lista em `REQ_CATS` no `fonte/app-base.html`), informa quantidade, setor e o **motivo** (obrigatório);
- acompanha o **histórico dos próprios pedidos** (data/hora, status, quem aprovou ou recusou e o motivo da recusa).

Quem aprova e dá baixa no estoque são os **editores**. Ao aprovar, as saídas são registradas em nome de quem pediu e o saldo baixa na hora. A recusa exige motivo. Tudo fica registrado na coleção `requisicoes`.

Segurança no banco (RLS): o solicitante só lê produtos de escritório/informática e os próprios pedidos; só consegue inserir pedido novo, em seu nome, pendente e com motivo; não vê saldos, movimentações nem outros pedidos e não altera nada depois de enviar.

Trocar o código de solicitante (no SQL Editor; o código nunca é guardado, só o hash):

```sql
update public.convites
set codigo_hash = encode(extensions.digest(upper(trim('SOLI-NOVO-CODIGO')),'sha256'),'hex')
where papel = 'solicitante';
```

### Catálogo com fotos, alerta de repetição e balancete por solicitante

- **Solicitante:** vê um catálogo (foto e nome), toca nos produtos e escreve o motivo. Não vê quantidades nem saldo; cada produto escolhido vale 1 unidade.
- **Fotos:** editores usam o botão **Fotos dos produtos** (aba Requisições) para tirar ou escolher a foto de cada item. Ficam no bucket público `produtos` do Supabase Storage (até 1 MB, JPEG/PNG/WebP; o site reduz a imagem antes de enviar).
- **Alerta de pedido repetido:** se o mesmo solicitante pedir de novo um material de escritório (até 30 dias) ou de informática (até 90 dias), o pedido mostra um aviso aos editores. Os prazos ficam em `ALERTA_DIAS` no `fonte/app-base.html`.
- **Aba Por solicitante (editores):** balancete de cada pessoa (pedidos, aprovados, recusados, materiais recebidos, totais por material, informática sob responsabilidade), com filtro por período, **CSV** e **Imprimir**.

## Identidade visual

Visual no padrão da Filadélfia Contábil: azul-marinho `#003063`, laranja `#F79902`, rosa `#F3385B` e ciano `#45C6EB` (tiradas do logotipo). Os logotipos ficam em `marca/` (`logo-branco.png` para fundo azul e `logo-cor.png` para fundo claro). As cores estão nas variáveis CSS no início de `fonte/app-base.html`.

## Solicitação de compras

Para material que **não está no controle de estoque**. Aba **Compras** (editores) / **Solicitar compra** (solicitantes).
- Quem pede informa o item, quantidade, setor, urgência, link/referência (opcional) e o **motivo**.
- Etapas: Pedido → Aprovado → Comprado → Entregue (ou Recusado/Cancelado). Quem pediu acompanha cada etapa, com previsão de chegada e recado das responsáveis.
- Editores aprovam/recusam, marcam como comprada e entregue; cada passo fica no histórico do pedido.
- Dados na coleção `compras` (tabela `documentos`). Solicitante só cria pedido próprio com status `pendente` e só lê os próprios.

### Pedido de cancelamento
Quem pediu usa **Solicitar cancelamento** (com motivo) em compras abertas e requisições pendentes. O banco recebe isso pela função `solicitar_cancelamento` (só o dono do pedido, uma vez por vez). Editores veem uma faixa "🔔 Cancelamento solicitado" no topo do site e um destaque no cartão, e decidem: **Aceitar e cancelar** ou **Manter o pedido** (quem pediu vê a resposta e pode pedir de novo).

### Ilustrações dos produtos
Enquanto não há fotos reais, cada produto de escritório e informática usa uma ilustração (pasta `fotos/`, gerada por `fonte/gerar_fotos.py` no padrão de cores da Filadélfia). Para trocar por uma foto real, use **Requisições > Fotos dos produtos**: a foto enviada substitui a ilustração.
