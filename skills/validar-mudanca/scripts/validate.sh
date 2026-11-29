#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac

MODE="${1:-quick}"
[ $# -gt 0 ] && shift
case "$MODE" in
  quick|full) ;;
  *) echo "uso: validate.sh [quick|full] [arquivos...]"; exit 2 ;;
esac

LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$REPO_ROOT"
LOGS="$(mktemp -d "${TMPDIR:-/tmp}/validar.XXXXXX")"
MAX=15
failed=0
ran=0
partial=0
IFS=$'\n'

not_verified() {
  partial=1
  echo "NÃO VERIFICADO  $1"
}

SOLUTION="$(ls *.slnx *.sln 2>/dev/null | head -n 1)"
kind=""
if [ -f package.json ]; then
  kind="node"
elif [ -n "$SOLUTION" ]; then
  kind="dotnet"
fi
if [ -z "$kind" ]; then
  echo "projeto não reconhecido em $REPO_ROOT (sem package.json nem solução .NET): nada validado"
  exit 2
fi

has_script() {
  jq -e --arg s "$1" '.scripts[$s] != null' package.json >/dev/null 2>&1
}

has_bin() {
  [ -x "node_modules/.bin/$1" ]
}

report() {
  name="$1"
  code="$2"
  summary="$3"
  log="$4"
  ran=$((ran + 1))
  if [ "$code" -eq 0 ]; then
    echo "OK     $name"
    return 0
  fi
  failed=1
  echo "FALHA  $name"
  if [ -n "$summary" ]; then
    total="$(printf '%s\n' "$summary" | wc -l | tr -d ' ')"
    printf '%s\n' "$summary" | head -n "$MAX" | sed 's/^/  /'
    [ "$total" -gt "$MAX" ] && echo "  ... mais $((total - MAX)) (log: $log)"
  else
    tail -n 12 "$log" | cut -c1-200 | sed 's/^/  /'
    echo "  (log: $log)"
  fi
}

clean() {
  sed -e "s#$REPO_ROOT/##g" | cut -c1-300
}

lint_counts_warnings() {
  grep -E '"lint[^"]*"[[:space:]]*:' package.json 2>/dev/null | grep -q -- '--max-warnings' && echo 1 || echo 0
}

eslint_summary() {
  node -e '
    const fs = require("fs");
    let data = [];
    try { data = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(0); }
    for (const file of data) {
      for (const m of file.messages) {
        if (m.severity !== 2 && process.argv[2] !== "1") continue;
        console.log(`${file.filePath}:${m.line}:${m.column} ${m.ruleId || "parse"} ${m.message}`);
      }
    }
  ' "$1" "$(lint_counts_warnings)" | clean
}

