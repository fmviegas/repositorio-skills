import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  CreateUser,
  GetUser,
  ListUsers,
  RemoveUser,
  UpdateUser,
} from '__NAMESPACE__/auth';
import type { CreateUserInput, UpdateUserInput, UserOutput } from '__NAMESPACE__/auth';
import type { Page } from '__NAMESPACE__/shared';
import { Roles } from './roles.js';
import type { LoggedUser } from './session-auth.provider.js';

/** A administração de usuários. Só para administradores. */
@Roles('admin')
@Controller('users')
export class UserController {
  constructor(
    private readonly listUsers: ListUsers,
    private readonly getUser: GetUser,
    private readonly createUser: CreateUser,
    private readonly updateUser: UpdateUser,
    private readonly removeUser: RemoveUser,
  ) {}

  @Get()
  list(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('size', new ParseIntPipe({ optional: true })) size?: number,
    @Query('search') search?: string,
  ): Promise<Page<UserOutput>> {
    return this.listUsers.execute({ page, size, search });
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<UserOutput> {
    return this.getUser.execute({ id });
  }

  @Post()
  create(@Body() body?: CreateUserInput): Promise<UserOutput> {
    return this.createUser.execute(body ?? ({} as CreateUserInput));
  }

  /** O `id` e o `actorId` vêm depois do corpo: ninguém os escolhe pela requisição. */
  @Patch(':id')
  update(
    @CurrentUser() actor: LoggedUser,
    @Param('id') id: string,
    @Body() body?: Omit<UpdateUserInput, 'id' | 'actorId'>,
  ): Promise<UserOutput> {
    return this.updateUser.execute({ ...body, id, actorId: actor.id });
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() actor: LoggedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.removeUser.execute({ id, actorId: actor.id });
  }
}
