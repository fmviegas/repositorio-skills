# module-entity

Skill que cria uma **entidade de domínio**: a classe que representa algo do negócio, como um produto ou um cliente, com as regras que ela nunca pode violar.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- O módulo criado pela [`config-new-module`](../config-new-module/README.md).
- O `packages/shared` ([`config-shared`](../config-shared/README.md)), que projetos novos já têm.

## Como usar

Diga o módulo e os campos. Se souber, diga também os limites e o que não pode repetir:

```
cria a entidade Product no módulo catalog, com vendedor, código (único), nome, preço e descrição opcional
```

```
acrescenta o campo peso, em gramas, no Product
```

## O que ela cria

| Arquivo, em `modules/<modulo>/src/<agregado>` | O que é |
|---|---|
| `model/<entidade>.entity.ts` | A classe. [Exemplo](references/product.entity.ts) |
| `model/<entidade>.entity.test.ts` | Testes de cada limite. [Exemplo](references/product.entity.test.ts) |
| `index.ts` e `model/index.ts` | As exportações |

A entidade é validada ao ser criada: não existe um `Product` inválido no sistema. Para mudar um campo, use `clone()`, que valida de novo.

A skill não cria casos de uso nem tabelas. O próximo passo é a [`module-use-case`](../module-use-case/README.md).

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão. Junta as skills `module-entity` e `module-aggregate` do curso, com validação no construtor, normalização, dinheiro em centavos e um exemplo testado. Não gera o CRUD pronto do `module-aggregate`, que não tinha regra nenhuma |
| 2026-12-28 | `(este commit)` | Indica as skills de SQL escrito à mão, da [`config-sql`](../config-sql/README.md) |
