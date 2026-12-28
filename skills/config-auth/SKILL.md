---
name: config-auth
description: Adiciona cadastro e login completos a um monorepo Turborepo/npm com Next.js, NestJS e Postgres, com SQL escrito à mão ou com o Prisma, de forma determinística a partir de templates - módulo de domínio auth (User, RegisterUser, AuthenticateUser), tabelas users e sessions, rotas /auth/register, /auth/login, /auth/logout e /auth/me com sessão em cookie, limite de tentativas, login obrigatório em todas as rotas do backend, telas /cadastro, /login e /conta, e testes. Use sempre que o usuário pedir para criar, adicionar ou configurar login, autenticação, cadastro de usuários, sessão ou proteção de rotas num projeto que ainda não tem. Exige a config-shared e a config-sql (ou a config-prisma). Não usa JWT e não faz recuperação de senha, confirmação de e-mail, login social nem administração de usuários (use config-users).
---

# config-auth

Todo o trabalho é feito por um script determinístico, `scripts/add-auth.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

## Antes de rodar

1. **Raiz do projeto:** a pasta com `package.json`, `apps/backend` e `apps/frontend`. Se não for a atual, passe `--project`. Se houver mais de uma candidata, pergunte.
2. **O projeto precisa do `packages/shared` e do banco.** Se faltar, ofereça a `config-shared` ou a `config-sql` (a `config-prisma`, só se o usuário quiser o Prisma). O script reconhece sozinho qual dos dois bancos o projeto usa. O nome dos pacotes sai do shared; não é preciso perguntar.
3. **Docker aberto.** O script liga o banco de desenvolvimento e cria duas tabelas nele. Não toca nas outras.
4. **Git sem mudanças pendentes**, para o usuário ver depois só o que o login mudou. Se houver, avise e sugira um commit antes.
5. **Avise o usuário se o backend já tiver rotas próprias:** depois da skill, **todas exigem login**, menos as de status.

Se o usuário pediu JWT, explique que a skill usa sessão em cookie, que o JavaScript da página não lê e que pode ser encerrada na hora, e confirme antes de rodar. Um aplicativo de celular ou outro sistema chamando a API não é atendido por ela.

## Como rodar

```bash
node <skill-dir>/scripts/add-auth.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto. `--skip-verify` não cria as tabelas nem testa; use só se o usuário pedir. Leva alguns minutos: use um timeout de 10.

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): shared com tudo que o login usa; banco da `config-sql` ou da `config-prisma`; nenhum módulo `auth`, tabela de usuários ou biblioteca de login; nenhum arquivo a sobrescrever; `app.module.ts` e `main.ts` editáveis com segurança; `DATABASE_URL` nesta máquina e Docker rodando.
2. Com o Prisma, confere que não há mudança de tabela sem migração, que se misturaria à do login.
3. Acrescenta `@nestjs/authentication` e `@nestjs/throttler` ao backend, e o Vitest ao frontend, se ele não tiver testes.
4. Cria `modules/auth` com a `config-new-module`, que faz o `npm install`.
5. Copia `assets/module`, `assets/backend`, `assets/frontend` e a pasta do banco do projeto (`assets/sql` ou `assets/prisma`), trocando `__NAMESPACE__`.
6. Registra o `AuthModule`, troca o CORS do `main.ts` por `configureHttp(app)` (cookie e proteção contra outros sites), põe `@Public()` nas rotas de status e no teste do `DomainErrorFilter`, e muda o `lang` do frontend de `en` para `pt-BR`.
7. Acrescenta a seção "Login" ao `README.md` do projeto.
8. Cria a migração das tabelas `users` e `sessions`. Com SQL, é um arquivo com o próximo número livre.
9. Confere cada arquivo.
10. Liga o banco, aplica a migração e roda build, lint, tipos, testes (inclusive com o banco) e o servidor, que tem de responder 401 em `/auth/me`.

## Depois de rodar

- **Sucesso:** mostre as três telas, as quatro rotas e a regra nova: rota sem `@Public()` exige login. Repasse as linhas `NOTE:`. Se listarem rotas que passaram a exigir login, **pergunte quais devem ser públicas**; não decida sozinho. Ofereça pôr um link para `/login` na página inicial. Se o frontend tiver a base da `config-frontend` (`src/components/app-shell.tsx`), rode essa skill de novo para as telas pedirem login; se não tiver, ofereça-a. Se for preciso administrar usuários ou ter rotas só para alguns perfis, ofereça a `config-users`, depois da `config-frontend`. Lembre do que falta para produção: HTTPS, mesmo domínio para o site e a API, `CORS_ORIGINS` e `NODE_ENV=production` (está no README do projeto).
- **Falha nas etapas 1 ou 2:** nada foi criado. Repasse o motivo. Se já existir um login, **nunca ofereça apagar**.
- **Falha depois:** repasse a linha `FAILED at step N/10`. Não termine os passos à mão. Pergunte antes de desfazer: com o git limpo no início, `git status` mostra tudo que mudou. O git não mostra `modules/auth/dist`, que ele ignora: se sobrar, apague a pasta `modules/auth`, senão a skill diz que o módulo já existe. Se as tabelas já tiverem sido criadas (etapa 10), elas continuam no banco: avise.

## O que não está incluído

Recuperação de senha e confirmação de e-mail (precisam de um serviço de e-mail) e login com Google. Todo usuário já nasce com um perfil (`user`), mas as telas, as rotas e o `@Roles()` vêm com a `config-users`. Diga isso se o usuário esperar por eles.

## Mudar os templates

São uma cópia do login do projeto `meu-projeto`, onde nasceram. O único placeholder é `__NAMESPACE__`. Um arquivo novo em `assets/` passa a ser copiado. A `config-users` tem cópias, com acréscimos, de `auth.module.ts`, `prisma-user.repository.ts` e `sql-user.repository.ts`: mude lá também.

`assets/sql` e `assets/prisma` fazem o mesmo, cada um no seu banco: **uma mudança num vale para o outro**. Os arquivos de `assets/backend` servem aos dois: são escritos com os nomes do Prisma, e o `scripts/database.mjs` os troca num projeto com SQL. Depois de mudar, rode a skill em dois projetos novos, um com cada banco.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
