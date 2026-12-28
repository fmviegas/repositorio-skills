# frontend-crud

Skill que cria as **telas de cadastro** de uma entidade: lista, formulário e exclusão, ligadas à API.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Menu e componentes da [`config-frontend`](../config-frontend/README.md).
- As rotas da entidade, criadas com a [`backend-nest-controller`](../backend-nest-controller/README.md).

## Como usar

```
cria as telas de produtos, com busca por nome
```

Ajuda dizer as colunas da lista, o texto de cada opção e quem pode usar. O que faltar, o Claude pergunta.

## O que ela cria

Em `apps/frontend/src`, no exemplo dos produtos:

| Arquivo | Para quê |
|---|---|
| `app/(app)/produtos` | A lista, com busca, páginas e exclusão. [Exemplo](references/product-list.tsx) |
| `app/(app)/produtos/novo` e `[id]` | Criar e alterar, com o mesmo formulário. [Exemplo](references/product-form.tsx) |
| `lib/products-api.ts` | As chamadas e o texto de cada erro. [Exemplo](references/products-api.ts) |
| `lib/products-api.test.ts` | Avisa se uma regra do domínio ficar sem texto. [Exemplo](references/products-api.test.ts) |
| `lib/navigation.ts` (editado) | O item no menu |

## Como as telas se comportam

- Quem valida é a API. Cada erro aparece no campo certo, e o que foi digitado não se perde.
- Depois de criar, alterar ou excluir, aparece um aviso no canto.
- Excluir pede confirmação.
- Sair do formulário descarta o que não foi salvo.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão. Os exemplos saíram de um cadastro de produtos completo, com os mesmos campos do exemplo do curso, testado com o banco e no navegador |
| 2026-12-28 | `(este commit)` | Campo de escolha com busca, para ligar um cadastro a outro (a categoria do produto, por exemplo) |
