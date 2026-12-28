import { NestFactory } from '@nestjs/core';
import { User } from '__NAMESPACE__/auth';
import { AppModule } from './app.module.js';
import { PrismaUserRepository } from './modules/auth/prisma-user.repository.js';

/**
 * Torna administrador um usuário já cadastrado: `npm run user:admin -- ana@exemplo.com`. É assim
 * que nasce o primeiro; os outros, ele cria pela tela.
 */
async function makeAdmin(email: string | undefined): Promise<string> {
  if (!email) throw new Error('Informe o e-mail de um usuário já cadastrado.');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  try {
    const users = app.get(PrismaUserRepository, { strict: false });
    const user = await users.findByEmail(User.normalizeEmail(email));
    if (!user) throw new Error(`Ninguém se cadastrou com o e-mail ${email}.`);
    await users.update(user.clone({ role: 'admin' }));
    return `${user.name} (${user.email}) agora é administrador.`;
  } finally {
    // Sem isto, a conexão com o banco ficaria aberta, e o comando não terminaria.
    app.enableShutdownHooks();
    await app.close();
  }
}

makeAdmin(process.argv[2]).then(console.log, (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
