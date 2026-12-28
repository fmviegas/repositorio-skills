# repositorio-skills

Skills do Claude Code criadas por nós. Cada skill fica numa pasta própria dentro de `skills/`, com um `SKILL.md` (instruções para o Claude) e um `README.md` (guia em português, com histórico de mudanças).

O começo do nome diz onde a skill trabalha: `config-` prepara o projeto, `module-` cria o domínio em `modules/`, `shared-` mexe no `packages/shared`, `backend-` mexe no `apps/backend` e `frontend-` mexe no `apps/frontend`.

## Como usar, na ordem

Basta pedir ao Claude com as suas palavras. Para escolher a skill você mesmo, digite `/` e o nome dela, como em `/module-entity`. Clique no nome para ver o guia completo.

### 1. Uma vez por projeto

| Ordem | Skill | Exemplo de pedido |
|---|---|---|
| 1 | [`config-project-fullstack`](skills/config-project-fullstack/README.md) | "cria o projeto loja com o namespace @loja" |
| 2 | [`config-sql`](skills/config-sql/README.md) | "prepara o banco do projeto" |
| 3 | [`config-auth`](skills/config-auth/README.md) (se o projeto tiver login) | "adiciona o login neste projeto" |
| 4 | [`config-frontend`](skills/config-frontend/README.md) | "adiciona o menu e os componentes no frontend" |
| 5 | [`config-users`](skills/config-users/README.md) (se houver administradores) | "adiciona a administração de usuários" |

#### SQL ou Prisma

O padrão é **SQL escrito à mão**, que é o que usamos em produção. Para um protótipo com o Prisma, peça "prepara o banco com o Prisma" e troque três skills:

| Passo | Com SQL (padrão) | Com o Prisma |
|---|---|---|
| 2 | [`config-sql`](skills/config-sql/README.md) | [`config-prisma`](skills/config-prisma/README.md) |
| 9 | [`backend-sql-tables`](skills/backend-sql-tables/README.md) | [`backend-prisma-tables`](skills/backend-prisma-tables/README.md) |
| 10 | [`backend-sql-repository`](skills/backend-sql-repository/README.md) | [`backend-prisma-repository`](skills/backend-prisma-repository/README.md) |

As outras servem aos dois, e o login reconhece sozinho qual o projeto usa. Escolha no começo: um projeto usa um só, e não há conversão automática. As regras de negócio, em `modules/`, são iguais nos dois casos.

### 2. Uma vez por módulo

| Ordem | Skill | Exemplo de pedido |
|---|---|---|
| 6 | [`config-new-module`](skills/config-new-module/README.md) | "cria o módulo catalog" |

### 3. Para cada funcionalidade

| Ordem | Skill | Exemplo de pedido |
|---|---|---|
| 7 | [`module-entity`](skills/module-entity/README.md) | "cria a entidade Product no catalog, com código único, nome e preço" |
| 8 | [`module-use-case`](skills/module-use-case/README.md) | "cria o caso de uso para cadastrar produto; o código não pode repetir" |
| 9 | [`backend-sql-tables`](skills/backend-sql-tables/README.md) | "cria a tabela do Product" |
| 10 | [`backend-sql-repository`](skills/backend-sql-repository/README.md) | "implementa o ProductRepository" |
| 11 | [`backend-nest-controller`](skills/backend-nest-controller/README.md) | "cria as rotas de produto; só quem está logado cadastra" |
| 12 | [`frontend-crud`](skills/frontend-crud/README.md) | "cria as telas de produtos, com busca por nome" |
| 13 | [`frontend-dashboard`](skills/frontend-dashboard/README.md) | "cria o painel com os produtos por mês e os mais caros" |

Numa entidade que já existe, comece pelo passo que muda. Um caso de uso novo, por exemplo, costuma pedir só o 8, o 10 e o 11. Um campo novo pede o 7, o 9, o 10 e o 12. O 13 é só para quando você quiser um painel.

Para uma funcionalidade inteira, prefira começar por uma spec: "cria a spec do cadastro de produtos". Ela junta os passos acima na ordem, espera você aprovar e anota o andamento.

### Só quando precisar

| Skill | Quando | Exemplo de pedido |
|---|---|---|
| [`config-specs`](skills/config-specs/README.md) | Projeto antigo, ou de outra stack, sem a pasta `spec/`. A `config-project-fullstack` já faz isso nos novos | "adiciona as specs neste projeto" |
| [`config-shared`](skills/config-shared/README.md) | Projeto antigo, sem `packages/shared`. A `config-project-fullstack` já faz isso nos novos | "adiciona o shared neste projeto" |
| [`shared-validation-rule`](skills/shared-validation-rule/README.md) | Nenhuma regra pronta serve, e a nova vale para vários módulos | "cria uma regra que recusa itens repetidos" |
| [`backend-nest-provider`](skills/backend-nest-provider/README.md) | Um caso de uso depende de um serviço externo. Entre os passos 10 e 11 | "implementa o AddressLookup com o ViaCEP" |

