#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { builtinModules } from 'node:module';

const BUILTINS = new Set([
  ...builtinModules,
  ...builtinModules.map((m) => (m.startsWith('node:') ? m : `node:${m}`)),
]);

function usage() {
  console.log(`uso:
  decide.mjs evaluate-turn [--repo <dir>] [--response "<texto>" | --response - | --response-file <arq>] [--json]
  decide.mjs check-citations [--repo <dir>] [--response "<texto>" | --response - | --response-file <arq>] [--json]
  decide.mjs check-imports [--repo <dir>] [--json]`);
}

function parseArgs(argv) {
  const cmd = argv[0] || 'evaluate-turn';
  const opts = { repo: process.cwd(), response: '', responseFile: '', json: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo' && argv[i + 1]) opts.repo = argv[++i];
    else if (a === '--response' && argv[i + 1]) opts.response = argv[++i];
    else if (a === '--response-file' && argv[i + 1]) opts.responseFile = argv[++i];
    else if (a === '--json') opts.json = true;
    else if (a === '-h' || a === '--help') {
      usage();
      process.exit(0);
    }
  }
  if (opts.responseFile && fs.existsSync(opts.responseFile)) {
    opts.response = fs.readFileSync(opts.responseFile, 'utf8');
  } else if (opts.response === '-') {
    try {
      opts.response = fs.readFileSync(0, 'utf8');
    } catch {
      opts.response = '';
    }
  }
  return { cmd, opts };
}

function git(repo, args) {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', '-C', repo, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch {
    return '';
  }
}

function repoRoot(dir) {
  const top = git(dir, ['rev-parse', '--show-toplevel']).trim();
  return top || path.resolve(dir);
}

function getAddedLines(repo) {
  const result = [];
  const hasHead = git(repo, ['rev-parse', '--verify', 'HEAD']).trim().length > 0;
  const diff = hasHead
    ? git(repo, ['diff', 'HEAD', '-U0', '--no-color', '--src-prefix=a/', '--dst-prefix=b/'])
    : `${git(repo, ['diff', '--cached', '-U0', '--no-color', '--src-prefix=a/', '--dst-prefix=b/'])}\n${git(repo, ['diff', '-U0', '--no-color', '--src-prefix=a/', '--dst-prefix=b/'])}`;
  let currentFile = '';
  let currentLine = 0;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).replace(/\t$/, '');
      continue;
    }
    if (line.startsWith('+++ /dev/null')) {
      currentFile = '';
      continue;
    }
    const mHunk = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (mHunk) {
      currentLine = Number(mHunk[1]);
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      if (currentFile) result.push({ file: currentFile, line: currentLine, text: line.slice(1) });
      currentLine++;
    }
  }
  const untracked = git(repo, ['ls-files', '--others', '--exclude-standard'])
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const rel of untracked) {
    const abs = path.join(repo, rel);
    try {
      const stat = fs.statSync(abs);
      if (!stat.isFile() || stat.size > 512 * 1024) continue;
      const buf = fs.readFileSync(abs);
      if (buf.includes(0)) continue;
      const lines = buf.toString('utf8').split('\n');
      lines.forEach((txt, idx) => result.push({ file: rel, line: idx + 1, text: txt }));
    } catch {
      continue;
    }
  }
  return result;
}

const TECH_NAMES = new Set(['node.js', 'next.js', 'vue.js', 'react.js', 'express.js', 'nest.js', 'three.js', 'd3.js']);

function indexByName(repo) {
  const index = new Map();
  const list = `${git(repo, ['ls-files'])}\n${git(repo, ['ls-files', '--others', '--exclude-standard'])}`;
  for (const rel of list.split('\n')) {
    if (!rel) continue;
    const name = path.basename(rel);
    if (!index.has(name)) index.set(name, []);
    index.get(name).push(rel);
  }
  return index;
}

function countLines(abs) {
  try {
    const content = fs.readFileSync(abs, 'utf8');
    if (content === '') return 0;
    const parts = content.split('\n').length;
    return content.endsWith('\n') ? parts - 1 : parts;
  } catch {
    return 0;
  }
}

