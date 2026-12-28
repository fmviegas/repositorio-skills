# Como executar uma spec

1. **Só comece com a spec aprovada** pela pessoa. Leia a spec inteira, a pasta `spec/memory/` e o arquivo do assunto em `spec/sistema/`, se houver, e mude a "Situação" para "em andamento".
2. **Ao retomar**, comece pela primeira tarefa desmarcada. Confira no código se as marcadas estão mesmo prontas.
3. **Siga a ordem.** Se a tarefa indicar uma skill, use-a. Se a skill não cobrir tudo, complete e anote o que fez por fora.
4. **Marque uma tarefa assim que terminar**, e não todas no fim, com a evidência logo abaixo.
5. **Só marque o que você conferiu.** Um teste que falhou ou não rodou não é uma tarefa pronta.
6. **Se não der para fazer**, deixe desmarcada, anote o motivo e avise a pessoa. Nunca apague uma tarefa.
7. **Se o plano mudar**, pare e combine com a pessoa. Depois, corrija a spec: ela tem de dizer o que foi construído.

## A evidência

```md
- [x] Criar as rotas de produto
  > ✅ 2026-01-31 14:20: 5 rotas em `product.controller.ts`; 18 testes passaram. Desvio: a busca por nome ficou para a 004.

- [ ] Enviar o e-mail de aviso
  > ⛔ 2026-01-31 15:05: falta a chave do serviço de e-mail.
```

Diga o que foi feito, **como foi conferido** e o que saiu diferente do plano. Use a data e a hora reais, do relógio do computador. Não copie segredos.

## Ao terminar

1. Confira cada item de "Resultado esperado". Cada "Quando X, então Y" precisa de um teste ou de uma conferência na tela. Mude a "Situação" para "concluída".
2. Leve para `spec/memory/` o que passou a valer para o projeto inteiro.
3. Atualize em `spec/sistema/` o arquivo do assunto, ou crie-o como em `spec/sistema/README.md`: corrija o que mudou e apague o que não vale mais. Escreva o que foi construído, e não o que estava planejado. Se a mudança não altera nenhuma regra, diga isso na spec.
4. Mova a pasta para `spec/changes/archive/`, sem mudar o número. Só faça isso com todas as tarefas marcadas, ou se a pessoa aceitar o que ficou de fora.
5. Commit, só se a pessoa pedir.
