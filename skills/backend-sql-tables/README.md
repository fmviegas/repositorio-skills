# backend-sql-tables

Skill que cria ou atualiza as **tabelas do banco** de um módulo, com SQL escrito à mão. Ex.: a entidade `Product`, de `modules/catalog`, vira a tabela `products`.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto preparado pela [`config-sql`](../config-sql/README.md), com o Docker rodando. Se ele usa o Prisma, a skill é a [`backend-prisma-tables`](../backend-prisma-tables/README.md).
- Um módulo com pelo menos uma entidade.

## Como usar

```
cria a tabela do Product
```
```
o produto agora tem peso, atualiza o banco
```

## O que ela faz

1. Lê as entidades, os repositórios e os casos de uso do módulo.
2. Escreve `apps/backend/migrations/NNNN_o_que_faz.sql`. Veja o [exemplo](references/0002_create_products.sql).
3. **Mostra o SQL antes de aplicar.**
4. Aplica no banco de desenvolvimento e confere.

Ela **pergunta** antes de qualquer coisa que possa perder dados (apagar, renomear, trocar tipo) e quando o domínio não deixa claro um tipo, um campo único ou uma ligação.

A mesma migração roda depois em produção. Por isso, um arquivo já aplicado não muda: para corrigir, cria-se outro.

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão, para projetos da `config-sql` |
