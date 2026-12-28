# config-users

Skill que adiciona a **administração de usuários**: perfis de acesso, rotas, telas e testes.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

## Pré-requisitos

- Login da [`config-auth`](../config-auth/README.md).
- Menu e componentes da [`config-frontend`](../config-frontend/README.md).
- Docker aberto.
- De preferência, tudo commitado: assim você vê no git só o que a skill mudou.

## Como usar

```
adiciona a administração de usuários neste projeto
```

Ou, direto no terminal:

```bash
node D:\Projetos\repositorio-skills\skills\config-users\scripts\add-users.mjs --project <raiz-do-projeto>
```

## O primeiro administrador

Cadastre-se em `/cadastro` e, na raiz do projeto, com o banco no ar:

```bash
npm run build
npm run user:admin -w apps/backend -- ana@exemplo.com
```

Os outros, você cria pela tela.

## O que você ganha

| Tela | Rota da API | O que faz |
|---|---|---|
| `/usuarios` | `GET /users` e `DELETE /users/:id` | Lista com páginas e busca; exclui, com confirmação |
| `/usuarios/novo` | `POST /users` | Cria |
| `/usuarios/<id>` | `GET` e `PATCH /users/:id` | Altera nome, e-mail, perfil e senha |

Tudo só para administradores: os outros recebem 403 da API e não veem o item no menu. Para proteger outras rotas do mesmo jeito, use `@Roles('admin')`.

## Regras

- Os perfis são `user` e `admin`. Quem se cadastra sozinho é sempre `user`.
- Mudar o perfil vale na hora, sem a pessoa sair e entrar.
- Trocar a senha de alguém, ou excluir a conta, encerra as sessões da pessoa. Isso vale também para quem troca a própria senha: precisa entrar de novo.
- Ninguém exclui a própria conta nem muda o próprio perfil. Assim, sempre sobra um administrador.
- Excluir apaga de vez.

## O que não faz

Outros perfis, permissões por ação, convite por e-mail e registro de quem mudou o quê.

## Se der erro

| Mensagem | O que fazer |
|---|---|
| `rode antes a config-auth` ou `config-frontend` | Prepare essa parte primeiro |
| `é de uma versão antiga` | O projeto nasceu antes dos perfis. Peça ao Claude para atualizar o login |
| `não é mais o da config-auth` | O arquivo foi alterado no projeto. Peça ao Claude para juntar as mudanças |
| `o Docker não está rodando` | Abra o Docker Desktop |

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-28 | `(este commit)` | Primeira versão. Cobre a gestão de usuários do exemplo do curso, com perfis, encerramento de sessões e a proteção do último administrador |
| 2026-12-28 | `(este commit)` | Funciona também em projetos da [`config-sql`](../config-sql/README.md). Corrigido um erro de tipo no teste das rotas, que os testes não acusavam |
