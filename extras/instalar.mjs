#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const IS_WIN = process.platform === 'win32';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(ROOT, '..');
const EXTRAS_LINK = path.join(process.platform === 'win32' ? os.homedir() : process.env.HOME || os.homedir(), '.my-skills-extras');
const HOME = IS_WIN ? os.homedir() : process.env.HOME || os.homedir();
const LOCAL = process.env.AGENT_SKILLS_LOCAL || path.join(HOME, '.config', 'agent-skills');
const CODEX = path.join(HOME, '.codex');
const CARD_FILE = 'AGENTS.override.md';
const MODE = process.argv.includes('--remover') ? 'remover' : process.argv.includes('--verificar') ? 'verificar' : 'instalar';

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const BACKUP = path.join(HOME, '.agent-skills-backup', stamp);

const log = (msg) => console.log(msg);
const posix = (p) => p.split(path.sep).join('/');

function exists(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function normalize(p) {
  const clean = path.resolve(p.replace(/^\\\\\?\\/, '')).replace(/[\\/]+$/, '');
  return IS_WIN ? clean.toLowerCase() : clean;
}

function samePath(a, b) {
  return normalize(a) === normalize(b);
}

function isInside(child, parent) {
  const c = normalize(child);
  const p = normalize(parent);
  return c === p || c.startsWith(p + path.sep);
}

function linkTarget(p) {
  try {
    if (!fs.lstatSync(p).isSymbolicLink()) return null;
    return path.resolve(path.dirname(p), fs.readlinkSync(p));
  } catch {
    return null;
  }
}

function removeLink(p) {
  try {
    fs.unlinkSync(p);
  } catch {
    fs.rmdirSync(p);
  }
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  return { ok: !r.error && r.status === 0, out: (r.stdout || '').replace(/\r\n/g, '\n') };
}

function hasCommand(cmd) {
  return IS_WIN ? run('where', [cmd]).ok : run('sh', ['-c', `command -v ${cmd}`]).ok;
}

function findBash() {
  if (!IS_WIN) return hasCommand('bash') ? 'bash' : '';
  const candidates = [];
  const execPath = run('git', ['--exec-path']).out.trim();
  if (execPath) {
    const gitRoot = path.resolve(execPath, '..', '..', '..');
    candidates.push(path.join(gitRoot, 'bin', 'bash.exe'), path.join(gitRoot, 'usr', 'bin', 'bash.exe'));
  }
  for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')]) {
    if (base) candidates.push(path.join(base, 'Git', 'bin', 'bash.exe'));
  }
  return candidates.find((c) => exists(c)) || '';
}

function installHint(missing) {
  if (IS_WIN) {
    const ids = { git: 'Git.Git', bash: 'Git.Git', jq: 'jqlang.jq' };
    const unique = [...new Set(missing.map((m) => ids[m]))];
    return `no PowerShell: ${unique.map((id) => `winget install --id ${id} -e`).join('; ')} (depois feche e abra o terminal)`;
  }
  if (process.platform === 'darwin') return `no macOS: brew install ${missing.filter((m) => m !== 'bash').join(' ')}`;
  return `no Linux: sudo apt install ${missing.join(' ')} (ou o gerenciador da sua distribuição)`;
}

const BASH = findBash();

function checkTools() {
  const missing = [];
  if (!hasCommand('git')) missing.push('git');
  if (!BASH) missing.push('bash');
  if (!hasCommand('jq')) missing.push('jq');
  return missing;
}

function activeBases() {
  const pairs = [
    ['.agents', ['.agents', 'skills']],
    ['.claude', ['.claude', 'skills']],
    ['.codex', ['.codex', 'skills']],
    ['.gemini', ['.gemini', 'config', 'skills']],
  ];
  const bases = pairs.filter(([marker]) => isDir(path.join(HOME, marker))).map(([, parts]) => path.join(HOME, ...parts));
  return bases.length ? bases : [path.join(HOME, '.agents', 'skills')];
}

