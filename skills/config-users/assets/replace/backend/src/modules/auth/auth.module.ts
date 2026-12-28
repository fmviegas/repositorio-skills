import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  AuthenticationModule,
  PasswordHasher,
  SessionService,
} from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  AuthenticateUser,
  CreateUser,
  GetUser,
  ListUsers,
  RegisterUser,
  RemoveUser,
  UpdateUser,
  type UserSessions,
} from '__NAMESPACE__/auth';
import { parseCorsOrigins } from '../../common/cors-origins.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { throttlerOptions } from './login-throttler.js';
import { PrismaSessionStore } from './prisma-session.store.js';
import { PrismaUserRepository } from './prisma-user.repository.js';
import { SessionAuth } from './session-auth.provider.js';
import { UserController } from './user.controller.js';

/** O domínio só pede para encerrar as sessões; quem sabe fazer isso é o pacote de login. */
const sessionsOf = (sessions: SessionService): UserSessions => ({
  endAll: (userId) => sessions.revokeAll(userId),
});

/**
 * Cadastro, login e administração de usuários. O AuthenticationModule liga um guard global: toda rota do backend exige
 * login, a não ser que tenha `@Public()`.
 */
@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot(throttlerOptions),
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          // Termina após 1 dia sem uso, ou 7 dias depois do login.
          idleTtl: '1d',
          absoluteTtl: '7d',
          trustedOrigins: parseCorsOrigins(config.get<string>('CORS_ORIGINS')),
        },
      }),
    }),
  ],
  controllers: [AuthController, UserController],
  providers: [
    PrismaUserRepository,
    PrismaSessionStore,
    SessionAuth,
    // O PasswordHasher (scrypt, no custo padrão) vem do AuthenticationModule.
    ...[RegisterUser, AuthenticateUser, CreateUser].map((useCase) => ({
      provide: useCase,
      useFactory: (users: PrismaUserRepository, hasher: PasswordHasher) =>
        new useCase(users, hasher),
      inject: [PrismaUserRepository, PasswordHasher],
    })),
    ...[ListUsers, GetUser].map((useCase) => ({
      provide: useCase,
      useFactory: (users: PrismaUserRepository) => new useCase(users),
      inject: [PrismaUserRepository],
    })),
    {
      provide: UpdateUser,
      useFactory: (
        users: PrismaUserRepository,
        hasher: PasswordHasher,
        sessions: SessionService,
      ) => new UpdateUser(users, hasher, sessionsOf(sessions)),
      inject: [PrismaUserRepository, PasswordHasher, SessionService],
    },
    {
      provide: RemoveUser,
      useFactory: (users: PrismaUserRepository, sessions: SessionService) =>
        new RemoveUser(users, sessionsOf(sessions)),
      inject: [PrismaUserRepository, SessionService],
    },
  ],
})
export class AuthModule {}
