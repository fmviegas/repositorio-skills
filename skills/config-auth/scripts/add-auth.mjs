#!/usr/bin/env node
// Adiciona cadastro e login a um monorepo com apps/frontend Next, apps/backend NestJS, packages/shared
// e o banco da config-sql ou da config-prisma: módulo auth, tabelas users e sessions, rotas /auth/*, login
// obrigatório em todas as rotas e as telas /cadastro, /login e /conta.
// Uso: node add-auth.mjs [--project <raiz>] [--skip-verify]

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaptNames, detectDatabase } from './database.mjs';

const TOTAL = 10;
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(SKILL, 'assets');
const NEW_MODULE = path.join(SKILL, '..', 'config-new-module', 'scripts', 'new-module.mjs');
// Sem login, as chamadas à API são da config-frontend: aqui elas são trocadas pelas que levam o cookie.
const OPEN_FRONTEND = path.join(SKILL, '..', 'config-frontend', 'assets', 'open');
const BACKEND_DEPS = { '@nestjs/authentication': '^1.1.0', '@nestjs/throttler': '^6.8.0' };
const VITEST = '^4.1.2';
const MIGRATION = 'auth-create-users-and-sessions';
const SQL_MIGRATION = 'create_users_and_sessions.sql';
const FRONTEND_TESTS = ['vitest.config.ts', 'src/lib/form-errors.test.ts'];
// O que o domínio usa do shared: um projeto com uma cópia antiga pode não ter.
const SHARED_NAMES = [
  'ConflictError', 'CreateRepository', 'EmailRule', 'Entity', 'FindByIdRepository', 'InRule', 'MaxLengthRule', 'MinLengthRule',
  'PersonNameRule', 'StrongPasswordRule', 'UnauthorizedError', 'UseCase', 'ValidationField', 'Validator',
];

let current = 0;
function step(title) {
  current += 1;
  console.log(`\n[${current}/${TOTAL}] ${title}`);
}
function fail(reason) {
  console.error(`\nFAILED at step ${current}/${TOTAL}: ${reason}`);
  process.exit(1);
}
/** Falha da pré-verificação, antes de qualquer mudança. */
const refuse = (reason) => fail(`${reason} Nada foi criado.`);

function parseArgs(argv) {
  const args = { skipVerify: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--project') {
      args.project = argv[(i += 1)];
      if (!args.project || args.project.startsWith('--')) refuse('a opção --project precisa de um valor.');
    } else if (a === '--skip-verify') args.skipVerify = true;
    else refuse(`opção desconhecida: ${a}.`);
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
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return ['node_modules', 'dist'].includes(e.name) ? [] : listFiles(full, base);
    return [path.relative(base, full).replaceAll('\\', '/')];
  });
}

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

/** Acrescenta o import depois do último import do arquivo. */
function addImport(text, line) {
  const imports = [...text.matchAll(/^import[\s\S]*?;[ \t]*$/gm)];
  if (imports.length === 0) return null;
  const last = imports[imports.length - 1];
  const end = last.index + last[0].length;
  return `${text.slice(0, end)}${eolOf(text)}${line}${text.slice(end)}`;
}

/** Acrescenta o AuthModule no fim da lista `imports: [...]` do @Module. Null se não achar. */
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
  const edited = `${text.slice(0, open)}${list}${list ? ',' : ''}${eol}${item}AuthModule,${eol}${indent}${text.slice(close)}`;
  return addImport(edited, "import { AuthModule } from './modules/auth/auth.module.js';");
}

/** Troca o enableCors gerado pela config-project-fullstack pelo configureHttp, que os testes também usam. */
function editMain(text) {
  const cors = /^([ \t]*)app\.enableCors\(\{ origin: parseCorsOrigins\(config\.get<string>\('CORS_ORIGINS'\)\) \}\);/m;
  if (!cors.test(text)) return null;
  let edited = text.replace(cors, '$1configureHttp(app);');
  edited = addImport(edited, "import { configureHttp } from './common/configure-http.js';");
  // Tira o que sobrou sem uso, para o lint passar.
  const uses = (name) => (edited.match(new RegExp(`\\b${name}\\b(?!['/-])`, 'g')) ?? []).length;
  if (uses('config') === 1) edited = edited.replace(/^[ \t]*const config = app\.get\(ConfigService\);\r?\n/m, '');
  for (const name of ['parseCorsOrigins', 'ConfigService']) {
    if (uses(name) === 1) edited = edited.replace(new RegExp(`^import \\{ ${name} \\} from [^\\n]*\\n`, 'm'), '');
  }
  return edited;
}

