# repositorio-skills

Skills do Claude Code criadas por nós. Cada skill fica numa pasta própria dentro de `skills/`, com um `SKILL.md` (instruções para o Claude) e um `README.md` (guia em português, com histórico de mudanças).

| Skill | O que faz |
|---|---|
| [`config-project-fullstack`](skills/config-project-fullstack/README.md) | Cria do zero um monorepo Turborepo com Next.js (porta 3000) e NestJS (porta 4000), já com o `packages/shared` |
| [`config-new-module`](skills/config-new-module/README.md) | Cria um módulo de negócio num monorepo existente e o módulo NestJS correspondente |
| [`config-shared`](skills/config-shared/README.md) | Adiciona o `packages/shared` (entidade base, caso de uso, repositórios, erros e regras de validação) e o filtro de erros do backend. A `config-project-fullstack` já usa esta skill |
| [`config-prisma`](skills/config-prisma/README.md) | Prepara o banco do backend: Prisma 8, Postgres no Docker, conexão no NestJS e scripts `db:*` |
| [`backend-prisma-tables`](skills/backend-prisma-tables/README.md) | Cria ou atualiza as tabelas de um módulo a partir das entidades dele |
| [`backend-prisma-repository`](skills/backend-prisma-repository/README.md) | Implementa uma interface de repositório com o Prisma, com testes num banco de verdade |

## Usar uma skill num projeto

O Claude Code só encontra skills em `.claude/skills` do projeto aberto. Para usar uma skill daqui, crie um link (*junction* do Windows) no projeto. No PowerShell, a partir da raiz do projeto:

```powershell
New-Item -ItemType Directory -Force -Path .claude\skills
foreach ($skill in 'config-project-fullstack', 'config-new-module', 'config-shared', 'config-prisma', 'backend-prisma-tables', 'backend-prisma-repository') {
    New-Item -ItemType Junction -Path ".claude\skills\$skill" -Target "D:\Projetos\repositorio-skills\skills\$skill"
}
```

A skill continua morando aqui: o que mudar neste repositório vale na hora para todos os projetos com o link. Coloque `.claude/skills/<skill>` no `.gitignore` do projeto, porque a junction guarda um caminho absoluto desta máquina.

Para remover o link sem apagar a skill, use `cmd /c rmdir .claude\skills\<skill>` (não use `Remove-Item -Recurse`, que pode apagar o conteúdo).

## Criar uma skill nova

1. Crie `skills/<nome>/SKILL.md` e `skills/<nome>/README.md`.
2. Nos comandos do `SKILL.md`, não use caminhos relativos ao projeto (como `.agents/skills/...`). Use a pasta da própria skill (`<skill-dir>`), porque ela pode ser usada em qualquer projeto.
3. Acrescente a skill na tabela acima.
   Uma skill pode chamar o script de outra pelo caminho da pasta vizinha (`../<outra-skill>/scripts/...`), como a `config-project-fullstack` faz com a `config-shared`. Por isso, as skills devem ficar juntas em `skills/`.
4. Toda mudança numa skill atualiza o `README.md` dela, incluindo uma linha no histórico de mudanças.
