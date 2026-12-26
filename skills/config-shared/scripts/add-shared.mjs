#!/usr/bin/env node
// Adiciona o pacote de infraestrutura packages/shared (entidade base, erros e validação) a um
// monorepo com apps/backend, a partir de ../assets/shared, e o DomainErrorFilter ao backend,
// a partir de ../assets/backend. Liga o shared ao backend e aos módulos, instala, faz o build
// e roda os testes.
// Uso: node add-shared.mjs --namespace @escopo [--project <raiz>] [--skip-verify]

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 9;
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHARED_ASSETS = path.join(SKILL, 'assets', 'shared');
const BACKEND_ASSETS = path.join(SKILL, 'assets', 'backend');
const SCOPE_RE = /^@[a-z0-9][a-z0-9._-]*$/;
const TS_NODE = { name: 'ts-node', version: '^10.9.2' };
const WORKSPACE = 'packages/*';
const FILTER_IMPORT = "import { DomainErrorFilter } from './common/domain-error.filter.js';";
const APP_FILTER_IMPORT = "import { APP_FILTER } from '@nestjs/core';";
const FILTER_PROVIDER = '{ provide: APP_FILTER, useClass: DomainErrorFilter },';
const FILTER_COMMENT = '// Global e registrado aqui, não no main.ts, para valer também nos testes.';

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
    if (a === '--namespace') args.namespace = value();
    else if (a === '--project') args.project = value();
    else if (a === '--skip-verify') args.skipVerify = true;
    else fail(`opção desconhecida: ${a}`);
  }
  return args;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
// Mantém a quebra de linha que o arquivo já usa (CRLF no Windows, LF no resto).
function writeJson(file, data) {
  const eol = fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`.replace(/\n/g, eol));
}

// Adiciona uma chave a um objeto de dependências mantendo a ordem alfabética.
function withDependency(deps = {}, name, version) {
  return Object.fromEntries(
    Object.entries({ ...deps, [name]: version }).sort(([a], [b]) => a.localeCompare(b)),
  );
}

function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(' ')}   (em ${cwd})`);
  const env = { ...process.env };
  delete env.PORT; // um PORT herdado mudaria a porta dos servidores
  // Os argumentos já foram validados (sem espaços nem metacaracteres); uma string única evita o DEP0190 no Windows.
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true, env });
  if (r.error) fail(`não foi possível executar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" terminou com código ${r.status}`);
}

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });
}

const render = (file, namespace) => fs.readFileSync(file, 'utf8').replaceAll('__NAMESPACE__', namespace);

/** Pastas dos pacotes dos workspaces (apps/*, packages/*, modules/*...), as que existem. */
function workspaceDirs(root, workspaces) {
  return workspaces.flatMap((pattern) => {
    if (!pattern.endsWith('/*')) return [path.join(root, pattern)];
    const parent = path.join(root, pattern.slice(0, -2));
    if (!fs.existsSync(parent)) return [];
    return fs
      .readdirSync(parent, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => path.join(parent, e.name));
  }).filter((dir) => fs.existsSync(path.join(dir, 'package.json')));
}

/**
 * Registra o DomainErrorFilter como APP_FILTER no app.module.ts. Acrescenta os imports depois do
 * último import e o provider no fim da lista `providers: [...]`. Devolve null se não achar a
 * lista, ou se ela tiver colchetes aninhados (aí a edição não seria segura).
 */
function registerFilter(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const providers = /^([ \t]*)providers:[ \t]*\[([^[\]]*)\]/m.exec(text);
  if (!providers) return null;

  const [whole, indent, inner] = providers;
  const item = indent + (indent || '    ');
  const added = `${item}${FILTER_COMMENT}${eol}${item}${FILTER_PROVIDER}`;
  const body = inner.trim().replace(/,$/, '');
  let list;
  if (body === '') list = `${eol}${added}${eol}${indent}`;
  else if (!inner.includes('\n')) list = `${eol}${item}${body},${eol}${added}${eol}${indent}`;
  else list = `${inner.replace(/\s*$/, '').replace(/([^,])$/, '$1,')}${eol}${added}${eol}${indent}`;
  let edited = text.replace(whole, () => `${indent}providers: [${list}]`);

  const imports = [...edited.matchAll(/^import[\s\S]*?;[ \t]*$/gm)];
  if (imports.length === 0) return null;
  const last = imports[imports.length - 1];
  const end = last.index + last[0].length;
  const newImports = [/\bAPP_FILTER\b/.test(text) ? null : APP_FILTER_IMPORT, FILTER_IMPORT].filter(Boolean);
  edited = `${edited.slice(0, end)}${eol}${newImports.join(eol)}${edited.slice(end)}`;
  return edited;
}

