# module-use-case

Skill que cria um **caso de uso**: uma operação da aplicação, como cadastrar ou alterar um produto. Cria também a interface do repositório, que diz o que o banco precisa saber fazer.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- A entidade criada pela [`module-entity`](../module-entity/README.md).

## Como usar

Diga a operação, quem pode fazê-la e as regras:

```
cria o caso de uso para cadastrar produto: só quem está logado, e o código não pode repetir
```

```
cria os casos de uso de alterar e listar produtos; só o dono altera
```

## O que ela cria

| Arquivo, em `modules/<modulo>` | O que é |
|---|---|
| `src/<agregado>/usecase/<nome>.usecase.ts` | O caso de uso. Exemplos: [criar](references/create-product.usecase.ts), [alterar](references/update-product.usecase.ts), [listar](references/list-products.usecase.ts) |
| `src/<agregado>/usecase/<nome>.usecase.test.ts` | Os testes, sem banco |
| `src/<agregado>/provider/<entidade>.repository.ts` | A interface do repositório. [Exemplo](references/product.repository.ts) |
| `test/in-memory-<entidade>.repository.ts` | O repositório em memória dos testes. [Exemplo](references/in-memory-product.repository.ts) |

O que os exemplos já protegem: ninguém escolhe o dono nem o id pela requisição, um item de outra pessoa responde como se não existisse, e um campo novo da entidade não aparece sozinho na resposta.

Aqui ainda não há banco nem rota. Isso vem com a [`backend-sql-tables`](../backend-sql-tables/README.md), a [`backend-sql-repository`](../backend-sql-repository/README.md) (ou as duas do Prisma) e a [`backend-nest-controller`](../backend-nest-controller/README.md).

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão. Junta as skills `module-use-case` e `module-repository` do curso, com conferência do dono, entrada e saída campo a campo, dois pedidos ao mesmo tempo e exemplos testados |
| 2026-12-28 | `(este commit)` | Indica as skills de SQL escrito à mão, da [`config-sql`](../config-sql/README.md) |
