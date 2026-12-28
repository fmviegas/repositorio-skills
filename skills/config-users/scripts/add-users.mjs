#!/usr/bin/env node
// Adiciona a administração de usuários a um projeto com o login da config-auth e a base visual da
// config-frontend: rotas /users só para administradores, telas /usuarios e o comando user:admin.
// Uso: node add-users.mjs [--project <raiz>] [--skip-verify]

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaptNames, detectDatabase } from '../../config-auth/scripts/database.mjs';

const TOTAL = 5;
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(SKILL, 'assets');
const AUTH = path.join(SKILL, '..', 'config-auth', 'assets');
const NAV_ITEM = '{ label: "Usuários", href: "/usuarios", icon: Users, role: "admin" }';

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
const sameText = (a, b) => a.replace(/\r\n/g, '\n').trim() === b.replace(/\r\n/g, '\n').trim();
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).replaceAll('\\', '/')];
  });
}
function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(' ')}   (em ${cwd})`);
  // Um DATABASE_URL herdado do terminal valeria mais que o do .env.
  const env = { ...process.env };
  delete env.DATABASE_URL;
  // Os argumentos são fixos (sem espaços nem metacaracteres); uma string única evita o DEP0190 no Windows.
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true, env });
  if (r.error) fail(`não foi possível executar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" terminou com código ${r.status}`);
}

// ---------------------------------------------------------------------------
step('Pré-verificação');
const args = parseArgs(process.argv.slice(2));
const root = path.resolve(args.project ?? process.cwd());
const dirs = {
  module: path.join(root, 'modules', 'auth'),
  backend: path.join(root, 'apps', 'backend'),
  frontend: path.join(root, 'apps', 'frontend'),
};
dirs['frontend-tests'] = dirs.frontend;
dirs.sql = dirs.backend;
dirs.prisma = dirs.backend;
const at = (part, rel) => path.join(dirs[part], rel);

const required = [
  [path.join(root, 'package.json'), 'use --project para apontar a raiz do monorepo'],
  [at('module', 'src/user/model/user.entity.ts'), 'rode antes a config-auth'],
  [at('backend', 'src/modules/auth/auth.module.ts'), 'rode antes a config-auth'],
  [at('frontend', 'src/components/signed-in-shell.tsx'), 'rode antes a config-frontend, depois do login'],
];
for (const [file, hint] of required) if (!fs.existsSync(file)) refuse(`não encontrei ${file}: ${hint}.`);

const namespace = /^(@[a-z0-9][a-z0-9._-]*)\/shared$/.exec(readJson(path.join(root, 'packages', 'shared', 'package.json')).name)?.[1];
if (!namespace) refuse('o nome em packages/shared/package.json não é @<namespace>/shared.');
const database = detectDatabase(dirs.backend) ?? refuse('o backend não tem o banco da config-sql nem o da config-prisma.');
const renderText = (text) => adaptNames(text, database).replaceAll('__NAMESPACE__', namespace);
const render = (rel) => renderText(read(path.join(ASSETS, rel)));

if (!read(at('module', 'src/user/model/user.entity.ts')).includes('USER_ROLES')) {
  refuse('o login deste projeto é de uma versão antiga da config-auth, sem perfis. Atualize-o a partir dela.');
}
for (const rel of ['components/reset-on-leave.tsx', 'components/ui/load-error.tsx', 'components/ui/search-form.tsx', 'lib/api-errors.ts', 'lib/toast.ts', 'lib/use-page.ts', 'lib/use-submit.ts']) {
  if (!fs.existsSync(at('frontend', `src/${rel}`))) refuse(`falta apps/frontend/src/${rel}: a base visual é de uma versão antiga da config-frontend.`);
}

const frontendPkg = readJson(at('frontend', 'package.json'));
const withTests = Boolean({ ...frontendPkg.dependencies, ...frontendPkg.devDependencies }.vitest);
const templates = ['module', 'backend', database, 'frontend', ...(withTests ? ['frontend-tests'] : [])].flatMap((part) =>
  listFiles(path.join(ASSETS, part)).map((rel) => [`${part}/${rel}`, at(part, rel)]),
);
for (const [, dest] of templates) {
  if (fs.existsSync(dest)) refuse(`${path.relative(root, dest)} já existe. A skill nunca sobrescreve arquivos.`);
}

const edits = new Map();
// Só troca um arquivo que ainda é o da config-auth: o que o projeto mudou não se perde.
const replaced = ['backend', database].flatMap((part) => listFiles(path.join(ASSETS, 'replace', part)).map((rel) => [part, rel]));
for (const [part, rel] of replaced) {
  const file = at('backend', rel);
  const original = renderText(read(path.join(AUTH, part, rel)));
  if (!fs.existsSync(file) || !sameText(read(file), original)) {
    refuse(`apps/backend/${rel} não é mais o da config-auth, e a skill precisa trocá-lo. Peça ao Claude para juntar as mudanças à mão, a partir de assets/replace.`);
  }
  edits.set(file, render(`replace/${part}/${rel}`));
}
function append(file, lines) {
  const text = read(file);
  const eol = eolOf(text);
  edits.set(file, `${text.trimEnd()}${eol}${lines.join(eol)}${eol}`);
}
append(at('module', 'src/user/provider/index.ts'), [
  "export type { UserAdminRepository, UserFilter } from './user-admin.repository';",
  "export type { UserSessions } from './user-sessions.provider';",
]);
append(at('module', 'src/user/usecase/index.ts'), [
  ...['Create', 'Get', 'List', 'Remove', 'Update'].flatMap((verb) => {
    const [name, file] = verb === 'List' ? ['ListUsers', 'list-users'] : [`${verb}User`, `${verb.toLowerCase()}-user`];
    return [`export { ${name} } from './${file}.usecase';`, `export type { ${name}Input } from './${file}.usecase';`];
  }),
  "export type { UserOutput } from './user.output';",
]);

