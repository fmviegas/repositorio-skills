# config-project-fullstack

Skill que cria **do zero** um monorepo fullstack com:

| App | Tecnologia | Porta | Pasta |
|---|---|---|---|
| Frontend | Next.js (App Router, TypeScript, Tailwind, `src/`) | 3000 | `apps/frontend` |
| Backend | NestJS + `@nestjs/config` + CORS só para o frontend | 4000 | `apps/backend` |

O monorepo usa **Turborepo** com **npm workspaces**. O backend lê do `.env` a porta e as origens aceitas no CORS. `npm test` na raiz testa todos os pacotes, e o projeto já vem com CI do GitHub Actions. Se você informar um namespace (ex.: `@empresa`), todos os pacotes passam a usá-lo.

O projeto também já sai com o pacote **`packages/shared`** (entidade base, caso de uso, repositórios, erros e regras de validação) e o filtro de erros no backend. Quem adiciona os dois é a skill [`config-shared`](../config-shared/README.md), que este script chama na etapa 13.

E já sai com a pasta **`spec/`**, para descrever e aprovar cada funcionalidade antes de construir. Quem a cria é a skill [`config-specs`](../config-specs/README.md), na etapa 14.

Todo o trabalho é feito por um único script determinístico (`scripts/setup-project.mjs`), que executa sempre os mesmos passos, na mesma ordem. No final, ele **verifica de verdade** se o projeto funciona.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, os dois são atualizados juntos. Veja o [Histórico de mudanças](#histórico-de-mudanças).

---

## Pré-requisitos

- **Node.js 24.15 ou mais novo da linha 24, ou 26 em diante** (o 25 não serve), e **npm**. A skill foi testada com Node 26.12 e npm 11.20.
- **Internet**: os geradores (`create-turbo`, `create-next-app`, `@nestjs/cli`) são baixados na hora.
- **Portas 3000 e 4000 livres**, usadas na verificação final. Se outro projeto estiver rodando `npm run dev`, pare-o antes ou use `--skip-verify`.
- A skill instala o **Nest CLI globalmente** (`npm i -g @nestjs/cli`), como no passo a passo original.

---

## Como usar

### 1. Pedindo ao Claude (recomendado)

Basta escrever, em português mesmo, numa sessão do Claude Code aberta em `D:\Projetos\novo-projeto`:

```
cria um projeto fullstack chamado loja-online com namespace @loja
```

Ou chame a skill pelo nome:

```
/config-project-fullstack loja-online com namespace @loja
```

O Claude roda o script, acompanha as 15 etapas e mostra o resultado. Antes de rodar, ele confere se a pasta já existe e se as portas estão livres. Se encontrar um problema, ele pergunta o que fazer: nunca apaga uma pasta existente nem encerra um processo seu sem pedir.

### 2. Rodando o script direto no terminal

Na pasta onde o projeto deve ser criado:

```bash
node D:/Projetos/repositorio-skills/skills/config-project-fullstack/scripts/setup-project.mjs --name loja-online --namespace @loja
```

### Opções

| Opção | Padrão | O que faz |
|---|---|---|
| `--name` | `meu-projeto` | Nome da pasta e do pacote raiz. Só letras minúsculas, números, `.`, `_` ou `-`. |
| `--namespace` | nenhum | Escopo npm aplicado a **todos** os pacotes no final. `loja` vira `@loja`. |
| `--dir` | pasta atual | Pasta-mãe onde `<name>/` será criada. |
| `--skip-shared` | desligado | Cria o projeto **sem** o `packages/shared` e sem o filtro de erros. Dá para adicionar depois com a skill `config-shared`. |
| `--skip-verify` | desligado | Pula a verificação final (lint, tipos, testes, `.env` e servidores) e os testes do shared. O projeto é criado, mas **não é testado**. |
| `--help` | — | Mostra o uso. |

> O nome padrão `meu-projeto` já existe nesta pasta. Para criar outro projeto, informe sempre um `--name` diferente.

### Exemplos

```bash
# projeto com namespace: pacotes @loja/frontend, @loja/backend, @loja/ui ...
node D:/Projetos/repositorio-skills/skills/config-project-fullstack/scripts/setup-project.mjs --name loja-online --namespace @loja

# sem namespace: pacotes frontend, backend, @repo/ui ...
node D:/Projetos/repositorio-skills/skills/config-project-fullstack/scripts/setup-project.mjs --name painel-admin

# criar em outra pasta
node D:/Projetos/repositorio-skills/skills/config-project-fullstack/scripts/setup-project.mjs --name api-teste --dir D:/Projetos
```

A criação leva **alguns minutos**: ela instala as dependências pela internet e a primeira compilação do Next.js demora.

---

## O que é criado

```
<nome>/
├── .github/workflows/ci.yml   build, lint, tipos e testes no GitHub Actions
├── apps/
│   ├── frontend/          Next.js: porta 3000
│   │   ├── .env           NEXT_PUBLIC_API_URL=http://localhost:4000
│   │   └── .env.example   (mesmo conteúdo, vai para o git)
│   └── backend/           NestJS: porta 4000
│       ├── .env           PORT=4000 e CORS_ORIGINS=http://localhost:3000
│       ├── .env.example   (mesmo conteúdo, vai para o git)
│       └── src/
│           ├── app.module.ts   ConfigModule.forRoot({ isGlobal: true })
│           ├── main.ts         CORS só para CORS_ORIGINS + process.env.PORT ?? 4000
│           └── common/cors-origins.ts   lê a lista de CORS_ORIGINS
├── packages/
│   ├── ui/                componentes React compartilhados
│   ├── eslint-config/     config de ESLint compartilhada
│   └── typescript-config/ tsconfig compartilhado
├── spec/                  contexto do produto, regras e modelos das specs
├── CLAUDE.md              indica as specs ao Claude
├── README.md              como rodar, estrutura, comandos e módulos
├── package.json           scripts do turbo: dev, build, lint, check-types, test, test:e2e
└── turbo.json
```

Os arquivos `.env` ficam **fora do git**, e os `.env.example` **entram no git**.

---

## Depois de criado

### Rodar

```bash
cd <nome>
npm run dev
```

Esse comando sobe os dois apps juntos:
- frontend: http://localhost:3000
- backend: http://localhost:4000 (responde `Hello World!`)

Para parar, use `Ctrl+C`.

> O `npm run dev` precisa ser executado **dentro da pasta do projeto**. Ele não cria projeto e não aceita o nome do projeto como argumento. De fora da pasta, use `npm --prefix <nome> run dev`.

### Testar

Na raiz do projeto:

```bash
npm run lint           # lint de todos os pacotes
npm run check-types    # checagem de tipos
npm run build          # build de todos os pacotes
npm test               # testes unitários de todos os pacotes
npm run test:e2e       # testes de ponta a ponta do backend
```

Só no backend:

```bash
cd apps/backend
npm test               # testes unitários (Vitest)
npm run test:watch     # roda de novo a cada alteração
npm run test:cov       # com relatório de cobertura
```

Para conferir o backend e o CORS manualmente, com o `npm run dev` rodando:

```bash
curl http://localhost:4000
curl -i -H "Origin: http://localhost:3000" http://localhost:4000   # deve mostrar Access-Control-Allow-Origin: http://localhost:3000
```

> **Em produção**, defina `CORS_ORIGINS` no backend com o endereço do frontend (vários, separados por vírgula). Sem ela, só `http://localhost:3000` é aceito.

### CI

O `.github/workflows/ci.yml` roda a cada push na `main` ou `master` e em cada pull request, com a versão do Node e do npm que o `package.json` do projeto exige. **O GitHub só lê `.github/workflows` na raiz do repositório:** se o projeto ficar numa subpasta de outro repositório, leve o arquivo para a raiz dele e acrescente ao job `defaults: { run: { working-directory: <pasta-do-projeto> } }`. O script avisa no final quando for esse o caso.

O frontend ainda **não tem testes** (o `create-next-app` não cria testes) e ainda **não chama o backend**. A URL da API já está em `apps/frontend/.env` (`NEXT_PUBLIC_API_URL`).

### Criar módulos

O projeto nasce sem módulos de negócio. Para criar o primeiro, use a skill [`config-new-module`](../config-new-module/README.md):

```
cria o módulo auth com o namespace @loja
```

---

## As 15 etapas do script

| # | Etapa |
|---|---|
| 1 | Verificação inicial: Node `^24.15.0 \|\| >=26.0.0`, npm, pasta de destino **não** existe, nome e namespace válidos, portas livres, skills `config-shared` e `config-specs` ao lado desta |
| 2 | `npx create-turbo@latest <nome> -m npm` |
| 3 | Apaga os apps de exemplo em `apps/` (só dentro de `apps/`) |
| 4 | `npx create-next-app@latest frontend --yes --src-dir --use-npm` |
| 5 | `npm i -g @nestjs/cli` |
| 6 | `nest new backend -g -p npm` |
| 7 | `npm install @nestjs/config` no backend |
| 8 | Escreve `app.module.ts`, `main.ts`, `common/cors-origins.ts` (com teste) e o script `"dev": "nest start --watch"` |
| 9 | Cria `.env.example` e `.env` nos dois apps, escreve o `README.md` do projeto e o CI, cria as tarefas `test` e `test:e2e` (`package.json` da raiz e `turbo.json`) e ajusta os `.gitignore` |
| 10 | `npm install` na raiz (lockfile único para o monorepo) |
| 11 | Troca o namespace de todos os pacotes (só se `--namespace` for informado) |
| 12 | Confere o conteúdo de todos os arquivos e, se houver git, o que é ignorado |
| 13 | Adiciona o `packages/shared` e o `DomainErrorFilter` com a skill `config-shared` (só sem `--skip-shared`). O namespace do shared é o do projeto, ou `@repo` sem `--namespace` |
| 14 | Cria a pasta `spec/` e o `CLAUDE.md` com a skill `config-specs` |
| 15 | Verificação final: lint, check-types, testes de todos os pacotes, leitura do `.env`, servidores respondendo em 3000 e 4000, com CORS liberado para o frontend e recusado para outra origem |

O resultado é uma de duas mensagens:
- `SUCCESS: <pasta>`: o projeto foi criado **e** verificado.
- `FAILED at step N/15: <motivo>`: algo falhou. Veja a próxima seção.

---

## Quando algo dá errado

| Mensagem | O que significa | O que fazer |
|---|---|---|
| `Target already exists` | A pasta já existe. Nada foi criado nem alterado. | Use outro `--name`. |
| `Port 3000 is already in use` | Outro processo (provavelmente um `npm run dev`) está usando a porta. | Pare esse processo ou use `--skip-verify`. |
| `Invalid --name` / `Invalid --namespace` | O nome tem maiúsculas, espaços ou caracteres inválidos. | Ex.: `--name loja-online`, `--namespace @loja`. |
| `FAILED at step N/15` (N > 1) | Uma etapa falhou no meio. A pasta fica criada pela metade, para você investigar. | Leia o motivo, apague **só essa pasta recém-criada** e rode de novo. O script nunca sobrescreve. |

---

## Ajustes que a skill faz além do passo a passo original

As versões atuais dos geradores trouxeram problemas que o passo a passo original não previa. A skill corrige cada um deles automaticamente:

| Problema | Causa | Correção aplicada |
|---|---|---|
| `nest build` falha com `TS2307: Cannot find module './app.controller'` | O Nest CLI 12 gera um projeto **ESM**, que exige `.js` nos imports | Imports relativos com `.js` (`'./app.module.js'`) quando o projeto é ESM |
| Lint do backend falha (`no-floating-promises`) | `bootstrap();` deixa uma promise sem tratamento | `main.ts` termina com `void bootstrap();` |
| Lint do frontend quebra (`reading 'Intrinsic'`) | O Turborepo coloca o TypeScript 7 na raiz, e o lint do Next precisa do TypeScript 5 | O TypeScript da raiz passa a ser o mesmo do frontend (`^5`) |
| `.env.example` do frontend fica fora do git | O `.gitignore` do Next tem a regra `.env*` | Adiciona `!.env.example` |
| `tsconfig.build.tsbuildinfo` entra no git | O `nest new -g` não cria `.gitignore` | Adiciona `*.tsbuildinfo` ao `.gitignore` da raiz |
| O README do projeto fala dos apps `docs` e `web`, que não existem | O `create-turbo` cria um README sobre os apps de exemplo, que a skill apaga | Escreve um README próprio, a partir de `assets/README.md`, com o nome e o namespace do projeto |
| Não há como rodar todos os testes de uma vez | O `create-turbo` não cria a tarefa `test` | Cria `test` e `test:e2e` na raiz e no `turbo.json` |
| Qualquer site pode chamar a API pelo navegador | `enableCors()` sem opções aceita todas as origens | Só aceita as origens de `CORS_ORIGINS` |
| O frontend sobe na porta errada | O `next dev` usa a variável `PORT` se ela existir no terminal | O script remove `PORT` do ambiente dos processos que inicia |

> Os geradores usam `@latest`. O **processo** é sempre o mesmo, mas cada projeto novo recebe as versões mais recentes do Next, do Nest e do Turbo. Se uma versão futura quebrar algo, a verificação final (etapa 15) falha e mostra o erro, em vez de entregar um projeto quebrado.

---

## Onde a skill fica

```
D:/Projetos/repositorio-skills/skills/config-project-fullstack/   ← fonte (vai para o git)
├── README.md                              ← este arquivo
├── SKILL.md                               ← instruções para o Claude
├── assets/README.md                       ← modelo do README de cada projeto criado
├── assets/ci.yml                          ← modelo do CI
├── assets/backend/                        ← arquivos copiados para apps/backend (CORS)
└── scripts/setup-project.mjs              ← o script

<projeto>/.claude/skills/config-project-fullstack   ← link (junction) para a pasta acima
```

A skill mora no repositório `repositorio-skills`. O Claude Code só encontra skills em `.claude/skills` do projeto aberto, por isso cada projeto que usa a skill tem um link para ela. O link é uma *junction* do Windows: fica **fora do git** e guarda o caminho completo. Para criar o link num projeto, veja o [README do repositório](../../README.md#usar-uma-skill-num-projeto).

---

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-19 | `f485157` | Criação da skill: script determinístico com as 13 etapas, troca de namespace e verificação final. Tratamento do projeto ESM do Nest 12 (imports com `.js`). |
| 2026-12-19 | `f46a692` | Ajustes de `.gitignore`: `!.env.example` no frontend, `*.tsbuildinfo` na raiz e conferência via `git check-ignore`. |
| 2026-12-19 | `6b29966` | Lint passando: `void bootstrap();` e TypeScript da raiz igual ao do frontend. A verificação final passou a rodar lint, check-types e testes do backend. |
| 2026-12-19 | `fea0b52` | Nome padrão alterado de `projeto-exemplo` para `meu-projeto`. |
| 2026-12-19 | `cacadd5` | Mais segurança: pede outro nome se a pasta já existe (nunca oferece apagar), pergunta antes de parar processos nas portas 3000/4000 e avisa quando a verificação foi pulada. |
| 2026-12-19 | `81197fd` | Criação deste README. O `SKILL.md` passa a exigir que toda mudança na skill atualize este arquivo. |
| 2026-12-20 | `(este commit)` | Cada projeto passa a ter um README próprio (`assets/README.md`), no lugar do modelo do Turborepo. Este arquivo indica a skill `config-new-module` para criar módulos. |
| 2026-12-25 | `(este commit)` | O README do projeto gerado cita o caso de uso e as interfaces de repositório do shared. |
| 2026-12-25 | `(este commit)` | Etapa 13 nova: o projeto passa a sair com o `packages/shared` e o `DomainErrorFilter`, pela skill `config-shared`. Opção `--skip-shared`. O README do projeto descreve o shared. A verificação final virou a etapa 14. |
| 2026-12-25 | `(repositorio-skills)` | A skill sai de `novo-projeto/.agents/skills` e passa a morar em `repositorio-skills/skills`. O `SKILL.md` deixa de usar o caminho relativo `.agents/skills/...` e usa `<skill-dir>`, a pasta da própria skill. Os commits das linhas anteriores são do repositório `novo-projeto`. |
| 2026-12-26 | `(este commit)` | CORS restrito a `CORS_ORIGINS`, tarefas `test` e `test:e2e` na raiz e CI do GitHub Actions. A verificação final testa todos os pacotes e confere que outra origem é recusada. |
| 2026-12-26 | `(este commit)` | O projeto passa a exigir Node `^24.15.0 \|\| >=26.0.0`, o mínimo que o Nest CLI e o Prisma 8 aceitam, e a verificação inicial confere o mesmo. |
| 2026-12-28 | `(este commit)` | Etapa 14 nova: o projeto passa a sair com a pasta `spec/` e o `CLAUDE.md`, pela skill `config-specs`. A verificação final virou a etapa 15. |
