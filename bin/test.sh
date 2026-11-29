#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/skills-test.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
passed=0
failed=0
ok() { passed=$((passed + 1)); }
bad() { failed=$((failed + 1)); echo "FALHA  $1"; }

hook_case() {
  expected="$1"
  command="$2"
  jq -n --arg c "$command" '{tool_input:{command:$c},session_id:"test",cwd:"."}' | "$ROOT/hooks/before-command.sh" >/dev/null 2>&1
  code=$?
  if [ "$code" = "$expected" ]; then ok; else bad "hook de comando: esperado $expected, veio $code: $(printf '%s' "$command" | tr '\n' '~')"; fi
}

while IFS= read -r c; do [ -n "$c" ] && hook_case 2 "$c"; done <<'CASES'
git commit --no-verify -m x
git commit --no-ver -m x
git commit -m x -n
git commit -n; echo done
git commit -m x "--no-verify"
HUSKY=0 git commit -m x
git -c core.hooksPath=/dev/null commit -m x
git config core.hooksPath .husky
git -c alias.p='push --force' p origin main
GIT_CONFIG_COUNT=1 git push
git config alias.yolo 'push -f'
git push -f
git push --force
git push --forc origin x
git push --force origin feature/x
GIT_DIR=. git push -f
git --git-dir=.git push -f origin x
git push origin +main
git push --force-with-lease origin main
git push origin :main
git push origin :develop
git push origin ":main"
git push origin :main; echo ok
(git push origin --delete main)
git push origin --del main
git push --mirror
git push --mir origin
git -c remote.origin.push=+main:main push
git config remote.origin.mirror true
git -c push.default=matching push
git config --local remote.origin.prune true
git push "-f" origin feat/x
git push origin '+feat/x'
git push origin --pru
git push origin "$B"
git push origin $(git branch --show-current)
git push origin `cat ref`
B=main; git push origin --delete $B
bash -c "git push -f origin main"
sh -c 'git commit -n -m x'
eval "git push --force"
bash -lc 'git push origin feat'
git add -A
git add --all
git add .
git add src/ -A
git add src/ .
npm test
yarn test; echo ok
npx jest
cat package-lock.json
grep react package-lock.json
rg -n lodash yarn.lock
cat dist/main.js
head ./coverage/lcov.info
sed -n 1,5p debug.json
git commit -m x -m "Co-Authored-By: someone"
CASES

while IFS= read -r c; do [ -n "$c" ] && hook_case 0 "$c"; done <<'CASES'
rm -f out.log && git push origin feat/x
git fetch origin main && git push --force-with-lease origin feat/x
git config user.email someone@example.com
git status
git push origin feature/x
git push --force-with-lease origin feature/x
git push origin --delete feature/x
git commit -m "$(cat msg.txt)"
echo $HOME; git push origin feature/x
git commit -m 'fix -n flag'
git commit -m 'no-verify docs'
git commit -m 'run bash -c later'
git commit -m 'add alias docs'
git config user.email
git add src/a.ts src/b.tsx
git add ./src/a.ts
git add src/.env.example
rg -n foo src
grep -n version package.json
sed -n '1,40p' src/reports/Foo.tsx
cat docs/reports/x.md
npx jest src/a.test.tsx
bash -c 'npm run build'
bash scripts/build.sh
wget --no-verbose http://example.com
aws s3 cp a b --no-verify-ssl
CASES
hook_case 0 "git push origin feat
git branch -d old
git pull origin main"

REPO="$TMP/repo"
mkdir -p "$REPO/src" && cd "$REPO" && git init -q
printf '{"name":"t","dependencies":{"react":"1"},"devDependencies":{"@types/geojson":"1"}}' > package.json
printf '{"compilerOptions":{"baseUrl":".","paths":{"@app/*":["src/*"]}}}' > tsconfig.json
printf 'export const a = 1;\nexport const b = 2;\n' > src/a.ts
git add -A . >/dev/null && git -c user.email=t@t -c user.name=t commit -qm base