/** Põe `@Public()` antes de `line`, com o import. */
function makePublic(text, line) {
  if (text.split(line).length !== 2) return null;
  const indent = /^[ \t]*/.exec(line)[0];
  const edited = text.replace(line, `${indent}@Public()${eolOf(text)}${line}`);
  return `import { Public } from '@nestjs/authentication';${eolOf(text)}${edited}`;
}

/** As rotas que a config-project-fullstack e a config-new-module criam: um GET com uma mensagem fixa. */
function publicStatusRoute(text) {
  const found = /^[ \t]*@Get\(\)\r?\n[ \t]*(?:getHello\(\): string|getInfo\(\): \{ message: string \}) \{/m.exec(text);
  return found && makePublic(text, found[0]);
}

const localHost = (url) => {
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

/** Sobe o servidor compilado numa porta livre: o módulo responde e o /auth/me exige login. */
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
  const get = (route) => fetch(`http://127.0.0.1:${port}${route}`).then((r) => r.status, () => null);
  let status = null;
  for (let i = 0; i < 60 && status === null && child.exitCode === null; i += 1) {
    await new Promise((r) => setTimeout(r, 500));
    status = await get('/auth');
  }
  const me = status === null ? null : await get('/auth/me');
  if (child.exitCode === null) child.kill();
  await exited;
  if (status !== 200 || me !== 401) fail(`o servidor respondeu ${status} em /auth e ${me} em /auth/me (esperado 200 e 401):\n${output}`);
  console.log('  GET /auth -> 200; GET /auth/me sem login -> 401');
}

// ---------------------------------------------------------------------------
step('Pré-verificação');
const args = parseArgs(process.argv.slice(2));
const root = path.resolve(args.project ?? process.cwd());
const backendDir = path.join(root, 'apps', 'backend');
const frontendDir = path.join(root, 'apps', 'frontend');
const moduleDir = path.join(root, 'modules', 'auth');
const inBackend = (rel) => path.join(backendDir, rel);
const inFrontend = (rel) => path.join(frontendDir, rel);

if (!fs.existsSync(NEW_MODULE)) refuse(`não encontrei ${NEW_MODULE}. A config-new-module precisa ficar ao lado desta skill.`);
const required = [
  [path.join(root, 'package.json'), 'use --project para apontar a raiz do monorepo'],
  [inBackend('package.json'), 'use --project para apontar a raiz do monorepo'],
  [inFrontend('src/app/layout.tsx'), 'a skill precisa do frontend da config-project-fullstack'],
  [path.join(root, 'packages', 'shared', 'package.json'), 'rode antes a config-shared'],
  [inBackend('src/common/domain-error.filter.ts'), 'rode antes a config-shared'],
  [inBackend('src/common/cors-origins.ts'), 'a skill precisa do backend da config-project-fullstack'],
];
for (const [file, hint] of required) if (!fs.existsSync(file)) refuse(`não encontrei ${file}: ${hint}.`);
const database = detectDatabase(backendDir) ?? refuse('o backend não tem banco. Rode antes a config-sql (ou a config-prisma).');

const namespace = /^(@[a-z0-9][a-z0-9._-]*)\/shared$/.exec(readJson(path.join(root, 'packages', 'shared', 'package.json')).name)?.[1];
if (!namespace) refuse('o nome em packages/shared/package.json não é @<namespace>/shared.');
const sharedDir = path.join(root, 'packages', 'shared', 'src');
const sharedText = listFiles(sharedDir).filter((f) => f.endsWith('.ts')).map((f) => read(path.join(sharedDir, f))).join('\n');
const missing = SHARED_NAMES.filter((n) => !new RegExp(`export (abstract )?(class|interface|type) ${n}\\b`).test(sharedText));
if (missing.length > 0) refuse(`o packages/shared deste projeto não tem ${missing.join(', ')}. Atualize-o a partir da config-shared.`);

const backendPkg = readJson(inBackend('package.json'));
const frontendPkg = readJson(inFrontend('package.json'));
const backendDeps = { ...backendPkg.dependencies, ...backendPkg.devDependencies };
if (backendPkg.type !== 'module') refuse('o backend não é ESM ("type": "module" em apps/backend/package.json).');
if (!backendPkg.scripts?.['test:db']) refuse('o backend não tem o script test:db. Rode antes a config-sql (ou a config-prisma).');
const otherAuth = Object.keys(backendDeps).find((d) => d === '@nestjs/authentication' || /passport|@nestjs\/jwt|better-auth/.test(d));
if (otherAuth) refuse(`o backend já tem ${otherAuth}: parece já haver um login.`);
if (fs.existsSync(moduleDir) || fs.existsSync(inBackend('src/modules/auth'))) refuse('já existe um módulo auth. A skill nunca sobrescreve um módulo.');
const [tablesDir, tablesExt, authTable] =
  database === 'sql'
    ? ['migrations', '.sql', /\bcreate\s+table\s+(if\s+not\s+exists\s+)?(\w+\.)?"?(users|sessions)\b/i]
    : ['src/prisma', '.prisma', /^model\s+(User|Session)\b|@@map\("(users|sessions)"\)/m];
if (!fs.existsSync(inBackend(tablesDir))) refuse(`não encontrei apps/backend/${tablesDir}.`);
const tableFiles = listFiles(inBackend(tablesDir)).filter((f) => f.endsWith(tablesExt));
for (const rel of tableFiles) {
  const found = authTable.exec(read(inBackend(`${tablesDir}/${rel}`)));
  if (found) refuse(`${tablesDir}/${rel} já tem a tabela de usuários ou de sessões (${found[0]}).`);
}
// Com SQL, a migração é um arquivo com o próximo número; com o Prisma, quem a cria é o db:plan.
const sqlNumber = Math.max(0, ...tableFiles.map((f) => Number(/^(\d{4})_/.exec(f)?.[1] ?? 0))) + 1;
const sqlMigration = `migrations/${String(sqlNumber).padStart(4, '0')}_${SQL_MIGRATION}`;

// O frontend pode já ter testes com outra ferramenta: nesse caso, os desta skill não entram.
const withFrontendTests = !frontendPkg.scripts?.test && !fs.existsSync(inFrontend('vitest.config.ts'));
const templates = [
  ...listFiles(path.join(ASSETS, 'module')).map((rel) => [`module/${rel}`, path.join(moduleDir, rel)]),
  ...listFiles(path.join(ASSETS, 'backend')).map((rel) => [`backend/${rel}`, inBackend(rel)]),
  ...listFiles(path.join(ASSETS, database)).map((rel) => [`${database}/${rel}`, inBackend(rel === SQL_MIGRATION ? sqlMigration : rel)]),
  ...listFiles(path.join(ASSETS, 'frontend'))
    .filter((rel) => withFrontendTests || !FRONTEND_TESTS.includes(rel))
    .map((rel) => [`frontend/${rel}`, inFrontend(rel)]),
];
/** Um arquivo da config-frontend sem login, ainda como ela o criou. */
const replaceable = (dest) => {
  const original = path.join(OPEN_FRONTEND, path.relative(frontendDir, dest));
  const same = (file) => read(file).replace(/\r\n/g, '\n');
  return !path.relative(frontendDir, dest).startsWith('..') && fs.existsSync(original) && same(original) === same(dest);
};
for (const [, dest] of templates) {
  if (fs.existsSync(dest) && !replaceable(dest)) refuse(`${path.relative(root, dest)} já existe. A skill nunca sobrescreve arquivos.`);
}

const edits = new Map();
const appModule = read(inBackend('src/app.module.ts'));
edits.set(inBackend('src/app.module.ts'), registerModule(appModule) ?? refuse('não consegui editar com segurança a lista "imports: [...]" do app.module.ts.'));
edits.set(
  inBackend('src/main.ts'),
  editMain(read(inBackend('src/main.ts'))) ?? refuse('o main.ts não tem o "app.enableCors(...)" da config-project-fullstack, que a skill troca por configureHttp(app).'),
);
const filterSpec = inBackend('src/common/domain-error.filter.spec.ts');
if (fs.existsSync(filterSpec)) {
  edits.set(filterSpec, makePublic(read(filterSpec), "@Controller('filter-test')") ?? refuse('o domain-error.filter.spec.ts não é o da config-shared, e o teste dele passaria a exigir login.'));
}
// Com o login, toda rota passa a exigir sessão. As de status continuam públicas; as outras são avisadas no fim.
const nowProtected = [];
for (const rel of listFiles(inBackend('src')).filter((f) => f.endsWith('.controller.ts'))) {
  const text = read(inBackend(`src/${rel}`));
  const edited = publicStatusRoute(text);
  if (edited) edits.set(inBackend(`src/${rel}`), edited);
  const routes = (text.match(/^[ \t]*@(Get|Post|Put|Patch|Delete|All|Options|Head|Sse)\(/gm) ?? []).length;
  if (routes > (edited ? 1 : 0)) nowProtected.push(`apps/backend/src/${rel}`);
}
const layout = read(inFrontend('src/app/layout.tsx'));
if (layout.split('lang="en"').length === 2) edits.set(inFrontend('src/app/layout.tsx'), layout.replace('lang="en"', 'lang="pt-BR"'));

const envFile = inBackend('.env');
if (!args.skipVerify) {
  const url = fs.existsSync(envFile) ? /^\s*DATABASE_URL\s*=\s*["']?([^"'\s]+)/m.exec(read(envFile))?.[1] : undefined;
  if (!url) refuse('apps/backend/.env não existe ou não tem DATABASE_URL. Copie o .env.example.');
  if (!localHost(url)) refuse('o DATABASE_URL não aponta para esta máquina, e a skill só cria tabelas no banco de desenvolvimento.');
  if (spawnSync('docker', ['info'], { encoding: 'utf8', timeout: 30_000 }).status !== 0) {
    refuse('o Docker não está rodando. Abra o Docker Desktop e rode de novo.');
  }
}
console.log(`projeto: ${root}\nmódulo:  ${namespace}/auth\nbanco:   ${database === 'sql' ? 'SQL escrito à mão' : 'Prisma'}`);

const render = (rel) => adaptNames(read(path.join(ASSETS, rel)), database).replaceAll('__NAMESPACE__', namespace);
const migrationsDir = inBackend('migrations/app');
const migrations = () =>
  fs.existsSync(migrationsDir) ? fs.readdirSync(migrationsDir).filter((d) => /^\d{8}T\d{4}_/.test(d)) : [];

step('Conferir que as migrações atuais estão em dia');
// Uma mudança de tabela ainda sem migração entraria na migração do login.
// O contrato atual é gerado numa pasta temporária: o db:plan gravaria arquivos no projeto.
const before = migrations();
if (database === 'sql') {
  console.log('  com SQL, cada mudança de tabela já é uma migração: nada a conferir');
} else {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'add-auth-'));
  const r = spawnSync(`npx prisma contract emit --output-path "${out}"`, { cwd: backendDir, encoding: 'utf8', shell: true, env: cleanEnv() });
  const contractFile = path.join(out, 'contract.json');
  const contract = fs.existsSync(contractFile) ? readJson(contractFile) : null;
  fs.rmSync(out, { recursive: true, force: true });
  if (r.status !== 0 || !contract) refuse(`o Prisma não conseguiu ler as tabelas atuais:\n${r.stdout}${r.stderr}\n`);
  const last = [...before].sort().at(-1);
  const planned = last
    ? readJson(path.join(migrationsDir, last, 'migration.json')).to === contract.storage.storageHash
    : Object.keys(contract.roots).length === 0;
  if (!planned) refuse('há mudanças nas tabelas sem migração. Crie e aplique essa migração antes (backend-prisma-tables).');
  console.log(last ? `  em dia com ${last}` : '  ainda não há tabelas nem migrações');
}

step('Dependências do backend e do frontend');
backendPkg.dependencies = sorted({ ...backendPkg.dependencies, ...BACKEND_DEPS });
writeJson(inBackend('package.json'), backendPkg);
console.log(`  backend: ${Object.keys(BACKEND_DEPS).join(', ')}`);
if (withFrontendTests) {
  frontendPkg.scripts = { ...frontendPkg.scripts, test: 'vitest run' };
  const own = { vitest: VITEST, [`${namespace}/shared`]: '*' };
  const news = Object.entries(own).filter(([d]) => !frontendPkg.dependencies?.[d]);
  frontendPkg.devDependencies = sorted({ ...frontendPkg.devDependencies, ...Object.fromEntries(news) });
  writeJson(inFrontend('package.json'), frontendPkg);
  console.log('  frontend: vitest e o script test');
}

step('Criar o módulo auth com a config-new-module (inclui o npm install)');
{
  const r = spawnSync(process.execPath, [NEW_MODULE, '--name', 'auth', '--namespace', namespace, '--project', root, '--skip-verify'], { stdio: 'inherit' });
  if (r.status !== 0) fail('a config-new-module falhou: veja a mensagem acima');
}

step('Copiar o domínio, o backend e as telas');
for (const [rel, dest] of templates) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, render(rel));
  console.log(`  + ${path.relative(root, dest).replaceAll('\\', '/')}`);
}
fs.appendFileSync(path.join(moduleDir, 'src', 'index.ts'), "\nexport * from './user';\n");

