---
name: shared-validation-rule
description: Cria ou altera uma regra de validação reutilizável em packages/shared/src/validation (classe que implementa ValidationRule), com exportação, testes e documentação. Antes, confere se uma das regras prontas, ou PatternRule e CustomRule, já resolve. Use sempre que o usuário pedir uma nova regra de validação, um novo formato a validar (placa, slug, cor, IBAN...) ou para mudar o comportamento de uma regra existente. Não valida os campos de uma entidade (use module-entity).
---

# shared-validation-rule

## Precisa mesmo de uma regra nova?

Leia `packages/shared/src/validation/index.ts` e pare na primeira opção que servir:

1. Uma regra pronta, ou uma combinação (`EachRule` para listas, `WhenRule` para condições, `AnyOfRule`).
2. Um formato usado num lugar só: `new PatternRule(/.../, 'invalid.sku')` na própria entidade.
3. Uma condição usada num lugar só: `new CustomRule(valor => ..., 'codigo')`.
4. **Regra nova:** só se servir para mais de um módulo e não falar do negócio de nenhum.

Se parar antes da 4, diga isso ao usuário e mostre como usar.

## A regra

Leia antes o arquivo do mesmo assunto e o teste dele: `basic`, `length`, `number`, `format`, `name`, `password`, `br`, `date` ou `combinator` (`.rules.ts`). A regra nova entra **nesse arquivo**, não num arquivo só dela.

```ts
/** Lista sem itens repetidos (comparação com `===`, exceto NaN). Objetos iguais em conteúdo não contam como repetidos. */
export class UniqueItemsRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return Array.isArray(value) && new Set(value).size === value.length ? null : 'repeated.items';
  }
}
```

- **Vazio é aprovado** (`isEmpty`): só a `RequiredRule` recusa.
- **Recebe qualquer coisa** e nunca lança erro: o tipo errado devolve o código.
- Devolve só o código (`repeated.items`), em minúsculas com pontos. O `Validator` junta o nome do campo. O código vira chave de tradução na tela: não mude o de uma regra existente sem procurar quem usa.
- Parâmetros pelo construtor, que lança `RangeError` se não fizerem sentido.
- Expressão regular: com `^` e `$`, sem a flag `g` e sem repetição dentro de repetição (`(a+)+`), que trava com um texto feito para isso.
- Documento com dígito verificador (CPF, IBAN): confirme o algoritmo na fonte oficial, não de memória, e teste com exemplos dela.

## Passos

1. Escreva a regra e exporte-a em `packages/shared/src/validation/index.ts`.
2. Teste no `*.rules.test.ts` do mesmo assunto, com o `check(regra, codigo, validos, invalidos)` que já existe em alguns deles. Cubra: válidos e inválidos nos limites, vazios aprovados (`null`, `undefined`, `''`), tipos errados e parâmetros inválidos.
3. Acrescente a regra na tabela da seção "Validação" do `packages/shared/README.md`.
4. Rode:
   ```bash
   npm test -w @<escopo>/shared
   npm run build
   npm test
   ```
   O build e os testes de tudo, porque os módulos e o backend usam o shared.

## Ao terminar
Diga a regra, o código que ela devolve e como usar. O `packages/shared` de cada projeto é uma cópia: se a regra servir para projetos novos, **ofereça** levá-la também para os templates da `config-shared`. Não altere outros projetos sem o usuário pedir.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