DECIDE="$ROOT/skills/auditar-assertividade/scripts/decide.mjs"
expect_decide() {
  label="$1"; expected="$2"; shift 2
  node "$DECIDE" "$@" >"$TMP/out.txt" 2>/dev/null
  code=$?
  if [ "$code" = "$expected" ]; then ok; else bad "decide ($label): esperado $expected, veio $code"; fi
}
expect_decide "citação válida" 0 check-citations --repo "$REPO" --response "Veja src/a.ts:1 e a.ts:2 e Node.js:18"
expect_decide "arquivo inexistente" 1 check-citations --repo "$REPO" --response "Veja src/nope.ts:3"
expect_decide "linha fora do arquivo" 1 check-citations --repo "$REPO" --response "Veja src/a.ts:999"
printf "import React from 'react';\nimport { a } from './a';\nimport { b } from '@app/a';\nimport type { Feature } from 'geojson';\nimport fs from 'node:fs';\n" > src/good.ts
expect_decide "imports válidos" 0 check-imports --repo "$REPO"
printf "import x from 'ghost-package';\n" > "src/with space.ts"
expect_decide "pacote inventado" 1 check-imports --repo "$REPO"
git add -A . >/dev/null
expect_decide "pacote inventado em arquivo com espaço, já no índice" 1 check-imports --repo "$REPO"
git reset -q && rm -f "src/with space.ts"
printf "import { z } from './missing';\n" > src/bad.ts
expect_decide "import relativo inexistente" 1 check-imports --repo "$REPO"
rm -f src/bad.ts
expect_decide "afirma que passou sem prova" 0 evaluate-turn --repo "$REPO" --response "tudo passou"
grep -q 'G3_EVIDENCIA' "$TMP/out.txt" && ok || bad "decide: não acusou afirmação sem RESULTADO"
rm -f src/good.ts
printf 'export const c = 1;' > src/nonl.ts && printf '' > src/empty.ts && git add src/nonl.ts src/empty.ts
expect_decide "última linha de arquivo sem quebra no fim" 0 check-citations --repo "$REPO" --response "Veja src/nonl.ts:1"
expect_decide "linha logo depois do fim do arquivo" 1 check-citations --repo "$REPO" --response "Veja src/a.ts:3"
grep -q 'src/a.ts tem 2 linhas' "$TMP/out.txt" && ok || bad "decide: contagem de linhas errada na mensagem"
expect_decide "linha 1 de arquivo vazio" 1 check-citations --repo "$REPO" --response "Veja src/empty.ts:1"
git rm -qf --cached src/nonl.ts src/empty.ts && rm -f src/nonl.ts src/empty.ts
printf "import x from 'ghost-used';\nexport const u = x;\n" > src/used.ts && git add src/used.ts && git -c user.email=t@t -c user.name=t commit -qm used
printf "import x from 'ghost-used';\nexport const v = x;\n" > src/again.ts
expect_decide "import já usado no repo, sem dependências instaladas, não bloqueia" 0 check-imports --repo "$REPO"
grep -q "MEDIO.*'ghost-used' não verificado" "$TMP/out.txt" && ok || bad "decide: import já usado sem node_modules não marcado como não verificado"
mkdir -p node_modules/react
expect_decide "import já usado no repo, que não resolve com dependências instaladas" 1 check-imports --repo "$REPO"
mkdir -p node_modules/redux && printf "import { combineReducers } from 'redux';\n" > src/again.ts
expect_decide "pacote transitivo novo não bloqueia sozinho" 0 check-imports --repo "$REPO"
grep -q "ALTO.*'redux' existe em node_modules" "$TMP/out.txt" && ok || bad "decide: pacote transitivo não acusado"
printf "module.exports = { moduleNameMapper: { '^ghost-used\$': 'react' } };\n" > jest.config.cjs
printf "import x from 'ghost-used';\n" > src/again.ts
expect_decide "import mapeado no moduleNameMapper do jest" 0 check-imports --repo "$REPO"
grep -q "ghost-used" "$TMP/out.txt" && bad "decide: import com alias de config acusado" || ok
rm -f jest.config.cjs
printf "export default { remotes: { host: 'host@http://x/remoteEntry.js' } };\n" > module-federation.config.ts
printf "import Layout from 'host/Layout';\n" > src/again.ts
expect_decide "remote do module federation" 0 check-imports --repo "$REPO"
rm -f module-federation.config.ts
printf "declare module 'virtual-remote/*';\n" > src/remotes.d.ts
printf "import Widget from 'virtual-remote/Widget';\n" > src/again.ts
expect_decide "módulo declarado em .d.ts" 0 check-imports --repo "$REPO"
printf "import z from 'virtual-remotex';\n" > src/again.ts
expect_decide "nome parecido com módulo declarado" 1 check-imports --repo "$REPO"
rm -rf node_modules src/again.ts src/remotes.d.ts
git rm -qf src/used.ts && git -c user.email=t@t -c user.name=t commit -qm unused

