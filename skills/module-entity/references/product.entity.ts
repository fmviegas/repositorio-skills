import {
  Entity,
  IntegerRule,
  MaxLengthRule,
  MinLengthRule,
  MinRule,
  PatternRule,
  RequiredRule,
  UuidRule,
  Validator,
  type EntityProps,
} from '@loja/shared';

export interface ProductProps extends EntityProps {
  /** Usuário dono do produto. Não muda depois de criado. */
  readonly sellerId: string;
  /** Código do produto. Não se repete. */
  readonly sku: string;
  readonly name: string;
  /** Em centavos: inteiro, para as contas não perderem casas decimais. */
  readonly priceInCents: number;
  readonly description?: string | null;
}

/**
 * Produto à venda. Uma instância é sempre válida. O código fica em maiúsculas, para que `cafe-1`
 * e `CAFE-1` sejam o mesmo produto.
 */
export class Product extends Entity<ProductProps> {
  constructor(props: ProductProps) {
    super({
      ...props,
      sku: Product.normalizeSku(props.sku),
      name: trimmed(props.name),
      description: trimmed(props.description) || null,
    });
  }

  get sellerId(): string {
    return this.props.sellerId;
  }

  get sku(): string {
    return this.props.sku;
  }

  get name(): string {
    return this.props.name;
  }

  get priceInCents(): number {
    return this.props.priceInCents;
  }

  /** `null` quando não tem. */
  get description(): string | null {
    return this.props.description ?? null;
  }

  static normalizeSku(sku: string): string {
    return typeof sku === 'string' ? sku.trim().toUpperCase() : sku;
  }

  protected validate(): void {
    const { sellerId, sku, name, priceInCents, description } = this.props;
    Validator.validate([
      { fieldCode: 'product.sellerId', value: sellerId, rules: [new RequiredRule(), new UuidRule()] },
      {
        fieldCode: 'product.sku',
        value: sku,
        rules: [new RequiredRule(), new MaxLengthRule(20), new PatternRule(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, 'invalid.sku')],
      },
      {
        fieldCode: 'product.name',
        value: name,
        rules: [new RequiredRule(), new MinLengthRule(2), new MaxLengthRule(120)],
      },
      {
        fieldCode: 'product.priceInCents',
        value: priceInCents,
        rules: [new RequiredRule(), new IntegerRule(), new MinRule(0)],
      },
      // Sem RequiredRule: é opcional.
      { fieldCode: 'product.description', value: description, rules: [new MaxLengthRule(1000)] },
    ]);
  }
}

/** Os valores podem vir de uma requisição: o que não for texto segue como veio, e a validação acusa. */
function trimmed<T>(value: T): T | string {
  return typeof value === 'string' ? value.trim() : value;
}
