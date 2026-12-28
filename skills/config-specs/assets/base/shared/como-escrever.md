# Como escrever uma spec

1. **Leia** `spec/memory/produto.md`, `spec/memory/contexto-tecnico.md`, o arquivo do assunto em `spec/sistema/`, se houver, e o código que a mudança vai tocar.
2. **Pergunte o que falta** e muda o resultado: campos, limites, o que não pode repetir, quem pode fazer o quê. O resto, decida e escreva em "Decisões", para a pessoa conferir. Se o `produto.md` ainda não estiver preenchido, comece por ele.
3. **Numere:** o maior número de `spec/changes/` e `spec/changes/archive/`, mais um, com três dígitos. O nome da pasta é `NNN-descricao-curta`.
4. **Copie o modelo** de `spec/templates/` para `spec/changes/NNN-descricao-curta/spec.md`. Apague as tarefas e seções que não se aplicam, e as instruções do modelo.
5. **Mostre e espere a aprovação.** Não construa nada antes.

## Uma boa spec

- **Uma entrega só**, que dá para usar no fim. Se passar de umas 15 tarefas, divida em duas.
- **Tarefa com fim claro:** diga como saber que ficou pronta. "Recusar preço negativo com 422", e não "validar o preço".
- **Regras e erros como "Quando X, então Y"**, no "Resultado esperado": "Quando o código já existe, então a tela avisa no campo e nada é gravado". Diga o que a pessoa vê e o que fica gravado. O caminho normal é uma frase comum.
- **Diz se muda uma regra que já existe.** Escreva como é hoje e como fica: "O nome aceitava 60 letras; passa a aceitar 120".
- **Diz o quê, não o como.** O passo a passo de cada tipo de tarefa já está nas skills e no código do projeto.
- **Sem contradição nem repetição.** Cada regra aparece num lugar só. A que vale para outras specs vai para `spec/memory/`.
- **Sem segredos:** nada de senhas, chaves ou dados de pessoas reais. A spec vai para o git.
- Cite arquivos pelo caminho a partir da raiz (`spec/memory/produto.md`), sem links relativos, que quebram quando a spec é arquivada.
