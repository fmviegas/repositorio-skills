import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Address, AddressLookup } from '@loja/catalog';

/** Sem um limite, uma requisição ficaria presa enquanto o serviço não respondesse. */
const TIMEOUT_MS = 3_000;

/** Busca o endereço no ViaCEP (https://viacep.com.br), que é gratuito e não usa chave. */
@Injectable()
export class ViaCepAddressLookup implements AddressLookup {
  private readonly logger = new Logger(ViaCepAddressLookup.name);
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    // Para uma chave ou senha, use getOrThrow: sem ela, o servidor não deve subir.
    this.baseUrl = config.get<string>('VIACEP_URL', 'https://viacep.com.br');
  }

  async findByCep(cep: string): Promise<Address | null> {
    let body: unknown;
    try {
      const response = await fetch(
        `${this.baseUrl}/ws/${encodeURIComponent(cep)}/json/`,
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      body = await response.json();
    } catch (error) {
      throw this.unavailable(error);
    }

    // Um CEP que não existe responde 200, com { "erro": "true" }.
    if (isObject(body) && 'erro' in body) return null;
    if (!isViaCepAddress(body)) {
      throw this.unavailable(new Error('resposta em formato desconhecido'));
    }
    return {
      street: body.logradouro,
      district: body.bairro,
      city: body.localidade,
      state: body.uf,
    };
  }

  /** O motivo vai para o log; quem chamou a API recebe só um 503. */
  private unavailable(cause: unknown): ServiceUnavailableException {
    this.logger.warn(`ViaCEP indisponível: ${String(cause)}`);
    return new ServiceUnavailableException('address.lookup.unavailable', {
      cause,
    });
  }
}

type ViaCepAddress = Record<
  'logradouro' | 'bairro' | 'localidade' | 'uf',
  string
>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A resposta vem de fora: o formato é conferido, e não suposto com um `as`. */
function isViaCepAddress(value: unknown): value is ViaCepAddress {
  return (
    isObject(value) &&
    ['logradouro', 'bairro', 'localidade', 'uf'].every(
      (field) => typeof value[field] === 'string',
    )
  );
}
