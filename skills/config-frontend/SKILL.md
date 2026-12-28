---
name: config-frontend
description: Adiciona a base visual ao frontend Next.js de um monorepo Turborepo/npm, de forma determinística a partir de templates - menu lateral que vira gaveta no celular, barra do topo, tela /painel, cores claras e escuras em theme.css e componentes prontos em src/components/ui (botão, campos de formulário, escolha com busca, tabela, paginação, diálogo, confirmação, cartão, aviso, estado vazio), avisos rápidos (toasts), página inicial e o que as telas de cadastro usam para falar com a API. Se o projeto tiver o login da config-auth, as telas de dentro passam a pedir login e mostram a conta e o botão Sair. Use sempre que o usuário pedir para criar ou configurar o layout, o menu, a barra lateral, o painel, o tema, o design system ou os componentes do frontend num projeto que ainda não tem, ou para ligar esse layout ao login. Não cria as telas de cada funcionalidade (use frontend-crud) nem gráficos (use frontend-dashboard).
---

# config-frontend

Todo o trabalho é feito por um script determinístico, `scripts/add-frontend.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara.

## Antes de rodar

1. **Raiz do projeto:** a pasta com `package.json` e `apps/frontend`. Se não for a atual, passe `--project`. Se houver mais de uma candidata, pergunte.
2. **O projeto vai ter login?** Se sim e ainda não tiver, sugira a `config-auth` antes. A ordem contrária também funciona: basta rodar esta skill de novo depois do login.
3. **Git sem mudanças pendentes**, para o usuário ver depois só o que a skill mudou. Se houver, avise e sugira um commit antes.

Não precisa de Docker nem do banco.

## Como rodar

```bash
node <skill-dir>/scripts/add-frontend.mjs [--project <raiz-do-monorepo>]
```

`<skill-dir>` é a pasta deste `SKILL.md`. Use o caminho absoluto. `--skip-verify` não faz build nem testa; use só se o usuário pedir. Use um timeout de 5 minutos.

## O que o script faz (em ordem)

1. **Pré-verificação** (nada é criado se falhar): Tailwind 4, atalho `@/*`, `globals.css` com as cores do Next e nenhum arquivo a sobrescrever. Escolhe o modo sozinho: sem login, com login, ou **ligar ao login** uma base que já estava no projeto.
2. Instala `clsx`, `lucide-react` e `tailwind-merge`.
3. Copia `assets/base` e `assets/open` (sem login) ou `assets/login`; importa o `theme.css` no `globals.css` e muda o `lang` de `en` para `pt-BR` e o título do Next para o nome do projeto. Troca a página inicial (`/`) só se ainda for a do Next. Com login, também passa a tela `/conta` para dentro do menu e faz o login e o cadastro abrirem `/painel`. Com Vitest no frontend, copia `assets/tests`.
4. Acrescenta a seção "Telas" ao `README.md` do projeto.
5. Confere cada arquivo.
6. Roda build, lint e testes do frontend e confere que as telas respondem.

## Depois de rodar

- **Sucesso:** diga que a tela inicial é `/painel`, que o menu fica em `src/lib/navigation.ts` e as cores em `src/app/theme.css`. Repasse as linhas `NOTE:`. Pergunte se há uma cor da marca. Se houver login, ofereça a `config-users`, para administrar os usuários.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo.
- **Falha depois:** repasse a linha `FAILED at step N/6`. Não termine os passos à mão. Pergunte antes de desfazer: com o git limpo no início, `git status` mostra tudo que mudou.

## Ao criar telas depois

Para um cadastro (lista, formulário, exclusão), use a `frontend-crud`; para números e gráficos no `/painel`, a `frontend-dashboard`. Em qualquer tela:

- Crie `src/app/(app)/<nome>/page.tsx`, comece com `PageHeader` e acrescente o item em `navigation.ts`.
- Use os componentes de `src/components/ui` antes de criar outros, e as cores do tema (`bg-surface`, `text-muted-foreground`, `text-danger`), não cores fixas.
- `Pagination` recebe `page`, `size` e `total` como vêm no `Page` do shared. O `error` dos campos recebe um texto pronto: a API devolve códigos, então traduza antes, com `readErrors` ou `useSubmit`.
- Para escolher uma entre muitas opções, `SearchSelectField`, com `options` (a tela já tem a lista) ou `search` (busca na API). Até umas 10 opções, `SelectField`.
- `toast("Produto criado.")` mostra um aviso rápido. Erros não: use `Alert` ou o campo.
- Um formulário numa tela fica dentro de `<ResetOnLeave>`, senão ela reabre com o que foi digitado antes.
- `role: "admin"` num item do menu o esconde dos outros perfis.
- O layout só esconde as telas de quem não entrou. **Quem protege os dados é a API**: não escreva dados sigilosos no código de uma página.

## Mudar os templates

Os placeholders são `__APP_NAME__` (o nome no menu) e nada mais. Um arquivo novo em `assets/base` passa a ser copiado. Para mover a tela `/conta`, o script a compara com a da `config-auth`, na pasta vizinha. Se mudar a tela de lá, confira se esta ainda combina. Depois de mudar, rode a skill num projeto sem login e em outro com login.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md`, o script ou os templates, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