Sem a `config-auth`, as rotas do backend ficam abertas para qualquer um. O login pode entrar depois, mas é mais simples antes de criar rotas: a partir dele, todas exigem login, a não ser que tenham `@Public()`.

## O que cada uma faz

| Skill | O que faz |
|---|---|
| [`config-project-fullstack`](skills/config-project-fullstack/README.md) | Cria do zero um monorepo Turborepo com Next.js (porta 3000) e NestJS (porta 4000), já com o `packages/shared` e a pasta `spec/` |
| [`config-specs`](skills/config-specs/README.md) | Prepara um projeto, de qualquer stack, para descrever e aprovar cada funcionalidade antes de construir |
| [`config-shared`](skills/config-shared/README.md) | Adiciona o `packages/shared` (entidade base, caso de uso, repositórios, erros e regras de validação) e o filtro de erros do backend |
| [`config-sql`](skills/config-sql/README.md) | Prepara o banco do backend: SQL escrito à mão, migrações em `.sql`, Postgres no Docker e scripts `db:*` |
| [`config-prisma`](skills/config-prisma/README.md) | O mesmo, com o Prisma 8 no lugar do SQL |
| [`config-auth`](skills/config-auth/README.md) | Adiciona cadastro e login: telas, rotas, tabelas, sessão em cookie e login obrigatório nas rotas do backend |
| [`config-frontend`](skills/config-frontend/README.md) | Adiciona a base visual do frontend: menu lateral, painel, cores e componentes, ligada ao login se houver |
| [`config-users`](skills/config-users/README.md) | Adiciona administradores: perfis de acesso, rotas e telas para cuidar dos usuários |
| [`config-new-module`](skills/config-new-module/README.md) | Cria um módulo de negócio num monorepo existente e o módulo NestJS correspondente |
| [`module-entity`](skills/module-entity/README.md) | Cria uma entidade de domínio, com validação e testes |
| [`module-use-case`](skills/module-use-case/README.md) | Cria um caso de uso e a interface do repositório, com testes sem banco |
| [`shared-validation-rule`](skills/shared-validation-rule/README.md) | Cria uma regra de validação reutilizável no `packages/shared` |
| [`backend-sql-tables`](skills/backend-sql-tables/README.md) | Cria ou atualiza as tabelas de um módulo a partir das entidades dele |
| [`backend-sql-repository`](skills/backend-sql-repository/README.md) | Implementa uma interface de repositório com SQL, com testes num banco de verdade |
| [`backend-prisma-tables`](skills/backend-prisma-tables/README.md) | Cria ou atualiza as tabelas, num projeto com o Prisma |
| [`backend-prisma-repository`](skills/backend-prisma-repository/README.md) | Implementa uma interface de repositório com o Prisma, com testes num banco de verdade |
| [`backend-nest-provider`](skills/backend-nest-provider/README.md) | Implementa a ligação com um serviço externo, com testes sem internet |
| [`backend-nest-controller`](skills/backend-nest-controller/README.md) | Cria as rotas HTTP de um caso de uso, com testes |
| [`frontend-crud`](skills/frontend-crud/README.md) | Cria as telas de um cadastro: lista, formulário e exclusão, ligadas à API |
| [`frontend-dashboard`](skills/frontend-dashboard/README.md) | Cria um painel com números e gráficos, com as contas feitas pelo banco |

## Usar uma skill num projeto

O Claude Code só encontra skills em `.claude/skills` do projeto aberto. Para usar uma skill daqui, crie um link (*junction* do Windows) no projeto. No PowerShell, a partir da raiz do projeto, isto cria os que faltam:

```powershell
New-Item -ItemType Directory -Force -Path .claude\skills
foreach ($skill in (Get-ChildItem D:\Projetos\repositorio-skills\skills -Directory).Name) {
    if (Test-Path ".claude\skills\$skill") { continue }
    New-Item -ItemType Junction -Path ".claude\skills\$skill" -Target "D:\Projetos\repositorio-skills\skills\$skill"
}
```

A skill continua morando aqui: o que mudar neste repositório vale na hora para todos os projetos com o link. Coloque `.claude/skills/<skill>` no `.gitignore` do projeto, porque a junction guarda um caminho absoluto desta máquina.

Para remover o link sem apagar a skill, use `cmd /c rmdir .claude\skills\<skill>` (não use `Remove-Item -Recurse`, que pode apagar o conteúdo).

## Criar uma skill nova

1. Crie `skills/<nome>/SKILL.md` e `skills/<nome>/README.md`.
2. Nos comandos do `SKILL.md`, não use caminhos relativos ao projeto (como `.agents/skills/...`). Use a pasta da própria skill (`<skill-dir>`), porque ela pode ser usada em qualquer projeto.
3. Acrescente a skill nas duas tabelas acima: na ordem de uso e em "O que cada uma faz".
   Uma skill pode chamar o script de outra pelo caminho da pasta vizinha (`../<outra-skill>/scripts/...`), como a `config-project-fullstack` faz com a `config-shared`. Por isso, as skills devem ficar juntas em `skills/`.
4. Toda mudança numa skill atualiza o `README.md` dela, incluindo uma linha no histórico de mudanças.
