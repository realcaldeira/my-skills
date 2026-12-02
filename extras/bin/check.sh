#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
CARD_FILE="AGENTS.override.md"
failures=0

warn() {
  echo "PROBLEMA: $1"
  failures=$((failures + 1))
}

check_skill() {
  folder="${1%/}"
  name="$(basename "$folder")"
  file="$folder/SKILL.md"
  declared="$(sed -n 's/^name: *//p' "$file" | tr -d '\r' | head -n 1)"
  [ "$declared" = "$name" ] || warn "$name: campo name ($declared) diferente da pasta"
  echo "$name" | grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$' || warn "$name: nome fora do padrão (minúsculas, números e hífens)"
  [ "${#name}" -le 64 ] || warn "$name: nome com mais de 64 caracteres"
  description="$(sed -n 's/^description: *//p' "$file" | tr -d '\r' | head -n 1)"
  [ -n "$description" ] || warn "$name: sem description"
  [ "${#description}" -le 1024 ] || warn "$name: description com ${#description} caracteres (limite 1024)"
  lines="$(wc -l < "$file" | tr -d ' ')"
  [ "$lines" -le 500 ] || warn "$name: SKILL.md com $lines linhas (limite 500)"
}

for folder in "$REPO"/skills/*/; do
  name="$(basename "$folder")"
  [ -f "$folder/SKILL.md" ] || { warn "skill sem SKILL.md: $name"; continue; }
  check_skill "$folder"
done
if [ -d "$LOCAL/skills" ]; then
  for folder in "$LOCAL"/skills/*/; do
    [ -f "$folder/SKILL.md" ] && check_skill "$folder"
  done
fi

if command -v node >/dev/null 2>&1; then
  installed="$(node "$ROOT/instalar.mjs" --verificar 2>&1)"
  if [ -n "$installed" ]; then
    printf '%s\n' "$installed"
    failures=$((failures + $(printf '%s\n' "$installed" | grep -c '^PROBLEMA')))
  fi
else
  warn "falta a ferramenta node"
fi
lines="$(wc -l < "$REPO/regras/AGENTS.md" | tr -d ' ')"
[ "$lines" -le 55 ] || warn "regras/AGENTS.md com $lines linhas (limite 55)"
if [ -d "$LOCAL/cartoes" ]; then
  for c in "$LOCAL"/cartoes/*.md; do
    lines="$(wc -l < "$c" | tr -d ' ')"
    [ "$lines" -le 80 ] || warn "cartão $(basename "$c") com $lines linhas (limite 80)"
  done
fi

if [ -f "$ROOT/auditar-assertividade/decide.mjs" ]; then
  node --check "$ROOT/auditar-assertividade/decide.mjs" >/dev/null 2>&1 || warn "erro de sintaxe em extras/auditar-assertividade/decide.mjs"
fi

total=0
facts=0
if [ -f "$LOCAL/raizes.txt" ]; then
  while read -r root; do
    [ -d "$root" ] || continue
    for repo in "$root"/*/; do
      [ -d "$repo/.git" ] || continue
      key="$("$ROOT/bin/generate-card.sh" --key "$repo" 2>/dev/null)" || continue
      if [ -f "$LOCAL/fatos/$key.fatos" ]; then
        output="$("$ROOT/bin/check-facts.sh" "${repo%/}" "$LOCAL/fatos/$key.fatos")" || warn "cartão $key afirma algo que o código desmente: $(echo "$output" | grep "FATO FALSO" | tr '\n' ';')"
        facts=$((facts + $(echo "$output" | sed -n 's/^fatos conferidos: \([0-9]*\).*/\1/p')))
      else
        warn "cartão $key sem arquivo de fatos ($LOCAL/fatos/$key.fatos)"
      fi
      [ -f "$LOCAL/cards-in-repos" ] || continue
      while read -r wt; do
        [ -d "$wt" ] || continue
        expected="$("$ROOT/bin/generate-card.sh" "$wt" 2>/dev/null)" || continue
        total=$((total + 1))
        if [ ! -f "$wt/$CARD_FILE" ]; then
          warn "sem cartão: $wt"
        elif [ "$expected" != "$(cat "$wt/$CARD_FILE")" ]; then
          warn "cartão defasado: $wt"
        fi
        [ -z "$(git -C "$wt" status --porcelain -- "$CARD_FILE" 2>/dev/null)" ] || warn "cartão aparece no git status: $wt"
      done < <(git -C "$repo" worktree list --porcelain | sed -n 's/^worktree //p')
    done
  done < "$LOCAL/raizes.txt"
fi

echo "worktrees com cartão conferidos: $total"
echo "fatos dos cartões conferidos no código: $facts"
if [ "$failures" -gt 0 ]; then
  echo "$failures problema(s). Rode node extras/instalar.mjs para corrigir links e cartões."
  exit 1
fi
echo "tudo certo"
