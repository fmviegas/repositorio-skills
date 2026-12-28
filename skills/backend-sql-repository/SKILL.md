---
name: backend-sql-repository
description: Implementa no backend NestJS, com SQL escrito à mão (sem Prisma), uma interface de repositório definida num módulo de domínio (como ProductRepository em modules/catalog) - cria apps/backend/src/modules/<modulo>/sql-<nome>.repository.ts com consultas parametrizadas, busca e paginação, converte valor repetido em ConflictError (409) e id inexistente em NotFoundError (404), registra a classe no módulo Nest e escreve testes que rodam num banco Postgres de verdade. Use sempre que o usuário pedir para implementar ou ligar um repositório ao banco, salvar ou buscar uma entidade, ou escrever uma consulta ou relatório em SQL, num projeto preparado pela config-sql. Em projetos com Prisma, use backend-prisma-repository. Exige a tabela já criada (backend-sql-tables).
---

# backend-sql-repository

Implementa **uma interface de repositório** por vez. Não há script: siga os passos na ordem e não pule os testes.

**Comece lendo os dois exemplos**, compilados e testados com um banco real:
- [`references/sql-product.repository.ts`](references/sql-product.repository.ts)
- [`references/sql-product.repository.db-spec.ts`](references/sql-product.repository.db-spec.ts)

## Antes de começar

1. **A interface tem de estar clara**, pelo nome ou pelo caminho. Se houver mais de uma possível, pergunte.
2. **O projeto precisa da `config-sql`:** existe `apps/backend/src/database/database.service.ts`. Se houver `src/prisma/prisma.service.ts`, use a `backend-prisma-repository`.
3. **A tabela precisa existir**, com todos os campos da entidade, em `apps/backend/migrations/`. Se não, pare e ofereça a `backend-sql-tables`.
4. **O módulo Nest precisa existir:** `apps/backend/src/modules/<modulo>/<modulo>.module.ts`.

## Passos

### 1. Ler o contrato
Leia a interface **com os comentários**, as que ela estende em `packages/shared/src/data`, a entidade e os casos de uso que a usam. Anote que erro cada método promete.

### 2. Escrever `sql-<nome>.repository.ts`
Na raiz de `apps/backend/src/modules/<modulo>/`, com a classe `Sql<NomeDaInterface>`. Implemente só os métodos da interface.

- **Todo valor vai como parâmetro** (`$1`, `$2`...). Nunca ponha um valor no texto do SQL, nem um "seguro". A única parte montada é a ordenação, com nomes de coluna de um mapa fixo (`SORT_COLUMNS`), e um campo fora dele é um erro. Não ponha nele dados sensíveis, como o hash da senha.
- **Escreva as colunas**, sem `SELECT *`: uma coluna nova não pode quebrar a leitura.
- **`<Entidade>Row`** descreve a linha como o banco a devolve, e `toEntity` chama o construtor da entidade. O TypeScript **não confere** o SQL: uma coluna esquecida só aparece no teste.
- **Tipos que chegam diferentes:** `numeric`, `bigint` e `COUNT(*)` chegam como texto. Declare `string` na linha e converta em `toEntity`; no `COUNT`, use `CAST(COUNT(*) AS integer)`. Uma lista ou objeto para uma coluna `jsonb` vai com `JSON.stringify`.
- **Opcional:** `?? null` ao gravar, se a entidade usar `undefined`.
- **`create`:** cada `UNIQUE` vira um `ConflictError`, com `isUniqueViolation(error, '<restrição>')` e **a mesma mensagem** do caso de uso. Outros erros seguem como vieram.
- **`update` e `delete`:** `execute` devolve quantas linhas mudaram; se `0`, `NotFoundError('<entidade>.not.found')`. O `update` não muda `id` nem `created_at`, e também trata os campos únicos.
- **Ligação com outra tabela:** `isForeignKeyViolation`, com o erro que a interface promete.
- **Buscas:** `null` quando não encontram. Trecho de texto: `LOWER(x) LIKE LOWER($1) ESCAPE '!'`, com `contains()` de `src/database/like.ts`.
- **Páginas:** a ordem termina sempre pelo `id`, senão itens repetem ou somem. O filtro do total e o da lista são o mesmo.
- **Várias gravações que dependem uma da outra:** `this.db.transaction(async (sql) => ...)`, usando só o `sql` lá dentro. Uma única instrução não precisa.
- **Dados de várias tabelas:** um `JOIN`, e não uma consulta por linha.
- **SQL padrão:** `OFFSET ... FETCH NEXT`, `CAST`, `COALESCE`, `CASE`. Se precisar de algo só do PostgreSQL, comente.
- **Sem regra de negócio:** validar, normalizar e gerar hash são do domínio.

### 3. Registrar no módulo Nest
Em `<modulo>.module.ts`: `imports: [DatabaseModule]`, que **não** é global, e a classe em `providers`. Exporte-a só se outro módulo precisar.

### 4. Testar com o banco de verdade
Crie `sql-<nome>.repository.db-spec.ts`, ao lado. Cubra o que a interface tiver:
- gravar e ler de volta com `toEqual`, **com todos os campos no limite**, inclusive os opcionais;
- alterar **todos** os campos de uma vez, e apagar cada opcional. É o que pega dois parâmetros trocados;
- `null` quando não encontra; atualizar e apagar um id inexistente;
- valor repetido em **dois `create` ao mesmo tempo**, e no `update`; id repetido **não** vira o erro do campo único;
- páginas sem repetir nem pular, com datas iguais; cada ordem; um campo fora do mapa é recusado;
- busca com `%`, `_` e aspas;
- numa transação, a falha no meio não deixa nada gravado.

```bash
npm run db:start -w apps/backend
npm run test:db -w apps/backend     # num banco separado, <projeto>_test
npm test -w apps/backend            # estes não usam banco e têm de continuar passando
npm run lint -w apps/backend
npm run build
```

## Ao terminar
Diga qual interface foi implementada, os arquivos criados e mudados, que erros cada caso gera e o resultado dos testes. Próximo passo: `backend-nest-controller`.

## Nunca
- Alterar algo em `modules/` ou `packages/shared`. Se a interface não servir, diga o que falta e pergunte.
- Alterar tabelas ou migrações: isso é da `backend-sql-tables`.
- Criar endpoint ou caso de uso sem o usuário pedir.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças". Se mudar um exemplo, compile-o e rode os testes dele num projeto real antes.
