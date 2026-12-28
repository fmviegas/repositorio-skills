## Usuários

Os administradores cuidam dos usuários em http://localhost:3000/usuarios: listar, buscar, criar, alterar e excluir. O item só aparece no menu deles, e a API responde 403 a quem não é.

**O primeiro administrador:** cadastre-se em `/cadastro` e, com o banco no ar, rode na raiz do projeto (o e-mail é o do cadastro):

```bash
npm run build
npm run user:admin -w apps/backend -- ana@exemplo.com
```

- Os perfis são `user` e `admin`. Para uma rota aceitar só administradores, use `@Roles('admin')`, de `apps/backend/src/modules/auth/roles.ts`. Para esconder um item do menu, `role: "admin"` em `navigation.ts`.
- O perfil é lido a cada requisição: uma mudança vale na hora.
- Trocar a senha de alguém, ou excluir a conta, encerra as sessões da pessoa.
- Ninguém exclui a própria conta nem muda o próprio perfil. Assim, sempre sobra um administrador.
- Excluir apaga de vez. O que a pessoa criou em outros módulos continua lá, com o id dela.
