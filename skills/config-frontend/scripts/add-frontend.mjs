#!/usr/bin/env node
// Adiciona a base visual ao apps/frontend Next de um monorepo: menu lateral, componentes, cores e
// a tela /painel. Se o projeto tiver o login da config-auth, as telas de dentro passam a exigi-lo.
// Uso: node add-frontend.mjs [--project <raiz>] [--skip-verify]

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 6;
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(SKILL, 'assets');
const AUTH_FRONTEND = path.join(SKILL, '..', 'config-auth', 'assets', 'frontend');
const DEPS = { clsx: '^2.1.1', 'lucide-react': '^1.96.0', 'tailwind-merge': '^3.7.3' };
const LAYOUT = 'src/app/(app)/layout.tsx';
const HOME = 'src/app/page.tsx';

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
const sorted = (deps) => Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).replaceAll('\\', '/')];
  });
}
function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(' ')}   (em ${cwd})`);
  // Os argumentos são fixos (sem espaços nem metacaracteres); uma string única evita o DEP0190 no Windows.
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true });
  if (r.error) fail(`não foi possível executar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" terminou com código ${r.status}`);
}
function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

/** Sobe o frontend compilado numa porta livre e confere que as telas respondem. */
async function checkServer(frontendDir, routes) {
  let port = 3100;
  while (!(await isPortFree(port))) port += 1;
  const next = [frontendDir, root].map((d) => path.join(d, 'node_modules/next/dist/bin/next')).find((f) => fs.existsSync(f));
  if (!next) fail('não encontrei o Next instalado');
  console.log(`$ next start   (em ${frontendDir}, porta ${port})`);
  const child = spawn(process.execPath, [next, 'start', '-p', String(port)], { cwd: frontendDir, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  const exited = new Promise((resolve) => child.once('exit', resolve));
  const get = (route) => fetch(`http://localhost:${port}${route}`).then((r) => r.status, () => null);
  const results = [];
  for (let i = 0; i < 60 && child.exitCode === null; i += 1) {
    await new Promise((r) => setTimeout(r, 500));
    if ((await get(routes[0])) !== null) break;
  }
  for (const route of routes) results.push([route, await get(route)]);
  if (child.exitCode === null) child.kill();
  await exited;
  const bad = results.filter(([, status]) => status !== 200);
  if (bad.length > 0) fail(`o frontend respondeu ${bad.map(([r, s]) => `${s} em ${r}`).join(', ')} (esperado 200):\n${output}`);
  console.log(`  ${results.map(([r, s]) => `GET ${r} -> ${s}`).join('; ')}`);
}

// ---------------------------------------------------------------------------
step('Pré-verificação');
const args = parseArgs(process.argv.slice(2));
const root = path.resolve(args.project ?? process.cwd());
const frontendDir = path.join(root, 'apps', 'frontend');
const inFrontend = (rel) => path.join(frontendDir, rel);
const has = (rel) => fs.existsSync(inFrontend(rel));

for (const file of [path.join(root, 'package.json'), inFrontend('package.json')]) {
  if (!fs.existsSync(file)) refuse(`não encontrei ${file}: use --project para apontar a raiz do monorepo.`);
}
for (const rel of ['src/app/layout.tsx', 'src/app/globals.css']) {
  if (!has(rel)) refuse(`não encontrei apps/frontend/${rel}: a skill precisa do frontend da config-project-fullstack.`);
}
const pkg = readJson(inFrontend('package.json'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
if (!/(^|\D)4\./.test(deps.tailwindcss ?? '')) refuse('o frontend não usa o Tailwind 4.');
const tsconfig = has('tsconfig.json') ? read(inFrontend('tsconfig.json')) : '';
if (!/"@\/\*":\s*\[\s*"\.\/src\/\*"\s*\]/.test(tsconfig)) refuse('o tsconfig.json do frontend não tem o atalho "@/*" para "./src/*".');

const appName = path.basename(readJson(path.join(root, 'package.json')).name ?? path.basename(root));
const render = (rel) => read(path.join(ASSETS, rel)).replaceAll('__APP_NAME__', appName.replace(/["\\]/g, ''));
const withLogin = has('src/lib/auth-api.ts') && has('src/lib/form-errors.ts');
if (withLogin && !has('src/lib/api.ts')) refuse('o login deste projeto é de uma versão antiga da config-auth, sem src/lib/api.ts nem perfis. Atualize-o a partir dela.');
const withTests = Boolean(deps.vitest && pkg.scripts?.test);
// A base já está aqui, sem login, e o login chegou depois: falta só ligar os dois.
const connecting = withLogin && has('src/components/app-shell.tsx') && has(LAYOUT) && sameText(read(inFrontend(LAYOUT)), render(`open/${LAYOUT}`));

// Edições de arquivos existentes, arquivos que mudam de lugar e avisos do fim.
const edits = new Map();
const removals = [];
const notes = [];
const sets = connecting ? ['login'] : ['base', withLogin ? 'login' : 'open'];
if (withTests && !has('src/lib/navigation.test.ts')) sets.push('tests');
let templates = sets.flatMap((set) => listFiles(path.join(ASSETS, set)).map((rel) => [`${set}/${rel}`, rel]));

// As chamadas à API sem login não levam o cookie; com login, já vieram da config-auth.
// A página inicial só é trocada se ainda for a do create-next-app, ou a desta skill sem login.
const home = has(HOME) ? read(inFrontend(HOME)) : '';
const defaultHome = home.includes('To get started, edit the') && home.includes('create-next-app');
if (defaultHome || (connecting && sameText(home, render(`open/${HOME}`)))) edits.set(HOME, render(`${withLogin ? 'login' : 'open'}/${HOME}`));
else if (!connecting || !home.includes('"/login"')) notes.push('a página inicial (/) já era sua e não mudou.');
templates = templates.filter(([, rel]) => rel !== HOME);

if (withLogin) {
  // A tela da conta passa para dentro do menu, se ainda for a da config-auth.
  const moved = ['page.tsx', 'account.tsx'].map((f) => `src/app/conta/${f}`);
  const original = moved.every((rel) => has(rel) && fs.existsSync(path.join(AUTH_FRONTEND, rel)) && sameText(read(inFrontend(rel)), read(path.join(AUTH_FRONTEND, rel))));
  if (original && fs.readdirSync(inFrontend('src/app/conta')).length === moved.length) {
    edits.set('src/app/(app)/conta/account.tsx', read(inFrontend('src/app/conta/account.tsx')));
    removals.push(...moved);
  } else {
    templates = templates.filter(([, rel]) => !rel.startsWith('src/app/(app)/conta/'));
    notes.push('a tela /conta não é mais a da config-auth, então continua fora do menu, como estava.');
  }
  for (const rel of ['src/app/login/login-form.tsx', 'src/app/cadastro/register-form.tsx']) {
    const text = has(rel) ? read(inFrontend(rel)) : '';
    if (text.split('"/conta"').length === 2) edits.set(rel, text.replace('"/conta"', '"/painel"'));
    else notes.push(`${rel} foi alterado: confira para onde a pessoa vai depois de entrar (a tela inicial é /painel).`);
  }
}

if (!connecting) {
  if (has('src/app/painel')) refuse('já existe a tela src/app/painel.');
  const css = read(inFrontend('src/app/globals.css'));
  const tailwind = /^@import\s+["']tailwindcss["'];[ \t]*$/m;
  if (!tailwind.test(css)) refuse('o globals.css não tem a linha @import "tailwindcss";.');
  const missing = ['background', 'foreground'].filter((n) => !css.includes(`--color-${n}:`));
  if (missing.length > 0) refuse(`o globals.css não define --color-${missing.join(' nem --color-')}.`);
  edits.set('src/app/globals.css', css.replace(tailwind, (line) => `${line}${eolOf(css)}@import "./theme.css";`));
  const layout = read(inFrontend('src/app/layout.tsx'));
  const named = layout
    .replace('lang="en"', 'lang="pt-BR"')
    .replace('title: "Create Next App"', `title: ${JSON.stringify(appName)}`)
    .replace(/^[ \t]*description: "Generated by create next app",\r?\n/m, '');
  if (named !== layout) edits.set('src/app/layout.tsx', named);
}
for (const [, rel] of templates) {
  if (connecting && rel === LAYOUT) continue; // é igual ao da skill, conferido acima
  if (has(rel)) refuse(`apps/frontend/${rel} já existe. A skill nunca sobrescreve arquivos.`);
}
if (edits.has('src/app/(app)/conta/account.tsx') && has('src/app/(app)/conta')) refuse('já existe src/app/(app)/conta.');
console.log(`projeto: ${root}\nmodo:    ${connecting ? 'ligar a base visual ao login' : withLogin ? 'base visual com login' : 'base visual sem login'}`);

step('Dependências do frontend');
const news = Object.entries(DEPS).filter(([d]) => !deps[d]);
if (news.length > 0) {
  const file = inFrontend('package.json');
  const eol = eolOf(read(file));
  pkg.dependencies = sorted({ ...pkg.dependencies, ...Object.fromEntries(news) });
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`.replace(/\n/g, eol));
  run('npm', ['install'], root);
} else console.log('  já instaladas');

step('Copiar as telas e os componentes');
for (const [rel, dest] of templates) {
  fs.mkdirSync(path.dirname(inFrontend(dest)), { recursive: true });
  fs.writeFileSync(inFrontend(dest), render(rel));
  console.log(`  + ${dest}`);
}
for (const [rel, text] of edits) {
  fs.writeFileSync(inFrontend(rel), text);
  console.log(`  ~ ${rel}`);
}
for (const rel of removals) {
  fs.rmSync(inFrontend(rel));
  console.log(`  - ${rel} (agora em src/app/(app)/conta)`);
}
if (removals.length > 0) fs.rmdirSync(inFrontend('src/app/conta'));

step('Explicar as telas no README.md do projeto');
const readmeFile = path.join(root, 'README.md');
if (fs.existsSync(readmeFile) && !/^## Telas\b/m.test(read(readmeFile))) {
  const readme = read(readmeFile);
  const eol = eolOf(readme);
  const section = `${render('README-telas.md').trim()}\n\n`.replace(/\r?\n/g, eol);
  const at = readme.search(/^## Módulos\b/m);
  fs.writeFileSync(readmeFile, at >= 0 ? readme.slice(0, at) + section + readme.slice(at) : `${readme.trimEnd()}${eol}${eol}${section.trimEnd()}${eol}`);
  console.log('  README.md: + seção Telas');
} else console.log('  sem README.md, ou já com uma seção Telas: nada a mudar');

step('Conferir os arquivos');
for (const [rel, dest] of templates) if (read(inFrontend(dest)) !== render(rel)) fail(`${dest} difere do template`);
for (const [rel, text] of edits) if (read(inFrontend(rel)) !== text) fail(`${rel} mudou durante a execução`);
console.log('  ok');

step('Build, lint, testes e servidor');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): nada foi testado');
} else {
  // O build vem primeiro: os testes usam o dist/ dos pacotes.
  run('npx', ['turbo', 'run', 'build', `--filter=${pkg.name}`], root);
  run('npx', ['turbo', 'run', 'lint', ...(withTests ? ['test'] : []), `--filter=${pkg.name}`], root);
  await checkServer(frontendDir, withLogin ? ['/', '/painel', '/conta', '/login'] : ['/', '/painel']);
}

console.log(`\nSUCCESS: base visual pronta${args.skipVerify ? ' (sem verificação: --skip-verify)' : ' e testada'}. A tela inicial é /painel.`);
if (!withLogin) notes.push('o projeto não tem login, então as telas estão abertas. Depois da config-auth, rode esta skill de novo para ligar os dois.');
if (!withTests) notes.push('o frontend não tem Vitest, então os testes do menu, das páginas, dos erros e dos avisos não foram copiados.');
for (const note of notes) console.log(`NOTE: ${note}`);
