# shared-validation-rule

Skill que cria uma **regra de validação reutilizável** no `packages/shared`, para usar em qualquer módulo.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- O `packages/shared` ([`config-shared`](../config-shared/README.md)).

## Como usar

Diga o que é válido, o que não é e, se quiser, o código do erro:

```
cria uma regra que recusa listas com itens repetidos
```

Ela confere primeiro se uma das regras prontas já resolve. Um formato usado num lugar só não precisa de regra nova: basta um `PatternRule` na entidade.

## O que ela muda

Tudo em `packages/shared`: a regra e os testes, no arquivo do mesmo assunto em `src/validation/`, a exportação no `index.ts` e a tabela de regras do `README.md`.

Cada projeto tem a sua cópia do shared. Para a regra chegar também aos projetos novos, peça para levá-la aos templates da `config-shared`.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão. Baseada na skill de mesmo nome do curso, adaptada ao nosso shared: regras agrupadas por assunto e conferência das regras prontas antes de criar outra |
