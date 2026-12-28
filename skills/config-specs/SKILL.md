---
name: config-specs
description: Prepara um projeto para trabalhar com specs (desenvolvimento guiado por especificação) - cria a pasta spec/ com o contexto do produto e o técnico, uma descrição de como o sistema funciona hoje, as regras de como escrever e executar uma spec, os modelos e a indicação no CLAUDE.md. Serve para qualquer projeto, novo ou antigo; num monorepo das nossas skills, inclui um modelo de cadastro completo que chama cada skill na ordem. Use sempre que o usuário pedir para usar, adicionar ou configurar specs, especificações ou SDD num projeto que ainda não tem a pasta spec/, ou pedir para criar a primeira spec de um projeto sem ela. A config-project-fullstack já roda esta skill. Num projeto que já tem spec/, siga spec/shared/ em vez de usar esta skill.
---

# config-specs

As skills dizem **como** fazer. A spec diz **o que** fazer, em que ordem, e o que já foi feito.

## Rodar

```bash
node <skill-dir>/scripts/add-specs.mjs [--project <raiz-do-projeto>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto. Leva um segundo e não instala nada. **Rode o script; não crie os arquivos à mão.**

1. **Pré-verificação** (nada é criado se falhar): a pasta é a raiz de um projeto e não tem `spec/`, `.spec/`, `specs/` nem `.specs/`. Com Next em `apps/frontend` e NestJS em `apps/backend`, usa os textos da nossa stack; senão, os gerais.
2. Cria `spec/`.
3. Acrescenta a seção "Specs" ao `CLAUDE.md`. Se ele não existir, cria um que também importa o `AGENTS.md`, se houver.
4. Confere os arquivos.

## Depois de rodar

1. **Preencha `spec/memory/produto.md` com o usuário.** Pergunte o que é o produto, para quem e as regras principais: poucas perguntas de cada vez. Escreva só o que ele disser. O que ficar sem resposta, deixe "A preencher". Num projeto que já existe, leia o README e o código antes e peça que ele confirme.
2. **Num projeto que já tem funcionalidades**, ofereça descrevê-las em `spec/sistema/`, um arquivo por assunto, como diz o `README.md` de lá: a partir do código e dos testes, com o usuário conferindo cada um. Pode ser aos poucos, conforme cada assunto mudar.
3. **No modo geral**, preencha também `spec/memory/contexto-tecnico.md`, a partir do código.
4. **Explique o uso:** "cria a spec de ...", ele aprova, "executa a spec 001".

Se o usuário já pediu uma spec, continue por `spec/shared/como-escrever.md`.

- **Falha na etapa 1:** nada foi criado. Se já houver uma pasta de specs, **nunca ofereça apagar**: ofereça adaptar as regras dela.

## Num projeto que já tem `spec/`, mas sem `spec/sistema/`

Ele foi criado por uma versão antiga. O script não mexe em `spec/`. Se o usuário quiser, copie `assets/base/sistema/README.md` e leve à mão, sem apagar o que o projeto mudou, as linhas que citam `spec/sistema/` nos arquivos de `assets/base`, no `modelo-crud.md` e no `claude-section.md`.

## Mudar os modelos

`assets/base` vai para todo projeto; `assets/monorepo` ou `assets/geral`, conforme o tipo. O único placeholder trocado pelo script é `__NAMESPACE__`; os `{{ }}` são para quem escreve a spec. O `modelo-crud.md` cita as nossas skills e os componentes da `config-frontend`: se um nome mudar, mude lá também. Um projeto já criado não recebe a mudança.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script ou os modelos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
