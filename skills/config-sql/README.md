# config-sql

Skill que prepara o **banco de dados** do backend com **SQL escrito à mão**, sem Prisma nem outro ORM: Postgres 18 no Docker, migrações em arquivos `.sql` e a conexão no NestJS.

É o caminho padrão, e o dos projetos que vão para produção. Para um protótipo com o Prisma, há a [`config-prisma`](../config-prisma/README.md). Cada projeto usa um dos dois, do começo ao fim.

Depois dela, use a [`backend-sql-tables`](../backend-sql-tables/README.md) e a [`backend-sql-repository`](../backend-sql-repository/README.md).

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto da [`config-project-fullstack`](../config-project-fullstack/README.md), ainda sem banco.
- Node 22.18+ ou 24+, Docker rodando e internet.

## Como usar

Peça ao Claude: `prepara o banco do projeto`. Ou rode na raiz do projeto:

```bash
node D:/Projetos/repositorio-skills/skills/config-sql/scripts/add-sql.mjs
```

## O que é criado em `apps/backend`

| Arquivo | Para que serve |
|---|---|
| `docker-compose.yml` | Postgres de desenvolvimento, acessível só nesta máquina |
| `migrations/` | As mudanças do banco, em arquivos `.sql` numerados |
| `src/database/database.service.ts` | A conexão: `query`, `execute` e `transaction` |
| `src/database/migrate.ts` | Aplica as migrações que faltam |
| `src/database/errors.ts` | Reconhece valor repetido e ligação entre tabelas |
| `src/database/like.ts` | Prepara o texto de uma busca |
| `vitest.config.db.ts` e `test/database*.ts` | Testes com banco de verdade, os `*.db-spec.ts` |

## No dia a dia

Na raiz do projeto, com `-w apps/backend`:

| Comando | O que faz |
|---|---|
| `npm run db:start` / `db:stop` | Liga e desliga o banco. Desligar não apaga os dados |
| `npm run db:migrate` | Aplica as migrações que faltam |
| `npm run db:status` | Mostra quais faltam, sem mudar nada |
| `npm run db:psql` | Abre o terminal de SQL do Postgres |
| `npm run db:logs` | Mostra o log do Postgres |
| `npm run test:db` | Testa num banco separado, `<projeto>_test`, recriado a cada vez |

Quem clonar o projeto: copie o `.env.example` para `.env` e rode `db:start` e `db:migrate`.

## Em produção

```bash
npm run build
DATABASE_URL=<endereço-de-produção> node apps/backend/dist/database/migrate.js
```

A pasta `migrations/` tem de ir junto com a `dist/`. Rode antes de subir a versão nova.

## Decisões

- **Todo valor vai como parâmetro** (`$1`, `$2`), nunca dentro do texto do SQL. É o que impede SQL injection.
- **SQL padrão sempre que possível**, para depender menos do PostgreSQL. O executor de migrações usa recursos próprios dele (trava e transação).
- **Cada migração roda uma vez, inteira ou nada.** Se um arquivo já aplicado mudar, o comando recusa.
- **O servidor não sobe sem o banco.** Se o banco cair depois, o servidor continua de pé e se reconecta.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `o Docker não está rodando` | Abra o Docker Desktop e rode de novo |
| `o volume <projeto>-db_data já existe` | Há dados de outro projeto com o mesmo nome. Confira de quem são antes de qualquer coisa |
| `o banco não responde` | Rode `db:start` |
| `mudou depois de aplicada` | Desfaça a mudança no arquivo e crie outra migração |
| `vem antes de uma já aplicada` | Dê ao arquivo o próximo número livre |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão: SQL escrito à mão com o driver `pg`, migrações numeradas e testes com banco |
