# config-prisma

Skill que prepara o **banco de dados** do backend de um monorepo criado com a [`config-project-fullstack`](../config-project-fullstack/README.md): Prisma 8, Postgres 18 no Docker e a conexão no NestJS.

**O padrão dos nossos projetos é a [`config-sql`](../config-sql/README.md)**, com SQL escrito à mão. Use esta para protótipos. Cada projeto usa um dos dois, do começo ao fim: não há conversão automática.

O trabalho é feito por um script determinístico. No final, ele **verifica de verdade**: sobe o banco, roda build, lint e testes, e confirma que o servidor conecta.

A skill não cria tabelas nem repositórios. Para isso, use depois a [`backend-prisma-tables`](../backend-prisma-tables/README.md) e a [`backend-prisma-repository`](../backend-prisma-repository/README.md).

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Backend NestJS em `apps/backend`, em ESM, com `@nestjs/config` e Vitest, **sem** Prisma e sem `DATABASE_URL`.
- Node 22.18+, 24.11+ ou 26+ (exigência do Prisma 8).
- Docker rodando.
- Internet, para as dependências e a imagem do Postgres.

## Como usar

Peça ao Claude: `configura o banco com o Prisma no projeto loja-online`. Ou rode na raiz do projeto:

```bash
node D:/Projetos/repositorio-skills/skills/config-prisma/scripts/add-prisma.mjs
```

| Opção | Padrão | O que faz |
|---|---|---|
| `--project` | pasta atual | Raiz do monorepo |
| `--port` | calculada | Porta do Postgres. Sem ela, uma porta livre entre 5600 e 6599, calculada pelo nome do projeto |
| `--skip-verify` | desligado | Não exige o Docker, não sobe o banco e **não testa nada** |

## O que é criado em `apps/backend`

| Arquivo | Para que serve |
|---|---|
| `docker-compose.yml` | Postgres de desenvolvimento, acessível só nesta máquina |
| `prisma.config.ts` | Configuração do Prisma |
| `src/prisma/contract.prisma` | O que o banco precisa ter. As tabelas ficam ao lado, num arquivo por módulo (`auth.prisma`) |
| `src/prisma/contract.json` e `contract.d.ts` | Gerados a partir do contrato. Vão para o git |
| `src/prisma/client.ts`, `prisma.service.ts`, `prisma.module.ts` | A conexão. O módulo que usa o banco importa o `PrismaModule` e injeta o `PrismaService` |
| `src/prisma/errors.ts` | `isUniqueViolation`, que reconhece um valor repetido |
| `vitest.config.db.ts` e `test/database*.ts` | Testes com banco de verdade, os `*.db-spec.ts` |

Arquivos existentes que mudam: `app.module.ts`, `main.ts`, `tsconfig.json`, `package.json`, `.env`, `.env.example` e `.gitattributes` do backend; `.prettierignore`, `package-lock.json` e `.github/workflows/ci.yml` da raiz.

## No dia a dia

Na raiz do projeto, com `-w apps/backend`:

| Comando | O que faz |
|---|---|
| `npm run db:start` / `db:stop` | Liga e desliga o banco. Desligar não apaga os dados |
| `npm run db:plan -w apps/backend -- --name <nome>` | Cria a migração a partir dos arquivos `.prisma` e mostra o SQL |
| `npm run db:migrate` | Aplica as migrações pendentes |
| `npm run db:status` | Mostra se falta aplicar alguma |
| `npm run db:studio` | Abre o navegador de dados |
| `npm run db:logs` | Mostra o log do Postgres |
| `npm run test:db` | Testa os repositórios num banco separado, `<projeto>_test`, recriado a cada vez |

Quem clonar o projeto: copie o `.env.example` para `.env` e rode `db:start` e `db:migrate`.

## Decisões

- **O servidor não sobe sem o banco**, e diz como ligá-lo. Já os testes rodam sem banco nem `.env`, e continuam assim no CI.
- **O CI roda o `test:db` por último**, com o mesmo Postgres do `docker-compose.yml`. Se o `ci.yml` não for o gerado pela `config-project-fullstack`, a skill não mexe nele e avisa.
- **Usuário e senha do Docker são simples** (o nome do projeto), porque a porta só atende nesta máquina. Em produção, use outro `DATABASE_URL`.
- **Postgres 18 também em produção.** O contrato declara `+postgres18`. O Prisma 8 aceita do 15 em diante: para um servidor mais antigo, mude essa linha.
- **Não usa o `prisma orm init`**, que substitui o `.env.example` e cria modelos de exemplo.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `o Docker não está rodando` | Abra o Docker Desktop e rode de novo |
| `o volume <projeto>-db_data já existe` | Há dados de outro projeto com o mesmo nome. Confira de quem são antes de qualquer coisa |
| `CONTRACT.SIGNATURE_MISSING` ao subir o servidor | Normal até a primeira migração. Depois, rode `db:migrate` |
| `Não foi possível conectar ao banco` | Rode `db:start` |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão: Prisma 8.0, Postgres 18, `PrismaService`, scripts `db:*` e `test:db`. Baseada na ideia da `config-prisma` do projeto de referência, reescrita para o Prisma 8, ESM e Windows |
| 2026-12-26 | `(este commit)` | Os testes com banco entram no `ci.yml` do projeto |
| 2026-12-28 | `(este commit)` | Deixa de ser o padrão: sem pedido do Prisma, vale a [`config-sql`](../config-sql/README.md) |