RAW="$ROOT/skills/fidelidade-figma/scripts/raw-values.sh"
printf '.a {\n  color: var(--c);\n  gap: var(--s-2);\n  margin: 0;\n}\n' > src/ok.css
"$RAW" >/dev/null 2>&1 && ok || bad "raw-values: acusou arquivo só com tokens"
printf '.b {\n  color: #ff0000;\n  padding: 13px;\n  font-family: Arial;\n  z-index: 999; /* x */\n  height: 40vh;\n  width: 50dvw;\n}\n' > "src/raw one.css"
out="$("$RAW" 2>/dev/null)"; code=$?
[ "$code" = 1 ] && ok || bad "raw-values: não acusou valores crus"
for needle in '#ff0000' '13px' 'Arial' 'z-index' '40vh' '50dvw' 'src/raw one.css:2'; do
  printf '%s' "$out" | grep -qF -- "$needle" && ok || bad "raw-values: faltou $needle"
done
rm -f src/ok.css "src/raw one.css"

SPECCHECK="$ROOT/skills/spec-driven/scripts/spec-check.sh"
mkdir -p specs/Unit src/unit
printf '# Unit\n\n| | |\n|---|---|\n| **Status** | in progress |\n| **Scope** | `src/unit` |\n\n- **AC-1** shows the list\n- **AC-2** ~~removed~~\n* **AC-3:** saves the form\n' > specs/Unit/spec.md
printf '# plan\n' > specs/Unit/plan.md
printf -- '- [x] **T1** list *(AC-1)*\n- [ ] **T2** form *(AC-3)*\n' > specs/Unit/tasks.md
printf "it('[AC-1] shows the list', () => {});\n" > src/unit/a.test.ts
out="$("$SPECCHECK" specs/Unit 2>&1)"; code=$?
[ "$code" = 0 ] && ok || bad "spec-check: spec válida em andamento falhou"
printf '%s' "$out" | grep -q '3 no total, 2 ativos' && ok || bad "spec-check: contagem de critérios"
printf '%s' "$out" | grep -q 'AC-3 ainda sem teste' && ok || bad "spec-check: não avisou critério sem teste"
sed -i.bak 's/in progress/done/' specs/Unit/spec.md
"$SPECCHECK" specs/Unit >/dev/null 2>&1; [ $? = 1 ] && ok || bad "spec-check: aceitou done com tarefa aberta e critério sem teste"
printf -- '- [x] **T1** list *(AC-1)*\n' > specs/Unit/tasks.md
out="$("$SPECCHECK" specs/Unit 2>&1)"; printf '%s' "$out" | grep -q 'AC-3 não aparece em nenhuma tarefa' && ok || bad "spec-check: não acusou critério sem tarefa"

SONAR="$ROOT/skills/sonar-pr/scripts/sonar.sh"
mkdir -p "$TMP/sonar"
printf '{"projectStatus":{"status":"ERROR","conditions":[{"status":"ERROR","metricKey":"new_coverage","errorThreshold":"80","actualValue":"61.5"}]}}' > "$TMP/sonar/gate.json"
printf '{"issues":[{"rule":"typescript:S3358","severity":"MAJOR","component":"p:src/Home.tsx","line":42,"message":"Extract this nested ternary."},{"rule":"typescript:S3358","severity":"MAJOR","component":"p:src/List.tsx","line":18,"message":"Extract this nested ternary."}]}' > "$TMP/sonar/issues.json"
out="$("$SONAR" --from-dir "$TMP/sonar" 2>&1)"; code=$?
[ "$code" = 1 ] && ok || bad "sonar: gate com erro não retornou 1"
for needle in 'GATE: ERROR' 'new_coverage: atual 61.5 limite 80' 'typescript:S3358 (2x' 'src/Home.tsx:42'; do
  printf '%s' "$out" | grep -qF -- "$needle" && ok || bad "sonar: faltou $needle"