function checkCitations(repo, text) {
  const issues = [];
  const verified = [];
  if (!text) return { total: 0, valid: 0, issues, verified };

  const withoutUrls = text.replace(/(?:https?|file):\/\/[^\s)>\]"']+/g, ' ');
  const regex = /(?:^|[\s`"'(\[])([A-Za-z0-9_@.-]+(?:\/[A-Za-z0-9_@.-]+)*\.(?:ts|tsx|js|jsx|mjs|cjs|cs|json|css|scss|md|sh|yml|yaml|jsonata|csproj|slnx|props|targets)):(\d+)(?:-(\d+))?(?=$|[\s`"'),.;:\]])/gm;
  const seen = new Set();
  let byName = null;
  let match;
  while ((match = regex.exec(withoutUrls)) !== null) {
    const rel = match[1].replace(/^\.\//, '');
    const startLine = Number(match[2]);
    const endLine = match[3] ? Number(match[3]) : startLine;
    const key = `${rel}:${startLine}-${endLine}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (rel.startsWith('/') || rel.startsWith('~')) continue;
    const abs = path.join(repo, rel);
    const exists = fs.existsSync(abs) && fs.statSync(abs).isFile();
    if (!exists) {
      if (!rel.includes('/') && TECH_NAMES.has(rel.toLowerCase())) {
        seen.delete(key);
        continue;
      }
      if (!byName) byName = indexByName(repo);
      const candidates = (byName.get(path.basename(rel)) || []).filter((c) => !rel.includes('/') || c.endsWith(`/${rel}`));
      if (candidates.length > 0) {
        const fits = candidates.some((c) => {
          const n = countLines(path.join(repo, c));
          return startLine >= 1 && startLine <= n && endLine <= n;
        });
        if (fits) {
          verified.push(`${rel}:${startLine}`);
        } else {
          issues.push({
            gate: 'G1_CITACAO',
            severity: 'CRITICO',
            ref: `${rel}:${startLine}`,
            message: `linha citada fora do arquivo (${candidates[0]} tem ${countLines(path.join(repo, candidates[0]))} linhas)`,
          });
        }
        continue;
      }
    }
    if (!exists) {
      issues.push({
        gate: 'G1_CITACAO',
        severity: 'CRITICO',
        ref: `${rel}:${startLine}`,
        message: `arquivo citado não existe no repositório: ${rel}`,
      });
      continue;
    }
    const totalLines = countLines(abs);
    if (startLine < 1 || startLine > totalLines || endLine > totalLines) {
      issues.push({
        gate: 'G1_CITACAO',
        severity: 'CRITICO',
        ref: `${rel}:${startLine}`,
        message: `linha citada fora do arquivo (${rel} tem ${totalLines} linhas)`,
      });
      continue;
    }
    verified.push(`${rel}:${startLine}`);
  }
  return {
    total: seen.size,
    valid: verified.length,
    issues,
    verified,
  };
}

function readDeclaredPackages(repo) {
  const pkgPath = path.join(repo, 'package.json');
  if (!fs.existsSync(pkgPath)) return null;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const names = new Set([
      ...Object.keys(pkg.dependencies || {}),
      ...Object.keys(pkg.devDependencies || {}),
      ...Object.keys(pkg.peerDependencies || {}),
      ...Object.keys(pkg.optionalDependencies || {}),
    ]);
    return { pkg, names };
  } catch {
    return null;
  }
}

const nearestCache = new Map();
function nearestPackageNames(repo, file) {
  let dir = path.dirname(path.join(repo, file));
  const root = path.resolve(repo);
  const names = new Set();
  while (dir.startsWith(root) && dir !== root) {
    if (nearestCache.has(dir)) {
      for (const n of nearestCache.get(dir)) names.add(n);
    } else {
      const info = readDeclaredPackages(dir);
      const found = info ? info.names : new Set();
      nearestCache.set(dir, found);
      for (const n of found) names.add(n);
    }
    dir = path.dirname(dir);
  }
  return names;
}

function packageNameOf(spec) {
  if (spec.startsWith('@')) {
    const parts = spec.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : spec;
  }
  return spec.split('/')[0];
}

function resolveLocalPath(baseDir, spec) {
  const withoutQuery = spec.split('?')[0].split('#')[0];
  const target = path.resolve(baseDir, withoutQuery);
  const exts = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css', '.scss', '.jsonata', '.svg', '.png', '.jpg', '.webp', '.d.ts'];
  for (const ext of exts) {
    if (fs.existsSync(target + ext) && fs.statSync(target + ext).isFile()) return true;
  }
  for (const idx of ['index.ts', 'index.tsx', 'index.js', 'index.jsx', 'index.mjs', 'index.cjs', 'index.d.ts']) {
    const p = path.join(target, idx);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return true;
  }
  return false;
}

function readSrcRoots(repo) {
  const tsPath = path.join(repo, 'tsconfig.json');
  const roots = [];
  if (fs.existsSync(path.join(repo, 'src'))) roots.push(path.join(repo, 'src'));
  if (fs.existsSync(tsPath)) {
    try {
      const raw = fs.readFileSync(tsPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      const cfg = JSON.parse(raw);
      const pathsCfg = cfg?.compilerOptions?.paths || {};
      if (pathsCfg['*']) roots.push(path.join(repo, 'src'));
    } catch {
      roots.push(path.join(repo, 'src'));
    }
  }
  return Array.from(new Set(roots));
}

function alreadyUsedInRepo(repo, spec, cache) {
  if (cache.has(spec)) return cache.get(spec);
  let used = false;
  try {
    execFileSync('git', ['-C', repo, 'grep', '-q', '-F', '-e', `'${spec}'`, '-e', `"${spec}"`, 'HEAD', '--', '*.ts', '*.tsx', '*.js', '*.jsx', '*.mjs', '*.cjs'], { stdio: 'ignore' });
    used = true;
  } catch {
    used = false;
  }
  cache.set(spec, used);
  return used;
}

function ancestorDirs(repo, file) {
  const root = path.resolve(repo);
  const dirs = [];
  let dir = path.dirname(path.join(root, file));
  while (dir.startsWith(root)) {
    dirs.push(dir);
    if (dir === root) break;
    dir = path.dirname(dir);
  }
  return dirs;
}

function findInstalled(repo, file, names) {
  let hasNodeModules = false;
  for (const dir of ancestorDirs(repo, file)) {
    const nm = path.join(dir, 'node_modules');
    if (!fs.existsSync(nm)) continue;
    hasNodeModules = true;
    if (names.some((n) => fs.existsSync(path.join(nm, n)))) return { installed: true, hasNodeModules };
  }
  return { installed: false, hasNodeModules };
}

const CONFIG_FILE_RE = /^(?:(?:rsbuild|rspack|webpack|vite|vitest|jest|babel|module-federation|craco|next|rollup|tsup|cypress)\.config\.(?:[cm]?[jt]s|json)|\.babelrc(?:\.json)?)$/;
const aliasTextCache = new Map();
function aliasTextIn(dir) {
  if (aliasTextCache.has(dir)) return aliasTextCache.get(dir);
  let text = '';
  try {
    for (const f of fs.readdirSync(dir)) {
      if (CONFIG_FILE_RE.test(f)) text += `\n${fs.readFileSync(path.join(dir, f), 'utf8')}`;
    }
  } catch {
    text = '';
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    for (const k of ['jest', 'imports', 'alias', '_moduleAliases']) {
      if (pkg[k]) text += `\n${JSON.stringify(pkg[k], null, 1)}`;
    }
  } catch {
    text += '';
  }
  aliasTextCache.set(dir, text);
  return text;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const declareModuleCache = new Map();
function declaredByDts(repo, pkgName) {
  if (declareModuleCache.has(pkgName)) return declareModuleCache.get(pkgName);
  let found = false;
  try {
    execFileSync('git', ['-C', repo, 'grep', '-q', '--untracked', '-E', `declare[[:space:]]+module[[:space:]]+['"]${escapeRegex(pkgName)}(['"/])`, '--', '*.d.ts', ':!node_modules'], { stdio: 'ignore' });
    found = true;
  } catch {
    found = false;
  }
  declareModuleCache.set(pkgName, found);
  return found;
}

function resolvedByAlias(repo, file, pkgName) {
  const esc = escapeRegex(pkgName);
  const quoted = new RegExp(`['"\`]\\^?${esc}(?=['"\`/@$\\\\(])`, 'm');
  const asKey = new RegExp(`(?:^|[\\s{,])${esc}\\s*:`, 'm');
  for (const dir of ancestorDirs(repo, file)) {
    const text = aliasTextIn(dir);
    if (!text) continue;
    if (quoted.test(text)) return true;
    if (/\b(alias|remotes)\b/.test(text) && asKey.test(text)) return true;
  }
  return declaredByDts(repo, pkgName);
}

function readTsPaths(repo) {
  const mappings = [];
  let files = [];
  try {
    files = fs.readdirSync(repo).filter((f) => /^tsconfig(\..+)?\.json$/.test(f) || f === 'jsconfig.json');
  } catch {
    files = [];
  }
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(repo, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1');
      const options = JSON.parse(raw)?.compilerOptions || {};
      const baseDir = path.resolve(repo, options.baseUrl || '.');
      if (options.baseUrl) mappings.push({ base: true, dir: baseDir });
      for (const [pattern, targets] of Object.entries(options.paths || {})) {
        for (const target of targets || []) {
          mappings.push({ prefix: pattern.replace(/\*$/, ''), wildcard: pattern.endsWith('*'), dir: path.resolve(baseDir, String(target).replace(/\*$/, '')) });
        }
      }
    } catch {
      continue;
    }
  }
  return mappings;
}

function resolveByTsPaths(mappings, spec) {
  return mappings.some((m) => {
    if (m.base) return spec.includes('/') && resolveLocalPath(m.dir, spec);
    if (m.wildcard) return m.prefix !== '' && spec.startsWith(m.prefix) && resolveLocalPath(m.dir, spec.slice(m.prefix.length));
    return spec === m.prefix && resolveLocalPath(path.dirname(m.dir), path.basename(m.dir));
  });
}

function checkImports(repo, addedLines) {
  const knownUsage = new Map();
  const issues = [];
  const verified = [];
  const pkgInfo = readDeclaredPackages(repo);
  if (!pkgInfo) return { total: 0, valid: 0, issues, verified };

  const srcRoots = readSrcRoots(repo);
  const tsPaths = readTsPaths(repo);
  const reImport = /(?:(?:^|[;\s])(?:import\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?|export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+|require\s*\(\s*)|^\s*\}\s*from\s+)['"]([^'"\n]+)['"]/g;

  for (const item of addedLines) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(item.file)) continue;
    const trimmedLine = item.text.trim();
    if (!trimmedLine || trimmedLine.startsWith('//') || trimmedLine.startsWith('*')) continue;

    reImport.lastIndex = 0;
    let m;
    while ((m = reImport.exec(item.text)) !== null) {
      const spec = m[1].trim();
      if (!spec || spec.includes('${') || spec.startsWith('http://') || spec.startsWith('https://') || spec.startsWith('data:')) {
        continue;
      }
      if (spec === '.' || spec === '..' || spec.startsWith('./') || spec.startsWith('../')) {
        const ok = resolveLocalPath(path.dirname(path.join(repo, item.file)), spec);
        if (!ok) {
          issues.push({
            gate: 'G2_IMPORT',
            severity: 'CRITICO',
            ref: `${item.file}:${item.line}`,
            message: `import relativo não encontrado no disco: '${spec}'`,
          });
        } else {
          verified.push(spec);
        }
        continue;
      }
      if (resolveByTsPaths(tsPaths, spec)) {
        verified.push(spec);
        continue;
      }
      if (spec.startsWith('@/')) {
        const ok = resolveLocalPath(path.join(repo, 'src'), spec.slice(2));
        if (!ok) {
          issues.push({
            gate: 'G2_IMPORT',
            severity: 'CRITICO',
            ref: `${item.file}:${item.line}`,
            message: `import por alias '@/' não encontrado em src/: '${spec}'`,
          });
        } else {
          verified.push(spec);
        }
        continue;
      }
      if (BUILTINS.has(spec)) {
        verified.push(spec);
        continue;
      }
      const pkgName = packageNameOf(spec);
      const typesPkg = `@types/${pkgName.replace(/^@/, '').replace('/', '__')}`;
      const localNames = nearestPackageNames(repo, item.file);
      if (pkgInfo.names.has(pkgName) || pkgInfo.names.has(typesPkg) || localNames.has(pkgName) || localNames.has(typesPkg)) {
        verified.push(spec);
        continue;
      }
      const inSrc = srcRoots.some((root) => resolveLocalPath(root, spec));
      if (inSrc) {
        verified.push(spec);
        continue;
      }
      const { installed, hasNodeModules } = findInstalled(repo, item.file, [pkgName, typesPkg]);
      if (installed) {
        const usedBefore = alreadyUsedInRepo(repo, spec, knownUsage);
        issues.push({
          gate: 'G2_IMPORT',
          severity: usedBefore ? 'MEDIO' : 'ALTO',
          ref: `${item.file}:${item.line}`,
          message: `pacote '${pkgName}' existe em node_modules mas não está declarado em package.json (dependência transitiva${usedBefore ? '; o repositório já importa assim' : ''})`,
        });
        continue;
      }
      if (resolvedByAlias(repo, item.file, pkgName)) {
        verified.push(spec);
        continue;
      }
      if (!hasNodeModules && alreadyUsedInRepo(repo, spec, knownUsage)) {
        issues.push({
          gate: 'G2_IMPORT',
          severity: 'MEDIO',
          ref: `${item.file}:${item.line}`,
          message: `'${spec}' não verificado: não está em package.json nem em alias, o repositório já importa assim e as dependências não estão instaladas`,
        });
        continue;
      }
      issues.push({
        gate: 'G2_IMPORT',
        severity: 'CRITICO',
        ref: `${item.file}:${item.line}`,
        message: `pacote ou módulo inexistente (não está em package.json, node_modules, src/ nem em alias de config): '${spec}'`,
      });
    }
  }
  return {
    total: verified.length + issues.length,
    valid: verified.length,
    issues,
    verified,
  };
}

function checkResponseCoherence(text, codeChanged) {
  const issues = [];
  if (!text) return { issues };

  const claimsPassed = /(tudo (certo|passou|ok)|valida(do|ção) (com sucesso|passou|ok)|testes? passar(am|am all)|lint (e|,) typecheck.*pass)/i.test(text);
  const hasResultProof = /RESULTADO:\s*(OK|PARCIAL)/i.test(text);
  const declaresNotVerified = /n[ãa]o (foi )?(verificad|validad)|sem valida/i.test(text);

  if (codeChanged && claimsPassed && !hasResultProof && !declaresNotVerified) {
    issues.push({
      gate: 'G3_EVIDENCIA',
      severity: 'ALTO',
      ref: 'resposta',
      message: 'resposta afirma que validou/passou sem colar a linha RESULTADO: do validador',
    });
  }
  return { issues };
}

function checkDiffHygiene(addedLines) {
  const issues = [];
  const reCode = /\.(ts|tsx|js|jsx|mjs|cjs|cs)$/;
  const reTest = /\.(test|spec|cy)\./;

  for (const item of addedLines) {
    if (reCode.test(item.file)) {
      if (/\b(eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck|NOSONAR)\b|#pragma\s+warning\s+disable|[^A-Za-z0-9_]as\s+any\b/.test(item.text)) {
        issues.push({
          gate: 'G4_HIGIENE',
          severity: 'ALTO',
          ref: `${item.file}:${item.line}`,
          message: 'supressão de regra ou cast "as any" adicionado',
        });
      }
      if (/\b(it|describe|test)\.only\(|\bf(it|describe)\(/.test(item.text)) {
        issues.push({
          gate: 'G4_HIGIENE',
          severity: 'CRITICO',
          ref: `${item.file}:${item.line}`,
          message: 'teste isolado (.only / fit / fdescribe) esquecido',
        });
      }
      if (!reTest.test(item.file) && /\bdebugger\b|\bconsole\.(log|debug)\(/.test(item.text)) {
        issues.push({
          gate: 'G4_HIGIENE',
          severity: 'MEDIO',
          ref: `${item.file}:${item.line}`,
          message: 'instrução de depuração (debugger / console.log) adicionada fora de teste',
        });
      }
    }
    if (/^(<<<<<<<|>>>>>>>) /.test(item.text)) {
      issues.push({
        gate: 'G4_HIGIENE',
        severity: 'CRITICO',
        ref: `${item.file}:${item.line}`,
        message: 'marca de conflito git encontrada',
      });
    }
  }
  return { issues };
}

function computeDecision(gates) {
  let score = 100;
  let critical = 0;
  let high = 0;
  let medium = 0;
  const all = [];

  for (const g of gates) {
    for (const i of g.issues || []) {
      all.push(i);
      if (i.severity === 'CRITICO') {
        critical++;
        score -= 35;
      } else if (i.severity === 'ALTO') {
        high++;
        score -= 15;
      } else {
        medium++;
        score -= 5;
      }
    }
  }
  if (score < 0) score = 0;

  let decision = 'APROVADO';
  if (critical > 0 || (high > 0 && score < 60)) decision = 'BLOQUEADO';
  else if (high > 0 || medium > 0 || score < 90) decision = 'ATENCAO';

  let level = 'ALTO';
  if (score < 60) level = 'BAIXO';
  else if (score < 90) level = 'MEDIO';

  return { decision, level, score, critical, high, medium, issues: all };
}

function printReport(summary, details, asJson) {
  if (asJson) {
    console.log(JSON.stringify({ ...summary, details }, null, 2));
    return;
  }
  console.log(`DECISAO_LOCAL: ${summary.decision} | ASSERTIVIDADE: ${summary.score}% (${summary.level})`);
  console.log(
    `GATES: citacoes=${details.citations.valid}/${details.citations.total} | imports=${details.imports.valid}/${details.imports.total} | criticos=${summary.critical} altos=${summary.high} medios=${summary.medium}`
  );
  if (summary.issues.length > 0) {
    for (const i of summary.issues.slice(0, 15)) {
      console.log(`  [${i.severity}] ${i.gate} ${i.ref}: ${i.message}`);
    }
    if (summary.issues.length > 15) {
      console.log(`  ... mais ${summary.issues.length - 15} achado(s)`);
    }
  }
}

function main() {
  const { cmd, opts } = parseArgs(process.argv.slice(2));
  const repo = repoRoot(opts.repo);

  if (cmd === 'check-citations') {
    const cit = checkCitations(repo, opts.response);
    const summary = computeDecision([cit]);
    printReport(summary, { citations: cit, imports: { total: 0, valid: 0 } }, opts.json);
    process.exitCode = summary.decision === 'BLOQUEADO' ? 1 : 0;
    return;
  }

  if (cmd === 'check-imports') {
    const lines = getAddedLines(repo);
    const imp = checkImports(repo, lines);
    const summary = computeDecision([imp]);
    printReport(summary, { citations: { total: 0, valid: 0 }, imports: imp }, opts.json);
    process.exitCode = summary.decision === 'BLOQUEADO' ? 1 : 0;
    return;
  }

  if (cmd === 'evaluate-turn') {
    const lines = getAddedLines(repo);
    const cit = checkCitations(repo, opts.response);
    const imp = checkImports(repo, lines);
    const coh = checkResponseCoherence(opts.response, lines.length > 0);
    const hyg = checkDiffHygiene(lines);
    const summary = computeDecision([cit, imp, coh, hyg]);
    printReport(summary, { citations: cit, imports: imp }, opts.json);
    process.exitCode = summary.decision === 'BLOQUEADO' ? 1 : 0;
    return;
  }

  usage();
  process.exitCode = 2;
}

main();