step('Exigir login em todas as rotas e registrar o AuthModule');
for (const [file, text] of edits) {
  fs.writeFileSync(file, text);
  console.log(`  ~ ${path.relative(root, file).replaceAll('\\', '/')}`);
}

step('Explicar o login no README.md do projeto');
const readmeFile = path.join(root, 'README.md');
if (fs.existsSync(readmeFile) && !/^## Login\b/m.test(read(readmeFile))) {
  const readme = read(readmeFile);
  const eol = eolOf(readme);
  const section = render('README-login.md').replace(/\r?\n/g, eol);
  const at = readme.search(/^## Módulos\b/m);
  const gap = readme.endsWith('\n') ? eol : eol + eol;
  fs.writeFileSync(readmeFile, at >= 0 ? readme.slice(0, at) + section + readme.slice(at) : readme + gap + section.trimEnd() + eol);
  console.log('  README.md: + seção Login');
} else console.log('  sem README.md, ou já com uma seção Login: nada a mudar');

step('Criar a migração das tabelas users e sessions');
if (database === 'sql') console.log(`  apps/backend/${sqlMigration}`);
else {
  run('npm', ['run', 'db:plan', '--', '--name', MIGRATION], backendDir);
  if (migrations().length !== before.length + 1) fail('a migração não foi criada em apps/backend/migrations/app');
}

step('Conferir os arquivos');
for (const [rel, dest] of templates) if (read(dest) !== render(rel)) fail(`${path.relative(root, dest)} difere do template`);
for (const [file, text] of edits) if (read(file) !== text) fail(`${path.relative(root, file)} mudou durante a execução`);
console.log('  ok');

step('Criar as tabelas; build, lint, tipos, testes e servidor');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): as tabelas não foram criadas e nada foi testado');
} else {
  run('npm', ['run', 'db:start'], backendDir);
  run('npm', ['run', 'db:migrate'], backendDir);
  // O build vem primeiro: lint, tipos e testes usam o dist/ dos pacotes.
  run('npm', ['run', 'build'], root);
  run('npm', ['run', 'lint'], root);
  run('npm', ['run', 'check-types'], root);
  run('npm', ['test'], root);
  run('npm', ['run', 'test:e2e'], root);
  run('npm', ['run', 'test:db'], backendDir);
  await checkServer(backendDir);
}

console.log(`\nSUCCESS: cadastro e login prontos${args.skipVerify ? ' (sem verificação: --skip-verify)' : ', com as tabelas criadas e tudo testado'}`);
console.log('NOTE: as telas são /cadastro, /login e /conta. Nenhuma página existente ganhou um link para elas.');
if (nowProtected.length > 0) console.log(`NOTE: estas rotas agora exigem login (as que devem ser públicas precisam de @Public()):\n  ${nowProtected.join('\n  ')}`);
if (!withFrontendTests) console.log('NOTE: o frontend já tinha testes próprios, então os textos de erro do login ficaram sem teste.');
