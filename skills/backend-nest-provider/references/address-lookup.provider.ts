export interface Address {
  readonly street: string;
  readonly district: string;
  readonly city: string;
  /** Sigla do estado, como `SP`. */
  readonly state: string;
}

/** Descobre o endereço de um CEP. */
export interface AddressLookup {
  /**
   * Recebe o CEP só com os 8 dígitos. Devolve `null` se ele não existir. Rua e bairro vêm vazios
   * nas cidades com um CEP só. Lança erro se o serviço não responder: não é o mesmo que não existir.
   */
  findByCep(cep: string): Promise<Address | null>;
}
