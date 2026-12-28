# config-auth

Skill que adiciona **cadastro e login** a um projeto: telas, rotas, tabelas e testes.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto da [`config-project-fullstack`](../config-project-fullstack/README.md), que já vem com o shared.
- Banco preparado pela [`config-sql`](../config-sql/README.md) ou pela [`config-prisma`](../config-prisma/README.md). A skill reconhece qual.
- Docker aberto.
- De preferência, tudo commitado: assim você vê no git só o que o login mudou.

## Como usar

```
adiciona o login neste projeto
```

Ou, direto no terminal:

```bash
node D:\Projetos\repositorio-skills\skills\config-auth\scripts\add-auth.mjs --project <raiz-do-projeto>
```

## O que você ganha

| Tela | Rota da API | O que faz |
|---|---|---|
| `/cadastro` | `POST /auth/register` | Cria a conta e já entra |
| `/login` | `POST /auth/login` | Entra |
| `/conta` | `GET /auth/me` e `POST /auth/logout` | Mostra os dados e permite sair |

**A partir daí, toda rota do backend exige login**, a não ser que tenha `@Public()`. As de status, como `GET /` e `GET /<modulo>`, continuam públicas. A skill lista as outras rotas que o projeto já tinha, para você decidir.

## Como protege

| Risco | Proteção |
|---|---|
| Vazamento do banco | Só o hash da senha (scrypt) e o hash do código da sessão são guardados |
| Script malicioso na página | O cookie não pode ser lido pelo JavaScript |
| Outro site agindo em nome do usuário | Requisições de outras origens são recusadas |
| Adivinhar senhas | 5 tentativas a cada 15 minutos por e-mail e IP |
| Descobrir quem tem conta pelo login | Mesma resposta e mesmo tempo para e-mail inexistente e senha errada |

O cadastro avisa quando o e-mail já está em uso; evitar isso exigiria a confirmação por e-mail.

## O que não faz

Recuperação de senha, confirmação de e-mail, login com Google e login para aplicativo de celular.

Todo usuário nasce com o perfil `user`. Para ter administradores e telas de usuários, use a [`config-users`](../config-users/README.md).

## O que ela muda no projeto

| Onde | Mudança |
|---|---|
| `modules/auth` | Novo: usuário e casos de uso de cadastro e login |
| `apps/backend/src/modules/auth` | Novo: rotas, sessões e limite de tentativas |
| `apps/backend/migrations/` (e `src/prisma/auth.prisma`, com o Prisma) | Tabelas `users` e `sessions` |
| `apps/backend/src/main.ts` e `src/common/configure-http.ts` | CORS com cookie e proteção contra outros sites |
| `apps/backend/src/**/*.controller.ts` | `@Public()` nas rotas de status |
| `apps/frontend/src` | As três telas; o idioma da página passa a `pt-BR` |
| `README.md` | Seção "Login" |

## Se der erro

| Mensagem | O que fazer |
|---|---|
| `o backend não tem banco` ou `rode antes a config-shared` | Prepare essa parte primeiro |
| `já existe um módulo auth` ou `parece já haver um login` | O projeto já tem login. A skill não substitui |
| `há mudanças nas tabelas sem migração` | Crie e aplique essa migração, depois rode de novo |
| `o main.ts não tem o "app.enableCors(...)"` | O arquivo foi alterado. Peça ajuda ao Claude para adaptar |
| `o Docker não está rodando` | Abra o Docker Desktop |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão, com o login do `meu-projeto`. Faz o papel da `spec-backend-auth-basic` do curso, com sessão em cookie no lugar de JWT, scrypt no lugar de bcrypt e as telas |
| 2026-12-28 | `(este commit)` | O `SKILL.md` indica a [`config-frontend`](../config-frontend/README.md) no fim, para as telas com menu pedirem login |
| 2026-12-28 | `(este commit)` | Cada usuário tem um perfil (`user` ou `admin`), que a [`config-users`](../config-users/README.md) usa. As chamadas à API saíram de `auth-api.ts` para `lib/api.ts`, que serve a todas as telas |
| 2026-12-28 | `(este commit)` | Funciona também em projetos com SQL escrito à mão, da [`config-sql`](../config-sql/README.md), e reconhece sozinha qual banco o projeto usa |
