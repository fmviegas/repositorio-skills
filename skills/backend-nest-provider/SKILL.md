---
name: backend-nest-provider
description: Implementa no backend NestJS uma interface de serviço definida num módulo de domínio (modules/<modulo>/src/**/provider/*.provider.ts), como envio de e-mail, consulta de CEP, pagamento, armazenamento de arquivos ou hash - com tempo limite, configuração pelo .env, conferência da resposta, erros claros, registro no módulo Nest e testes sem internet. Use sempre que o usuário pedir para implementar ou ligar um provider, um serviço externo ou uma API de terceiros no backend. Não implementa repositórios (use backend-sql-repository ou backend-prisma-repository).
---

# backend-nest-provider

Implementa **uma interface** por vez.

**Comece lendo os exemplos**, compilados e testados (`@loja` é o escopo do exemplo): a interface [`address-lookup.provider.ts`](references/address-lookup.provider.ts), a implementação [`via-cep-address-lookup.provider.ts`](references/via-cep-address-lookup.provider.ts) e o teste [`via-cep-address-lookup.provider.spec.ts`](references/via-cep-address-lookup.provider.spec.ts).

## Antes de começar

1. **A interface tem de existir** em `modules/<modulo>/src/**/provider/`. Se não, ofereça a `module-use-case`. Se houver mais de uma possível, pergunte.
2. **O módulo Nest tem de existir:** `apps/backend/src/modules/<modulo>/<modulo>.module.ts`.
3. **O serviço tem de estar escolhido**, se for pago ou precisar de conta (e-mail, pagamento, arquivos): pergunte, com uma sugestão. Não crie contas nem peça a chave na conversa: o usuário a coloca no `.env`.

## Passos

### 1. Veja se já está pronto
Nesta ordem: algo que o projeto já usa, o Nest (`@nestjs/authentication` tem o `PasswordHasher`), o Node (`fetch`, `crypto`) e só então uma biblioteca nova, instalada com `npm install -w apps/backend <pacote>`. Confira na documentação atual dela o uso e a versão; não escreva de memória.

Se uma classe pronta já cumpre a interface, **não crie outra em volta**: registre-a, e faça um teste atribuí-la ao tipo do domínio (`const hasher: DomainPasswordHasher = ...`), para o TypeScript avisar se deixar de servir.

### 2. Escrever `<tecnologia>-<interface>.provider.ts`
Em `apps/backend/src/modules/<modulo>/`. O nome diz a tecnologia: `ViaCepAddressLookup`.

- Só os métodos da interface. Sem regra de negócio.
- **Tempo limite em toda chamada de rede:** `AbortSignal.timeout(...)`.
- **Confira o formato da resposta.** Ela vem de fora: nada de `as`.
- **Não encontrou é diferente de falhou.** Falha vira `ServiceUnavailableException` (503), com o motivo só no log.
- O que entra na URL passa por `encodeURIComponent`.
- **Nunca registre no log** chaves, senhas nem dados pessoais.
- Não repita a chamada automaticamente se ela tiver efeito (cobrar, enviar): pode acontecer duas vezes.

### 3. Configuração
Pelo `ConfigService`, no construtor. Segredos com `getOrThrow`, para o servidor não subir sem eles. Acrescente a variável ao `.env.example` com um valor de mentira; o `.env` não vai para o git.

### 4. Registrar em `<modulo>.module.ts`
A classe em `providers`, e **`ConfigModule` em `imports`** se ela usa o `ConfigService`: sem isso, os testes que carregam só esse módulo quebram, mesmo com `isGlobal`. O caso de uso a recebe pelo `useFactory`. Não crie tokens nem símbolos.

### 5. Testar sem internet
`<nome>.provider.spec.ts`, com Vitest, contra um servidor HTTP local, como no exemplo. Cubra: o pedido enviado, a resposta convertida, não encontrado, erro HTTP, resposta em outro formato, serviço fora do ar e tempo limite. Se a biblioteca não deixar trocar o endereço, isole a chamada e teste o resto.

```bash
npm test -w apps/backend
npm run lint -w apps/backend
npm run build
```
Se for gratuito e sem efeito (uma consulta), confira uma vez o serviço real, com dados fictícios. Se enviar, cobrar ou gravar algo, só com o usuário pedindo.

## Ao terminar
Diga a interface implementada, as dependências novas e por quê, as variáveis que o usuário precisa preencher, o que acontece quando o serviço falha e o que **não** foi testado com o serviço real.

## Nunca
- Alterar a interface em `modules/`. Se ela não servir, diga o que falta e pergunte.
- Colocar uma chave no código, no `.env.example` ou nos testes.

`README.md` nesta pasta é o guia para pessoas. Sempre que mudar este `SKILL.md` ou os exemplos, atualize-o no mesmo commit, com uma linha em "Histórico de mudanças".
