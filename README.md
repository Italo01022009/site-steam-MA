# Guia de configuração do MA Site

Este projeto é um site pronto para autenticação com:

- Login com e-mail e senha
- Cadastro com verificação por código enviado ao e-mail
- Login com Google via Supabase + Google Cloud
- Recuperação de senha por código de e-mail
- Deploy automático no Vercel via GitHub

---

## Estrutura do projeto

- `index.html` — interface de usuário
- `styles.css` — estilos visuais
- `script.js` — lógica de autenticação e navegação
- `config.js` — configuração de chaves e URL da API
- `api/send-code.js` — função Vercel para enviar código por e-mail
- `api/verify-code.js` — função Vercel para verificar o código de cadastro
- `api/reset-password.js` — função Vercel para redefinir a senha

---

## Passo 1: criar o projeto no Supabase

1. Abra https://app.supabase.com e crie uma conta/entre.
2. Crie um novo projeto.
3. Copie a URL do projeto e as chaves:
   - `anon public` (chave pública)
   - `service_role` (chave secreta)
4. No painel Supabase, vá em **Authentication > Settings** e habilite:
   - Email / Password
   - E-mail confirmations (se desejar)
5. No painel Supabase, vá em **SQL Editor** e execute este comando:

```sql
create extension if not exists "pgcrypto";

create table verification_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code text not null,
  type text not null,
  expires_at timestamptz not null default now() + interval '15 minutes',
  used boolean not null default false,
  inserted_at timestamptz not null default now()
);
```

Esse comando cria a tabela usada para armazenar códigos de verificação e redefinição de senha.

---

## Passo 2: configurar o login com Google no Google Cloud

1. Acesse https://console.cloud.google.com/.
2. Crie um projeto novo ou use um existente.
3. No menu, escolha **APIs e Serviços > Tela de consentimento OAuth**.
   - Tipo de usuário: `Externo`
   - Preencha nome do app, e-mail de suporte e domínio, se precisar.
   - Publique a aplicação (se solicitado).
4. Vá em **Credenciais** e clique em **Criar credenciais > ID do cliente OAuth**.
   - Tipo de aplicativo: `Aplicativo para navegadores da web`
   - Em **URIs de redirecionamento autorizados** adicione:
     - `https://YOUR_SUPABASE_PROJECT.supabase.co/auth/v1/callback`
   - Substitua `YOUR_SUPABASE_PROJECT` pela URL do seu projeto Supabase.
5. Copie o `Client ID` e o `Client Secret`.
6. No Supabase, vá em **Authentication > Providers > Google** e cole esses dados.
7. Salve.

---

## Passo 3: preparar o envio de e-mail

O projeto usa o SendGrid para enviar códigos de verificação. Você pode usar outro serviço, mas as funções já estão prontas para SendGrid.

### Se usar SendGrid

1. Crie uma conta no https://sendgrid.com/.
2. Gere uma API Key.
3. Em **Sender Authentication**, valide um remetente.
4. Anote o e-mail do remetente autorizado.

---

## Passo 4: criar repositório no GitHub

1. No GitHub, crie um repositório novo.
2. No seu computador, dentro da pasta `MA site`, inicialize Git se necessário:

```powershell
cd "c:\Users\Anderson\Desktop\MA site"
git init
git add .
git commit -m "Primeiro commit do MA Site"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPOSITORIO.git
git push -u origin main
```

3. Substitua `SEU_USUARIO` e `NOME_DO_REPOSITORIO` pelos seus dados.

---

## Passo 5: configurar Vercel

1. Crie uma conta em https://vercel.com/.
2. Conecte sua conta GitHub ao Vercel.
3. Crie um novo projeto a partir do repositório do seu site.
4. No painel do projeto Vercel, abra **Settings > Environment Variables**.
5. Adicione estas variáveis:
   - `SUPABASE_URL` = sua URL do Supabase
   - `SUPABASE_ANON_KEY` = chave pública do Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = chave secreta do Supabase
   - `SENDGRID_API_KEY` = chave SendGrid
   - `SENDGRID_FROM_EMAIL` = e-mail remetente autorizado no SendGrid

6. Salve e faça o deploy.

---

## Passo 6: configurar o `config.js`

No arquivo `config.js`, substitua os valores de exemplo:

```js
export const SUPABASE_URL = 'https://SEU_PROJETO.supabase.co';
export const SUPABASE_ANON_KEY = 'SUA_CHAVE_PUBLICA';
export const API_BASE = 'https://SEU_PROJETO.vercel.app/api';
```

- `SUPABASE_URL`: URL do projeto no Supabase
- `SUPABASE_ANON_KEY`: chave pública
- `API_BASE`: URL das funções do Vercel, por exemplo `https://meu-site.vercel.app/api`

> Se quiser testar localmente antes de fazer deploy, você pode usar `http://localhost:3000/api` depois de criar um servidor local que sirva as APIs (opcional).

---

## Passo 7: como usar o site

1. Abra o site publicado no Vercel.
2. Clique em **Primeira vez? Cadastre-se**.
3. Informe e-mail e senha.
4. Verifique seu e-mail e digite o código recebido.
5. Após verificar, faça login.
6. Se esquecer a senha, clique em **Esqueci a senha**.
7. Informe o e-mail e use o código enviado para criar nova senha.
8. Também pode clicar em **Continuar com Google** para autenticar via Google.

---

## Como entregar o trabalho

1. Mostre o repositório no GitHub com o código.
2. Envie o link do site publicado no Vercel.
3. Explique:
   - como o Supabase faz autenticação
   - que o Google está configurado via OAuth
   - que o código de verificação e o reset de senha são enviados por e-mail
   - que o Vercel hospeda o site e as funções `api/*.js`
4. Use o README como documentação do projeto.

---

## Dicas extras

- Não coloque a chave `service_role` em arquivos públicos de código. Ela deve ficar apenas nas variáveis de ambiente do Vercel.
- Se quiser, copie o link do `README.md` para apresentar para o professor.
- Este projeto já tem a maior parte do trabalho pronta: basta configurar as chaves e publicar.

---

## Problemas comuns

- Se o código de verificação não chegar: verifique o SendGrid e o `SENDGRID_FROM_EMAIL`.
- Se o Google não funcionar: verifique o `redirect URI` no Google Cloud e as configurações do Supabase.
- Se o deploy do Vercel falhar: confira as variáveis de ambiente e o log de build.

---

## Código SQL da tabela de verificação

```sql
create extension if not exists "pgcrypto";

create table verification_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code text not null,
  type text not null,
  expires_at timestamptz not null default now() + interval '15 minutes',
  used boolean not null default false,
  inserted_at timestamptz not null default now()
);
```
