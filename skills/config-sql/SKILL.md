---
name: config-sql
description: Prepara o banco de dados de um monorepo Turborepo/npm com apps/backend NestJS ESM para usar SQL escrito à mão, sem Prisma nem outro ORM, de forma determinística a partir de templates - Postgres 18 no Docker Compose, driver pg, DatabaseModule/DatabaseService ligados ao AppModule, migrações em arquivos .sql numerados com executor próprio, testes com banco separado (test:db), DATABASE_URL no .env e scripts db:start, db:migrate, db:status etc. É a escolha padrão de banco, e a dos projetos que vão para produção. Use sempre que o usuário pedir para configurar, adicionar ou preparar o banco de dados, o Postgres, SQL ou o Docker do banco num projeto que ainda não tem banco, sem citar o Prisma. Se ele pedir o Prisma, use config-prisma. Não cria tabelas (use backend-sql-tables) nem repositórios (use backend-sql-repository).
---

# config-sql

Todo o trabalho é feito por um script determinístico, `scripts/add-sql.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

## SQL ou Prisma

Um projeto usa **um** dos dois, do desenvolvimento à produção. Não misture: testar com o Prisma e publicar com SQL aprovaria um código diferente do que vai ao ar.

- **SQL (esta skill):** o padrão. Use se o usuário não disser nada, e diga que escolheu.
- **Prisma (`config-prisma`):** só se ele pedir, por exemplo para um protótipo.

Esta skill não converte um projeto que já usa o Prisma. Se for o caso, diga isso e não rode.

## Antes de rodar

1. **Raiz do projeto:** a pasta que tem um `package.json` e `apps/backend/src/app.module.ts`. Se não for a atual, passe `--project`. Se houver mais de uma candidata, pergunte qual.
2. **O Docker precisa estar rodando.** Se não estiver, peça ao usuário para abrir o Docker Desktop.
3. **O projeto não pode ter banco nem `DATABASE_URL`.** Se tiver, não rode. **Nunca ofereça apagar** o banco, um volume do Docker ou as migrações.

## Como rodar

```bash
node <skill-dir>/scripts/add-sql.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto, e um timeout de uns 10 minutos: a primeira vez baixa a imagem do Postgres.

| Opção | Padrão | Significado |
|---|---|---|
| `--project` | pasta atual | Raiz do monorepo. |
| `--port` | calculada | Porta do Postgres nesta máquina. Sem ela, uma livre entre 5600 e 6599. |
| `--skip-verify` | desligado | Não exige o Docker e não testa nada. Só se o usuário pedir. |

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): Node 22.18+ ou 24+; backend ESM com `@nestjs/config`, `@nestjs/testing` e `vitest`; sem outro banco, `DATABASE_URL` nem arquivos com os nomes dos templates; `app.module.ts` e `main.ts` editáveis com segurança; porta livre; Docker rodando e sem um volume `<projeto>-db_data` antigo.
2. Copia `assets/backend/` para `apps/backend/`.
3. Registra o `DatabaseModule` no `app.module.ts`. No `main.ts`, antes do `app.listen`, acrescenta `app.enableShutdownHooks()` e `await app.get(DatabaseService).connect()`.
4. Acrescenta `DATABASE_URL` ao `.env` e ao `.env.example`.
5. Acrescenta as migrações ao `.gitattributes` e, se reconhecer o `ci.yml`, os testes com banco no fim dele.
6. Acrescenta as dependências e os scripts ao `package.json` do backend e roda `npm install`.
7. Confere se os arquivos ficaram como planejado.
8. Sobe o banco e roda build, lint, testes (também com o banco) e o servidor conectado.

## Depois de rodar

- **Sucesso:** diga o nome e a porta do banco, que ele **continua rodando** no Docker, e que ainda não há tabelas. Diga quais arquivos existentes mudaram. Avise que o `npm run dev` passa a precisar do banco no ar.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo.
- **Falha depois:** repasse a linha `FAILED at step N/8` e não termine os passos à mão. Pergunte antes de desfazer.
- **`NOTE:` sobre o CI:** os testes com banco não rodam nele. Diga isso e ofereça acrescentar as etapas.

## Como o projeto usa

- **Tabelas:** skill `backend-sql-tables`, em `apps/backend/migrations/NNNN_o_que_faz.sql`.
- **Repositórios:** skill `backend-sql-repository`. O módulo importa o `DatabaseModule`, que não é global, e injeta o `DatabaseService`: `query` devolve as linhas, `execute` devolve quantas mudaram, e `transaction(async (sql) => ...)` grava tudo ou nada.
- **Produção:** depois do build, `node dist/database/migrate.js`, com a pasta `migrations/` ao lado de `dist/` e o `DATABASE_URL` de produção. Rode-o antes de subir a versão nova. **Nunca rode contra produção sem o usuário pedir.**

## Mudar os templates

Placeholders: `__SLUG__`, `__DB__` e `__PORT__`. As versões das dependências ficam no início do script. `docker-compose.yml`, `vitest.config.db.ts` e `test/database-url*.ts` são iguais aos da `config-prisma`: mude lá também. O `migrate.ts` roda no Node sem build: não pode importar arquivos do projeto nem usar decorators ou enums.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
