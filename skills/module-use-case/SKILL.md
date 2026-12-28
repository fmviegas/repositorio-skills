---
name: module-use-case
description: Cria ou altera um caso de uso num módulo de domínio existente (como CreateProduct em modules/catalog), junto com o que ele precisa - a interface do repositório, com os contratos do packages/shared, as interfaces de serviços externos e um repositório em memória para os testes. Use sempre que o usuário pedir para criar um caso de uso, uma operação ou regra de negócio (cadastrar, alterar, remover, listar, buscar), um CRUD no domínio, ou uma interface ou contrato de repositório. Não cria a entidade (use module-entity), a implementação com banco (use backend-sql-repository ou backend-prisma-repository) nem a rota HTTP (use backend-nest-controller).
---

# module-use-case

Um caso de uso é **uma operação** da aplicação. Esta skill cria também as interfaces de que ele depende, porque são os casos de uso que dizem o que o repositório precisa ter.

**Comece lendo os exemplos**, compilados e testados (`@loja` é o escopo do exemplo):

| Situação | Exemplo |
|---|---|
| Criar, com campo que não se repete | [`create-product.usecase.ts`](references/create-product.usecase.ts) e [teste](references/create-product.usecase.test.ts) |
| Alterar só o que veio, conferindo o dono | [`update-product.usecase.ts`](references/update-product.usecase.ts) e [teste](references/update-product.usecase.test.ts) |
| Listar com página e filtro | [`list-products.usecase.ts`](references/list-products.usecase.ts) e [teste](references/list-products.usecase.test.ts) |
| Interface do repositório e a versão em memória | [`product.repository.ts`](references/product.repository.ts) e [`in-memory-product.repository.ts`](references/in-memory-product.repository.ts) |
| Saída comum a vários casos de uso | [`product.output.ts`](references/product.output.ts) |

## Antes de começar

1. **A entidade tem de existir** em `modules/<modulo>/src/<agregado>/model`. Se não, ofereça a `module-entity`.
2. **A operação tem de estar clara.** Se o pedido não disser, pergunte de uma vez: quem pode fazer, o que não pode repetir e o que devolve. Não invente regra de negócio.
3. "Um CRUD" é um caso de uso por operação, e **só as que o usuário vai usar**.

## Passos

### 1. A interface do repositório: `provider/<entidade>.repository.ts`
- Componha com `CreateRepository`, `UpdateRepository`, `DeleteRepository`, `FindByIdRepository` e `FindPageRepository` do shared. **Só o que os casos de uso usam**; `CrudRepository` só se usar tudo.
- Buscas próprias devolvem `null` quando não encontram: `findBySku(sku): Promise<Product | null>`.
- Escreva no comentário **os erros prometidos**, com o código: a `backend-sql-repository` (ou a do Prisma) vai implementar o que estiver escrito ali.
- Serviço externo (e-mail, hash, CEP) é outra interface: `provider/<nome>.provider.ts`. Ela fala do domínio, sem citar biblioteca nem HTTP.
- Exporte em `provider/index.ts` com `export type`.

### 2. O caso de uso: `usecase/<verbo>-<entidade>.usecase.ts`
Classe `CreateProduct`, sem sufixo, com `CreateProductInput` e uma saída; `implements UseCase<Input, Output>`. Sem saída útil, `void`.

- **Dependências no construtor, como interfaces**, só com o que ele usa: `Pick<ProductRepository, 'create' | 'findBySku'>`.
- **Desestruture a entrada campo a campo.** Nunca passe `input` inteiro para a entidade: um campo a mais na requisição, como `id` ou `role`, seria gravado.
- **Quem está logado chega na entrada** (`sellerId`), nunca é buscado aqui.
- **O dono é conferido aqui**, não no controller. Item de outra pessoa dá o mesmo `NotFoundError` de um que não existe.
- **Criar:** o construtor da entidade já valida. Se algo caro vem antes (hash) ou há um campo que não é da entidade (senha), valide tudo junto antes, com `Validator`.
- **Não repetir:** confira antes, para dar um erro claro, e conte com o `ConflictError` do `create()`, que cobre dois pedidos ao mesmo tempo.
- **Ids recebidos** passam por `UuidRule`: um id inválido faz o Postgres falhar, e a resposta seria 500.
- **Alterar:** `undefined` mantém, `null` apaga o que é opcional. O valor padrão na desestruturação faz isso. Depois, `entidade.clone(...)`.
- **Listar:** `page` a partir de 1 e `size` com máximo.
- **Saída campo a campo**, nunca a entidade: assim um campo novo, como um hash, não vaza.
- Erros: `ValidationException` 422, `NotFoundError` 404, `ConflictError` 409, `UnauthorizedError` 401, com códigos como `product.not.found`. Documente com `@throws`.

Exporte em `usecase/index.ts` e garanta que o `index.ts` do agregado exporta `model`, `provider` e `usecase`.

### 3. Os testes: `usecase/<nome>.usecase.test.ts`
- Repositório em memória em `modules/<modulo>/test/in-memory-<entidade>.repository.ts`, **com os mesmos erros que a interface promete**. Fica fora de `src` para não ir para o `dist`. Reaproveite o que existir.
- Sem `jest.fn()` no lugar das dependências: classes simples mostram o resultado, e não só a chamada.
- Cubra: o caminho certo, com `toEqual` na saída inteira; cada erro do `@throws`, com o código exato; que **nada foi gravado** quando falha; campos a mais ignorados; dono errado; dois pedidos ao mesmo tempo, se houver campo que não repete.

```bash
npm test -w @<escopo>/<modulo> -- --coverage --collectCoverageFrom="src/<agregado>/**/*.ts"
npm run build -w @<escopo>/<modulo>
```
100% de cobertura no caso de uso. Para conferir que os testes valem, tire uma proteção (a do dono, por exemplo) e veja um teste falhar; depois desfaça.

## Ao terminar
Diga o que cada caso de uso faz, os erros que lança, as interfaces criadas e **o que você supôs**. Próximos passos, nesta ordem: `backend-sql-tables` e `backend-sql-repository` (ou `backend-prisma-tables` e `backend-prisma-repository`, se o projeto usa o Prisma), `backend-nest-provider` (se houver serviço externo) e `backend-nest-controller`.

## Nunca
- Importar NestJS, Prisma ou HTTP em `modules/`.
- Mudar uma interface já implementada no backend sem avisar: a implementação deixa de compilar.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
