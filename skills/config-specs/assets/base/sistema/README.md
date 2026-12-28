# Como o sistema funciona hoje

Um arquivo por assunto, com o nome que as pessoas usam: `login.md`, `produtos.md`. Aqui está o que **já funciona**; o que ainda vai mudar está em `spec/changes/`, e o porquê de cada mudança, em `spec/changes/archive/`.

Cada arquivo diz quem pode fazer o quê, os limites e as regras. Nada de arquivos, classes ou tabelas: isso está no código, e muda sem mudar o que o sistema faz.

```md
# Produtos

## Quem pode
- Ver a lista: qualquer pessoa.
- Cadastrar e alterar: quem entrou, só os próprios.

## Limites
- Nome: obrigatório, de 2 a 120 letras.
- Código: obrigatório, até 20 letras e números.

## Regras
- Quando o código já existe, então a tela avisa no campo e nada é gravado.
- Quando o produto é de outra pessoa, então o sistema responde que ele não existe.
```

- Quem conclui uma spec atualiza o arquivo do assunto: corrige a regra que mudou e apaga a que não vale mais. Não acrescente um histórico.
- Um assunto por arquivo, em até umas 40 linhas. Se crescer, divida.
- O que vale para o projeto inteiro fica em `spec/memory/produto.md`, e não se repete aqui.
- Se o código e o arquivo discordarem, avise a pessoa: um dos dois está errado.
