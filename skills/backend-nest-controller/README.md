# backend-nest-controller

Skill que cria as **rotas HTTP** de um caso de uso no backend, protegidas por login ou públicas, com testes.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- O caso de uso, da [`module-use-case`](../module-use-case/README.md).
- O repositório com o banco, da [`backend-sql-repository`](../backend-sql-repository/README.md) ou da [`backend-prisma-repository`](../backend-prisma-repository/README.md).
- Para rotas protegidas, o login da [`config-auth`](../config-auth/README.md). Sem ele as rotas ficam abertas, e a skill avisa.

## Como usar

Diga a operação e quem pode chamar:

```
cria as rotas de produto: qualquer um lista, só quem está logado cria e altera
```

## O que ela cria

| Arquivo, em `apps/backend/src/modules/<modulo>` | O que é |
|---|---|
| `<entidade>.controller.ts` | As rotas. [Exemplo](references/product.controller.ts) |
| `<entidade>.controller.spec.ts` | Testes das respostas, com o login de verdade e sem banco. [Exemplo](references/product.controller.spec.ts) |
| `<entidade>.integration.http` | Chamadas prontas para a extensão REST Client do VS Code. [Exemplo](references/product.integration.http) |
| `<modulo>.module.ts` (editado) | Registra o controller e os casos de uso. [Exemplo](references/catalog.module.ts) |

| Situação | Resposta |
|---|---|
| Sem login numa rota protegida | 401 |
| Com login, mas sem o perfil exigido por `@Roles()` | 403 |
| Não existe, ou é de outra pessoa | 404 |
| Valor repetido | 409 |
| Campo inválido ou faltando | 422 |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão. Baseada na skill de mesmo nome do curso, com login por cookie no lugar de JWT e testes automáticos além do arquivo `.http` |
| 2026-12-26 | `(este commit)` | Num projeto sem login, oferece a `config-auth` |
| 2026-12-28 | `(este commit)` | Rotas só para administradores, com o `@Roles()` da [`config-users`](../config-users/README.md) |
| 2026-12-28 | `(este commit)` | Indica as skills de SQL escrito à mão, da [`config-sql`](../config-sql/README.md) |
