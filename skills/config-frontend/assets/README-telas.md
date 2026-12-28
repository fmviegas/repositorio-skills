## Telas

| Onde, em `apps/frontend/src` | O que tem |
|---|---|
| `app/(app)` | As telas de dentro, com menu lateral. O `(app)` não entra no endereço: `app/(app)/painel` abre em `/painel` |
| `lib/navigation.ts` | Os itens do menu |
| `components/ui` | Botão, campos de formulário, tabela, páginas, janela de confirmação, cartão, aviso e outros |
| `app/theme.css` | As cores, no claro e no escuro |

Para criar uma tela, crie `app/(app)/<nome>/page.tsx` e acrescente o item em `lib/navigation.ts`. Uma tela fora de `(app)` não tem o menu.

Para usar a cor da marca, mude `--primary` e `--primary-foreground` em `theme.css`. O nome no topo do menu fica em `components/app-shell.tsx`.

Se o projeto tiver login, as telas em `(app)` levam para `/login` quem não entrou. Quem protege os dados é a API: não escreva dados sigilosos no código das telas.
