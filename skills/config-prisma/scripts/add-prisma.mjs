#!/usr/bin/env node
// Prepara o banco de um monorepo com apps/backend NestJS (ESM): Prisma 8, Postgres 18 no Docker,
// PrismaModule/PrismaService registrados no AppModule, scripts db:* e DATABASE_URL. No fim, sobe
// o banco e confere build, lint, testes e o servidor conectado.
// Uso: node add-prisma.mjs [--project <raiz>] [--port <porta>] [--skip-verify]

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 9;
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(SKILL, 'assets', 'backend');
const ORM = '^8.0.1';
const DEPENDENCIES = {
  '@prisma/orm-family-sql': ORM,
  '@prisma/orm-framework': ORM,
  '@prisma/orm-postgres': ORM,
  '@prisma/orm-target-postgres': ORM,
  '@prisma/orm-toolchain': ORM,
  '@types/pg': '^8.20.0',
  pg: '^8.22.0',
  'temporal-polyfill': '^1.0.8',
};
const DEV_DEPENDENCIES = { dotenv: '^16.4.5', prisma: ORM };
const SCRIPTS = {
  'db:start': 'docker compose up -d --wait',
  'db:stop': 'docker compose stop',
  'db:logs': 'docker compose logs -f',
  'db:emit': 'prisma contract emit',
  'db:plan': 'prisma contract emit && prisma migration plan',
  'db:migrate': 'prisma db migrate',
  'db:status': 'prisma migration status',
  'db:studio': 'prisma studio',
  'test:db': 'vitest run --config ./vitest.config.db.ts',
};
const GENERATED = ['src/prisma/contract.json', 'src/prisma/contract.d.ts'];

let current = 0;
function step(title) {
  current += 1;
  console.log(`\n[${current}/${TOTAL}] ${title}`);
}
function fail(reason) {
  console.error(`\nFAILED at step ${current}/${TOTAL}: ${reason}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { skipVerify: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const value = () => {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) fail(`a opção ${a} precisa de um valor`);
      i += 1;
      return v;
    };
    if (a === '--project') args.project = value();
    else if (a === '--port') args.port = value();
    else if (a === '--skip-verify') args.skipVerify = true;
    else fail(`opção desconhecida: ${a}`);
  }
  return args;
}

const read = (file) => fs.readFileSync(file, 'utf8');
const readJson = (file) => JSON.parse(read(file));
const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
function writeJson(file, data) {
  const eol = eolOf(read(file));
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`.replace(/\n/g, eol));
}
const sorted = (deps) => Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));

// O DATABASE_URL e o PORT herdados do terminal valeriam mais que os do .env.
function cleanEnv(extra = {}) {
  const env = { ...process.env, ...extra };
  delete env.DATABASE_URL;
  if (!extra.PORT) delete env.PORT;
  return env;
}
function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(' ')}   (em ${cwd})`);
  // Os argumentos são fixos (sem espaços nem metacaracteres); uma string única evita o DEP0190 no Windows.
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true, env: cleanEnv() });
  if (r.error) fail(`não foi possível executar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" terminou com código ${r.status}`);
}
const quiet = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', timeout: 30_000 });

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).replaceAll('\\', '/')];
  });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}
/** Parte de uma porta fixa para cada nome de projeto e pega a primeira livre. */
async function pickPort(slug) {
  let hash = 0;
  for (const c of slug) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < 1000; i += 1) {
    const port = 5600 + ((hash + i) % 1000);
    if (await isPortFree(port)) return port;
  }
  return fail('nenhuma porta livre entre 5600 e 6599. Escolha uma com --port. Nada foi criado.');
}

/** Acrescenta o import depois do último import do arquivo. */
function addImport(text, line) {
  const imports = [...text.matchAll(/^import[\s\S]*?;[ \t]*$/gm)];
  if (imports.length === 0) return null;
  const last = imports[imports.length - 1];
  const end = last.index + last[0].length;
  return `${text.slice(0, end)}${eolOf(text)}${line}${text.slice(end)}`;
}