jest_summary() {
  node -e '
    const fs = require("fs");
    let data;
    try { data = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch (e) { process.exit(0); }
    const stripColor = (s) => s.replace(/\u001b\[[0-9;]*m/g, "");
    for (const suite of data.testResults || []) {
      const failures = (suite.assertionResults || []).filter((a) => a.status === "failed");
      if (failures.length === 0 && suite.status === "failed" && suite.message) {
        const lines = stripColor(suite.message).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3);
        console.log(`${suite.name} não rodou: ${lines.join(" | ")}`);
      }
      for (const a of failures) {
        const msg = stripColor((a.failureMessages || []).join("\n"));
        const lines = msg.split("\n").map((l) => l.trim()).filter(Boolean);
        const reason = lines.filter((l) => !l.startsWith("at ")).slice(0, 3).join(" | ");
        const where = (lines.find((l) => l.startsWith("at ") && l.includes(suite.name)) || "").replace(/^at .*\(|\)$/g, "").replace(/^at /, "");
        console.log(`${where || suite.name} "${a.fullName}": ${reason}`);
      }
    }
  ' "$1" | clean
}

changed_files() {
  if [ $# -gt 0 ]; then
    printf '%s\n' "$@"
  else
    { git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | sort -u
  fi | while read -r f; do
    [ -f "$f" ] && echo "$f"
  done
}

step_prettier() {
  log="$LOGS/prettier.log"
  npx --no-install prettier --list-different "$@" >"$log" 2>"$LOGS/prettier.err"
  code=$?
  new_files=""
  while IFS= read -r f; do
    [ -f "$f" ] || continue
    if git cat-file -e "HEAD:$f" 2>/dev/null && ! git show "HEAD:$f" | npx --no-install prettier --stdin-filepath "$f" --check >/dev/null 2>&1; then
      continue
    fi
    new_files="$new_files$f (rode: npx prettier --write $f)
"
  done <"$log"
  new_files="$(printf '%s' "$new_files" | sed '/^$/d')"
  if [ -z "$new_files" ]; then
    if [ -s "$LOGS/prettier.err" ] && [ "$code" -ne 0 ] && [ ! -s "$log" ]; then
      log="$LOGS/prettier.err"
    else
      code=0
    fi
  fi
  report "prettier" "$code" "$new_files" "$log"
}

step_eslint() {
  name="$1"
  shift
  log="$LOGS/eslint.json"
  npx --no-install eslint -f json -o "$log" "$@" >"$LOGS/eslint.err" 2>&1
  code=$?
  summary="$(eslint_summary "$log")"
  [ -z "$summary" ] && log="$LOGS/eslint.err"
  report "$name" "$code" "$summary" "$log"
}

step_tsc() {
  name="$1"
  log="$LOGS/$(echo "$name" | tr ':' '-').log"
  if has_script "$name"; then
    npm run -s "$name" >"$log" 2>&1
  else
    npx --no-install tsc --noEmit >"$log" 2>&1
  fi
  code=$?
  report "$name" "$code" "$(grep -E 'error TS[0-9]+' "$log" | sed -E 's/\(([0-9]+),([0-9]+)\): /:\1:\2 /' | clean)" "$log"
}

step_jest() {
  name="$1"
  shift
  log="$LOGS/jest.json"
  BABEL_ENV=test NODE_ENV=test npx --no-install jest --json --outputFile="$log" --silent "$@" >"$LOGS/jest.out" 2>&1
  code=$?
  summary="$(jest_summary "$log")"
  threshold="$(grep -E 'coverage threshold' "$LOGS/jest.out" | sed 's/^Jest: //' | clean)"
  [ -n "$threshold" ] && summary="$(printf '%s\n%s' "$summary" "$threshold" | sed '/^$/d')"
  [ -z "$summary" ] && log="$LOGS/jest.out"
  report "$name" "$code" "$summary" "$log"
}

step_npm() {
  name="$1"
  pattern="$2"
  log="$LOGS/$(echo "$name" | tr ':' '-').log"
  npm run -s "$name" >"$log" 2>&1
  code=$?
  summary=""
  [ -n "$pattern" ] && summary="$(grep -E "$pattern" "$log" | clean)"
  report "$name" "$code" "$summary" "$log"
}

ok_note() {
  ran=$((ran + 1))
  echo "OK     $1"
}

step_check_format() {
  log="$LOGS/check-format.log"
  npm run -s check-format >"$log" 2>&1
  code=$?
  if [ "$code" -eq 0 ]; then
    report "check-format" 0 "" "$log"
    return 0
  fi
  changed="$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | sort -u)"
  listed="$(grep -E '^\[warn\] [^C]' "$log" | sed 's/^\[warn\] //' | sort -u)"
  if [ -z "$listed" ]; then
    report "check-format" "$code" "" "$log"
    return 0
  fi
  mine="$(printf '%s\n' "$listed" | grep -Fx -f <(printf '%s\n' "$changed") 2>/dev/null | sed 's/$/ (rode: npx prettier --write nesse arquivo)/' || true)"
  if [ -n "$changed" ] && [ -n "$mine" ]; then
    report "check-format" "$code" "$mine" "$log"
    return 0
  fi
  total="$(printf '%s\n' "$listed" | wc -l | tr -d ' ')"
  ok_note "check-format (seus arquivos estão no formato; $total arquivos já estavam fora antes da sua mudança: não reformate)"
}

step_spec_coverage() {
  log="$LOGS/spec-coverage.log"
  npm run -s spec:coverage >"$log" 2>&1
  code=$?
  summary="$(grep -E 'AC-[0-9]+|missing|✗|FAIL' "$log" | clean)"
  if [ "$code" -ne 0 ]; then
    touched="$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | grep -E '^specs/' || true)"
    removed="$(git diff HEAD 2>/dev/null | grep -E '^-[^-].*AC-[0-9]+' || true)"
    if [ -n "$summary" ] && [ -z "$touched" ] && [ -z "$removed" ]; then
      total="$(printf '%s\n' "$summary" | sed '/^$/d' | wc -l | tr -d ' ')"
      ok_note "spec:coverage ($total pendências que já existiam; sua mudança não tocou em spec nem em teste [AC-n])"
      return 0
    fi
  fi
  report "spec:coverage" "$code" "$summary" "$log"
}

step_e2e_specs() {
  specs="$1"
  problems=""
  for f in $specs; do
    node --check "$f" 2>"$LOGS/sintaxe.log" || problems="$problems$f: erro de sintaxe ($(head -n 3 "$LOGS/sintaxe.log" | tr '\n' ' '))
"
    p="$(grep -nE 'cy\.wait\(\s*[0-9]|waitForTimeout\(\s*[0-9]' "$f" | cut -c1-120 | awk -v pre="$f:" '{ print pre $0 }' | sed 's/$/  <- espera com tempo fixo/')"
    [ -n "$p" ] && problems="$problems$p
"
    p="$(grep -nE '\b(it|describe|test)\.only\(' "$f" | cut -c1-120 | awk -v pre="$f:" '{ print pre $0 }' | sed 's/$/  <- .only esquecido/')"
    [ -n "$p" ] && problems="$problems$p
"
  done
  problems="$(printf '%s' "$problems" | sed '/^$/d')"
  if [ -n "$problems" ]; then
    report "specs e2e" 1 "$problems" "$LOGS"
  else
    report "specs e2e" 0 "" "$LOGS"
  fi
}

added_lines() {
  {
    git diff HEAD -U0 --no-color 2>/dev/null | awk '
      /^\+\+\+ / { file = substr($0, 7); sub(/\t$/, "", file); next }
      /^@@ / { split($3, p, ","); n = substr(p[1], 2) + 0; next }
      /^\+/ { print file ":" n ":" substr($0, 2); n++ }
    '
    git ls-files --others --exclude-standard 2>/dev/null | while read -r f; do
      [ -f "$f" ] && grep -Iq . "$f" 2>/dev/null && awk -v file="$f" '{ print file ":" NR ":" $0 }' "$f"
    done
  } | grep -vE '^[^:]*(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|\.snap|\.svg|\.min\.js):'
}

step_diff() {
  NO_COMMENTS=0
  TRACE_TERMS=""
  [ -f "$LOCAL/preferences.sh" ] && . "$LOCAL/preferences.sh"
  added_text="$(added_lines)"
  [ -z "$added_text" ] && return 0
  added_code="$(printf '%s\n' "$added_text" | grep -E '^[^:]*\.(ts|tsx|js|jsx|mjs|cjs|cs):' || true)"
  problems=""
  juntar() {
    finding="$(printf '%s\n' "$1" | grep -E -- "$2" | cut -c1-150 | sed "s/\$/  <- $3/" || true)"
    [ -n "$finding" ] && problems="$problems$finding
"
    return 0
  }
  juntar "$added_code" 'eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck|[^A-Za-z]as any[^A-Za-z]|NOSONAR|#pragma warning disable' "supressão de regra: remova e corrija a causa"
  juntar "$added_code" '[^A-Za-z](it|describe|test)\.only\(|[^A-Za-z]f(it|describe)\(' "teste isolado esquecido"
  juntar "$(printf '%s\n' "$added_code" | grep -vE '^[^:]*\.(test|spec|cy)\.|^([^:]*/)?(bin|scripts)/[^:]*:' || true)" '[^A-Za-z]debugger[^A-Za-z]|console\.(log|debug)\(' "depuração esquecida"
  juntar "$added_text" ':[0-9]+:(<<<<<<<|>>>>>>>) ' "marca de conflito"
  if [ "$NO_COMMENTS" = "1" ]; then
    juntar "$(printf '%s\n' "$added_code" | grep -vE 'https?://' || true)" ':[0-9]+:[[:space:]]*(//|/\*|\*[[:space:]]|\{/\*)|[;{})][[:space:]]+//[[:space:]]' "comentário adicionado: remova"
  fi
  if [ -n "$TRACE_TERMS" ]; then
    juntar "$added_text" "$TRACE_TERMS" "termo proibido em arquivo versionado"
  fi
  problems="$(printf '%s' "$problems" | sed '/^$/d')"
  if [ -n "$problems" ]; then
    report "regras do diff" 1 "$problems" "$LOGS"
  else
    report "regras do diff" 0 "" "$LOGS"
  fi
  script_dir="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  decide_script="$(cd -P "$script_dir/../../.." && pwd)/skills/auditar-assertividade/scripts/decide.mjs"
  if [ -f "$decide_script" ] && [ -f package.json ] && command -v node >/dev/null 2>&1; then
    log_imp="$LOGS/imports.log"
    node "$decide_script" check-imports --repo "$REPO_ROOT" >"$log_imp" 2>&1
    imports_code=$?
    imports_summary="$(grep -E '^  \[' "$log_imp" | clean || true)"
    report "imports (decisão local)" "$imports_code" "$imports_summary" "$log_imp"
  fi
  sensitive="$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | grep -E '(^|/)(package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|jest\.config\.[a-z]+|vitest\.config\.[a-z]+|eslint\.config\.[a-z]+|\.eslintrc[^/]*|\.prettierrc[^/]*|tsconfig[^/]*\.json|sonar-project\.properties|pipeline-config\.json|Directory\.Packages\.props|\.editorconfig)$|^\.github/|^\.husky/' | tr '\n' ' ' || true)"
  [ -n "$sensitive" ] && not_verified "arquivo de configuração alterado, confirme com o usuário se era para mexer: $sensitive"
  return 0
}

local_rules() {
  [ -f "$LOCAL/repos.txt" ] || return 0
  package_name="$(jq -r '.name // ""' package.json 2>/dev/null)"
  [ -z "$package_name" ] && package_name="$SOLUTION"
  key="$(awk -v n="$package_name" '$1 == n { print $2 }' "$LOCAL/repos.txt" | head -n 1)"
  [ -n "$key" ] && [ -f "$LOCAL/validate.d/$key.sh" ] || return 0
  log="$LOGS/regras-locais.log"
  bash "$LOCAL/validate.d/$key.sh" "$MODE" "$@" >"$log" 2>&1
  code=$?
  report "regras do repo" "$code" "$(cat "$log" | clean)" "$log"
}

validate_node() {
  if [ ! -d node_modules ]; then
    e2e="$(changed_files "$@" | grep -E '\.(cy|spec\.e2e|e2e)\.(js|ts)$' || true)"
    [ -n "$e2e" ] && step_e2e_specs "$e2e"
    step_diff
    local_rules "$@"
    not_verified "lint, tipos, testes e build: node_modules ausente. Instale as dependências (pode exigir credencial de registry privado)."
    if [ "$failed" -ne 0 ]; then
      echo "RESULTADO: FALHOU. Corrija só o que está listado acima e rode de novo."
      exit 1
    fi
    echo "RESULTADO: PARCIAL ($MODE). Só as regras do diff, os imports e as regras do repo rodaram: diga ao usuário que lint, tipos e testes ficaram NÃO VERIFICADO."
    exit 2
  fi
  all_items="$(changed_files "$@")"
  e2e="$(printf '%s\n' "$all_items" | grep -E '\.(cy|spec\.e2e|e2e)\.(js|ts)$' || true)"
  if [ "$MODE" = "quick" ]; then
    formattable="$(printf '%s\n' "$all_items" | grep -E '\.(ts|tsx|js|jsx|mjs|cjs|json|css|scss|md)$' | grep -vE '(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$' || true)"
    source_code="$(printf '%s\n' "$all_items" | grep -E '\.(ts|tsx|js|jsx|mjs|cjs)$' || true)"
    in_src="$(printf '%s\n' "$source_code" | grep -vE '\.(cy|e2e)\.' || true)"
    [ -z "$all_items" ] && echo "nenhum arquivo alterado: rodando só a checagem de tipos"
    [ -n "$formattable" ] && has_bin prettier && step_prettier $formattable
    [ -n "$source_code" ] && has_bin eslint && step_eslint "eslint" $source_code
    if has_script typecheck || { [ -f tsconfig.json ] && has_bin tsc; }; then
      step_tsc typecheck
    fi
    has_script typecheck:tests && step_tsc typecheck:tests
    [ -n "$in_src" ] && has_bin jest && step_jest "jest (testes relacionados)" --findRelatedTests $in_src --passWithNoTests
    if [ -n "$e2e" ]; then
      step_e2e_specs "$e2e"
      not_verified "execução dos testes e2e (exige ambiente e credenciais)"
    fi
    missing_tool="$(printf '%s\n' "$all_items" | grep -vE '\.(ts|tsx|js|jsx|mjs|cjs|json|css|scss|md)$' | sed '/^$/d' | tr '\n' ' ' || true)"
    [ -n "$missing_tool" ] && not_verified "arquivos sem ferramenta de validação: $missing_tool"
  else
    has_script check-format && step_check_format
    if has_bin eslint && has_script lint; then
      step_eslint "lint" .
    fi
    if has_script typecheck || { [ -f tsconfig.json ] && has_bin tsc; }; then
      step_tsc typecheck
    fi
    has_script typecheck:tests && step_tsc typecheck:tests
    if has_bin jest; then
      step_jest "testes com cobertura" --coverage --runInBand --coverageReporters=text-summary
    elif has_script test && ! has_bin cypress; then
      step_npm test 'FAIL|✗|failed|Error'
    fi
    if has_script spec:coverage && [ -f scripts/spec-coverage.mjs ]; then
      step_spec_coverage
    fi
    has_script build && step_npm build 'error|Error|ERROR'
    if has_bin cypress || [ -d cypress ]; then
      [ -z "$e2e" ] && e2e="$(git ls-files | grep -E '\.cy\.(js|ts)$' || true)"
      [ -n "$e2e" ] && step_e2e_specs "$e2e"
      not_verified "execução dos testes e2e (exige ambiente e credenciais)"
    fi
  fi
  step_diff
  local_rules "$@"
}

dotnet_test_summary() {
  found="$(trx_summary "$1")"
  if [ -n "$found" ]; then
    printf '%s\n' "$found"
  else
    grep -E '^[[:space:]]*(Failed|Falhou|Com falha) |: error |\.cs:(line|linha) [0-9]+' "$2" | sed 's/^ *//' | clean
  fi
}

trx_summary() {
  command -v node >/dev/null 2>&1 || return 0
  node -e '
    const fs = require("fs");
    const path = require("path");
    const dir = process.argv[1];
    const root = process.argv[2];
    const decode = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, String.fromCharCode(39)).replace(/&#xD;/g, "").replace(/&#xA;/g, "\n").replace(/&amp;/g, "&");
    let files = [];
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".trx")); } catch (e) { process.exit(0); }
    for (const f of files) {
      const xml = fs.readFileSync(path.join(dir, f), "utf8");
      const re = /<UnitTestResult\b([^>]*)>([\s\S]*?)<\/UnitTestResult>/g;
      let m;
      while ((m = re.exec(xml)) !== null) {
        if (!/outcome="Failed"/.test(m[1])) continue;
        const test = (m[1].match(/testName="([^"]*)"/) || [])[1] || "?";
        const message = decode(((m[2].match(/<Message>([\s\S]*?)<\/Message>/) || [])[1] || "")).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3).join(" | ");
        const stack = decode(((m[2].match(/<StackTrace>([\s\S]*?)<\/StackTrace>/) || [])[1] || ""));
        const at = stack.match(/ in (.+?):line (\d+)/);
        const where = at ? path.relative(root, at[1]) + ":" + at[2] : "?";
        console.log(where + " " + decode(test) + ": " + message);
      }
    }
  ' "$1" "$REPO_ROOT" | clean
}