done
node -e 'const i=[];for(let n=0;n<120;n++)i.push({rule:"typescript:S1",severity:"MINOR",component:"p:src/F"+n+".ts",line:n,message:"m"});console.log(JSON.stringify({issues:i}))' > "$TMP/sonar/issues.json"
out="$("$SONAR" --from-dir "$TMP/sonar" 2>&1)"
printf '%s' "$out" | grep -q 'mais 41 linhas em .*issues.txt' && ok || bad "sonar: corte da lista sem contagem"
printf '{"projectStatus":{"status":"OK","conditions":[]}}' > "$TMP/sonar/gate.json"; printf '{"issues":[]}' > "$TMP/sonar/issues.json"
"$SONAR" --from-dir "$TMP/sonar" >/dev/null 2>&1 && ok || bad "sonar: gate OK não retornou 0"
( unset SONAR_TOKEN; "$SONAR" proj 1 >/dev/null 2>&1 ); [ $? = 3 ] && ok || bad "sonar: sem token deveria retornar 3"

STACK="$ROOT/skills/engenharia-frontend/scripts/stack.sh"
out="$("$STACK" "$REPO" 2>&1)"
printf '%s' "$out" | grep -q 'framework: react 1' && ok || bad "stack: não achou react"
printf '%s' "$out" | grep -q 'estilo: NÃO instalado' && ok || bad "stack: não marcou estilo ausente"

LOCALDIR="$TMP/local"
mkdir -p "$LOCALDIR/cartoes" "$TMP/run"
printf 't demo\n' > "$LOCALDIR/repos.txt"
printf '## Regras\n- demo\n' > "$LOCALDIR/cartoes/demo.md"
cd "$REPO" && git add -A . >/dev/null && git -c user.email=t@t -c user.name=t commit -qm "spec fixtures" >/dev/null
hook() {
  script="$1"; shift
  jq -n --arg c "$REPO" --arg m "${1:-}" '{session_id:"it",cwd:$c,prompt:"x",last_assistant_message:$m}' | AGENT_SKILLS_LOCAL="$LOCALDIR" XDG_RUNTIME_DIR="$TMP/run" "$ROOT/hooks/$script"
}
hook turn-start.sh >/dev/null
out="$(hook turn-end.sh "Nada mudou. Veja src/a.ts:1")"
[ -z "$out" ] && ok || bad "fim de turno: bloqueou turno sem mudança e com citação válida"
out="$(hook turn-end.sh "Veja src/inventado.ts:7")"
printf '%s' "$out" | jq -e '.decision == "block"' >/dev/null 2>&1 && ok || bad "fim de turno: não bloqueou citação inexistente"
hook turn-start.sh >/dev/null
printf "import x from 'ghost-package';\nexport const y = x;\n" > src/new.ts
out="$(hook turn-end.sh "Criei src/new.ts")"
printf '%s' "$out" | jq -e '.decision == "block"' >/dev/null 2>&1 && ok || bad "fim de turno: não bloqueou import inventado"
printf '%s' "$out" | jq -r '.reason' | grep -q 'ghost-package' && ok || bad "fim de turno: bloqueio sem citar o import inventado"
printf '%s' "$out" | jq -r '.reason' | grep -q 'src/new.ts' && ok || bad "fim de turno: bloqueio sem arquivo e linha"
out="$(hook turn-end.sh "Criei src/new.ts")"
printf '%s' "$out" | jq -e '.decision == null and (.systemMessage | contains("NÃO está validado"))' >/dev/null 2>&1 && ok || bad "fim de turno: falha sem mudança não bloqueia de novo nem avisa o usuário"
printf "import { a } from './a';\nexport const y = a;\n" > src/new.ts
out="$(hook turn-end.sh "Corrigi src/new.ts:1. Lint, tipos e testes: não verificado, o projeto não tem dependências instaladas.")"
printf '%s' "$out" | jq -e '.decision == "block"' >/dev/null 2>&1 && bad "fim de turno: bloqueou depois da correção: $(printf '%s' "$out" | jq -r '.reason' | head -n 3 | tr '\n' ' ')" || ok
rm -f src/new.ts

