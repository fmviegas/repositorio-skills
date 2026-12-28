import {
  Injectable,
  SetMetadata,
  UseGuards,
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '__NAMESPACE__/auth';
import type { LoggedUser } from './session-auth.provider.js';

const ROLES = 'roles';

/** Recusa (403) quem não tem um dos perfis de `@Roles()`. O 401 de quem não entrou vem antes. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    const { user } = context.switchToHttp().getRequest<{ user?: LoggedUser }>();
    return user !== undefined && roles.includes(user.role);
  }
}

/** Só estes perfis: `@Roles('admin')`, numa rota ou no controller inteiro. Já inclui o guard. */
export const Roles = (...roles: [UserRole, ...UserRole[]]) =>
  applyDecorators(SetMetadata(ROLES, roles), UseGuards(RolesGuard));
