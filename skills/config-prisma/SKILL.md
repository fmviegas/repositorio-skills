---
name: config-prisma
description: Prepara o banco de dados de um monorepo Turborepo/npm com apps/backend NestJS ESM, de forma determinística a partir de templates - Prisma 8 (contract.prisma, prisma.config.ts, migrações), Postgres 18 no Docker Compose com nome e porta próprios do projeto, PrismaModule/PrismaService ligados ao AppModule, testes com banco separado (test:db), DATABASE_URL no .env e no .env.example, e scripts db:start, db:plan, db:migrate, db:studio etc. No fim sobe o banco e confere build, lint, testes e o servidor conectado. Use só quando o usuário pedir o Prisma, ou um protótipo rápido com ele, num projeto que ainda não tem banco; para banco de dados sem citar o Prisma, use config-sql, que é o padrão. Não cria tabelas (use backend-prisma-tables) nem repositórios (use backend-prisma-repository).
---

# config-prisma

Todo o trabalho é feito por um script determinístico, `scripts/add-prisma.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

**É Prisma 8, bem diferente do 7.** Não existem `schema.prisma`, `PrismaClient` gerado, `prisma generate`, `migrate dev` nem `db push`. Não use exemplos do Prisma 7 de memória: consulte https://www.prisma.io/docs/orm/coming-from-prisma-orm-7.md. Também não rode `prisma orm init`: ele substitui o `.env.example` e cria modelos de exemplo.

**O padrão é SQL escrito à mão, pela `config-sql`:** é o que vai para produção. Use esta só se o usuário pediu o Prisma. O projeto fica com um dos dois do começo ao fim: nenhuma skill converte de um para o outro. Se ele disser que o projeto vai para produção, avise disso antes de rodar.

## Antes de rodar

1. **Raiz do projeto:** a pasta que tem um `package.json` e `apps/backend/src/app.module.ts`. Se a pasta atual não for a raiz, procure uma subpasta que seja e passe `--project`. Se houver mais de uma candidata, pergunte qual.
2. **O Docker precisa estar rodando.** Se não estiver, peça ao usuário para abrir o Docker Desktop.
3. **O projeto não pode ter Prisma nem `DATABASE_URL`.** Se tiver, não rode e diga isso ao usuário. **Nunca ofereça apagar** o banco, um volume do Docker ou as migrações.

## Como rodar

```bash
node <skill-dir>/scripts/add-prisma.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto.

| Opção | Padrão | Significado |
|---|---|---|
| `--project` | pasta atual | Raiz do monorepo. |
| `--port` | calculada | Porta do Postgres nesta máquina. Sem ela, uma porta livre entre 5600 e 6599, calculada pelo nome do projeto. |
| `--skip-verify` | desligado | Não exige o Docker, não sobe o banco e não testa nada. Use só se o usuário pedir. |

Use um timeout de uns 10 minutos: a primeira vez baixa a imagem do Postgres.

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): Node 22.18+, 24.11+ ou 26+; backend ESM com `@nestjs/config`, `@nestjs/testing` e `vitest`; sem Prisma, `DATABASE_URL`, scripts `db:*` nem arquivos com os nomes dos templates; `app.module.ts`, `main.ts` e `tsconfig.json` editáveis com segurança; porta livre; Docker rodando e sem um volume `<projeto>-db_data` antigo.
2. Copia `assets/backend/` para `apps/backend/`: `docker-compose.yml`, `prisma.config.ts` e `src/prisma/` (`contract.prisma` sem modelos, `client.ts`, `prisma.service.ts`, `prisma.module.ts`, `errors.ts` com `isUniqueViolation`, e os testes); e, para os testes com banco, `vitest.config.db.ts` e `test/database*.ts`.
3. Acrescenta o `PrismaModule` ao fim de `imports` no `app.module.ts`. No `main.ts`, antes do `app.listen`, acrescenta `app.enableShutdownHooks()` e `await app.get(PrismaService).connect()`. No `tsconfig.json`, exclui `migrations`.
4. Acrescenta `DATABASE_URL` ao `.env` (criado a partir do `.env.example`, se faltar) e ao `.env.example`.
5. Acrescenta os arquivos gerados ao `apps/backend/.gitattributes` e ao `.prettierignore` da raiz. No `ci.yml` (do projeto ou, se ele for uma subpasta, da raiz do repositório git), acrescenta os testes com banco depois do `test:e2e`: cria o `.env` a partir do `.env.example`, liga o Postgres do `docker-compose.yml` e roda `test:db`. Se não reconhecer o arquivo, não mexe nele.
6. Acrescenta as dependências e os scripts `db:*` e `test:db` ao `package.json` do backend e roda `npm install`.
7. Gera `contract.json` e `contract.d.ts`.
8. Confere se os arquivos ficaram como planejado.
9. Sobe o banco, faz o build, roda lint, testes e e2e, e sobe o servidor numa porta livre para confirmar que ele conecta.

Código de saída `0` e a linha final `SUCCESS:` significam que o servidor subiu conectado ao banco.

## Depois de rodar

- **Sucesso:** diga o nome e a porta do banco, que ele **continua rodando** no Docker, e que ainda não há tabelas. Diga quais arquivos existentes mudaram (etapas 3 a 6). Avise que o `npm run dev` passa a precisar do banco no ar, e que os testes não.
- **Aviso esperado:** até a primeira migração, o servidor mostra `CONTRACT.SIGNATURE_MISSING` ao subir. Não é erro. Depois disso, o mesmo aviso (ou o de contrato diferente) significa migração por aplicar.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo.
- **Falha numa etapa posterior:** a última linha diz `FAILED at step N/9: <motivo>`. Repasse essa linha e não termine os passos à mão. Pergunte antes de desfazer.
- **`NOTE:` sobre o CI no fim:** o `ci.yml` não existe ou tem outro formato, e os testes com banco não rodam nele. Diga isso e ofereça acrescentar as etapas.

## Próximos passos

- **Tabelas:** skill `backend-prisma-tables`. Cada módulo tem o seu arquivo em `apps/backend/src/prisma/` (ex.: `auth.prisma`), e todos formam um contrato só.
- **Repositórios:** skill `backend-prisma-repository`. O módulo que usa o banco importa o `PrismaModule`, que não é global, e injeta o `PrismaService` (`this.prisma.db.orm.public.<Modelo>`).
- **Testes com banco:** arquivos `*.db-spec.ts`, com `npm run test:db -w apps/backend`. O banco `<projeto>_test` é apagado e recriado a cada execução, e só em `localhost`. O CI também os roda, se o script reconheceu o `ci.yml`.

## Mudar os templates

`assets/backend/` é copiado inteiro para `apps/backend/`. Placeholders: `__SLUG__` (nome do projeto), `__DB__` (usuário, senha e banco) e `__PORT__`. As versões das dependências ficam no início do script.

`README.md` nesta pasta é o guia para pessoas, em português. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize o `README.md` no mesmo commit, incluindo uma linha em "Histórico de mudanças".