SS="$ROOT/hooks/session-start.sh"
out="$(jq -n --arg c "$REPO/src" '{session_id:"ss1",cwd:$c,hook_event_name:"SessionStart"}' | HOME="$TMP/home" AGENT_SKILLS_LOCAL="$LOCALDIR" XDG_RUNTIME_DIR="$TMP/run" "$SS")"
printf '%s' "$out" | jq -e '.hookSpecificOutput.hookEventName == "SessionStart" and (.hookSpecificOutput.additionalContext | contains("Cartão deste repositório"))' >/dev/null && ok || bad "session-start: não entregou o cartão"
out="$(jq -n --arg c "$REPO" '{session_id:"ss1",cwd:$c,hook_event_name:"UserPromptSubmit"}' | HOME="$TMP/home" AGENT_SKILLS_LOCAL="$LOCALDIR" XDG_RUNTIME_DIR="$TMP/run" "$SS")"
[ -z "$out" ] && ok || bad "session-start: repetiu o cartão na mesma sessão"
out="$(jq -n --arg c "$REPO" '{session_id:"ss2",cwd:$c,hook_event_name:"UserPromptSubmit"}' | HOME="$TMP/home" AGENT_SKILLS_LOCAL="$LOCALDIR" XDG_RUNTIME_DIR="$TMP/run" "$SS")"
printf '%s' "$out" | jq -e '.hookSpecificOutput.hookEventName == "UserPromptSubmit"' >/dev/null && ok || bad "session-start: sessão sem cartão não recebeu no primeiro pedido"
out="$(jq -n --arg c "$TMP" '{session_id:"ss3",cwd:$c,hook_event_name:"SessionStart"}' | HOME="$TMP/home" AGENT_SKILLS_LOCAL="$LOCALDIR" XDG_RUNTIME_DIR="$TMP/run" "$SS")"
[ -z "$out" ] && ok || bad "session-start: entregou cartão fora de repo conhecido"
[ -z "$(git -C "$REPO" status --porcelain --ignored | grep -i agents)" ] && ok || bad "session-start: escreveu dentro do repositório"

IH="$TMP/install-home" && mkdir -p "$IH/.codex"
HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/install.sh" >/dev/null 2>&1 && ok || bad "install: falhou em home limpa"
[ "$(ls "$IH/.codex/skills" 2>/dev/null | wc -l | tr -d ' ')" = "$(ls -d "$ROOT"/skills/*/ | wc -l | tr -d ' ')" ] && ok || bad "install: não ligou todas as skills em home limpa"
[ -f "$IH/.codex/hooks.json" ] && [ -L "$IH/.codex/AGENTS.md" ] && ok || bad "install: faltou hooks.json ou AGENTS.md"
[ -z "$(HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/install.sh" 2>&1 | grep -E '^(ligado|guardado|removido)')" ] && ok || bad "install: segunda execução mudou algo"
HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/uninstall.sh" >/dev/null 2>&1
[ -z "$(find "$IH" -type l)" ] && [ ! -f "$IH/.codex/hooks.json" ] && ok || bad "uninstall: sobrou link ou hooks.json"
printf '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"/outro/hook.sh"}]}]}}\n' > "$IH/.codex/hooks.json"
HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/install.sh" >/dev/null 2>&1 && ok || bad "install: falhou com hooks.json de terceiros"
jq -e '.hooks.Stop | length == 2 and (.[0].hooks[0].command == "/outro/hook.sh")' "$IH/.codex/hooks.json" >/dev/null 2>&1 && ok || bad "install: não manteve o hook de terceiros junto com os daqui"
jq -e '.hooks.SessionStart | length == 1' "$IH/.codex/hooks.json" >/dev/null 2>&1 && ok || bad "install: não juntou os hooks daqui"
HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" node "$ROOT/bin/install.mjs" --verificar >/dev/null 2>&1 && ok || bad "install --verificar: acusou problema logo depois de instalar"
[ -z "$(HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/install.sh" 2>&1 | grep -E '^(ligado|guardado|removido|hooks gravados)')" ] && ok || bad "install: segunda execução com hooks de terceiros mudou algo"
rm "$IH/.codex/AGENTS.md"
out="$(HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" node "$ROOT/bin/install.mjs" --verificar 2>&1)"
printf '%s' "$out" | grep -q 'AGENTS.md' && ok || bad "install --verificar: não acusou AGENTS.md ausente"
HOME="$IH" AGENT_SKILLS_LOCAL="$IH/none" bash "$ROOT/bin/uninstall.sh" >/dev/null 2>&1
jq -e '.hooks | keys == ["Stop"] and (.Stop | length == 1)' "$IH/.codex/hooks.json" >/dev/null 2>&1 && ok || bad "uninstall: apagou hook de terceiros ou deixou os daqui"
[ -z "$(find "$IH" -type l)" ] && ok || bad "uninstall: sobrou link com hooks de terceiros"

