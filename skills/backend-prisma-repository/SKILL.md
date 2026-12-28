---
name: backend-prisma-repository
description: Implementa no backend NestJS, com Prisma 8, uma interface de repositório definida num módulo de domínio (ex.: UserRepository em modules/auth) - cria apps/backend/src/modules/<modulo>/prisma-<nome>.repository.ts, converte valor repetido em ConflictError (409) e id inexistente em NotFoundError (404), registra a classe no módulo Nest e escreve testes que rodam num banco Postgres de verdade. Use sempre que o usuário pedir para implementar, criar ou ligar um repositório ao banco, ao Prisma ou ao Postgres, ou para salvar ou buscar uma entidade no banco. Exige a config-prisma e a tabela já criada (backend-prisma-tables). Em projetos da config-sql, use backend-sql-repository.
---

# backend-prisma-repository

Implementa **uma interface de repositório** por vez. Não há script: siga os passos na ordem e não pule os testes.

**Comece lendo os dois exemplos**, compilados e testados com um banco real:
- [`references/prisma-user.repository.ts`](references/prisma-user.repository.ts): todas as operações, com filtro, ordenação e paginação.
- [`references/prisma-user.repository.db-spec.ts`](references/prisma-user.repository.db-spec.ts): os testes.

**É Prisma 8.** Não existem `PrismaClient`, `findUnique`, `findMany`, `$transaction([...])` nem o erro `P2002`. O que não estiver nos exemplos, consulte em https://www.prisma.io/docs/orm/reference/orm-client.md; não escreva de memória.

## Antes de começar

1. **A interface tem de estar clara**, pelo nome ou pelo caminho. Se houver mais de uma possível, pergunte.
2. **O projeto precisa da `config-prisma`:** existem `apps/backend/src/prisma/prisma.service.ts`, `src/prisma/errors.ts` e o script `test:db`.
3. **A tabela precisa existir**, com todos os campos da entidade, em `apps/backend/src/prisma/<modulo>.prisma`. Se não, pare e ofereça a `backend-prisma-tables`.
4. **O módulo Nest precisa existir:** `apps/backend/src/modules/<modulo>/<modulo>.module.ts`.

## Passos

### 1. Ler o contrato
Leia a interface **com os comentários**, as interfaces que ela estende em `packages/shared/src/data`, a entidade e os casos de uso que a usam. Anote que erro cada método promete.

### 2. Escrever `prisma-<nome>.repository.ts`
Na raiz de `apps/backend/src/modules/<modulo>/`, com a classe `Prisma<NomeDaInterface>`.

- **Implemente só os métodos da interface.** O exemplo tem mais do que a maioria precisa.
- **`toRow` e `toEntity`** convertem entre a entidade e a linha. O tipo de `toEntity` sai de `toRow`, sem `any` nem `as`: assim um campo obrigatório esquecido não compila. `toEntity` chama o construtor da entidade.
- **Campo opcional:** `?? null` em `toRow` e `?? undefined` em `toEntity`. Com `undefined`, o Prisma ignora o campo, e o `update` deixa o valor antigo no banco.
- **`Decimal`:** o Prisma lê e grava `BigNumber`, e a entidade costuma usar `number`. Converta nas duas funções:

  ```ts
  import { BigNumber } from '@prisma/orm-postgres/runtime';

  // toRow
  description: product.description ?? null,
  price: new BigNumber(product.price),

  // toEntity
  return new Product({
    ...row,
    description: row.description ?? undefined,
    price: row.price.toNumber(),
  });
  ```
- **`create`:** cada campo `@unique` vira um `ConflictError`, com `isUniqueViolation(error, '<tabela>_<coluna>_key')`. Use **a mesma mensagem** que o caso de uso já lança. O nome da restrição está no SQL da migração. Outros erros seguem como vieram.
- **`update` e `delete`:** `updateAndCount` / `deleteAndCount`; se o resultado for `0`, `NotFoundError('<entidade>.not.found')`. O `update` não muda `id` nem `createdAt`, e também trata campos únicos.
- **Buscas:** devolvem `null` quando não encontram.
- **`findPage`:** a ordem termina sempre pelo `id`, senão itens repetem ou somem entre as páginas. Liste em `orderByField` só os campos que podem ordenar, sem dados sensíveis como o hash da senha. Texto de busca passa por `escapeLike`.
- **Sem regra de negócio:** validar, normalizar e gerar hash são do domínio.

### 3. Registrar no módulo Nest
Em `<modulo>.module.ts`: `imports: [PrismaModule]` e a classe em `providers`. O `PrismaModule` **não** é global; sem o import, os testes que carregam só esse módulo quebram. Exporte a classe só se outro módulo precisar dela.

### 4. Testar com o banco de verdade
Crie `prisma-<nome>.repository.db-spec.ts`, ao lado. Um teste com banco falso não prova nada aqui. Cubra o que a interface tiver:
- gravar e ler de volta com `toEqual`, **com todos os campos preenchidos, inclusive os opcionais** (um opcional esquecido compila);
- cada campo opcional: gravar sem ele, e apagá-lo com o `update`;
- cada `Decimal`: valores com centavos (ex.: `0.29`, `1005.55`) voltam iguais;
- `null` quando não encontra;
- valor repetido em **dois `create` ao mesmo tempo**: um passa, o outro é `ConflictError`;
- **cada** campo único, no `create` e no `update`: a mensagem é a do campo que se repetiu;
- id repetido **não** vira o erro do campo único;
- atualizar e apagar um id inexistente: `NotFoundError`;
- páginas com total certo, sem repetir nem pular, com `createdAt` iguais;
- busca por `%` não traz tudo.

```bash
npm run db:start -w apps/backend
npm run test:db -w apps/backend     # num banco separado, <projeto>_test
npm test -w apps/backend            # estes não usam banco e têm de continuar passando
npm run lint -w apps/backend
npm run build
```

## Ao terminar
Diga qual interface foi implementada, os arquivos criados e mudados, que erros cada caso gera e o resultado dos testes. Se o `ci.yml` não tiver o `test:db`, avise que o CI não roda esses testes.

## Nunca
- Alterar algo em `modules/` ou `packages/shared`. Se a interface não servir, diga o que falta e pergunte.
- Alterar tabelas ou migrações: isso é da `backend-prisma-tables`.
- Criar endpoint ou caso de uso sem o usuário pedir.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças". Se mudar um exemplo, compile-o e rode os testes dele num projeto real antes.
