# backend-nest-provider

Skill que liga o backend a um **serviço externo**: implementa uma interface do domínio, como enviar e-mail ou descobrir o endereço de um CEP.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- A interface no módulo, criada pela [`module-use-case`](../module-use-case/README.md).
- O módulo NestJS, criado pela [`config-new-module`](../config-new-module/README.md).

## Como usar

```
implementa o AddressLookup com o ViaCEP
```

Se o serviço pedir uma chave, a skill diz o nome da variável, e **você** a coloca em `apps/backend/.env`. Não cole chaves na conversa.

## O que ela cria

| Arquivo, em `apps/backend` | O que é |
|---|---|
| `src/modules/<modulo>/<nome>.provider.ts` | A implementação. [Exemplo](references/via-cep-address-lookup.provider.ts) |
| `src/modules/<modulo>/<nome>.provider.spec.ts` | Testes contra um servidor local, sem internet. [Exemplo](references/via-cep-address-lookup.provider.spec.ts) |
| `src/modules/<modulo>/<modulo>.module.ts` (editado) | Registra a classe |
| `.env.example` (editado) | As variáveis novas, quando houver |

Se o serviço demorar, cair ou responder algo estranho, a API responde 503, e o motivo fica só no log.

Para repositórios, use a [`backend-sql-repository`](../backend-sql-repository/README.md) ou, com o Prisma, a [`backend-prisma-repository`](../backend-prisma-repository/README.md).

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão. Baseada na `backend-provider-implementation` do curso, com tempo limite, conferência da resposta e testes sem internet. O exemplo de bcrypt saiu: o login usa o scrypt do `@nestjs/authentication` |
| 2026-12-28 | `(este commit)` | Indica as skills de SQL escrito à mão, da [`config-sql`](../config-sql/README.md) |