WS="$TMP/ws" && mkdir -p "$WS/packages/web/src" && cd "$WS" && git init -q
printf '{"name":"root","dependencies":{"react":"1"}}' > package.json
printf '{"name":"web","dependencies":{"dayjs":"1"}}' > packages/web/package.json
printf 'a\nb\nc\n' > packages/web/src/foo.ts
git add -A . && git -c user.email=t@t -c user.name=t commit -qm base >/dev/null
printf "import dayjs from 'dayjs';\nimport x from 'ghost-lib';\nexport const a = [dayjs, x];\n" > packages/web/src/a.ts && git add -A .
out="$(node "$DECIDE" check-imports --repo "$WS" 2>&1)"
printf '%s' "$out" | grep -q "'dayjs'" && bad "decide: import declarado no package.json do workspace acusado" || ok
printf '%s' "$out" | grep -q "'ghost-lib'" && ok || bad "decide: import inexistente em workspace não acusado"
out="$(node "$DECIDE" check-citations --repo "$WS" --response "veja web/src/foo.ts:2 e src/nada.ts:1" 2>&1)"
printf '%s' "$out" | grep -q 'web/src/foo.ts' && bad "decide: citação com caminho parcial correto acusada" || ok
printf '%s' "$out" | grep -q 'src/nada.ts' && ok || bad "decide: citação parcial inexistente não acusada"
TS="$TMP/ts" && mkdir -p "$TS" && printf '{"dependencies":{}}' > "$TS/package.json"
printf '{\n  "$schema": "https://json.schemastore.org/tsconfig", // x\n  "compilerOptions": {"strict": true, "strictNullChecks": false,},\n}\n' > "$TS/tsconfig.json"
"$ROOT/skills/engenharia-frontend/scripts/stack.sh" "$TS" 2>/dev/null | grep -q 'strictNullChecks=false' && ok || bad "stack: strictNullChecks false lido como ausente"

