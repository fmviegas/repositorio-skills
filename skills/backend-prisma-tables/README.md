# backend-prisma-tables

Skill que cria ou atualiza as **tabelas do banco** de um módulo a partir das entidades dele. Ex.: a entidade `User`, de `modules/auth`, vira a tabela `users`.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto já preparado pela [`config-prisma`](../config-prisma/README.md), com o Docker rodando.
- Um módulo com pelo menos uma classe que estende `Entity`.

## Como usar

```
cria as tabelas do módulo auth
```
```
mudei a entidade User, atualiza o banco
```

## O que ela faz

1. Lê as entidades, os repositórios e os casos de uso do módulo.
2. Escreve `apps/backend/src/prisma/<modulo>.prisma`, um arquivo por módulo. Veja o [exemplo](exemplo-auth.prisma).
3. Gera a migração e **mostra o SQL antes de aplicar**.
4. Aplica no banco de desenvolvimento e confere.

Ela **pergunta** antes de qualquer coisa que possa perder dados (renomear, apagar, trocar tipo) e quando o domínio não deixa claro o tipo de um número, um campo único ou uma relação.

Diferente das outras skills, esta não tem script: entender uma entidade exige leitura. As checagens do fim compensam isso.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-26 | `(este commit)` | Primeira versão, para o Prisma 8. Baseada na `backend-prisma-sync-module` do projeto de referência, com campos únicos, id `Uuid`, SQL mostrado antes de aplicar e sem `deletedAt` |
| 2026-12-26 | `(este commit)` | Regra dos índices: só para buscas que existem no domínio, sem repetir os de `@id`, `@unique` e `@relation` |
| 2026-12-28 | `(este commit)` | A descrição aponta a skill equivalente para projetos da [`config-sql`](../config-sql/README.md) |
