#!/usr/bin/env node
// Cria a pasta spec/ de um projeto (contexto, regras e modelos) e a indica no CLAUDE.md.
// Serve para qualquer projeto; num monorepo das nossas skills, os textos já vêm com a stack.
// Uso: node add-specs.mjs [--project <raiz>]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 4;
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');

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
const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).replaceAll('\\', '/')];
  });
}

// ---------------------------------------------------------------------------
step('Pré-verificação');
let project = process.cwd();
for (let argv = process.argv.slice(2); argv.length > 0; ) {
  const option = argv.shift();
  if (option !== '--project') refuse(`opção desconhecida: ${option}.`);
  project = argv.shift();
  if (!project || project.startsWith('--')) refuse('a opção --project precisa de um valor.');
}
const root = path.resolve(project);
if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) refuse(`a pasta ${root} não existe.`);
if (!fs.existsSync(path.join(root, 'package.json')) && !fs.existsSync(path.join(root, '.git')) && !fs.existsSync(path.join(root, 'README.md'))) {
  refuse(`${root} não parece a raiz de um projeto (sem package.json, .git nem README.md). Use --project.`);
}
for (const name of ['spec', '.spec', 'specs', '.specs']) {
  if (fs.existsSync(path.join(root, name))) refuse(`já existe ${name}/ no projeto. A skill nunca sobrescreve specs.`);
}

// O namespace sai do shared; sem ele, do backend. Um projeto sem namespace usa o @repo do create-turbo.
const uses = (app, dep) => {
  const file = path.join(root, 'apps', app, 'package.json');
  return fs.existsSync(file) && Boolean(JSON.parse(read(file)).dependencies?.[dep]);
};
const isMonorepo = uses('frontend', 'next') && uses('backend', '@nestjs/core');
let namespace = '@repo';
if (isMonorepo) {
  for (const rel of ['packages/shared/package.json', 'apps/backend/package.json']) {
    const file = path.join(root, rel);
    const scope = fs.existsSync(file) ? /^(@[^/]+)\//.exec(JSON.parse(read(file)).name ?? '')?.[1] : undefined;
    if (scope) {
      namespace = scope;
      break;
    }
  }
}
const files = ['base', isMonorepo ? 'monorepo' : 'geral'].flatMap((set) =>
  listFiles(path.join(ASSETS, set)).map((rel) => [path.join(root, 'spec', rel), read(path.join(ASSETS, set, rel)).replaceAll('__NAMESPACE__', namespace)]),
);
console.log(`projeto: ${root}\ntipo:    ${isMonorepo ? `monorepo das nossas skills (${namespace})` : 'geral, com o contexto técnico a preencher'}`);

step('Criar a pasta spec/');
for (const [file, text] of files) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, { flag: 'wx' });
  console.log(`  + ${path.relative(root, file).replaceAll('\\', '/')}`);
}

step('Indicar as specs no CLAUDE.md');
// O Claude Code lê o CLAUDE.md no começo de cada conversa. O AGENTS.md, se houver, entra por importação.
const claudeFile = path.join(root, 'CLAUDE.md');
const section = read(path.join(ASSETS, 'claude-section.md')).replace(/\r\n/g, '\n').trim();
const before = fs.existsSync(claudeFile) ? read(claudeFile) : null;
if (before !== null && /^## Specs\b/m.test(before)) console.log('  o CLAUDE.md já tem uma seção Specs: nada a mudar');
else if (before !== null) {
  const eol = eolOf(before);
  fs.writeFileSync(claudeFile, `${before.trimEnd()}\n\n${section}\n`.replace(/\r?\n/g, eol).trimStart());
  console.log('  CLAUDE.md: + seção Specs');
} else {
  const agents = fs.existsSync(path.join(root, 'AGENTS.md'));
  fs.writeFileSync(claudeFile, `${agents ? '@AGENTS.md\n\n' : ''}${section}\n`);
  console.log(`  + CLAUDE.md${agents ? ', que também importa o AGENTS.md' : ''}`);
}

step('Conferir os arquivos');
for (const [file, text] of files) if (read(file) !== text) fail(`${path.relative(root, file)} difere do modelo`);
if (!/^## Specs\b/m.test(read(claudeFile))) fail('o CLAUDE.md ficou sem a seção Specs');
console.log('  ok');

console.log('\nSUCCESS: specs prontas em spec/.');
console.log(`NOTE: falta preencher spec/memory/produto.md${isMonorepo ? '' : ' e spec/memory/contexto-tecnico.md'}.`);
