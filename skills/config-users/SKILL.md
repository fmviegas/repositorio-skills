---
name: config-users
description: Adiciona a administração de usuários a um monorepo Turborepo/npm que já tem o login da config-auth e a base visual da config-frontend, de forma determinística a partir de templates - perfis user e admin, rotas /users só para administradores (listar, buscar, criar, alterar, remover), o decorator @Roles('admin') para usar em outras rotas, telas em /usuarios, o comando user:admin para criar o primeiro administrador, e testes. Use sempre que o usuário pedir para gerenciar ou cadastrar usuários pelo sistema, criar um administrador, perfis de acesso, permissões por perfil ou uma área só para admins. Não cria o login (use config-auth) nem outros perfis além de user e admin.
---

# config-users

Todo o trabalho é feito por um script determinístico, `scripts/add-users.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

## Antes de rodar

1. **Raiz do projeto:** a pasta com `package.json`, `apps/backend` e `apps/frontend`. Se não for a atual, passe `--project`.
2. **O projeto precisa do login e da base visual.** Se faltar, ofereça a `config-auth` e depois a `config-frontend`, nessa ordem.
3. **Docker aberto**, para os testes com o banco. Os testes usam um banco à parte; os dados de desenvolvimento não mudam.
4. **Git sem mudanças pendentes**, para o usuário ver depois só o que a skill mudou. Se houver, avise e sugira um commit antes.

## Como rodar

```bash
node <skill-dir>/scripts/add-users.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto. `--skip-verify` não faz build nem testa; use só se o usuário pedir. Use um timeout de 10 minutos.

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): login com perfis, base visual completa, nenhum arquivo a sobrescrever, e `auth.module.ts` e o repositório de usuários (`sql-user.repository.ts` ou `prisma-user.repository.ts`) ainda iguais aos da `config-auth`, porque são trocados.
2. Copia `assets/module`, `assets/backend`, `assets/frontend`, a pasta do banco do projeto (`assets/sql` ou `assets/prisma`) e, com Vitest, `assets/frontend-tests`; troca os dois arquivos de `assets/replace`; acrescenta os exports do módulo, o item no menu e o script `user:admin`.
3. Acrescenta a seção "Usuários" ao `README.md` do projeto.
4. Confere cada arquivo.
5. Liga o banco e roda build, lint, tipos e testes, inclusive com o banco.

Não há migração: a coluna do perfil já vem com a `config-auth`.

## Depois de rodar

- **Sucesso:** explique como criar o primeiro administrador (a linha `NOTE:`). **Não rode o `user:admin` sem o usuário dizer o e-mail**: ele dá acesso a todas as contas. Pergunte se alguma rota que já existe deve ser só de administradores.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo. Se um dos dois arquivos trocados tiver mudado, junte as mudanças à mão: o que o projeto acrescentou fica, e entra o que está em `assets/replace`. Mostre a diferença antes.
- **Falha depois:** repasse a linha `FAILED at step N/5`. Pergunte antes de desfazer: com o git limpo no início, `git status` mostra tudo que mudou.

## Usar os perfis em outras partes

- **Rota:** `@Roles('admin')`, de `src/modules/auth/roles.ts`, no método ou no controller inteiro. Quem não entrou recebe 401; quem entrou sem o perfil, 403. Teste os dois.
- **Menu:** `role: "admin"` no item de `navigation.ts`. Só esconde: quem protege é a rota.
- **Outro perfil:** acrescente em `USER_ROLES` (`modules/auth`) e em `ROLE_LABELS` (`users-api.ts`). Não precisa de migração.

## Regras que não mudam sem o usuário pedir

- Ninguém remove a própria conta nem muda o próprio perfil: assim sempre sobra um administrador. A exceção é dois administradores tirarem o perfil um do outro no mesmo instante; o `user:admin` resolve.
- O perfil nunca vem do cadastro público, e a saída nunca tem o hash da senha.
- Senha nova ou remoção encerra as sessões da pessoa.

## Mudar os templates

O único placeholder é `__NAMESPACE__`. Os arquivos de `assets/replace` são os da `config-auth` com acréscimos: **se mudar um lá, mude aqui também**. O que mudar em `sql` vale para `prisma`, e o contrário. O reconhecimento do banco vem de `config-auth/scripts/database.mjs`. Depois, rode a skill num projeto novo.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