// ---------------------------------------------------------------------------
const args = parseArgs(process.argv.slice(2));

step('Pré-verificação');
if (!args.namespace) fail('o namespace é obrigatório (ex.: --namespace @meu-projeto). Nada foi criado.');
const namespace = args.namespace.startsWith('@') ? args.namespace : `@${args.namespace}`;
if (!SCOPE_RE.test(namespace)) fail(`namespace inválido: "${namespace}" (use letras minúsculas, ex.: @meu-projeto)`);
const sharedName = `${namespace}/shared`;

const root = path.resolve(args.project ?? process.cwd());
const rootPkgFile = path.join(root, 'package.json');
const backendDir = path.join(root, 'apps', 'backend');
const backendPkgFile = path.join(backendDir, 'package.json');
const appModuleFile = path.join(backendDir, 'src', 'app.module.ts');
for (const f of [rootPkgFile, backendPkgFile, appModuleFile]) {
  if (!fs.existsSync(f)) fail(`não encontrei ${f}. --project precisa apontar para a raiz do monorepo. Nada foi criado.`);
}
const rootPkg = readJson(rootPkgFile);
if (!Array.isArray(rootPkg.workspaces)) fail(`${rootPkgFile} não tem "workspaces" em formato de lista. Nada foi criado.`);

const sharedDir = path.join(root, 'packages', 'shared');
if (fs.existsSync(sharedDir)) fail(`${sharedDir} já existe. A skill nunca sobrescreve o shared. Nada foi criado.`);
const filterDir = path.join(backendDir, 'src', 'common');
for (const rel of listFiles(BACKEND_ASSETS)) {
  const dest = path.join(backendDir, rel);
  if (fs.existsSync(dest)) fail(`${dest} já existe. A skill nunca sobrescreve arquivos. Nada foi criado.`);
}

const backendPkg = readJson(backendPkgFile);
if (backendPkg.type !== 'module') {
  fail('o backend não é ESM ("type": "module" em apps/backend/package.json). O filtro usa imports com .js, como o Nest 12 gera. Nada foi criado.');
}
const backendDev = { ...backendPkg.dependencies, ...backendPkg.devDependencies };
for (const dep of ['vitest', 'supertest', '@nestjs/testing', '@nestjs/core']) {
  if (!backendDev[dep]) fail(`o backend não tem ${dep}, que o filtro e o teste dele usam. Nada foi criado.`);
}

const appModule = fs.readFileSync(appModuleFile, 'utf8');
if (appModule.includes('DomainErrorFilter')) fail('apps/backend/src/app.module.ts já usa DomainErrorFilter. Nada foi criado.');
const appModuleEdited = registerFilter(appModule);
if (!appModuleEdited) {
  fail('não consegui achar a lista "providers: [...]" (sem colchetes aninhados) e os imports em apps/backend/src/app.module.ts. Nada foi criado.');
}

const existing = workspaceDirs(root, rootPkg.workspaces).find((dir) => readJson(path.join(dir, 'package.json')).name === sharedName);
if (existing) fail(`o pacote ${sharedName} já existe em ${existing}. Nada foi criado.`);

const moduleDirs = workspaceDirs(root, ['modules/*']);
console.log(`projeto: ${root}\nshared:  ${sharedName} -> packages/shared\nbackend: ${backendPkg.name}`);
console.log(`módulos: ${moduleDirs.length ? moduleDirs.map((d) => path.basename(d)).join(', ') : '(nenhum)'}`);

step('Copiar o pacote shared para packages/shared');
const sharedFiles = listFiles(SHARED_ASSETS);
for (const rel of sharedFiles) {
  const dest = path.join(sharedDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, render(path.join(SHARED_ASSETS, rel), namespace));
}
console.log(`  + packages/shared (${sharedFiles.length} arquivos)`);

step('Copiar o DomainErrorFilter para apps/backend/src/common');
const backendFiles = listFiles(BACKEND_ASSETS);
fs.mkdirSync(filterDir, { recursive: true });
for (const rel of backendFiles) {
  const dest = path.join(backendDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, render(path.join(BACKEND_ASSETS, rel), namespace));
  console.log(`  + apps/backend/${rel.replaceAll('\\', '/')}`);
}

step('Registrar o filtro como APP_FILTER no AppModule');
fs.writeFileSync(appModuleFile, appModuleEdited);
console.log('  apps/backend/src/app.module.ts: + APP_FILTER com DomainErrorFilter');