FULL="$TMP/full" && mkdir -p "$FULL/node_modules" "$FULL/src" "$FULL/scripts" && cd "$FULL" && git init -q
printf '{"name":"full-fixture","scripts":{"check-format":"sh fmt.sh","spec:coverage":"sh spec.sh"}}\n' > package.json
printf 'echo "[warn] src/old.ts"; echo "[warn] Code style issues found"; [ -f src/mine.ts ] && echo "[warn] src/mine.ts"; exit 1\n' > fmt.sh
printf 'echo "  no test yet: AC-5"; exit 1\n' > spec.sh
: > scripts/spec-coverage.mjs
printf 'export const old = 1;\n' > src/old.ts
git add -A . >/dev/null && git -c user.email=t@t -c user.name=t commit -qm base >/dev/null
VAL="$ROOT/skills/validar-mudanca/scripts/validate.sh"
printf 'export const other = 2;\n' > src/other.ts
out="$(AGENT_SKILLS_LOCAL="$TMP/none" "$VAL" full 2>&1)"
printf '%s' "$out" | grep -q '^OK     check-format (seus arquivos' && ok || bad "validate full: formato antigo acusado como falha"
printf '%s' "$out" | grep -q '^OK     spec:coverage (1 pend' && ok || bad "validate full: spec antiga acusada como falha"
printf '%s' "$out" | grep -q '^FALHA' && bad "validate full: falhou em repo com problemas só antigos" || ok
printf 'export const mine = 3;\n' > src/mine.ts
out="$(AGENT_SKILLS_LOCAL="$TMP/none" "$VAL" full 2>&1)"
printf '%s' "$out" | grep -q '^FALHA  check-format' && printf '%s' "$out" | grep -q 'src/mine.ts' && ok || bad "validate full: não acusou arquivo da mudança fora do formato"
printf '%s' "$out" | grep -q 'src/old.ts' && bad "validate full: listou arquivo antigo" || ok
rm -f src/mine.ts; mkdir -p specs && printf 'x\n' > specs/a.md
out="$(AGENT_SKILLS_LOCAL="$TMP/none" "$VAL" full 2>&1)"
printf '%s' "$out" | grep -q '^FALHA  spec:coverage' && ok || bad "validate full: spec alterada deveria manter a falha"
printf 'exit 1\n' > spec.sh; rm -rf specs
out="$(AGENT_SKILLS_LOCAL="$TMP/none" "$VAL" full 2>&1)"
printf '%s' "$out" | grep -q '^FALHA  spec:coverage' && ok || bad "validate full: erro sem pendência listada deveria falhar"

cat > "$TMP/guard.mjs" <<GUARD
import { isReadRequest as r } from '$ROOT/skills/deskcheck/lib/cdp.mjs';
const k = 'https://auth.example.com/realms/x';
const cases = [
  [r('POST', k + '/login-actions/authenticate?session_code=1', { resourceType: 'Document' }), true],
  [r('POST', k + '/protocol/openid-connect/token', { resourceType: 'XHR' }), true],
  [r('POST', k + '/broker/idp/endpoint', { resourceType: 'Document' }), true],
  [r('POST', k + '/login-actions/authenticate', { resourceType: 'XHR' }), false],
  [r('POST', k + '/protocol/openid-connect/registrations', { resourceType: 'Document' }), false],
  [r('DELETE', k + '/protocol/openid-connect/token', { resourceType: 'XHR' }), false],
  [r('PUT', 'https://auth.example.com/admin/realms/x/users/1', { resourceType: 'XHR' }), false],
  [r('POST', 'https://auth.example.com/realms/x/protocol/anything/write', { resourceType: 'XHR' }), false],
  [r('GET', 'https://api.example.com/x', {}), true],
  [r('POST', 'https://api.example.com/x', { resourceType: 'XHR' }), false],
];
process.exit(cases.filter(([got, want]) => got !== want).length);
GUARD
node "$TMP/guard.mjs" >/dev/null 2>&1 && ok || bad "deskcheck: guarda somente leitura liberou ou barrou o que não devia"
cat > "$TMP/write.mjs" <<WRITE
import { isWriteAllowedUrl as w } from '$ROOT/skills/deskcheck/lib/cdp.mjs';
const cases = [
  ['https://api.uat.example.com/x', true],
  ['https://app.dev.example.com.br/x', true],
  ['https://uat-example.com/x', false],
  ['https://dev.com/x', false],
  ['https://uat.com.br/x', false],
  ['https://api.example.com/x', false],
];
process.exit(cases.filter(([u, want]) => w(u) !== want).length);
WRITE
node "$TMP/write.mjs" >/dev/null 2>&1 && ok || bad "deskcheck: escrita liberada por nome de domínio registrável"

for f in "$ROOT"/bin/*.sh "$ROOT"/hooks/*.sh "$ROOT"/skills/*/scripts/*.sh; do bash -n "$f" 2>/dev/null && ok || bad "sintaxe: $f"; done
for f in "$ROOT"/skills/*/scripts/*.mjs; do node --check "$f" >/dev/null 2>&1 && ok || bad "sintaxe: $f"; done

echo "testes: $passed ok, $failed falhas"
[ "$failed" -eq 0 ]
