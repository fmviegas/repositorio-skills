# NNN-cadastro-{{entidade}}

<!--
Modelo de cadastro completo. Apague este comentário e troque tudo que está entre {{ }}:
  {{Entidade}}  o nome no código, em inglês: Product
  {{entidade}}  o mesmo em kebab-case: product
  {{rota}}      o endereço, no plural: products
  {{modulo}}    o módulo: catalog
  {{menu}}      o texto no menu: Produtos
Apague também as tarefas que não se aplicam. Regras: spec/shared/como-escrever.md
-->

**Situação:** aguardando aprovação

## Objetivo

Cadastrar, listar, alterar e remover {{menu}}, para {{quem usa}}.

## Campos

| Campo | Tipo | Obrigatório | Limites | Observação |
|---|---|---|---|---|
| `name` | texto | sim | 2 a 120 letras | |

- **Não pode repetir:** {{campos, ou "nada"}}.

## Decisões

- **Quem pode:** ver, {{quem}}; cadastrar, alterar e remover, {{quem}}.
- **Remover:** {{apaga de vez, ou só desativa e continua no histórico}}.
- **Lista:** colunas {{colunas}}; ordem {{ordem}}; busca por {{campos, ou "sem busca"}}.

## Fora desta spec

- {{o que não será feito agora}}

## Tarefas

Execução: `spec/shared/como-executar.md`.

### Preparo

- [ ] Conferir se o banco, o login (se alguém precisar entrar), o menu e os administradores (se algo for só deles) já estão no projeto, pela tabela de `spec/memory/contexto-tecnico.md`. Se faltar algum, parar e avisar.
- [ ] Criar o módulo `{{modulo}}`, se não existir, com a skill `config-new-module`.

### Negócio

- [ ] Criar a entidade `{{Entidade}}` com a skill `module-entity`: cada limite da tabela de campos tem teste.
- [ ] Criar os casos de uso de cadastrar, alterar, remover, buscar um e listar com a skill `module-use-case`, com a interface do repositório: cada erro tem teste.

### Backend

- [ ] Criar a tabela com a skill `backend-sql-tables` (`backend-prisma-tables`, se o projeto usa o Prisma) e aplicar a migração.
- [ ] Implementar o repositório com a skill `backend-sql-repository` (`backend-prisma-repository`, se o projeto usa o Prisma): os testes passam com o banco de verdade.
- [ ] Criar as rotas em `/{{rota}}` com a skill `backend-nest-controller`: há teste para o sucesso e para cada erro, e quem não pode é recusado.

### Frontend

Com a skill `frontend-crud`, em `src/app/(app)/{{endereço em português}}`:

- [ ] Criar as chamadas à API e um texto para cada código de erro: o teste confere os textos com o domínio.
- [ ] Criar a lista, com busca e páginas: mostra quando está carregando, vazia ou com erro.
- [ ] Criar o formulário, o mesmo para cadastrar e alterar: o erro da API aparece no campo certo, o que foi digitado não se perde, e "Novo" abre vazio depois de um cadastro.
- [ ] Excluir pela lista, com confirmação: a lista se atualiza, e a falha aparece na janela.
- [ ] Acrescentar "{{menu}}" em `src/lib/navigation.ts`.

### Conferência

- [ ] Na raiz, rodar `npm run build`, `npm run lint`, `npm run check-types`, `npm test` e `npm run test:e2e`; e `npm run test:db -w apps/backend`.
- [ ] Com o projeto rodando, cadastrar, alterar e remover pelo navegador, tentar um cadastro inválido e olhar as telas na largura de um celular. Sem navegador disponível, deixar desmarcada e pedir à pessoa que confira.
- [ ] Atualizar `spec/sistema/{{menu, em minúsculas e sem acento}}.md` com quem pode, os limites e as regras que foram construídos.

## Resultado esperado

- {{Quem usa}} cadastra, encontra, altera e remove {{menu}} pelo menu.
- Quando um campo está vazio ou fora dos limites, então a tela avisa no campo, o que foi digitado continua lá e nada é gravado.
- Quando {{campo que não pode repetir}} já existe, então a tela avisa no campo e nada é gravado.
- Quando quem não tem permissão tenta, mesmo chamando a API direto, então o sistema recusa.