step(`Ligar ${sharedName} ao backend e aos módulos; workspaces e ts-node na raiz`);
for (const dir of [backendDir, ...moduleDirs]) {
  const file = path.join(dir, 'package.json');
  const pkg = readJson(file);
  pkg.dependencies = withDependency(pkg.dependencies, sharedName, '*');
  writeJson(file, pkg);
  console.log(`  ${path.relative(root, file).replaceAll('\\', '/')}: "${sharedName}": "*"`);
}
if (!rootPkg.workspaces.includes(WORKSPACE)) {
  const at = rootPkg.workspaces.findIndex((w) => w.localeCompare(WORKSPACE) > 0);
  rootPkg.workspaces.splice(at === -1 ? rootPkg.workspaces.length : at, 0, WORKSPACE);
  console.log(`  workspaces: ${JSON.stringify(rootPkg.workspaces)}`);
} else console.log('  workspaces já contém packages/*');
// O jest.config.ts do shared é TypeScript: o Jest precisa do ts-node para lê-lo.
const existingTsNode = rootPkg.devDependencies?.[TS_NODE.name];
if (!existingTsNode) {
  rootPkg.devDependencies = withDependency(rootPkg.devDependencies, TS_NODE.name, TS_NODE.version);
  console.log(`  devDependencies: + ts-node ${TS_NODE.version}`);
} else console.log(`  ts-node já está em devDependencies (${existingTsNode}), mantido`);
writeJson(rootPkgFile, rootPkg);

step('Garantir "dist/**" nas saídas do build no turbo.json');
const turboFile = path.join(root, 'turbo.json');
if (fs.existsSync(turboFile)) {
  const turbo = readJson(turboFile);
  const build = turbo.tasks?.build;
  if (build && Array.isArray(build.outputs) && !build.outputs.includes('dist/**')) {
    // Edita o texto para manter a formatação original do arquivo; se não der, reescreve o JSON.
    const text = fs.readFileSync(turboFile, 'utf8');
    const edited = text.replace(
      /("build"\s*:\s*\{[\s\S]*?"outputs"\s*:\s*\[)([\s\S]*?)(\s*\])/,
      (_, open, items, close) => `${open}${items}${items.trim() ? ', ' : ''}"dist/**"${close}`,
    );
    let textEditOk = false;
    try {
      textEditOk = JSON.parse(edited).tasks?.build?.outputs?.includes('dist/**') === true;
    } catch {
      textEditOk = false;
    }
    if (textEditOk) fs.writeFileSync(turboFile, edited);
    else {
      build.outputs.push('dist/**');
      writeJson(turboFile, turbo);
    }
    console.log('  outputs do build: + dist/**');
  } else console.log('  nada a mudar');
} else console.log('  turbo.json não encontrado, pulado');

step('Instalar as dependências (npm install na raiz)');
run('npm', ['install'], root);

step('Conferir os arquivos gerados');
for (const rel of sharedFiles) {
  if (fs.readFileSync(path.join(sharedDir, rel), 'utf8') !== render(path.join(SHARED_ASSETS, rel), namespace)) {
    fail(`packages/shared/${rel} difere do template`);
  }
}
for (const rel of backendFiles) {
  if (fs.readFileSync(path.join(backendDir, rel), 'utf8') !== render(path.join(BACKEND_ASSETS, rel), namespace)) {
    fail(`apps/backend/${rel} difere do template`);
  }
}
if (fs.readFileSync(appModuleFile, 'utf8') !== appModuleEdited) fail('apps/backend/src/app.module.ts mudou durante a execução');
const linked = path.join(root, 'node_modules', ...sharedName.split('/'));
if (!fs.existsSync(path.join(linked, 'package.json'))) fail(`${sharedName} não foi linkado em node_modules`);
console.log('  arquivos, AppModule e link do workspace ok');

step('Build e testes do shared e do backend');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): build e testes não foram executados');
} else {
  run('npm', ['run', 'build', '-w', sharedName], root);
  if (!fs.existsSync(path.join(sharedDir, 'dist', 'index.js'))) fail('o build não gerou packages/shared/dist/index.js');
  run('npm', ['test', '-w', sharedName], root);
  run('npm', ['run', 'build', '-w', backendPkg.name], root);
  if (backendPkg.scripts?.lint) run('npm', ['run', 'lint', '-w', backendPkg.name], root);
  run('npm', ['test', '-w', backendPkg.name], root);
}

console.log(
  `\nSUCCESS: ${sharedName} criado em packages/shared e DomainErrorFilter registrado no backend` +
    (args.skipVerify ? ' (sem build/testes: --skip-verify)' : ', build e testes ok'),
);
