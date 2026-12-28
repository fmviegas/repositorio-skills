# config-specs

Skill que prepara um projeto para trabalhar com **specs**: cada funcionalidade é descrita e aprovada antes de ser construída, e o andamento fica anotado no próprio projeto.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Em quais projetos

| Projeto | O que acontece |
|---|---|
| Novo, da [`config-project-fullstack`](../config-project-fullstack/README.md) | Já nasce com as specs |
| Antigo, com Next em `apps/frontend` e NestJS em `apps/backend` | Rode a skill: os textos já vêm com a nossa stack |
| Qualquer outro, em qualquer linguagem | Rode a skill: você e o Claude preenchem o contexto técnico |

## Como usar

```
adiciona as specs neste projeto
```

Ou, direto no terminal:

```bash
node D:\Projetos\repositorio-skills\skills\config-specs\scripts\add-specs.mjs --project <raiz-do-projeto>
```

Depois, no dia a dia, o projeto não precisa mais da skill:

| Você pede | O Claude |
|---|---|
| "cria a spec do cadastro de produtos" | Pergunta o que falta, escreve a spec e espera você aprovar |
| "executa a spec 001" | Faz as tarefas na ordem e anota o que fez e como conferiu |
| "continua a spec 001" | Retoma da primeira tarefa em aberto, mesmo em outra conversa |

## O que é criado

```
spec/
├── README.md                    como funciona
├── memory/produto.md            o que é o produto e as regras dele (a preencher)
├── memory/contexto-tecnico.md   a stack, os limites e as decisões
├── sistema/                     como o sistema funciona hoje: um arquivo por assunto
├── shared/como-escrever.md      regras para escrever
├── shared/como-executar.md      regras para executar e anotar
├── templates/modelo-base.md     para qualquer mudança
├── templates/modelo-crud.md     cadastro completo (só na nossa stack)
└── changes/                     as specs em aberto; as concluídas vão para archive/
```

O `CLAUDE.md` do projeto ganha uma seção que aponta para `spec/`. A cada spec concluída, o Claude atualiza `spec/sistema/`: quem pode fazer o quê, os limites e as regras de cada assunto, sem falar de código. Assim, para saber a regra de hoje, ninguém precisa juntar as specs antigas.

Tudo vai para o git: não escreva senhas nem dados de pessoas reais numa spec.

## Se der erro

| Mensagem | O que fazer |
|---|---|
| `já existe spec/ no projeto` | O projeto já usa specs. A skill não sobrescreve |
| `não parece a raiz de um projeto` | Aponte a pasta certa com `--project` |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão, baseada no SDD do curso (`13-specs-sem-evidencias`). Diferenças: usa as nossas skills, espera a aprovação antes de construir, exige dizer como cada tarefa foi conferida, inclui a conferência das telas e serve para projetos de outras stacks |
| 2026-12-28 | `(este commit)` | O modelo de cadastro usa a [`frontend-crud`](../frontend-crud/README.md) nas telas, e o contexto técnico cita a [`config-users`](../config-users/README.md) |
| 2026-12-28 | `(este commit)` | O contexto técnico e o modelo de cadastro citam as skills de SQL, que são o padrão, e as do Prisma |
| 2026-12-28 | `(este commit)` | Nova pasta `spec/sistema/`, com as regras de hoje por assunto, atualizada ao concluir cada spec. As regras e os erros passam a ser escritos como "Quando X, então Y". As ideias vieram do formato do OpenSpec, sem instalar a ferramenta |
