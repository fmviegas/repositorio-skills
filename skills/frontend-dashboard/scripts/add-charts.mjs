#!/usr/bin/env node
// Copia os componentes de gráfico para o apps/frontend de um monorepo que já tem a base visual da
// config-frontend, e importa as cores deles. Não instala nada.
// Uso: node add-charts.mjs [--project <raiz>] [--skip-verify]

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 3;
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const NEEDS = ['src/components/ui/card.tsx', 'src/components/ui/table.tsx', 'src/lib/cn.ts', 'src/lib/use-load.ts', 'src/app/theme.css'];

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
const read = (file) => fs.readFileSync(file, 'utf8');
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).replaceAll('\\', '/')];
  });
}

// ---------------------------------------------------------------------------
step('Pré-verificação');
let project = process.cwd();
let skipVerify = false;
for (let argv = process.argv.slice(2); argv.length > 0; ) {
  const option = argv.shift();
  if (option === '--skip-verify') skipVerify = true;
  else if (option === '--project') {
    project = argv.shift();
    if (!project || project.startsWith('--')) refuse('a opção --project precisa de um valor.');
  } else refuse(`opção desconhecida: ${option}.`);
}
const root = path.resolve(project);
const frontendDir = path.join(root, 'apps', 'frontend');
const inFrontend = (rel) => path.join(frontendDir, rel);
if (!fs.existsSync(inFrontend('package.json'))) refuse(`não encontrei ${inFrontend('package.json')}: use --project para apontar a raiz do monorepo.`);
const missing = NEEDS.filter((rel) => !fs.existsSync(inFrontend(rel)));
if (missing.length > 0) refuse(`faltam ${missing.join(', ')}: rode a config-frontend antes.`);

const pkg = JSON.parse(read(inFrontend('package.json')));
const withTests = Boolean({ ...pkg.dependencies, ...pkg.devDependencies }.vitest && pkg.scripts?.test);
const templates = ['src', ...(withTests ? ['tests/src'] : [])].flatMap((set) => listFiles(path.join(ASSETS, set)).map((rel) => [path.join(ASSETS, set, rel), `src/${rel}`]));
for (const [, rel] of templates) if (fs.existsSync(inFrontend(rel))) refuse(`apps/frontend/${rel} já existe. A skill nunca sobrescreve arquivos.`);

const cssFile = inFrontend('src/app/globals.css');
const css = fs.existsSync(cssFile) ? read(cssFile) : '';
const themeImport = /^@import\s+["']\.\/theme\.css["'];[ \t]*$/m;
if (!themeImport.test(css)) refuse('o globals.css não tem a linha @import "./theme.css";.');
console.log(`projeto: ${root}`);

step('Copiar os componentes');
for (const [source, rel] of templates) {
  fs.mkdirSync(path.dirname(inFrontend(rel)), { recursive: true });
  fs.copyFileSync(source, inFrontend(rel), fs.constants.COPYFILE_EXCL);
  console.log(`  + ${rel}`);
}
const eol = css.includes('\r\n') ? '\r\n' : '\n';
fs.writeFileSync(cssFile, css.replace(themeImport, (line) => `${line}${eol}@import "./charts.css";`));
console.log('  ~ src/app/globals.css');

step('Build, lint e testes');
if (skipVerify) console.log('  PULADO (--skip-verify): nada foi testado');
else {
  // O build vem primeiro: ele confere os tipos, e os testes usam o dist/ dos pacotes.
  for (const tasks of ['build', `lint${withTests ? ' test' : ''}`]) {
    const command = `npx turbo run ${tasks} --filter=${pkg.name}`;
    console.log(`$ ${command}   (em ${root})`);
    // Uma string única evita o DEP0190 no Windows; os argumentos são fixos, menos o nome do pacote.
    const result = spawnSync(command, { cwd: root, stdio: 'inherit', shell: true });
    if (result.status !== 0) fail(`"${command}" terminou com código ${result.status}`);
  }
}

console.log(`\nSUCCESS: componentes de gráfico em src/components/charts${skipVerify ? ' (sem verificação: --skip-verify)' : ''}.`);
if (!withTests) console.log('NOTE: o frontend não tem Vitest, então o teste de lib/chart.ts não foi copiado.');
