import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { GetProductSummary } from '@loja/catalog';
import type { ProductSummaryOutput } from '@loja/catalog';

/** Os números do painel. Sem `@Public()`: só quem entrou os vê. */
@Controller('product-summary')
export class ProductSummaryController {
  constructor(private readonly getSummary: GetProductSummary) {}

  @Get()
  get(
    @Query('months', new ParseIntPipe({ optional: true })) months?: number,
  ): Promise<ProductSummaryOutput> {
    return this.getSummary.execute({ months });
  }
}
