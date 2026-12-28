---
name: frontend-dashboard
description: Cria ou altera um painel (dashboard) com números e gráficos, do banco até a tela - totais calculados em SQL por um relatório, caso de uso e rota da API, e a tela /painel no Next.js com escolha de período, cartões de números, gráfico de colunas ou de linha por mês, barra de partes de um total e lista dos maiores, com valores ao passar o mouse, pelo teclado e em tabela, no claro, no escuro e no celular. Copia por script os componentes de gráfico, sem instalar bibliotecas. Use sempre que o usuário pedir painel, dashboard, gráfico, indicadores, métricas, KPIs, resumo, ranking ou relatório com números na tela. Exige a config-frontend e as entidades já no banco. Não serve para telas de cadastro (use frontend-crud).
---

# frontend-dashboard

Um painel responde a perguntas com números. **Quem soma é o banco**: a tela nunca busca a lista inteira para contar.

**Comece lendo os exemplos**, compilados, testados com o banco e usados num navegador (`@loja` é o escopo do exemplo). Copie a estrutura e mude as perguntas.

| Arquivo no projeto | Exemplo |
|---|---|
| `modules/<modulo>/src/<entidade>/provider/<entidade>-report.ts`: o que o banco precisa responder | [`product-report.ts`](references/product-report.ts) |
| `.../usecase/get-<entidade>-summary.usecase.ts`: valida o período e completa os meses vazios | [`get-product-summary.usecase.ts`](references/get-product-summary.usecase.ts) e [teste](references/get-product-summary.usecase.test.ts) |
| `apps/backend/src/modules/<modulo>/sql-<entidade>.report.ts`: as consultas | [`sql-product.report.ts`](references/sql-product.report.ts) e [teste com o banco](references/sql-product.report.db-spec.ts) |
| `.../<entidade>-summary.controller.ts`: a rota | [`product-summary.controller.ts`](references/product-summary.controller.ts) e [teste](references/product-summary.controller.spec.ts) |
| `apps/frontend/src/lib/<entidade>-summary-api.ts` | [`product-summary-api.ts`](references/product-summary-api.ts) e [teste](references/product-summary-api.test.ts) |
| `apps/frontend/src/app/(app)/painel/` | [`page.tsx`](references/page.tsx) e [`dashboard.tsx`](references/dashboard.tsx) |

O `lib/price.ts` que o exemplo usa é o da `frontend-crud`.

## Antes de começar

1. **A base visual tem de existir:** `apps/frontend/src/components/app-shell.tsx`. Se não houver, ofereça a `config-frontend`.
2. **Os dados também:** leia as entidades e as tabelas. Se um número pedido não tem de onde sair, diga o que falta. **Nunca use dados inventados**, nem como exemplo provisório.
3. **Combine as perguntas** antes dos gráficos: que números a pessoa quer, sobre quais registros, em que período, e quem pode ver. Proponha de 2 a 4 cartões e de 2 a 4 gráficos, a partir das entidades, e peça que confirme.
4. **Se `/painel` já tiver conteúdo do usuário**, não o troque: acrescente, ou crie outra tela e o item no menu.

## Passos

### 1. Copiar os componentes, uma vez por projeto
Se `src/components/charts` ainda não existir:

```bash
node <skill-dir>/scripts/add-charts.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto. O script copia os componentes e as cores, importa `charts.css` no `globals.css` e roda build, lint e testes do frontend. Não instala nada. Se falhar na etapa 1, nada mudou: repasse o motivo.

### 2. O relatório e o caso de uso, em `modules/`
- A interface diz **o que** se quer saber, sem SQL. Fica separada da do repositório: um relatório não devolve entidades.
- O caso de uso valida o período, com um **máximo**, e recebe o relógio pelo construtor, para o teste escolher a data.
- **Fuso:** decida em que mês cai um registro das 22h do dia 31. No exemplo, `America/Sao_Paulo`.
- **Um mês sem registros tem de aparecer com zero.** O banco só devolve os que têm; quem completa é o caso de uso.
- Todos os números são sobre o mesmo período, para baterem entre si.

### 3. As consultas
Com a `config-sql`, `Sql<Nome>Report`, seguindo as regras da `backend-sql-repository`: valores só como parâmetros, e `COUNT` e `AVG` com `CAST`. Além disso:
- Período com `>=` no começo e `<` no dia seguinte ao fim, sem função em volta da coluna: assim o índice da data serve. Se a tabela pode crescer e não há índice, ofereça criá-lo com a `backend-sql-tables`.
- Uma consulta por pergunta, com `GROUP BY`. Nunca uma por mês nem por item.
- Dinheiro, em centavos. `AVG` e `SUM` sem linhas devolvem `NULL`: trate. Uma soma que pode passar de 2 bilhões não cabe em `integer`: use `CAST(... AS bigint)` e converta com `Number`.
- Com `JOIN`, confira que uma linha não é contada duas vezes.

Teste **com o banco de verdade**: nenhum registro, o último e o primeiro segundo de cada período, no fuso certo, os limites das faixas e a ordem da lista.

Num projeto da `config-prisma`, o contrato e a tela são iguais, mas a classe usa o Prisma (`count`, `aggregate`, `groupBy`, ou SQL parametrizado para agrupar por mês). O exemplo não cobre esse caso: apoie-se nos testes com o banco.

### 4. A rota
Com a `backend-nest-controller`. No módulo Nest:

```ts
SqlProductReport,
{
  provide: GetProductSummary,
  useFactory: (report: SqlProductReport) => new GetProductSummary(report),
  inject: [SqlProductReport],
},
```

Use um endereço próprio, como `/product-summary`. Dentro de `/products`, ele poderia ser confundido com `/products/:id`. Números do negócio não são públicos: sem `@Public()`, e com `@Roles('admin')` se só administradores puderem ver. Confirme com o usuário.

### 5. A tela
Escolha a forma pela pergunta:

| Pergunta | Componente |
|---|---|
| Quanto é? | `MetricCard`, com a comparação em `note` |
| Quanto foi em cada mês? | `TrendChart` |
| Como um valor evolui (saldo, estoque)? | `TrendChart` com `kind="line"` |
| Como o total se divide? | `ShareBar`, de 2 a 5 partes. `ordered` se elas têm ordem, como faixas de preço |
| Quais são os maiores? | `RankingList`, com `href` se houver a tela do item |

- **Um período só**, acima de tudo. Ao trocá-lo, os números antigos ficam na tela, mais claros, até chegarem os novos.
- Mostre os quatro estados: erro, carregando, vazio e com dados.
- O título de cada gráfico diz o que está desenhado. Se o período atual ainda não terminou, avise.
- **Dois eixos no mesmo gráfico, não:** para duas medidas, dois gráficos.
- **Pizza, não:** é difícil comparar fatias parecidas, e a `ShareBar` responde à mesma pergunta. Se o usuário insistir, explique e faça, com até 5 fatias e os valores ao lado.
- As cores são de `charts.css`, na ordem, e cada parte tem sempre a mesma. Verde e vermelho do tema são só para "bom" e "ruim", com texto junto.
- Os componentes não aceitam valores negativos. Se precisar, combine com o usuário antes de mudar.

### 6. Verificar
```bash
npm run test:db -w apps/backend
npm run build
npm run lint
npm run check-types
npm test
```
Com o projeto rodando e dados no banco **de desenvolvimento**, confira no navegador: os números batem com uma consulta feita à parte, a troca de período, o valor ao passar o mouse e pelas setas do teclado, o painel vazio, a largura de um celular e o tema escuro. Só crie dados de teste se o usuário concordar, e apague-os depois. Sem navegador, diga que essa parte não foi conferida.

## Ao terminar
Mostre o endereço, quem pode ver, **o que cada número conta** (que registros, que período, que fuso) e o resultado dos testes.

## Mudar os componentes desta skill
`assets/src` vai para todo projeto, e `assets/tests/src`, só com Vitest. Ao trocar uma cor, confira o conjunto para quem não distingue cores, no claro e no escuro. Depois de mudar, rode a skill num projeto real e olhe no navegador.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script, os componentes ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