validate_dotnet() {
  log="$LOGS/build.log"
  dotnet build "$SOLUTION" -nologo -v q -clp:NoSummary >"$log" 2>&1
  code=$?
  report "dotnet build" "$code" "$(grep -E ': error [A-Z]+[0-9]+' "$log" | sed -E 's/ \[[^]]*\]$//' | sort -u | clean)" "$log"
  analyzer_warnings="$(grep -E ': warning (S|CA|CS)[0-9]+' "$log" | sed -E 's/ \[[^]]*\]$//' | sort -u | clean || true)"
  if [ -n "$analyzer_warnings" ] && [ "$code" -eq 0 ]; then
    changed_cs="$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | grep -E '\.cs$' || true)"
    if [ -n "$changed_cs" ]; then
      in_changed=""
      outside=""
      added_ranges="$(git -c core.quotePath=false diff HEAD -U0 --no-color --src-prefix=a/ --dst-prefix=b/ -- '*.cs' 2>/dev/null | awk '
        /^\+\+\+ b\// { f = substr($0, 7); sub(/\t$/, "", f); next }
        /^@@ / { split($3, p, ","); start = substr(p[1], 2) + 0; count = (p[2] == "" ? 1 : p[2] + 0); for (i = 0; i < count; i++) print f ":" (start + i) }
      ')"
      new_cs="$(git ls-files --others --exclude-standard 2>/dev/null | grep -E '\.cs$' || true)"
      for cs in $changed_cs; do
        hit="$(printf '%s\n' "$analyzer_warnings" | grep -F "$cs" || true)"
        [ -n "$hit" ] || continue
        if [ "$MODE" = "full" ] || printf '%s\n' "$new_cs" | grep -qxF "$cs"; then
          in_changed="$in_changed$hit
"
          continue
        fi
        for w in $hit; do
          wline="$(printf '%s' "$w" | sed -nE 's/^[^(]*\(([0-9]+)[,)-].*/\1/p')"
          if [ -z "$wline" ] || printf '%s\n' "$added_ranges" | grep -qxF "$cs:$wline"; then
            in_changed="$in_changed$w
"
          else
            outside="$outside$w
"
          fi
        done
      done
      in_changed="$(printf '%s' "$in_changed" | sed '/^$/d')"
      [ -n "$in_changed" ] && report "avisos analisador (.NET)" 1 "$in_changed" "$log"
      outside="$(printf '%s' "$outside" | sed '/^$/d' | head -n 5)"
      [ -n "$outside" ] && not_verified "avisos do analisador em arquivo alterado, fora das linhas novas; confira se a sua mudança causou algum: $(printf '%s' "$outside" | tr '\n' ' ' | cut -c1-600)"
    fi
  fi
  if [ "$MODE" = "quick" ] && [ "$code" -eq 0 ]; then
    changed_dotnet="$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard 2>/dev/null; } | grep -E '\.cs$' || true)"
    test_projects=""
    for file in $changed_dotnet; do
      case "$file" in
        tests/*.UnitTests/*)
          proj="tests/$(echo "$file" | cut -d/ -f2)"
          [ -d "$proj" ] && test_projects="$test_projects$proj
"
          ;;
        src/Domain/*|src/Application.Common/*)
          for p in tests/*.UnitTests; do
            [ -d "$p" ] && test_projects="$test_projects$p
"
          done
          ;;
        src/*)
          layer="$(echo "$file" | cut -d/ -f2)"
          [ -d "tests/$layer.UnitTests" ] && test_projects="$test_projects""tests/$layer.UnitTests
"
          ;;
      esac
    done
    test_projects="$(printf '%s' "$test_projects" | sed '/^$/d' | sort -u)"
    if [ -n "$test_projects" ]; then
      for pt in $test_projects; do
        tlog="$LOGS/test-$(basename "$pt").log"
        tdir="$LOGS/trx-$(basename "$pt")"
        dotnet test "$pt" -m:1 --no-build -nologo --logger trx --results-directory "$tdir" >"$tlog" 2>&1
        tcod=$?
        report "dotnet test ($(basename "$pt"))" "$tcod" "$(dotnet_test_summary "$tdir" "$tlog")" "$tlog"
      done
    else
      not_verified "testes unitários .NET (nenhum projeto *.UnitTests correspondente mapeado para os arquivos alterados)"
    fi
  elif [ "$MODE" = "full" ] && [ "$code" -eq 0 ]; then
    log="$LOGS/test.log"
    dotnet test "$SOLUTION" -m:1 --no-build -nologo --logger trx --results-directory "$LOGS/trx" >"$log" 2>&1
    code=$?
    report "dotnet test" "$code" "$(dotnet_test_summary "$LOGS/trx" "$log")" "$log"
  fi
  step_diff
  local_rules
}

case "$kind" in
  node) validate_node "$@" ;;
  dotnet) validate_dotnet ;;
esac

if [ "$failed" -ne 0 ]; then
  echo "RESULTADO: FALHOU. Corrija só o que está listado acima e rode de novo."
  exit 1
fi
if [ "$ran" -eq 0 ]; then
  echo "RESULTADO: NADA VALIDADO (nenhuma ferramenta de validação encontrada para os arquivos alterados)"
  exit 2
fi
if [ "$partial" -ne 0 ]; then
  echo "RESULTADO: PARCIAL ($MODE). O que rodou passou, mas há itens NÃO VERIFICADO acima: diga isso ao usuário."
  exit 0
fi
echo "RESULTADO: OK ($MODE)"
