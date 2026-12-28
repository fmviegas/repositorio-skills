## Login

| Tela | Rota da API | Respostas da API |
|---|---|---|
| http://localhost:3000/cadastro | `POST /auth/register` | 201, 409 (e-mail em uso), 422 (dados inválidos) e 429 (mais de 10 tentativas por minuto, por IP) |
| http://localhost:3000/login | `POST /auth/login` | 200, 401 (e-mail ou senha errados, sem dizer qual), 422 e 429 |
| http://localhost:3000/conta | `GET /auth/me` | 200 e 401 |
| Botão "Sair", em `/conta` | `POST /auth/logout` | 204 |

**Toda rota do backend exige login**, a não ser que tenha `@Public()`, do `@nestjs/authentication`. Para saber quem entrou, use `@CurrentUser() user: LoggedUser`. O `user.role` é `user` para todos que se cadastram.

- A senha é guardada só como hash (scrypt). A sessão fica no banco, e o navegador recebe um cookie que o JavaScript da página não lê.
- A sessão termina após 1 dia sem uso, ou 7 dias depois do login. Para mudar, veja `apps/backend/src/modules/auth/auth.module.ts`.
- O login aceita 5 tentativas a cada 15 minutos por e-mail e IP, e 30 por IP, contando as que deram certo.
- No frontend, toda chamada à API passa por `apps/frontend/src/lib/api.ts`, que usa `credentials: "include"`: sem isso, o navegador não envia nem guarda o cookie.
- Quem valida é a API. As telas só trocam os códigos de erro por textos, em `apps/frontend/src/lib/form-errors.ts`: ao criar uma regra nova no cadastro, acrescente o texto dela ali.
- Ao entrar e ao sair, a página é recarregada de propósito: o Next guarda na memória as páginas visitadas, com o que foi digitado.
- Em produção, o site e a API precisam de HTTPS e do mesmo domínio (ex.: `app.exemplo.com` e `api.exemplo.com`), `CORS_ORIGINS` com o endereço do site e `NODE_ENV=production`. Atrás de um proxy, configure o `trust proxy` do Express, senão todos parecem ter o mesmo IP.

Ainda não há recuperação de senha nem confirmação de e-mail: as duas precisam de um serviço de envio de e-mail.

Para testar à mão, use o [`auth.integration.http`](apps/backend/src/modules/auth/auth.integration.http) com a extensão REST Client do VS Code.

