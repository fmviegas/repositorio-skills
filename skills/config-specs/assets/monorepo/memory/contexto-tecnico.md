# Contexto técnico

## Base

| Parte | O que é |
|---|---|
| `apps/frontend` | Next.js (App Router), TypeScript e Tailwind |
| `apps/backend` | NestJS, API REST com JSON |
| `modules/<modulo>` | As regras de negócio, um pacote por área: `__NAMESPACE__/<modulo>` |
| `packages/shared` | Entidade base, caso de uso, repositórios, erros e validação |

Estas partes entram no projeto quando a skill delas roda. Confira se já estão aqui antes de contar com elas:

| Parte | Skill | Já está no projeto se existir |
|---|---|---|
| Shared e filtro de erros | `config-shared` | `packages/shared` |
| Banco: Postgres com SQL escrito à mão (o padrão) | `config-sql` | `apps/backend/src/database/migrate.ts` |
| Banco: Postgres com Prisma 8 (no lugar da `config-sql`, se foi pedido) | `config-prisma` | `apps/backend/prisma.config.ts` |
| Login (sessão em cookie) | `config-auth` | `modules/auth` |
| Menu e componentes | `config-frontend` | `apps/frontend/src/components/app-shell.tsx` |
| Componentes de gráfico, para o painel | `frontend-dashboard` | `apps/frontend/src/components/charts` |
| Administradores e telas de usuários | `config-users` | `apps/backend/src/modules/auth/roles.ts` |

O `README.md` da raiz diz como rodar, testar e configurar.

## Limites entre as partes

- `modules/` não importa NestJS, Prisma, HTTP nem React.
- O frontend fala só com a API. Dos pacotes de `modules/`, usa os tipos.
- Quem valida e quem protege é a API. A tela traduz os códigos de erro em textos.
- O controller não tem regra de negócio e nunca devolve a entidade direto.

## Decisões do projeto

<!-- Uma por linha, com a data e o motivo. Ex.: "2026-01-31: preços em centavos, para não errar no arredondamento." -->

_Nenhuma ainda._
