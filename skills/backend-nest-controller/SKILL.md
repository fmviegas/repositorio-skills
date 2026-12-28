---
name: backend-nest-controller
description: Cria ou altera as rotas HTTP do backend NestJS que expõem os casos de uso de um módulo (como POST /products para CreateProduct) - controller fino, casos de uso registrados no módulo Nest, rota protegida por login ou pública, testes das respostas (401, 404, 409, 422) e um arquivo .integration.http para testar à mão. Use sempre que o usuário pedir para criar uma rota, um endpoint, um controller ou uma API, ou para expor um caso de uso por HTTP. Não cria o caso de uso (use module-use-case) nem o repositório (use backend-sql-repository ou backend-prisma-repository).
---

# backend-nest-controller

**Comece lendo os exemplos**, compilados e testados (`@loja` é o escopo do exemplo): [`product.controller.ts`](references/product.controller.ts), [`catalog.module.ts`](references/catalog.module.ts), [`product.controller.spec.ts`](references/product.controller.spec.ts) e [`product.integration.http`](references/product.integration.http).

Os exemplos são de um projeto com o Prisma. Num da `config-sql` (`src/database/database.service.ts` existe), só mudam os nomes: `PrismaModule`, de `prisma/prisma.module.js`, vira `DatabaseModule`, de `database/database.module.js`; `PrismaProductRepository`, de `prisma-product.repository.js`, vira `SqlProductRepository`, de `sql-product.repository.js`. O mesmo vale para o `auth-app.ts`.

## Antes de começar

1. **O caso de uso tem de existir** e estar exportado por `modules/<modulo>`. Se não, ofereça a `module-use-case`.
2. **As implementações das dependências dele também**, em `apps/backend/src/modules/<modulo>/`. Se faltar, pare e ofereça a `backend-sql-repository` (ou a `backend-prisma-repository`, se o projeto usa o Prisma) ou a `backend-nest-provider`. Não crie versões provisórias.
3. **O projeto tem login?** Procure `AuthenticationModule` em `apps/backend/src`.
   - **Tem:** toda rota já exige login. Público é a exceção, com `@Public()`. Se o pedido não disser, deixe protegida e avise. Quem grava ou mostra dados de alguém nunca é público.
   - **Não tem:** as rotas ficam abertas. Avise o usuário antes de expor uma que grava dados e ofereça a `config-auth`. Não invente um guard. Nos exemplos, tire `@Public()`, `@CurrentUser()` e o login dos testes.
4. O `DomainErrorFilter` tem de estar no `app.module.ts`. Se não, ofereça a `config-shared`.

## Passos

### 1. O controller: `<entidade>.controller.ts`
Um por agregado, em `apps/backend/src/modules/<modulo>/`, com o nome da rota no plural: `@Controller('products')`. Não tire o `<modulo>.controller.ts` com o `GET /<modulo>`, que a página inicial consulta.

| Operação | Rota | Resposta |
|---|---|---|
| Criar | `POST /products` | 201 |
| Listar | `GET /products?page=1&size=20` | 200 |
| Buscar | `GET /products/:id` | 200 |
| Alterar parte | `PATCH /products/:id` | 200 |
| Remover | `DELETE /products/:id` | 204, com `@HttpCode(204)` |

- **Só traduz** HTTP para a entrada do caso de uso. Sem regra de negócio, sem validar campos, sem `try/catch`: o filtro transforma os erros.
- **O que não vem do corpo vai depois dele:** `{ ...body, id, sellerId: user.id }`. Na ordem contrária, quem chama escolheria o dono.
- `body` é opcional: sem corpo, o Nest passa `undefined`, e o caso de uso tem de responder 422, não 500.
- Tudo na URL é texto. Números com `new ParseIntPipe({ optional: true })`, sem repetir aqui os valores padrão. O id segue como texto: o caso de uso confere.
- **Só para administradores:** `@Roles('admin')`, de `modules/auth/roles.ts`, na rota ou no controller inteiro. Se o arquivo não existir, ofereça a `config-users`. Teste o 403 de quem entrou sem o perfil.
- Use os tipos do caso de uso, com `Omit` do que não vem do corpo. Crie outro tipo só se o formato HTTP for diferente.
- Rota pública que grava ou confere senha precisa de limite de tentativas (`ThrottlerGuard`), como em `auth.controller.ts`.

### 2. O módulo Nest
Controller em `controllers` e cada caso de uso em `providers`, com `useFactory` e `inject`. O domínio não usa `@Injectable()`.

### 3. Os testes: `<entidade>.controller.spec.ts`
Com `supertest` e sem banco: `overrideProvider` troca o repositório por um em memória. Teste o que é do HTTP, não repita os testes do caso de uso.

**Com login, teste com o guard de verdade.** Carregado sozinho, o módulo não tem guard, e uma rota desprotegida passaria. Use o `createAuthApp` de `apps/backend/test/auth-app.ts`; se ele ainda não aceitar outros módulos, acrescente `imports` e `customize` como em [`auth-app.ts`](references/auth-app.ts).

Cubra: a resposta inteira de cada rota; **401 sem login em cada rota protegida**; o dono vindo da sessão mesmo que o corpo diga outro; 404 no item de outra pessoa; sem corpo, com lista e com tipos errados: 422; 409, se houver; parâmetros inválidos na URL.

### 4. `<entidade>.integration.http`
Para a extensão REST Client, na ordem de uso: preparação e login, um caso certo e os erros principais, com o status esperado no título. O cookie vem do login (`# @name login`). Só dados fictícios.

### 5. Verificar
```bash
npm run build
npm test -w apps/backend
npm run lint -w apps/backend
```
Se o banco estiver no ar e com as migrações em dia, suba o backend e faça uma chamada de verdade. Apague depois o que criou e pare o que iniciou.

## Ao terminar
Mostre a tabela das rotas: método, caminho, quem pode chamar e respostas. Diga quais ficaram **públicas** e o resultado dos testes.

## Nunca
- Alterar o caso de uso ou a entidade para a rota caber: diga o que falta e pergunte.
- Devolver uma entidade direto: use a saída do caso de uso.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