/** Acrescenta o PrismaModule no fim da lista `imports: [...]` do @Module. Null se não achar. */
function registerModule(text) {
  const eol = eolOf(text);
  const start = /^([ \t]*)imports:[ \t]*\[/m.exec(text);
  if (!start) return null;
  const open = start.index + start[0].length;
  let depth = 1;
  let close = open;
  for (; close < text.length; close += 1) {
    if (text[close] === '[') depth += 1;
    else if (text[close] === ']') depth -= 1;
    if (depth === 0) break;
  }
  if (depth !== 0) return null;
  const inner = text.slice(open, close);
  if (/\/\/|\/\*|['"`][^'"`\n]*[[\]]/.test(inner)) return null; // comentários ou colchetes em texto: edição insegura
  const indent = start[1];
  const item = indent + (indent || '  ');
  const body = inner.trim().replace(/,$/, '');
  const list = body.includes('\n') ? inner.trimEnd().replace(/,$/, '') : `${body ? `${eol}${item}${body}` : ''}`;
  const edited = `${text.slice(0, open)}${list}${list ? ',' : ''}${eol}${item}PrismaModule,${eol}${indent}${text.slice(close)}`;
  return addImport(edited, "import { PrismaModule } from './prisma/prisma.module.js';");
}

/** Antes do app.listen: fecha a conexão ao parar e só atende se o banco responder. */
function editMain(text) {
  const eol = eolOf(text);
  const listen = [...text.matchAll(/^([ \t]*)await app\.listen\(/gm)];
  if (listen.length !== 1) return null;
  const [{ index, 1: indent }] = listen;
  const lines = [];
  if (!text.includes('enableShutdownHooks')) {
    lines.push('// Fecha a conexão com o banco quando o servidor para.', 'app.enableShutdownHooks();');
  }
  lines.push('// Sem o banco, o servidor não sobe: melhor falhar aqui do que em cada requisição.');
  lines.push('await app.get(PrismaService).connect();');
  const block = lines.map((l) => `${indent}${l}${eol}`).join('');
  return addImport(
    `${text.slice(0, index)}${block}${text.slice(index)}`,
    "import { PrismaService } from './prisma/prisma.service.js';",
  );
}

/** Tira do tsconfig as migrações geradas, que não seguem as regras de import do Nest. */
function excludeMigrations(text) {
  let config;
  try {
    config = JSON.parse(text);
  } catch {
    return null;
  }
  if (config.exclude?.includes('migrations')) return text;
  const eol = eolOf(text);
  let edited;
  if (config.exclude) edited = text.replace(/("exclude"\s*:\s*\[)/, `$1"migrations", `);
  else edited = text.replace(/\s*\}\s*$/, `,${eol}  "exclude": ["node_modules", "dist", "migrations"]${eol}}${eol}`);
  try {
    return JSON.parse(edited).exclude.includes('migrations') ? edited : null;
  } catch {
    return null;
  }
}

function appendLines(file, lines) {
  const text = fs.existsSync(file) ? read(file) : '';
  const eol = eolOf(text);
  const missing = lines.filter((l) => !text.split(/\r?\n/).includes(l));
  if (missing.length === 0) return;
  const gap = text && !text.endsWith('\n') ? eol : '';
  fs.writeFileSync(file, `${text}${gap}${missing.join(eol)}${eol}`);
}

/** O ci.yml do projeto: na raiz dele ou, se o projeto for uma subpasta, na raiz do repositório git. */
function findCi(root) {
  const inside = path.join(root, '.github', 'workflows', 'ci.yml');
  if (fs.existsSync(inside)) return inside;
  const git = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' });
  if (git.status !== 0) return null;
  const top = fs.realpathSync.native(git.stdout.trim());
  const file = path.join(top, '.github', 'workflows', 'ci.yml');
  if (!fs.existsSync(file)) return null;
  // Só serve se os comandos dele rodarem na pasta deste projeto.
  const folder = path.relative(top, fs.realpathSync.native(root)).replaceAll('\\', '/');
  const dirs = [...read(file).matchAll(/^[ \t]*working-directory:[ \t]*['"]?([^'"\s]+)/gm)].map((m) => m[1].replace(/^\.\//, '').replace(/\/$/, ''));
  return dirs.includes(folder) ? file : null;
}

/** Acrescenta os testes com banco depois do test:e2e. Null se o arquivo não tiver o formato esperado. */
function addDatabaseTestsToCi(text) {
  if (/test:db|DATABASE_URL|postgres/i.test(text)) return null;
  const steps = [...text.matchAll(/^([ \t]*)- run: npm run test:e2e[ \t]*(?=\r?$)/gm)];
  if (steps.length !== 1) return null;
  const [{ index, 0: line, 1: indent }] = steps;
  const eol = eolOf(text);
  const added = [
    '# Por último: os testes acima têm de passar sem banco e sem .env.',
    '# É o mesmo Postgres do desenvolvimento, do docker-compose.yml do backend.',
    '- run: cp apps/backend/.env.example apps/backend/.env',
    '- run: npm run db:start -w apps/backend',
    '- run: npm run test:db -w apps/backend',
  ].map((l) => `${eol}${indent}${l}`);
  const end = index + line.length;
  return `${text.slice(0, end)}${added.join('')}${text.slice(end)}`;
}

/** Sobe o servidor compilado numa porta livre e espera ele responder. */
async function checkServer(backendDir) {
  let port = 4100;
  while (!(await isPortFree(port))) port += 1;
  console.log(`$ node dist/main.js   (em ${backendDir}, porta ${port})`);
  const child = spawn(process.execPath, ['dist/main.js'], {
    cwd: backendDir,
    env: cleanEnv({ PORT: String(port) }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  const exited = new Promise((resolve) => child.once('exit', resolve));
  let status = null;
  for (let i = 0; i < 60 && status === null && child.exitCode === null; i += 1) {
    await new Promise((r) => setTimeout(r, 500));
    status = await fetch(`http://127.0.0.1:${port}/`).then((r) => r.status, () => null);
  }
  if (child.exitCode === null) child.kill();
  await exited;
  if (status === null) fail(`o servidor não subiu com o banco:\n${output}`);
  console.log(`  servidor conectado ao banco e respondendo (HTTP ${status})`);
}

// ---------------------------------------------------------------------------
const args = parseArgs(process.argv.slice(2));

step('Pré-verificação');
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
if (!((nodeMajor === 22 && nodeMinor >= 18) || (nodeMajor === 24 && nodeMinor >= 11) || nodeMajor >= 26)) {
  fail(`o Prisma 8 precisa do Node 22.18+, 24.11+ ou 26+, e este é o ${process.versions.node}. Nada foi criado.`);
}
const root = path.resolve(args.project ?? process.cwd());
const backendDir = path.join(root, 'apps', 'backend');
const files = Object.fromEntries(
  Object.entries({
    rootPkg: [root, 'package.json'],
    pkg: [backendDir, 'package.json'],
    tsconfig: [backendDir, 'tsconfig.json'],
    appModule: [backendDir, 'src', 'app.module.ts'],
    main: [backendDir, 'src', 'main.ts'],
  }).map(([k, v]) => [k, path.join(...v)]),
);
for (const f of Object.values(files)) {
  if (!fs.existsSync(f)) fail(`não encontrei ${f}. --project precisa apontar para a raiz do monorepo. Nada foi criado.`);
}
const pkg = readJson(files.pkg);
const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
if (pkg.type !== 'module') fail('o backend não é ESM ("type": "module" em apps/backend/package.json). Nada foi criado.');
for (const dep of ['@nestjs/config', '@nestjs/testing', 'vitest']) {
  if (!allDeps[dep]) fail(`o backend não tem ${dep}, que a skill usa. Nada foi criado.`);
}
const oldPrisma = Object.keys(allDeps).find((d) => d === 'prisma' || d.startsWith('@prisma/'));
if (oldPrisma) fail(`o backend já tem ${oldPrisma}. A skill só prepara projetos sem Prisma. Nada foi criado.`);
const assets = listFiles(ASSETS);
for (const rel of [...assets, ...GENERATED, 'migrations']) {
  if (fs.existsSync(path.join(backendDir, rel))) fail(`apps/backend/${rel} já existe. A skill nunca sobrescreve arquivos. Nada foi criado.`);
}
const usedScript = Object.keys(SCRIPTS).find((s) => pkg.scripts?.[s]);
if (usedScript) fail(`apps/backend/package.json já tem o script ${usedScript}. Nada foi criado.`);

const envFile = path.join(backendDir, '.env');
const envExample = path.join(backendDir, '.env.example');
for (const f of [envFile, envExample]) {
  if (fs.existsSync(f) && /^\s*(export\s+)?DATABASE_URL\s*=/m.test(read(f))) {
    fail(`${path.basename(f)} já tem DATABASE_URL: o projeto parece já ter um banco. Nada foi criado.`);
  }
}
const appModule = read(files.appModule);
const main = read(files.main);
if (/\bPrisma(Module|Service)\b/.test(appModule + main)) fail('o app.module.ts ou o main.ts já usa o Prisma. Nada foi criado.');
if (!appModule.includes('ConfigModule')) fail('o app.module.ts não usa o ConfigModule, que lê o .env. Nada foi criado.');
const appModuleEdited = registerModule(appModule);
if (!appModuleEdited) fail('não consegui editar com segurança a lista "imports: [...]" do app.module.ts. Nada foi criado.');
const mainEdited = editMain(main);
if (!mainEdited) fail('não achei um único "await app.listen(" no main.ts. Nada foi criado.');
const tsconfigEdited = excludeMigrations(read(files.tsconfig));
if (!tsconfigEdited) fail('não consegui editar o tsconfig.json do backend (tem comentários?). Nada foi criado.');

const slug = (readJson(files.rootPkg).name ?? path.basename(root))
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 40)
  .replace(/-+$/, '');
if (!/^[a-z]/.test(slug)) fail(`o nome do projeto ("${slug}") precisa começar com uma letra, para virar o nome do banco. Nada foi criado.`);
const db = slug.replaceAll('-', '_');

if (args.port !== undefined && !(Number.isInteger(Number(args.port)) && Number(args.port) > 1023 && Number(args.port) < 65536)) {
  fail(`porta inválida: ${args.port}. Nada foi criado.`);
}
if (args.port !== undefined && !(await isPortFree(Number(args.port)))) fail(`a porta ${args.port} está em uso. Nada foi criado.`);
const port = args.port !== undefined ? Number(args.port) : await pickPort(slug);

if (!args.skipVerify) {
  if (quiet('docker', ['compose', 'version']).status !== 0) fail('não encontrei o Docker Compose. Instale o Docker, ou use --skip-verify. Nada foi criado.');
  if (quiet('docker', ['info']).status !== 0) fail('o Docker não está rodando. Abra o Docker Desktop e rode de novo. Nada foi criado.');
  const volume = `${slug}-db_data`;
  if (quiet('docker', ['volume', 'inspect', volume]).status === 0) {
    fail(`o volume ${volume} já existe no Docker, com os dados de outro banco de mesmo nome. Nada foi criado.`);
  }
}
const url = `postgresql://${db}:${db}@localhost:${port}/${db}`;
console.log(`projeto: ${root}\nbackend: ${pkg.name}\nbanco:   ${db}, porta ${port} (Docker: ${slug}-db)`);

const render = (rel) =>
  read(path.join(ASSETS, rel)).replaceAll('__SLUG__', slug).replaceAll('__DB__', db).replaceAll('__PORT__', String(port));

step('Copiar os arquivos do Prisma e do Docker para apps/backend');
for (const rel of assets) {
  const dest = path.join(backendDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, render(rel));
  console.log(`  + apps/backend/${rel}`);
}

step('Registrar o PrismaModule no AppModule e a conexão no main.ts');
fs.writeFileSync(files.appModule, appModuleEdited);
fs.writeFileSync(files.main, mainEdited);
fs.writeFileSync(files.tsconfig, tsconfigEdited);
console.log('  app.module.ts, main.ts e tsconfig.json (fora dele: migrations)');

step('DATABASE_URL no .env e no .env.example');
if (!fs.existsSync(envFile) && fs.existsSync(envExample)) fs.copyFileSync(envExample, envFile);
for (const f of [envExample, envFile]) {
  appendLines(f, ['# Banco de desenvolvimento, do docker-compose.yml. Em produção, use outro usuário e senha.', `DATABASE_URL=${url}`]);
}
console.log('  .env e .env.example: + DATABASE_URL');

step('CI, git e Prettier');
appendLines(path.join(backendDir, '.gitattributes'), [
  'src/prisma/contract.json text eol=lf linguist-generated',
  'src/prisma/contract.d.ts text eol=lf linguist-generated',
  'migrations/** text eol=lf',
]);
appendLines(path.join(root, '.prettierignore'), ['apps/backend/migrations/', 'apps/backend/src/prisma/contract.d.ts']);
console.log('  apps/backend/.gitattributes e .prettierignore');
const ciFile = findCi(root);
const ciEdited = ciFile && addDatabaseTestsToCi(read(ciFile));
if (ciEdited) {
  fs.writeFileSync(ciFile, ciEdited);
  console.log(`  ${ciFile}: + testes com banco (test:db)`);
} else {
  console.log(`  ${ciFile ?? 'ci.yml'}: ${ciFile ? 'formato não reconhecido' : 'não encontrado'}, sem mudanças`);
}

step('Dependências e scripts db:* no backend; npm install');
pkg.scripts = { ...pkg.scripts, ...SCRIPTS };
pkg.dependencies = sorted({ ...pkg.dependencies, ...DEPENDENCIES });
pkg.devDependencies = sorted({
  ...pkg.devDependencies,
  ...Object.fromEntries(Object.entries(DEV_DEPENDENCIES).filter(([d]) => !pkg.dependencies[d] && !pkg.devDependencies?.[d])),
});
writeJson(files.pkg, pkg);
run('npm', ['install'], root);

step('Gerar o contrato (contract.json e contract.d.ts)');
run('npm', ['run', 'db:emit'], backendDir);

step('Conferir os arquivos');
for (const rel of assets) if (read(path.join(backendDir, rel)) !== render(rel)) fail(`apps/backend/${rel} difere do template`);
for (const rel of GENERATED) if (!fs.existsSync(path.join(backendDir, rel))) fail(`apps/backend/${rel} não foi gerado`);
if (read(files.appModule) !== appModuleEdited || read(files.main) !== mainEdited) fail('o app.module.ts ou o main.ts mudou durante a execução');
console.log('  ok');

step('Subir o banco; build, lint, testes e servidor conectado');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): o banco não foi iniciado e nada foi testado');
} else {
  run('npm', ['run', 'db:start'], backendDir);
  // Pelo turbo, para fazer antes o build dos pacotes de que o backend depende.
  run('npx', ['turbo', 'run', 'build', `--filter=${pkg.name}`], root);
  if (pkg.scripts.lint) run('npm', ['run', 'lint'], backendDir);
  run('npm', ['test'], backendDir);
  if (pkg.scripts['test:e2e']) run('npm', ['run', 'test:e2e'], backendDir);
  await checkServer(backendDir);
}

console.log(
  `\nSUCCESS: Prisma 8 e Postgres prontos em apps/backend (banco ${db}, porta ${port})` +
    (args.skipVerify ? ' (sem verificação: --skip-verify)' : ', servidor conectado; o banco continua rodando no Docker'),
);
if (!ciEdited) console.log('NOTE: o CI não foi alterado e não roda os testes com banco (npm run test:db -w apps/backend).');
