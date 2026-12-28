# backend-prisma-repository

Skill que implementa um **repositório** com o banco de verdade: pega uma interface do domínio, como `UserRepository`, e cria a classe que grava e busca no Postgres, com testes.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto preparado pela [`config-prisma`](../config-prisma/README.md), com o Docker rodando.
- A tabela já criada, pela [`backend-prisma-tables`](../backend-prisma-tables/README.md).

## Como usar

```
implementa o UserRepository com o Prisma
```

## O que ela cria

| Arquivo, em `apps/backend/src/modules/<modulo>` | O que é |
|---|---|
| `prisma-<nome>.repository.ts` | A classe `Prisma<Interface>`. [Exemplo](references/prisma-user.repository.ts) |
| `prisma-<nome>.repository.db-spec.ts` | Testes num banco separado do de desenvolvimento. [Exemplo](references/prisma-user.repository.db-spec.ts) |
| `<modulo>.module.ts` (editado) | Registra a classe e importa o `PrismaModule` |

Os erros do banco viram erros do domínio, que o backend já transforma em resposta HTTP:

| Situação | Erro | HTTP |
|---|---|---|
| Valor repetido num campo único | `ConflictError` | 409 |
| Atualizar ou apagar um id que não existe | `NotFoundError` | 404 |

A skill não altera o domínio, não cria tabelas e não cria endpoints.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão, para o Prisma 8. Baseada na skill de mesmo nome do projeto de referência, com erros do domínio, a nossa paginação, tipos sem `any` e testes com banco real |
| 2026-12-26 | `(este commit)` | O aviso sobre o CI só aparece se o `ci.yml` não rodar o `test:db` |
| 2026-12-26 | `(este commit)` | Regras e testes para campo opcional, `Decimal` e mais de um campo único, que faltaram ao testar a skill com um `Product` |
| 2026-12-26 | `(este commit)` | O teste de exemplo confere também a mensagem do valor repetido |
| 2026-12-28 | `(este commit)` | A descrição aponta a skill equivalente para projetos da [`config-sql`](../config-sql/README.md) |
