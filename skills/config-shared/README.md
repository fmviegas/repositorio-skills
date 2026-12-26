# config-shared

Skill que adiciona o **pacote de infraestrutura** `packages/shared` (`@namespace/shared`) a um monorepo criado com a [`config-project-fullstack`](../config-project-fullstack/README.md), e o filtro de erros ao backend.

| Parte | Pasta | O que é |
|---|---|---|
| Shared | `packages/shared` | Entidade base `Entity`, a interface `UseCase` dos casos de uso, as interfaces de repositório, classes de erro, o `Validator` e 34 regras de validação, com testes |
| Filtro | `apps/backend/src/common` | O `DomainErrorFilter`, registrado no `AppModule`, que transforma os erros do shared em respostas HTTP |

O trabalho é feito por um script determinístico. No final, ele **verifica de verdade**: faz o build e roda os testes do shared e do backend.

A `config-project-fullstack` já roda esta skill no fim, então todo projeto novo já sai com o shared. Use esta skill sozinha para **projetos que ainda não têm** o shared.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

---

## Pré-requisitos

- Um monorepo com `workspaces` no `package.json` da raiz e um backend NestJS em `apps/backend`.
- O backend em ESM (`"type": "module"`), com Vitest e Supertest, como o Nest 12 gera.
- O projeto **sem** `packages/shared`.
- Internet, porque o script instala dependências.

---

## Como usar

### 1. Pedindo ao Claude (recomendado)

```
adiciona o shared no projeto loja-online com o namespace @loja
```

Ou chame a skill pelo nome:

```
/config-shared no projeto loja-online, namespace @loja
```

Se você não disser o namespace, o Claude lê o escopo do backend (`@loja/backend` → `@loja`) e confirma com você antes de rodar.

### 2. Rodando o script direto no terminal

Na raiz do projeto:

```bash
node D:/Projetos/repositorio-skills/skills/config-shared/scripts/add-shared.mjs --namespace @loja
```

### Opções

| Opção | Padrão | O que faz |
|---|---|---|
| `--namespace` | obrigatório | Escopo do pacote. `loja` vira `@loja`, e o pacote, `@loja/shared` |
| `--project` | pasta atual | Raiz do monorepo |
| `--skip-verify` | desligado | Pula o build e os testes. O shared é criado, mas **não é testado** |

---

## O que é criado

| Etapa | O que faz |
|---|---|
| 1 | Pré-verificação. Se falhar, nada é criado |
| 2 | Copia o shared para `packages/shared` |
| 3 | Copia o `DomainErrorFilter` e o teste dele para `apps/backend/src/common` |
| 4 | Registra o filtro como `APP_FILTER` no `app.module.ts` |
| 5 | Faz o backend e os módulos de `modules/*` dependerem de `@namespace/shared`. Garante `packages/*` nos workspaces e o `ts-node` na raiz |
| 6 | Acrescenta `dist/**` às saídas do build no `turbo.json` |
| 7 | `npm install` na raiz |
| 8 | Confere os arquivos copiados, o `app.module.ts` e o link do pacote |
| 9 | Build e testes do shared; build, lint e testes do backend |

### O que vem no shared

- **`model/`:** a entidade base `Entity`, com id UUID v4 (biblioteca `uuid` 11), `createdAt`/`updatedAt`, `validate()` abstrato, `clone(mudanças)` para alterar sem mexer na original e `equals()` pelo id.
- **`usecase/`:** a interface `UseCase<I, O>`, com um único método, `execute(input: I): Promise<O>`, e um exemplo completo de caso de uso (`RegisterUser`) no teste.
- **`data/`:** as interfaces genéricas de repositório, sem nada de SQL: `CreateRepository`, `UpdateRepository`, `DeleteRepository`, `FindByIdRepository`, `FindPageRepository` (com `PageRequest`, `Sort` e a resposta paginada `Page`) e `CrudRepository`, que herda de todas. O teste traz um repositório em memória de exemplo.
- **`error/`:** `DomainError`, `ValidationError`, `ValidationException`, `NotFoundError`, `ConflictError` (409) e `UnauthorizedError`.
- **`validation/`:** o `Validator`, que valida vários campos de uma vez, e 34 regras: obrigatório, e-mail, tamanho, números, casas decimais (`PrecisionRule`), nome de pessoa (`PersonNameRule`), UUID, URL, senha forte, CPF, CNPJ (inclusive o alfanumérico), CEP, telefone, datas, combinadores (`WhenRule`, `AnyOfRule`, `EachRule`...) e regras entre campos (`EqualsRule`, `MinDateRule`...).

