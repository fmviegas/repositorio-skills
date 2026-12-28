---
name: frontend-crud
description: Cria ou altera as telas de cadastro de uma entidade no frontend Next.js (como /produtos) a partir das rotas que já existem na API - lista com busca, páginas e exclusão com confirmação, um formulário só para criar e alterar (texto, preço, lista de opções, escolha com busca, caixas de marcar), mensagens de erro em cada campo, avisos de sucesso, item no menu e testes dos textos. Use sempre que o usuário pedir uma tela, página ou formulário para cadastrar, listar, editar ou excluir algo, um CRUD no frontend, ou para ligar uma tela à API. Exige a config-frontend e as rotas prontas (use backend-nest-controller). Não cria o menu nem os componentes de base.
---

# frontend-crud

**Comece lendo os exemplos**, compilados, testados e usados num navegador (`@loja` é o escopo do exemplo). Copie a estrutura e mude os campos.

| Arquivo no projeto, em `apps/frontend/src` | Exemplo |
|---|---|
| `lib/products-api.ts`: chamadas e textos dos erros | [`products-api.ts`](references/products-api.ts) e [teste](references/products-api.test.ts) |
| `app/(app)/produtos/page.tsx` e `product-list.tsx`: a lista | [`page.tsx`](references/page.tsx) e [`product-list.tsx`](references/product-list.tsx) |
| `app/(app)/produtos/product-form.tsx`: o formulário | [`product-form.tsx`](references/product-form.tsx) |
| `app/(app)/produtos/novo/page.tsx` | [`new.page.tsx`](references/new.page.tsx) |
| `app/(app)/produtos/[id]/page.tsx` e `edit-product.tsx` | [`edit.page.tsx`](references/edit.page.tsx) e [`edit-product.tsx`](references/edit-product.tsx) |
| `lib/price.ts`, só se houver preço | [`price.ts`](references/price.ts) e [teste](references/price.test.ts) |

## Antes de começar

1. **As rotas têm de existir.** Leia o controller, a entrada e a saída dos casos de uso. Se faltar uma, ofereça a `backend-nest-controller`; não invente resposta de mentira.
2. **A base visual também:** `src/components/app-shell.tsx`. Se não houver, ofereça a `config-frontend`.
   Se houver, mas faltar `lib/use-submit.ts`, `components/reset-on-leave.tsx` ou, quando for usar, `components/ui/search-select.tsx`, a base é de uma versão antiga. Diga isso, e com o acordo do usuário copie de `../config-frontend/assets/` só o que falta. Um arquivo que existe e difere, como `field.tsx`, `navigation.ts` e `app-shell.tsx`, se junta à mão.
3. **Decida com o que o usuário já disse; pergunte só o que faltar:** colunas da lista, campo da busca, texto de cada opção, quem pode usar. Endereço em português, no plural: `/produtos`. Arquivos e código em inglês.

## Passos

### 1. As chamadas: `lib/<entidades>-api.ts`
- Use `api`, de `lib/api.ts`. Nunca `fetch` direto: ela cuida do endereço, do cookie e dos erros.
- Do módulo, importe **só tipos** (`import type`). Uma data chega como texto: troque `Date` por `string` no tipo.
- Um id na URL passa por `encodeURIComponent`.
- Em `ErrorMessages`, escreva **um texto para cada código** que os casos de uso podem acusar: nos `fields`, os do campo; em `form`, os que não são de um campo, como `product.not.found`. O texto diz o que fazer, não o que deu errado por dentro.
- Se o pacote do módulo não estiver nas dependências do frontend, acrescente `"@<namespace>/<modulo>": "*"`.

### 2. O teste dos textos
Como no exemplo: chama o caso de uso de verdade com valores inválidos, um por regra, e confere que cada código tem texto. Assim, uma regra nova sem texto quebra o teste.

### 3. A lista
- `usePage` guarda a página e a busca. A função que recebe tem de ser criada **fora** do componente, senão a tela carrega sem parar.
- Mostre os quatro estados: erro (`LoadError`), carregando (`Skeleton`), vazia (`EmptyState`) e com itens.
- Botão só com ícone precisa de `aria-label` com o nome do item: "Excluir Café".
- Excluir usa `ConfirmDialog`; a falha aparece na janela; depois, `reloadAfterRemoval`.

### 4. O formulário, um só para criar e alterar
- `useSubmit` trava o botão, põe cada erro no campo e leva o foco ao primeiro. O `name` do campo é **o nome dele na API**.
- Quem valida é a API. Não repita as regras na tela: use só `hint` para avisar antes.
- Converta aqui o que o formulário entrega como texto: caixa de marcar com `data.has("featured")`; preço com `parsePrice`; opcional vazio vira `null`, para apagar o que havia.
- **Escolher outro cadastro**, como a categoria do produto, é um `SearchSelectField`, de `components/ui/search-select`. O `name` é o do id na API, e vazio vira `null`, se for opcional:
  ```tsx
  <SearchSelectField
    label="Categoria"
    name="categoryId"
    search={searchCategories}
    defaultValue={
      product && { value: product.categoryId, label: product.categoryName }
    }
    error={errors.fields.categoryId}
  />
  ```
  ```ts
  // Em lib/categories-api.ts. As primeiras 20 bastam: a pessoa digita mais letras.
  export const searchCategories = async (search: string): Promise<Option[]> =>
    (await listCategories({ page: 1, search })).items.map((category) => ({
      value: category.id,
      label: category.name,
    }));
  ```
  Ao alterar, o campo precisa do **nome** da opção atual, e não só do id. Se a API não o devolve, diga o que falta e pergunte. Uma lista curta que a tela já tem vai em `options`, no lugar de `search`; até umas 10 opções, use `SelectField`.
- `noValidate` e `method="post"` ficam como no exemplo.
- Ao terminar: `toast("Produto criado.")` e volta para a lista.

### 5. As páginas
- Ponha o formulário dentro de `<ResetOnLeave>`. O Next guarda a página visitada como estava: sem isso, "Novo produto" reabre com o cadastro anterior.
- Em `[id]`, `EditProduct` recebe `key={id}`.
- As páginas em `(app)` só escondem a tela de quem não entrou. Não escreva dados sigilosos nelas.

### 6. O menu
Acrescente o item em `lib/navigation.ts`. Se só administradores puderem usar, `role: "admin"`, **e** a rota com `@Roles('admin')` na API: esconder não protege.

### 7. Verificar
```bash
npx turbo run build
npx turbo run lint check-types test --filter=./apps/frontend
```
Com o projeto rodando, confira no navegador: criar, alterar, excluir, um envio inválido, "Novo" de novo depois de criar (tem de vir vazio) e a largura de um celular. Apague o que criou e pare o que iniciou. Sem navegador, diga que essa parte não foi conferida.

## Ao terminar
Mostre os endereços das telas, quem pode usar e o resultado dos testes.

## Nunca
- Mudar a API para a tela caber: diga o que falta e pergunte.
- Mostrar um código de erro para a pessoa.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
