import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  CreateProduct,
  ListProducts,
  UpdateProduct,
} from '@loja/catalog';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { CatalogController } from './catalog.controller.js';
import { PrismaProductRepository } from './prisma-product.repository.js';
import { ProductController } from './product.controller.js';
import { ViaCepAddressLookup } from './via-cep-address-lookup.provider.js';

@Module({
  imports: [ConfigModule, PrismaModule],
  controllers: [CatalogController, ProductController],
  providers: [
    PrismaProductRepository,
    ViaCepAddressLookup,
    // Os casos de uso não conhecem o Nest: cada um é criado aqui, com as suas dependências.
    ...[CreateProduct, UpdateProduct, ListProducts].map((useCase) => ({
      provide: useCase,
      useFactory: (products: PrismaProductRepository) => new useCase(products),
      inject: [PrismaProductRepository],
    })),
  ],
})
export class CatalogModule {}
