import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  CreateProduct,
  ListProducts,
  UpdateProduct,
} from '@loja/catalog';
import type {
  CreateProductInput,
  ProductOutput,
  UpdateProductInput,
} from '@loja/catalog';
import type { Page } from '@loja/shared';
import type { LoggedUser } from '../auth/session-auth.provider.js';

/**
 * Os erros dos casos de uso (404, 409 e 422) viram resposta no DomainErrorFilter.
 * O `sellerId` vem depois do corpo: assim ninguém escolhe o dono pela requisição.
 */
@Controller('products')
export class ProductController {
  constructor(
    private readonly createProduct: CreateProduct,
    private readonly updateProduct: UpdateProduct,
    private readonly listProducts: ListProducts,
  ) {}

  /** Pública: qualquer pessoa vê os produtos à venda. */
  @Public()
  @Get()
  list(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('size', new ParseIntPipe({ optional: true })) size?: number,
    @Query('name') name?: string,
  ): Promise<Page<ProductOutput>> {
    return this.listProducts.execute({ page, size, name });
  }

  @Post()
  create(
    @CurrentUser() user: LoggedUser,
    @Body() body?: Omit<CreateProductInput, 'sellerId'>,
  ): Promise<ProductOutput> {
    // Sem corpo, o `body` é undefined, e o spread o ignora: a validação acusa cada campo.
    return this.createProduct.execute({
      ...body,
      sellerId: user.id,
    } as CreateProductInput);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: LoggedUser,
    @Param('id') id: string,
    @Body() body?: Omit<UpdateProductInput, 'id' | 'sellerId'>,
  ): Promise<ProductOutput> {
    return this.updateProduct.execute({ ...body, id, sellerId: user.id });
  }
}