function skillFolders(dir) {
  if (!isDir(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((name) => path.join(dir, name))
    .filter((p) => exists(path.join(p, 'SKILL.md')))
    .sort();
}

function expectedLinks() {
  const links = new Map();
  for (const folder of skillFolders(path.join(REPO, 'skills'))) links.set(path.basename(folder), folder);
  for (const folder of skillFolders(path.join(LOCAL, 'skills'))) links.set(path.basename(folder), folder);
  return links;
}

function backup(dest) {
  const rel = path.relative(HOME, dest);
  const target = path.join(BACKUP, rel.startsWith('..') ? path.basename(dest) : rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(dest, target);
  log(`guardado: ${dest} -> ${target}`);
}

function linkDir(source, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const current = linkTarget(dest);
  if (current !== null) {
    if (samePath(current, source)) return;
    removeLink(dest);
  } else if (exists(dest)) {
    backup(dest);
  }
  fs.symlinkSync(source, dest, IS_WIN ? 'junction' : 'dir');
  log(`ligado: ${dest}`);
}

const AGENTS_SOURCE = path.join(REPO, 'regras', 'AGENTS.md');

function agentsContent() {
  return fs.readFileSync(AGENTS_SOURCE, 'utf8');
}

function installAgents() {
  const dest = path.join(CODEX, 'AGENTS.md');
  const source = AGENTS_SOURCE;
  if (!IS_WIN) {
    const current = linkTarget(dest);
    if (current !== null && samePath(current, source)) return;
    if (current !== null) removeLink(dest);
    else if (exists(dest)) backup(dest);
    fs.symlinkSync(source, dest, 'file');
    log(`ligado: ${dest}`);
    return;
  }
  const content = agentsContent();
  if (exists(dest) && linkTarget(dest) === null && fs.readFileSync(dest, 'utf8') === content) return;
  if (linkTarget(dest) !== null) removeLink(dest);
  else if (exists(dest)) backup(dest);
  fs.writeFileSync(dest, content);
  log(`gravado: ${dest}`);
}

function ourHooks() {
  const raw = fs.readFileSync(path.join(ROOT, 'hooks', 'hooks.json'), 'utf8');
  if (!IS_WIN) return JSON.parse(raw.replaceAll('__ROOT__', ROOT));
  const config = JSON.parse(raw);
  for (const groups of Object.values(config.hooks)) {
    for (const group of groups) {
      for (const hook of group.hooks) {
        hook.command = `"${posix(BASH)}" "${posix(ROOT)}/${hook.command.replace(/^__ROOT__\//, '')}"`;
      }
    }
  }
  return config;
}

function isOurCommand(command) {
  const text = String(command || '').replace(/\\/g, '/');
  const marker = `${posix(ROOT)}/hooks/`;
  return IS_WIN ? text.toLowerCase().includes(marker.toLowerCase()) : text.includes(marker);
}

function isOurGroup(group) {
  return (group.hooks || []).some((h) => isOurCommand(h.command));
}

function readHooksFile(dest) {
  if (!exists(dest)) return { config: { hooks: {} }, existed: false };
  try {
    const config = JSON.parse(fs.readFileSync(dest, 'utf8'));
    if (!config.hooks || typeof config.hooks !== 'object') config.hooks = {};
    return { config, existed: true };
  } catch {
    return { config: null, existed: true };
  }
}

function withoutOurHooks(config) {
  const result = { ...config, hooks: {} };
  for (const [event, groups] of Object.entries(config.hooks || {})) {
    const kept = (groups || []).filter((g) => !isOurGroup(g));
    if (kept.length) result.hooks[event] = kept;
  }
  return result;
}

function installHooks() {
  const dest = path.join(CODEX, 'hooks.json');
  const { config, existed } = readHooksFile(dest);
  if (!config) {
    log(`ATENÇÃO: ${dest} não é um JSON válido; corrija ou apague e rode o instalador de novo`);
    return false;
  }
  const merged = withoutOurHooks(config);
  for (const [event, groups] of Object.entries(ourHooks().hooks)) {
    merged.hooks[event] = [...(merged.hooks[event] || []), ...groups];
  }
  const text = `${JSON.stringify(merged, null, 2)}\n`;
  if (existed && fs.readFileSync(dest, 'utf8') === text) return true;
  if (existed) {
    const saved = path.join(BACKUP, '.codex', 'hooks.json');
    fs.mkdirSync(path.dirname(saved), { recursive: true });
    fs.copyFileSync(dest, saved);
    log(`guardado: ${dest} -> ${saved}`);
  }
  fs.writeFileSync(dest, text);
  log(`hooks gravados em ${dest}${existed ? ' (os hooks que já estavam lá foram mantidos)' : ''}: abra o Codex e aprove em /hooks`);
  return true;
}

function fixLineEndings() {
  const dirs = [ROOT];
  const walk = (dir) => {
    if (!isDir(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (name === 'node_modules' || name.startsWith('.')) continue;
      if (isDir(p)) walk(p);
      else if (/\.(sh|mjs|js)$/.test(name)) {
        const text = fs.readFileSync(p, 'utf8');
        if (text.includes('\r\n')) {
          fs.writeFileSync(p, text.replace(/\r\n/g, '\n'));
          log(`fim de linha corrigido (CRLF para LF): ${p}`);
        }
      }
    }
  };
  dirs.forEach(walk);
}

function card(dir) {
  const r = run(BASH, [posix(path.join(ROOT, 'bin', 'generate-card.sh')), posix(dir)]);
  return r.ok && r.out.trim() ? r.out : '';
}

function lines(file) {
  return fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function writeCardsInRepos() {
  const reposFile = path.join(LOCAL, 'repos.txt');
  if (!exists(reposFile)) {
    log(`cartão por repositório desligado: crie ${reposFile} e ${path.join(LOCAL, 'cartoes')} a partir de extras/modelos/ para ligar`);
    return;
  }
  const rootsFile = path.join(LOCAL, 'raizes.txt');
  if (!exists(rootsFile)) return;
  if (!exists(path.join(LOCAL, 'cards-in-repos'))) {
    log(`cartão por repositório: entregue pelo hook de início de sessão para ${lines(reposFile).length} repos de repos.txt; nada é gravado dentro deles`);
    return;
  }
  let written = 0;
  for (const root of lines(rootsFile)) {
    if (!isDir(root)) continue;
    for (const name of fs.readdirSync(root)) {
      const repo = path.join(root, name);
      if (!exists(path.join(repo, '.git')) || !card(repo)) continue;
      const common = run('git', ['-C', repo, 'rev-parse', '--path-format=absolute', '--git-common-dir']).out.trim();
      if (common) {
        const exclude = path.join(common, 'info', 'exclude');
        fs.mkdirSync(path.dirname(exclude), { recursive: true });
        const current = exists(exclude) ? fs.readFileSync(exclude, 'utf8') : '';
        if (!current.split(/\r?\n/).includes(CARD_FILE)) fs.appendFileSync(exclude, `${current && !current.endsWith('\n') ? '\n' : ''}${CARD_FILE}\n`);
      }
      const worktrees = run('git', ['-C', repo, 'worktree', 'list', '--porcelain'])
        .out.split('\n')
        .filter((l) => l.startsWith('worktree '))
        .map((l) => l.slice(9));
      for (const wt of worktrees) {
        if (!isDir(wt)) continue;
        const content = card(wt);
        if (!content) continue;
        fs.writeFileSync(path.join(wt, CARD_FILE), content);
        written++;
      }
    }
  }
  log(`cartões gravados: ${written}`);
}

function install() {
  const missing = checkTools();
  if (missing.length) {
    log(`faltam ferramentas: ${missing.join(' ')}`);
    log(installHint(missing));
    process.exitCode = 1;
    return;
  }
  fixLineEndings();
  const bases = activeBases();
  for (const base of bases) fs.mkdirSync(base, { recursive: true });
  for (const base of bases) {
    for (const name of fs.readdirSync(base)) {
      const item = path.join(base, name);
      if (linkTarget(item) !== null && !fs.existsSync(item)) {
        removeLink(item);
        log(`removido link quebrado: ${item}`);
      }
    }
  }
  const links = expectedLinks();
  for (const [name, source] of links) {
    for (const base of bases) linkDir(source, path.join(base, name));
  }
  linkDir(ROOT, EXTRAS_LINK);
  let hooksOk = true;
  if (isDir(CODEX)) {
    installAgents();
    hooksOk = installHooks();
  }
  log(`pronto: ${links.size} skills ligadas em: ${bases.join(' ')}`);
  if (isDir(CODEX)) log('próximo passo: abra o Codex, aprove os hooks em /hooks e reinicie o agente');
  else log('Codex não encontrado (pasta ~/.codex): instale e abra o Codex uma vez e rode este instalador de novo para ligar regras e hooks');
  writeCardsInRepos();
  if (!hooksOk) process.exitCode = 1;
}

function verify() {
  const problems = [];
  const missing = checkTools();
  if (missing.length) problems.push(`faltam ferramentas: ${missing.join(' ')} (${installHint(missing)})`);
  const bases = activeBases();
  for (const [name, source] of expectedLinks()) {
    for (const base of bases) {
      const dest = path.join(base, name);
      const current = linkTarget(dest);
      if (current === null || !samePath(current, source)) problems.push(`link ausente ou errado: ${dest}`);
    }
  }
  for (const base of bases) {
    if (!isDir(base)) continue;
    for (const name of fs.readdirSync(base)) {
      const item = path.join(base, name);
      const current = linkTarget(item);
      if (current !== null && !fs.existsSync(item)) problems.push(`link quebrado: ${item} -> ${current}`);
    }
  }
  const extrasTarget = linkTarget(EXTRAS_LINK);
  if (extrasTarget === null || !samePath(extrasTarget, ROOT)) problems.push(`link ausente ou errado: ${EXTRAS_LINK}`);
  if (isDir(CODEX)) {
    const dest = path.join(CODEX, 'AGENTS.md');
    const current = linkTarget(dest);
    const ok = IS_WIN
      ? exists(dest) && current === null && fs.readFileSync(dest, 'utf8') === agentsContent()
      : current !== null && samePath(current, AGENTS_SOURCE);
    if (!ok) problems.push('regras ausentes ou diferentes: ~/.codex/AGENTS.md');
    const { config } = readHooksFile(path.join(CODEX, 'hooks.json'));
    const expected = ourHooks().hooks;
    const installed = config ? config.hooks : {};
    const complete = Object.entries(expected).every(([event, groups]) => {
      const have = (installed[event] || []).filter(isOurGroup).map((g) => JSON.stringify(g));
      return groups.length === have.length && groups.every((g) => have.includes(JSON.stringify(g)));
    });
    if (!complete) problems.push('~/.codex/hooks.json sem os hooks deste repositório ou com versão antiga');
  }
  for (const p of problems) log(`PROBLEMA: ${p}`);
  process.exitCode = problems.length ? 1 : 0;
}

function uninstall() {
  let removed = 0;
  const bases = [
    path.join(HOME, '.agents', 'skills'),
    path.join(HOME, '.claude', 'skills'),
    path.join(HOME, '.codex', 'skills'),
    path.join(HOME, '.gemini', 'config', 'skills'),
  ];
  for (const base of bases) {
    if (!isDir(base)) continue;
    for (const name of fs.readdirSync(base)) {
      const item = path.join(base, name);
      const current = linkTarget(item);
      if (current !== null && (isInside(current, REPO) || isInside(current, LOCAL))) {
        removeLink(item);
        removed++;
      }
    }
  }
  const extrasTarget = linkTarget(EXTRAS_LINK);
  if (extrasTarget !== null && samePath(extrasTarget, ROOT)) {
    removeLink(EXTRAS_LINK);
    removed++;
  }
  const agents = path.join(CODEX, 'AGENTS.md');
  const agentsLink = linkTarget(agents);
  if (agentsLink !== null ? samePath(agentsLink, AGENTS_SOURCE) : IS_WIN && exists(agents) && fs.readFileSync(agents, 'utf8') === agentsContent()) {
    if (agentsLink !== null) removeLink(agents);
    else fs.unlinkSync(agents);
    removed++;
  }
  const hooksFile = path.join(CODEX, 'hooks.json');
  const { config } = readHooksFile(hooksFile);
  if (config && Object.values(config.hooks).some((groups) => (groups || []).some(isOurGroup))) {
    const rest = withoutOurHooks(config);
    const onlyHooks = Object.keys(rest).every((k) => k === 'hooks');
    if (onlyHooks && Object.keys(rest.hooks).length === 0) fs.unlinkSync(hooksFile);
    else fs.writeFileSync(hooksFile, `${JSON.stringify(rest, null, 2)}\n`);
    removed++;
  }
  log(`removidos: ${removed} itens que apontavam para ${REPO}`);
  if (isDir(path.join(HOME, '.agent-skills-backup'))) log(`o que existia antes da instalação está em ${path.join(HOME, '.agent-skills-backup')}`);
}

if (MODE === 'remover') uninstall();
else if (MODE === 'verificar') verify();
else install();
