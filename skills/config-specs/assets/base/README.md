# Specs

Cada mudança do projeto é descrita **antes** de ser feita, numa spec: o que construir, em que ordem e como saber que ficou pronto. Quem executa vai marcando as tarefas, então dá para parar e retomar em outra conversa.

| Pasta | O que tem |
|---|---|
| `memory/` | O que vale para o projeto inteiro: o [produto](memory/produto.md) e o [contexto técnico](memory/contexto-tecnico.md) |
| `shared/` | Como [escrever](shared/como-escrever.md) e como [executar](shared/como-executar.md) uma spec |
| `templates/` | Os modelos |
| `changes/` | As specs em aberto, uma pasta por mudança: `001-cadastro-produto/spec.md` |
| `changes/archive/` | As concluídas |

## Como usar

Peça ao Claude, com as suas palavras:

```
cria a spec do cadastro de produtos
executa a spec 001
continua a spec 001
```

1. Ele escreve a spec e mostra. **Nada é construído até você aprovar.**
2. Ele executa as tarefas na ordem e anota abaixo de cada uma o que fez e como conferiu.
3. Quando tudo estiver marcado, a spec vai para `changes/archive/`.

Uma correção pequena não precisa de spec.
