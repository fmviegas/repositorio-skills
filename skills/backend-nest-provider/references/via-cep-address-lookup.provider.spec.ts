import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ViaCepAddressLookup } from './via-cep-address-lookup.provider.js';

/** Um servidor local no lugar do ViaCEP: os testes não dependem da internet. */
describe('ViaCepAddressLookup', () => {
  let server: Server;
  let lookup: ViaCepAddressLookup;
  let reply: { status: number; body: string };
  let requested: (string | undefined)[];

  beforeEach(async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    requested = [];
    server = createServer((req, res) => {
      requested.push(req.url);
      res.writeHead(reply.status, { 'Content-Type': 'application/json' });
      res.end(reply.body);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as AddressInfo;
    lookup = new ViaCepAddressLookup(
      new ConfigService({ VIACEP_URL: `http://127.0.0.1:${port}` }),
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    server.closeAllConnections();
    server.close();
  });

  const replyWith = (body: unknown, status = 200) => {
    reply = { status, body: JSON.stringify(body) };
  };

  it('converte a resposta para o endereço do domínio', async () => {
    replyWith({
      cep: '01001-000',
      logradouro: 'Praça da Sé',
      bairro: 'Sé',
      localidade: 'São Paulo',
      uf: 'SP',
    });

    expect(await lookup.findByCep('01001000')).toEqual({
      street: 'Praça da Sé',
      district: 'Sé',
      city: 'São Paulo',
      state: 'SP',
    });
    expect(requested).toEqual(['/ws/01001000/json/']);
  });

  it('devolve null quando o CEP não existe', async () => {
    replyWith({ erro: 'true' });

    expect(await lookup.findByCep('99999999')).toBeNull();
  });

  it.each([
    ['um erro HTTP', { status: 500, body: '{}' }],
    ['algo que não é JSON', { status: 200, body: '<html>' }],
    ['um formato desconhecido', { status: 200, body: '{"cidade":"X"}' }],
  ])('responde 503 se o serviço devolver %s', async (_, answer) => {
    reply = answer;

    await expect(lookup.findByCep('01001000')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('responde 503 se o serviço estiver fora do ar', async () => {
    server.close();

    await expect(lookup.findByCep('01001000')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('desiste de esperar no tempo limite', async () => {
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(AbortSignal.abort());

    await expect(lookup.findByCep('01001000')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(timeout).toHaveBeenCalledWith(3000);
  });

  it('não deixa o CEP mudar o endereço chamado', async () => {
    replyWith({ erro: 'true' });
    await lookup.findByCep('../x?y');

    expect(requested).toEqual(['/ws/..%2Fx%3Fy/json/']);
  });
});