const navFile = at('frontend', 'src/lib/navigation.ts');
const nav = read(navFile);
{
  // O item entra numa seção própria, no fim do menu.
  const icons = /^import \{([^}]*)\} from "lucide-react";/m.exec(nav);
  const start = nav.indexOf('export const NAVIGATION');
  const end = start < 0 ? -1 : nav.indexOf('\n];', start);
  if (!icons || end < 0 || nav.includes('"/usuarios"')) refuse('não consegui acrescentar o item em src/lib/navigation.ts com segurança.');
  const eol = eolOf(nav);
  const names = icons[1].split(',').map((n) => n.trim()).filter(Boolean);
  const plain = names.filter((n) => !n.startsWith('type ') && n !== 'Users');
  const imports = [...plain, 'Users', ...names.filter((n) => n.startsWith('type '))];
  const head = nav.slice(start, end).trimEnd();
  const section = [
    '  {',
    '    label: "Administração",',
    '    items: [',
    `      ${NAV_ITEM},`,
    '    ],',
    '  },',
  ].join(eol);
  const list = `${head}${/[,[]$/.test(head) ? '' : ','}${eol}${section}`;
  const importLine = imports.length > 3 ? `import {${eol}  ${imports.join(`,${eol}  `)},${eol}} from "lucide-react";` : `import { ${imports.join(', ')} } from "lucide-react";`;
  edits.set(navFile, (nav.slice(0, start) + list + eol + nav.slice(end + 1)).replace(icons[0], () => importLine));
}
const pkgFile = at('backend', 'package.json');
const pkg = readJson(pkgFile);
if (pkg.scripts['user:admin']) refuse('o backend já tem o script user:admin.');
pkg.scripts['user:admin'] = 'node dist/make-admin.js';
edits.set(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`.replace(/\n/g, eolOf(read(pkgFile))));

if (!args.skipVerify && spawnSync('docker', ['info'], { encoding: 'utf8', timeout: 30_000 }).status !== 0) {
  refuse('o Docker não está rodando. Abra o Docker Desktop e rode de novo.');
}
console.log(`projeto: ${root}\nmódulo:  ${namespace}/auth`);

step('Copiar o domínio, as rotas e as telas');
for (const [rel, dest] of templates) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, render(rel));
  console.log(`  + ${path.relative(root, dest).replaceAll('\\', '/')}`);
}
for (const [file, text] of edits) {
  fs.writeFileSync(file, text);
  console.log(`  ~ ${path.relative(root, file).replaceAll('\\', '/')}`);
}

step('Explicar os usuários no README.md do projeto');
const readmeFile = path.join(root, 'README.md');
if (fs.existsSync(readmeFile) && !/^## Usuários\b/m.test(read(readmeFile))) {
  const readme = read(readmeFile);
  const eol = eolOf(readme);
  const section = `${render('README-usuarios.md').trim()}\n\n`.replace(/\r?\n/g, eol);
  const place = readme.search(/^## (Telas|Módulos)\b/m);
  fs.writeFileSync(readmeFile, place >= 0 ? readme.slice(0, place) + section + readme.slice(place) : `${readme.trimEnd()}${eol}${eol}${section.trimEnd()}${eol}`);
  console.log('  README.md: + seção Usuários');
} else console.log('  sem README.md, ou já com uma seção Usuários: nada a mudar');

step('Conferir os arquivos');
for (const [rel, dest] of templates) if (read(dest) !== render(rel)) fail(`${path.relative(root, dest)} difere do template`);
for (const [file, text] of edits) if (read(file) !== text) fail(`${path.relative(root, file)} mudou durante a execução`);
console.log('  ok');

step('Build, lint, tipos e testes, inclusive com o banco');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): nada foi testado');
} else {
  run('npm', ['run', 'db:start'], dirs.backend);
  // O build vem primeiro: lint, tipos e testes usam o dist/ dos pacotes.
  run('npx', ['turbo', 'run', 'build'], root);
  run('npx', ['turbo', 'run', 'lint', 'check-types', 'test'], root);
  run('npm', ['run', 'test:db'], dirs.backend);
}

console.log(`\nSUCCESS: administração de usuários pronta${args.skipVerify ? ' (sem verificação: --skip-verify)' : ' e testada'}. A tela é /usuarios.`);
console.log('NOTE: ainda não há nenhum administrador. Cadastre-se em /cadastro e rode: npm run user:admin -w apps/backend -- <seu e-mail>');
if (!withTests) console.log('NOTE: o frontend não tem Vitest, então os textos dos erros ficaram sem teste.');
