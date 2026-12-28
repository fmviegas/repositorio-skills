---
name: backend-prisma-tables
description: Cria ou atualiza as tabelas do banco de um módulo a partir das entidades dele, com Prisma 8 - lê as classes que estendem Entity em modules/<modulo>, escreve apps/backend/src/prisma/<modulo>.prisma com tipos, campos únicos e nomes de tabela no plural, gera a migração, mostra o SQL e aplica no banco de desenvolvimento. Use sempre que o usuário pedir para criar a tabela de uma entidade, sincronizar um módulo ou entidade com o banco ou com o Prisma, gerar uma migração, ou quando uma entidade mudou e o banco precisa acompanhar. Exige um projeto já preparado pela config-prisma. Não cria repositórios (use backend-prisma-repository). Em projetos da config-sql, use backend-sql-tables.
---

# backend-prisma-tables

Leva as entidades de **um módulo** para o banco. Não há script: entender uma entidade exige leitura. Siga os passos na ordem e não pule as checagens.

**É Prisma 8.** Não existem `schema.prisma`, `prisma generate`, `migrate dev`, `db push`, `@updatedAt` nem `@db.*`. Na dúvida, consulte https://www.prisma.io/docs/orm/contract-authoring/psl-syntax.md; não escreva de memória.

## Antes de começar

1. **O módulo tem de estar claro.** Se o usuário não disse qual e o contexto não aponta um só, pergunte.
2. **O projeto precisa da `config-prisma`:** `apps/backend/prisma.config.ts` e `src/prisma/contract.prisma` existem. Se não, pare e ofereça essa skill.
3. **O banco é o de desenvolvimento.** O servidor do `DATABASE_URL`, em `apps/backend/.env`, tem de ser `localhost`. Se não for, pare e pergunte. Não mostre a senha.
4. **Não há migração pendente:** com o banco no ar (`npm run db:start -w apps/backend`), rode `npm run db:status -w apps/backend`.

## Passos

### 1. Ler o domínio
Em `modules/<modulo>/src`, leia:
- cada classe que estende `Entity`, com os seus props e as regras de `validate()`;
- as interfaces de repositório e os casos de uso, que mostram o que é **único**.

Classe que não estende `Entity` não vira tabela. Se o módulo não tiver nenhuma entidade, diga isso e pare.

### 2. Escrever `apps/backend/src/prisma/<modulo>.prisma`
Um arquivo por módulo; não mexa no dos outros. Exemplo completo: [`exemplo-auth.prisma`](exemplo-auth.prisma).

- A primeira linha é `// use prisma-8`. **Sem ela, o arquivo é ignorado sem erro.** Não repita o bloco `capabilities`.
- O model tem o nome da entidade. A tabela fica no plural e em snake_case: `@@map("user_profiles")`. Coluna com mais de uma palavra: `@map("created_at")`.
- Todo model tem `id Uuid @id`, `createdAt DateTime` e `updatedAt DateTime`. **Sem valor padrão nem atualização automática:** quem define esses valores é a `Entity`.

| No domínio | No Prisma |
|---|---|
| `string` | `String` (o limite de tamanho continua na entidade) |
| id de outra entidade | `Uuid` |
| `boolean` | `Boolean` |
| `Date` | `DateTime` (guarda milissegundos, como o `Date`) |
| `number` inteiro (`IntegerRule`) | `Int` |
| `number` com casas decimais, dinheiro | **Pergunte.** `Decimal` é exato, mas chega como `BigNumber` e o repositório precisa converter |
| lista, objeto, união de textos | **Pergunte**, dizendo a sua sugestão |
| campo opcional ou que aceita `null` | o tipo com `?` |

**Campos únicos (`@unique`).** Procure `findByX` que devolve um só, `ConflictError` nos casos de uso e comentários que falam em repetição. Ex.: `findByEmail` + `ConflictError('user.email.already.in.use')` → `email String @unique`. Se for provável mas não claro, pergunte. Conferir no caso de uso não basta: dois cadastros ao mesmo tempo passam os dois.

**Relações.** Só crie `@relation` se o domínio guardar o id da outra entidade **do mesmo módulo**. Entre módulos, guarde só o `Uuid`. Nunca invente uma relação.

**Índices (`@@index`).** Crie só para uma busca, filtro ou ordenação que já exista nas interfaces de repositório, e para o id de uma entidade de outro módulo quando houver busca por ele. Ex.: `findByCustomer(customerId)`, do mais novo para o mais antigo → `@@index([customerId, createdAt])`, com o campo do filtro primeiro. Não repita os que já existem: `@id`, `@unique` e `@relation` criam o seu. Índice sem uso deixa a gravação mais lenta; na dúvida, não crie e diga por quê.

### 3. Gerar a migração
```bash
npm run db:plan -w apps/backend -- --name <modulo>-<o-que-mudou>
```
Nome em kebab-case e específico: `auth-create-users`, nunca `update`. Se nada mudou, diga que o módulo já está em dia e pare.

### 4. Mostrar o SQL e conferir
Mostre ao usuário o *DDL preview* e confira nele: cada campo da entidade tem coluna; `NOT NULL` só no que é obrigatório; cada campo único tem `UNIQUE`; cada `@@index` tem um `CREATE INDEX`; nenhuma tabela de outro módulo mudou.

**`CLI.CONSENT_REQUIRED` significa perda de dados.** Pare e pergunte, explicando as opções que o Prisma listou:
- `--rename Model.antigo:Model.novo` mantém os dados;
- `--delete Model.campo` **apaga** os dados. Nunca use sem o usuário escolher.

Um campo obrigatório novo numa tabela com dados, ou uma troca de tipo, também precisa de uma decisão: que valor as linhas antigas recebem?

### 5. Aplicar e verificar
```bash
npm run db:migrate -w apps/backend
npm run db:status -w apps/backend   # tem de dizer "Up to date"
npm run build -w apps/backend
```
Se a migração só cria tabelas ou colunas opcionais, aplique direto depois de mostrar o SQL. Nos outros casos, espere o usuário confirmar.

## Ao terminar
Diga quais tabelas e campos foram criados ou mudaram, o que ficou único, os índices criados e **o que você supôs**. Vão para o git: o `.prisma`, `contract.json`, `contract.d.ts` e a pasta `migrations/` (com `refs/db.json`). Se faltar o repositório, ofereça a `backend-prisma-repository`.

## Nunca
- Editar uma migração já aplicada, ou `contract.json` e `contract.d.ts` à mão.
- Rodar `db update` ou `db init`: eles mudam o banco sem criar migração.
- Alterar o domínio em `modules/` para caber no banco.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
