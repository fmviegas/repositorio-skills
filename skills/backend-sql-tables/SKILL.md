---
name: backend-sql-tables
description: Cria ou atualiza as tabelas do banco de um módulo a partir das entidades dele, com SQL escrito à mão (sem Prisma) - lê as classes que estendem Entity em modules/<modulo>, escreve a migração numerada em apps/backend/migrations com tipos, campos únicos, índices e ligações, mostra o SQL e aplica no banco de desenvolvimento. Use sempre que o usuário pedir para criar a tabela de uma entidade, uma coluna, um índice ou uma migração em SQL, ou quando uma entidade mudou e o banco precisa acompanhar, num projeto preparado pela config-sql. Em projetos com Prisma, use backend-prisma-tables. Não cria repositórios (use backend-sql-repository).
---

# backend-sql-tables

Leva as entidades de **um módulo** para o banco. Não há script: entender uma entidade exige leitura. Siga os passos na ordem.

**Comece lendo o exemplo**, testado num banco de verdade: [`0002_create_products.sql`](references/0002_create_products.sql), a tabela do `Product` da `module-entity`.

## Antes de começar

1. **O módulo tem de estar claro.** Se não estiver, pergunte.
2. **O projeto precisa da `config-sql`:** `apps/backend/src/database/migrate.ts` existe. Se houver `apps/backend/prisma.config.ts`, use a `backend-prisma-tables`. Sem nenhum dos dois, ofereça a `config-sql`.
3. **O banco é o de desenvolvimento.** O servidor do `DATABASE_URL`, em `apps/backend/.env`, tem de ser esta máquina. Se não for, pare e pergunte. Não mostre a senha.
4. **Não há migração pendente:** `npm run db:start -w apps/backend` e `npm run db:status -w apps/backend`.

## Passos

### 1. Ler o domínio
Em `modules/<modulo>/src`: cada classe que estende `Entity`, com as regras de `validate()`; as interfaces de repositório e os casos de uso, que mostram o que é **único**. Leia também as migrações existentes: a tabela de hoje é a soma delas.

### 2. Escrever `apps/backend/migrations/NNNN_o_que_faz.sql`
O próximo número, com quatro dígitos, e um nome específico: `0003_add_products_weight.sql`. **Nunca altere uma migração já aplicada**; crie outra.

- Tabela no plural, tudo em snake_case. Toda tabela tem `id uuid`, `created_at` e `updated_at timestamptz(3)`, sem valor padrão: quem os define é a `Entity`. O `(3)` são os milissegundos, como no `Date`.
- **Dê nome às restrições:** `products_pkey`, `products_sku_key`, `orders_customer_id_fkey`. O repositório as reconhece por ele.
- Não escreva `BEGIN` nem `COMMIT`: o executor já usa uma transação.

| No domínio | Na tabela |
|---|---|
| `string` com `MaxLengthRule(n)` | `varchar(n)` |
| `string` sem limite | `text`. Avise que falta um limite na entidade |
| id de entidade | `uuid` |
| `boolean` | `boolean` |
| `Date` com hora | `timestamptz(3)` |
| Só o dia (`2026-01-31`) | `date`. O driver o devolve como `Date` à meia-noite local: leia com `CAST(coluna AS varchar)` |
| Inteiro, centavos | `integer`. Se passar de 2 bilhões, `bigint`, que chega ao código como **texto** |
| Número com casas decimais | **Pergunte.** `numeric(p, s)` é exato, mas também chega como texto |
| Lista, objeto | **Pergunte**, dizendo a sua sugestão |
| União de textos (`'user' \| 'admin'`) | `varchar(n)`. Quem confere é a entidade |
| Opcional ou que aceita `null` | sem `NOT NULL`. Todo o resto tem `NOT NULL` |

**Únicos.** Procure `findByX` que devolve um só e `ConflictError` nos casos de uso: viram `UNIQUE`. Conferir no caso de uso não basta: dois cadastros ao mesmo tempo passam os dois.

**Ligações.** `REFERENCES` só entre entidades **do mesmo módulo**, com um índice na coluna. Entre módulos, guarde só o `uuid`. Sem `ON DELETE`, o banco recusa apagar algo em uso, e o caso de uso explica. Só use `CASCADE` se o usuário pedir.

**Índices.** Só para uma busca, um filtro ou uma ordem que exista na interface do repositório. `PRIMARY KEY` e `UNIQUE` já criam o seu.

### 3. Mostrar o SQL e conferir
Mostre ao usuário e confira: cada campo tem coluna; `NOT NULL` só no obrigatório; o tamanho é o da validação; nenhuma tabela de outro módulo mudou.

**Pare e pergunte antes de aplicar** se o SQL apagar ou renomear uma tabela ou coluna, trocar um tipo, ou criar uma coluna obrigatória ou única numa tabela que pode ter dados: que valor as linhas antigas recebem? Lembre que a mesma migração vai rodar em **produção**. Para renomear, use `ALTER TABLE ... RENAME COLUMN`, que mantém os dados.

### 4. Aplicar e verificar
```bash
npm run db:migrate -w apps/backend
npm run db:status -w apps/backend   # tem de dizer "Em dia"
npm run test:db -w apps/backend     # aplica tudo do zero num banco de testes
```
Se só cria tabelas, índices ou colunas opcionais, aplique direto depois de mostrar o SQL.

## Ao terminar
Diga as tabelas e colunas criadas, o que ficou único, os índices e **o que você supôs**. Próximo passo: `backend-sql-repository`.

## Nunca
- Apagar ou zerar o banco para uma migração passar, ou mexer na tabela `schema_migrations`.
- Alterar o domínio em `modules/` para caber no banco.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
