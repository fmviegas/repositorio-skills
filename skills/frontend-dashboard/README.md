# frontend-dashboard

Skill que cria um **painel com números e gráficos**, do banco até a tela.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- A base visual da [`config-frontend`](../config-frontend/README.md).
- As entidades já no banco, com a [`backend-sql-tables`](../backend-sql-tables/README.md).

## Como usar

Diga o que você quer saber, e não só "um painel":

```
cria o painel com quantos produtos foram cadastrados por mês, o preço médio e os 5 mais caros
```

O Claude propõe os números e os gráficos, e confirma com você antes de fazer.

## O que você ganha

| Componente | Para quê |
|---|---|
| `MetricCard` | Um número, com a comparação |
| `TrendChart` | Colunas ou linha ao longo dos meses |
| `ShareBar` | Como um total se divide |
| `RankingList` | Os maiores, em ordem |
| `ChartCard` | A moldura com o título |

Ficam em `apps/frontend/src/components/charts`, e as cores, em `src/app/charts.css`. Funcionam no claro, no escuro e no celular. O valor de cada mês aparece ao passar o mouse, pelas setas do teclado e em "Ver em tabela".

As contas são feitas pelo banco, em SQL, com testes. A tela só mostra o resultado.

## Decisões

- **Sem biblioteca de gráficos.** Estes quatro tipos cabem em poucos arquivos. Se você precisar de algo como mapas ou zoom, uma biblioteca passa a valer a pena.
- **Sem pizza.** É difícil comparar fatias parecidas. A `ShareBar` responde à mesma pergunta, com os valores ao lado.
- **Meses no fuso de São Paulo.** Uma venda das 22h do dia 31 conta no mês certo.
- **Mês sem registros aparece com zero**, em vez de sumir do gráfico.

## O que não faz

Valores negativos, várias linhas no mesmo gráfico, exportar para Excel ou PDF e atualizar sozinho. O exemplo de consultas é em SQL: num projeto com o Prisma, elas precisam ser adaptadas.

## Se der erro

| Mensagem do script | O que fazer |
|---|---|
| `faltam src/...: rode a config-frontend antes` | O projeto não tem a base visual, ou tem uma versão antiga |
| `já existe. A skill nunca sobrescreve arquivos` | Os componentes já estão no projeto: peça direto o painel |
| `o globals.css não tem a linha @import "./theme.css"` | O arquivo foi alterado. Peça ajuda ao Claude para adaptar |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão. A ideia dos cartões, gráficos e rankings veio do curso; o código é próprio, com as cores do tema e sem bibliotecas novas |
