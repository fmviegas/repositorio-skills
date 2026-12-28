# config-frontend

Skill que adiciona a **base visual** ao frontend: menu lateral, tela de painel, cores e componentes prontos.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Projeto da [`config-project-fullstack`](../config-project-fullstack/README.md).
- Se o projeto for ter login, de preferência a [`config-auth`](../config-auth/README.md) antes.
- De preferência, tudo commitado: assim você vê no git só o que a skill mudou.

## Como usar

```
adiciona o menu e os componentes no frontend
```

Ou, direto no terminal:

```bash
node D:\Projetos\repositorio-skills\skills\config-frontend\scripts\add-frontend.mjs --project <raiz-do-projeto>
```

## O que você ganha

| O quê | Onde, em `apps/frontend/src` |
|---|---|
| Menu lateral, que no celular abre por um botão, e barra do topo | `components/app-shell.tsx` |
| Itens do menu | `lib/navigation.ts` |
| Tela inicial, em `/painel` | `app/(app)/painel` |
| Cores, no claro e no escuro, conforme o sistema da pessoa | `app/theme.css` |
| Componentes | `components/ui` |

Os componentes: `Button`, `TextField`, `TextareaField`, `SelectField`, `Card`, `Badge`, `Alert`, `Skeleton`, `PageHeader`, `EmptyState`, `Table`, `Pagination`, `Dialog` e `ConfirmDialog`.

## Com ou sem login

| Projeto | Resultado |
|---|---|
| Com a `config-auth` | As telas de dentro levam para `/login` quem não entrou. A barra mostra o nome e o botão "Sair". `/conta` passa a ter o menu, e o login abre `/painel` |
| Sem login | As telas ficam abertas |
| O login veio depois | Rode a skill de novo: ela só liga os dois |

## O que não faz

As telas de cada funcionalidade, a página inicial (`/`), gráficos, calendário e tradução para outros idiomas.

## Se der erro

| Mensagem | O que fazer |
|---|---|
| `já existe. A skill nunca sobrescreve arquivos` | A base já está no projeto, ou há um arquivo seu com o mesmo nome |
| `o frontend não usa o Tailwind 4` | A skill não atende esse projeto |
| `o globals.css não define --color-...` | O arquivo foi alterado. Peça ajuda ao Claude para adaptar |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão. Faz o papel da `frontend-next-config` do curso, com código próprio: script no lugar de passos à mão, ligação com o login da `config-auth`, tema claro e escuro, e 3 bibliotecas no lugar de mais de 20 |
