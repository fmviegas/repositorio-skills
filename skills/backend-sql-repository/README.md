# backend-sql-repository

Skill que implementa um **repositório** com SQL escrito à mão: pega uma interface do domínio, como `ProductRepository`, e cria a classe que grava e busca no Postgres, com testes.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto preparado pela [`config-sql`](../config-sql/README.md), com o Docker rodando. Se ele usa o Prisma, a skill é a [`backend-prisma-repository`](../backend-prisma-repository/README.md).
- A tabela já criada, pela [`backend-sql-tables`](../backend-sql-tables/README.md).

## Como usar

```
implementa o ProductRepository
```

## O que ela cria

| Arquivo, em `apps/backend/src/modules/<modulo>` | O que é |
|---|---|
| `sql-<nome>.repository.ts` | A classe `Sql<Interface>`. [Exemplo](references/sql-product.repository.ts) |
| `sql-<nome>.repository.db-spec.ts` | Testes num banco separado do de desenvolvimento. [Exemplo](references/sql-product.repository.db-spec.ts) |
| `<modulo>.module.ts` (editado) | Registra a classe e importa o `DatabaseModule` |

Os erros do banco viram erros do domínio, que o backend já transforma em resposta HTTP:

| Situação | Erro | HTTP |
|---|---|---|
| Valor repetido num campo único | `ConflictError` | 409 |
| Atualizar ou apagar um id que não existe | `NotFoundError` | 404 |

**Os testes importam mais aqui do que com o Prisma:** o TypeScript não lê o SQL, e um nome de coluna errado só aparece quando a consulta roda.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão, para projetos da `config-sql`. Exemplo com o `Product` da `module-entity`, testado num projeto novo |