O `packages/shared/README.md` que vai junto explica tudo com exemplos.

### Arquivos existentes que mudam

| Arquivo | Mudança |
|---|---|
| `apps/backend/src/app.module.ts` | Dois imports e o `APP_FILTER` em `providers` |
| `apps/backend/package.json` | `"@namespace/shared": "*"` em `dependencies` |
| `modules/*/package.json` | `"@namespace/shared": "*"` em `dependencies` |
| `package.json` (raiz) | `packages/*` em `workspaces` e `ts-node` em `devDependencies`, se faltarem |
| `turbo.json` | `dist/**` nas saídas do build, se faltar |

---

## Quando algo dá errado

O script para no primeiro erro, com `FAILED at step N/9: <motivo>`. Se o erro for na etapa 1, nada foi criado.

| Mensagem | O que significa | O que fazer |
|---|---|---|
| `o namespace é obrigatório` | Faltou o `--namespace` | Informe o escopo, ex.: `--namespace @loja` |
| `packages/shared já existe` | O projeto já tem um shared | Nada: a skill nunca sobrescreve o shared |
| `domain-error.filter... já existe` ou `já usa DomainErrorFilter` | O backend já tem o filtro | Nada: a skill nunca sobrescreve arquivos |
| `o backend não é ESM` | O backend é CommonJS | A skill só funciona com backends ESM, como os do Nest 12 |
| `o backend não tem vitest` (ou `supertest`...) | O teste do filtro precisa dessas dependências | Instale-as no backend |
| `não consegui achar a lista "providers: [...]"` | O `app.module.ts` foi muito alterado | Registre o filtro à mão, como no `SKILL.md` |
| Erro depois da etapa 1 | A criação parou no meio, e os arquivos ficam no lugar para você investigar | Leia o motivo antes de desfazer. A skill nunca apaga nada |

---

## Mudar o que é gerado

| Para mudar | Edite |
|---|---|
| O shared (entidade, caso de uso, repositórios, erros, regras, testes, README) | `assets/shared/` |
| O filtro e o teste dele | `assets/backend/src/common/` |

Nos templates, `__NAMESPACE__` é trocado pelo escopo do projeto. Tudo o que estiver nessas pastas é copiado.

Os templates são a **versão oficial** do shared. Quando uma melhoria for feita num projeto, leve-a para cá trocando o escopo do projeto por `__NAMESPACE__`. Os projetos que já têm o shared **não** mudam com a skill: a melhoria precisa ser levada a cada um.

---

## Onde a skill fica

```
D:/Projetos/repositorio-skills/skills/config-shared/   ← fonte (vai para o git)
├── README.md                   ← este arquivo
├── SKILL.md                    ← instruções para o Claude
├── assets/
│   ├── shared/                 ← modelo do packages/shared
│   └── backend/src/common/     ← modelo do filtro
└── scripts/add-shared.mjs      ← o script

<projeto>/.claude/skills/config-shared   ← link (junction) para a pasta acima
```

A skill mora no repositório `repositorio-skills`. Cada projeto que a usa tem um link em `.claude/skills`, que fica fora do git. Para criar o link, veja o [README do repositório](../../README.md#usar-uma-skill-num-projeto).

---

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-25 | `(este commit)` | Criação da skill. Os templates são o shared e o filtro do meu-projeto no commit `46133d7`. A `config-project-fullstack` passa a rodá-la na etapa 13. |
| 2026-12-25 | `(este commit)` | Interface `UseCase<I, O>` em `src/usecase`, com o exemplo `RegisterUser` no teste e uma seção no README do shared. |
| 2026-12-25 | `(este commit)` | Interfaces de repositório em `src/data` (`*.repository.ts`): create, update, delete, findById, findPage com `Page`, e `CrudRepository`. Exemplo em memória no teste. |
| 2026-12-26 | `(este commit)` | `Entity` com `createdAt`, `updatedAt` e `clone()`. Novos: `ConflictError` (409), `PersonNameRule` e `PrecisionRule`. |
