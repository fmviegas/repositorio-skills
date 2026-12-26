---
name: config-shared
description: Adiciona o pacote de infraestrutura packages/shared (@<namespace>/shared) a um monorepo Turborepo/npm com apps/backend NestJS, de forma determinística a partir de templates - entidade base Entity com id UUID v4, createdAt/updatedAt, clone() e validate() abstrato, a interface UseCase<I, O> dos casos de uso (application services, com execute(input): Promise<output>), as interfaces genéricas de repositório (Create, Update, Delete, FindById, FindPage com Page/PageRequest, e CrudRepository), classes de erro (DomainError, ValidationError, ValidationException, NotFoundError, ConflictError, UnauthorizedError), o Validator de vários campos e 34 regras de validação (obrigatório, e-mail, tamanho, números, casas decimais, nome de pessoa, UUID, URL, senha forte, CPF, CNPJ alfanumérico, CEP, telefone, datas, combinadores e regras entre campos), com testes Jest - e registra o DomainErrorFilter no backend, que transforma esses erros em respostas HTTP (422, 404, 409, 401). Liga o shared ao backend e aos módulos existentes, instala, faz o build e roda os testes. Use sempre que o usuário pedir para adicionar, criar, instalar ou "configurar" o shared, o pacote compartilhado, a entidade base, a interface de caso de uso, os repositórios, as regras de validação ou o filtro de erros num projeto, inclusive num projeto antigo que ainda não tem packages/shared. A config-project-fullstack já roda esta skill no fim, então um projeto novo não precisa dela.
---

# config-shared

Todo o trabalho é feito por um script determinístico, `scripts/add-shared.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

Os templates em `assets/` são a **versão oficial** do shared e do filtro. Os projetos recebem uma cópia, que depois pode evoluir separadamente.

## Antes de rodar

1. **Raiz do projeto:** a pasta que tem um `package.json` com `workspaces` e `apps/backend/src/app.module.ts`. Se a pasta atual não for a raiz, procure uma subpasta que seja e passe `--project`. Se houver mais de uma candidata, pergunte qual.
2. **Namespace é obrigatório.** É o escopo do pacote (`@loja` gera `@loja/shared`). Se o usuário não disse, leia o escopo do `name` em `apps/backend/package.json` (ex.: `@loja/backend` → `@loja`) e **confirme com o usuário** antes de rodar. Se o backend não tiver escopo (`backend`), o projeto foi criado sem namespace: proponha `@repo`, que é o escopo dos pacotes do create-turbo (`@repo/ui`).
3. **packages/shared não pode existir.** Se existir, o projeto já tem um shared: não rode. Diga isso ao usuário. **Nunca ofereça apagar** o shared existente.

## Como rodar

```bash
node <skill-dir>/scripts/add-shared.mjs --namespace @escopo [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto.

| Opção | Padrão | Significado |
|---|---|---|
| `--namespace` | obrigatório | Escopo npm. `loja` é aceito e vira `@loja`. |
| `--project` | pasta atual | Raiz do monorepo. |
| `--skip-verify` | desligado | Pula o build e os testes. Use só se o usuário pedir. |

A instalação, o build e os testes levam alguns minutos: use um timeout de uns 10 minutos.

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): namespace válido; raiz com `package.json` e `workspaces`; `apps/backend/package.json` e `apps/backend/src/app.module.ts` existem; `packages/shared` e `apps/backend/src/common/domain-error.filter*.ts` **não** existem; nenhum workspace já se chama `@escopo/shared`; o backend é ESM (`"type": "module"`, como o Nest 12 gera) e tem `vitest`, `supertest`, `@nestjs/testing` e `@nestjs/core`; o `app.module.ts` ainda não usa `DomainErrorFilter` e tem uma lista `providers: [...]` sem colchetes aninhados.
2. Copia `assets/shared/` para `packages/shared/`, trocando `__NAMESPACE__`: `package.json` (`@escopo/shared`, com `uuid` 11 em `dependencies`), `tsconfig.json`, `jest.config.ts`, `README.md` e `src/` (`model/`, `usecase/`, `data/`, `error/`, `validation/` e os testes).
3. Copia `assets/backend/` para `apps/backend/`: `src/common/domain-error.filter.ts` e `domain-error.filter.spec.ts`.
4. Registra o filtro no `app.module.ts`: acrescenta `import { APP_FILTER } from '@nestjs/core'` e o import do filtro depois do último import, e `{ provide: APP_FILTER, useClass: DomainErrorFilter }` no fim de `providers`.
5. Adiciona `"@escopo/shared": "*"` às `dependencies` do backend e de cada pacote em `modules/*`. Garante `"packages/*"` em `workspaces` e `ts-node` em `devDependencies` da raiz (o Jest precisa dele para ler o `jest.config.ts`).
6. Acrescenta `dist/**` às `outputs` da tarefa `build` no `turbo.json`, para o cache do turbo restaurar o `dist/` do shared.
7. `npm install` na raiz.
8. Confere se cada arquivo copiado é idêntico ao template, se o `app.module.ts` ficou como planejado e se `node_modules/@escopo/shared` existe.
9. Build e testes do shared (`npm run build` e `npm test -w @escopo/shared`) e do backend (build, lint e `npm test`, que inclui o teste do filtro).

Código de saída `0` e a linha final `SUCCESS:` significam que o shared foi criado, ligado, compilado e testado.

## Depois de rodar

- **Sucesso:** diga que o projeto tem `@escopo/shared` em `packages/shared`, com a entidade base, a interface `UseCase`, as interfaces de repositório, os erros e as regras, e aponte o `packages/shared/README.md`, que explica tudo com exemplos. Diga quais arquivos existentes mudaram: o `app.module.ts`, os `package.json` do backend, dos módulos e da raiz, e o `turbo.json`. Lembre que os módulos novos criados com a `config-new-module` já dependem do shared.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo. Se o shared ou o filtro já existirem, é trabalho do usuário: **nunca ofereça apagar.**
- **Falha numa etapa posterior:** a última linha diz `FAILED at step N/9: <motivo>`. Repasse essa linha e não termine os passos à mão. Os arquivos ficam no lugar para inspeção. Pergunte antes de desfazer: o que este run criou é `packages/shared/` e `apps/backend/src/common/domain-error.filter*.ts`; os arquivos editados são o `app.module.ts`, os `package.json` citados e o `turbo.json` (`git checkout` deles).

## Mudar os templates

`assets/shared/` é copiado inteiro para `packages/shared/` e `assets/backend/` para `apps/backend/`. O único placeholder é `__NAMESPACE__` (ex.: `@loja`). Um arquivo novo nessas pastas passa a ser copiado também.

Para levar uma melhoria do shared para a skill, copie os arquivos do projeto onde ela foi feita trocando o escopo do projeto por `__NAMESPACE__`, e rode a skill num projeto novo para conferir. Os projetos que já têm o shared não mudam com a skill: a melhoria precisa ser levada a cada um.

`README.md` nesta pasta é o guia para pessoas, em português. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize o `README.md` no mesmo commit, incluindo uma linha em "Histórico de mudanças".
