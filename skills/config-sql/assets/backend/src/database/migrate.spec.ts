import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pendingMigrations, readMigrations } from './migrate.js';

describe('migrações', () => {
  let folder: string;
  beforeEach(() => (folder = mkdtempSync(path.join(tmpdir(), 'migrate-'))));
  afterEach(() => rmSync(folder, { recursive: true }));

  const write = (name: string, sql = 'SELECT 1;') =>
    writeFileSync(path.join(folder, name), sql);
  const pending = (applied: Record<string, string>) =>
    pendingMigrations(
      readMigrations(folder),
      new Map(Object.entries(applied)),
    ).map(({ name }) => name);
  const checksums = () =>
    Object.fromEntries(
      readMigrations(folder).map((m) => [m.name, m.checksum] as const),
    );

  it('lê os arquivos na ordem, e devolve só os que faltam', () => {
    write('0002_b.sql');
    write('0001_a.sql');
    write('.gitkeep', '');
    expect(pending({})).toEqual(['0001_a.sql', '0002_b.sql']);

    const { '0001_a.sql': first } = checksums();
    expect(pending({ '0001_a.sql': first })).toEqual(['0002_b.sql']);
    expect(pending(checksums())).toEqual([]);
  });

  it('não confunde a troca do fim de linha com uma mudança', () => {
    write('0001_a.sql', 'SELECT 1,\n2;\n');
    const applied = checksums();
    write('0001_a.sql', 'SELECT 1,\r\n2;\r\n');
    expect(pending(applied)).toEqual([]);
  });

  it('recusa um nome fora do padrão e um número repetido', () => {
    write('1_a.sql');
    expect(() => readMigrations(folder)).toThrow('0001_create_products.sql');
    rmSync(path.join(folder, '1_a.sql'));
    write('0001_a.sql');
    write('0001_b.sql');
    expect(() => readMigrations(folder)).toThrow('0001');
  });

  it('recusa um histórico que não bate com os arquivos', () => {
    write('0001_a.sql');
    write('0002_b.sql');
    const applied = checksums();
    expect(() => pending({ '0002_b.sql': applied['0002_b.sql'] })).toThrow(
      'próximo número',
    );
    expect(() => pending({ '0000_x.sql': 'x' })).toThrow('sem arquivo');
    write('0001_a.sql', 'SELECT 2;');
    expect(() => pending(applied)).toThrow('mudou depois de aplicada');
  });
});
