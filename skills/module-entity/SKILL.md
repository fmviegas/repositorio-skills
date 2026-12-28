---
name: module-entity
description: Cria ou altera uma entidade de domínio dentro de um módulo existente (como Product em modules/catalog) - monta as pastas model, provider e usecase quando o agregado é novo, escreve a classe que estende Entity do packages/shared com validação no construtor e normalização, e os testes de cada limite. Use sempre que o usuário pedir para criar, modelar ou completar uma entidade, um agregado ou uma classe de domínio, ou para acrescentar um campo ou uma regra numa entidade. Não cria caso de uso nem interface de repositório (use module-use-case) nem tabela no banco (use backend-sql-tables ou backend-prisma-tables).
---

# module-entity

Cria **uma entidade** por vez. Não há script: as regras dependem do negócio.

**Comece lendo os exemplos**, compilados e testados: [`product.entity.ts`](references/product.entity.ts) e [`product.entity.test.ts`](references/product.entity.test.ts). `@loja` é o escopo do exemplo; use o do projeto. Se o projeto já tiver entidades, siga o estilo delas.

## Antes de começar

1. **O módulo tem de existir** (`modules/<modulo>/src/index.ts`). Se não, ofereça a `config-new-module`.
2. **O projeto precisa do `packages/shared`.** Se não tiver, ofereça a `config-shared`.
3. **Os campos têm de estar claros:** nome, tipo, se é obrigatório e se pode repetir. Pergunte só o que muda o resultado, numa mensagem só. Limites óbvios, como o tamanho de um nome, você propõe e informa no fim.

## Passos

### 1. Pastas
```
modules/<modulo>/src/<agregado>/
  index.ts                     export * de model (e de provider e usecase, quando existirem)
  model/index.ts               exporta a classe e o tipo dos props
  model/<entidade>.entity.ts
  model/<entidade>.entity.test.ts
```
Nomes em kebab-case, em inglês, no singular. Acrescente `export * from './<agregado>';` ao `src/index.ts` do módulo, sem tirar nada. **Não crie arquivos vazios** nem casos de uso de enfeite.

Uma entidade que só existe dentro de outra (item de um pedido) fica no `model/` da principal. Uma que vive sozinha tem a própria pasta.

### 2. A entidade
- `interface <Nome>Props extends EntityProps`, com `readonly` em tudo. Comente só o que o nome não diz: unidade, formato, se não se repete.
- O construtor recebe só os props, porque `clone()` o chama assim. **A `Entity` valida ao construir:** não existe entidade inválida, e ninguém chama `validate()` de fora.
- **Normalize no construtor** o que tem mais de uma forma de escrever: espaços, maiúsculas de e-mail e de código. Se o campo for usado numa busca, exponha a função (`Product.normalizeSku`).
- Um valor pode vir de uma requisição com o tipo errado: normalizar não pode quebrar, a validação é que acusa.
- Um getter por campo. Em `validate()`, leia de `this.props`; campos declarados na classe ainda não existem nesse momento.
- Para mudar, `clone({...})`. Sem setters.

| Campo | Como guardar |
|---|---|
| Dinheiro | Inteiro em centavos (`priceInCents`). `number` com decimais erra contas |
| Senha | Só o hash, gerado fora da entidade |
| Outra entidade de outro módulo | Só o id, com `UuidRule` |
| Situação (`draft`, `paid`) | União de textos, com `InRule` |
| Opcional | `campo?: T \| null`, com o getter devolvendo `null` |

### 3. As regras
Use as de `packages/shared/src/validation`; leia o `index.ts` de lá antes, para usar os nomes certos. `fieldCode` é `<entidade>.<campo>`, igual ao nome do campo.

- **Só a `RequiredRule` recusa o vazio.** As outras aprovam vazio: `[new EmailRule()]` quer dizer "opcional, mas válido se vier".
- Todo texto tem `MaxLengthRule`, e todo número tem limite ou `IntegerRule`: também é isso que recusa um objeto no lugar do valor.
- Formato próprio de um campo: `PatternRule(/.../, 'invalid.sku')`. Condição própria: `CustomRule`. Regra que serve para outros módulos: `shared-validation-rule`.
- Unicidade não é da entidade: ela não enxerga as outras. Escreva no comentário do campo ("Não se repete"); quem garante é o caso de uso e o índice único.

### 4. Os testes
Ao lado da entidade, com Jest (`@jest/globals`). Cubra: todos os getters; a normalização; `clone` validando de novo sem mudar o original; **o último valor aceito e o primeiro recusado** de cada limite, com o código exato; todos os obrigatórios de uma vez com `{}`; tipo errado em cada campo.

```bash
npm test -w @<escopo>/<modulo> -- <entidade> --coverage --collectCoverageFrom="src/<agregado>/model/*.ts"
npm run build -w @<escopo>/<modulo>
```
A entidade tem de ter 100% de cobertura. Isso é o mínimo, não a prova: o que conta são os limites.

## Ao terminar
Diga os campos, os limites **que você escolheu**, o que não pode repetir e o resultado dos testes. Próximo passo: `module-use-case`. Se a tabela já existir e um campo mudou, avise que falta a `backend-sql-tables` (ou `backend-prisma-tables`, se o projeto usa o Prisma).

## Nunca
- Importar NestJS, Prisma ou outro framework em `modules/`.
- Mudar a `Entity` base ou o `packages/shared` para uma entidade caber.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
