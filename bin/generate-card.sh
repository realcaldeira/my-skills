#!/usr/bin/env bash
set -euo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac

LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
KEY_ONLY=0
if [ "${1:-}" = "--key" ]; then
  KEY_ONLY=1
  shift
fi
DIR="${1:-$PWD}"

name=""
if [ -f "$DIR/package.json" ]; then
  name="$(jq -r '.name // ""' "$DIR/package.json")"
else
  name="$(cd "$DIR" && ls *.slnx *.sln 2>/dev/null | head -n 1 || true)"
fi
[ -n "$name" ] && [ -f "$LOCAL/repos.txt" ] || exit 3
key="$(awk -v n="$name" '$1 == n { print $2 }' "$LOCAL/repos.txt" | head -n 1)"
[ -n "$key" ] && [ -f "$LOCAL/cartoes/$key.md" ] || exit 3
if [ "$KEY_ONLY" -eq 1 ]; then
  echo "$key"
  exit 0
fi

echo "# Cartão do repo: $name"
echo
echo "Este arquivo vale mais que README e AGENTS.md versionados. Siga só o que está aqui e o que você conferir no código."

if [ -f "$DIR/package.json" ]; then
  manager="npm"
  top="$(git -C "$DIR" rev-parse --show-toplevel 2>/dev/null || echo "$DIR")"
  { [ -f "$DIR/yarn.lock" ] || [ -f "$top/yarn.lock" ]; } && manager="yarn"
  { [ -f "$DIR/pnpm-lock.yaml" ] || [ -f "$top/pnpm-lock.yaml" ]; } && manager="pnpm"
  echo
  echo "## Scripts que existem (package.json)"
  jq -r --arg g "$manager" '.scripts // {} | to_entries[] | "- `\($g) run \(.key)`: \(.value | if length > 90 then .[0:90] + "..." else . end)"' "$DIR/package.json"
  echo
  echo "Não existe nenhum outro script. Gerenciador: $manager."
  versions="$(jq -r '
    ((.dependencies // {}) + (.devDependencies // {})) as $d
    | ["react","vue","@angular/core","next","typescript","vite","@rsbuild/core","webpack","jest","vitest","cypress","@playwright/test","eslint","prettier"]
    | map(select($d[.] != null) | "\(.) \($d[.])") | join(", ")' "$DIR/package.json")"
  if [ -n "$versions" ]; then
    echo
    echo "## Versões"
    echo "$versions"
  fi
fi

if [ -d "$DIR/src" ]; then
  echo
  echo "## Pastas que existem em src/"
  (cd "$DIR/src" && ls -d */ 2>/dev/null | tr -d '/' | tr '\n' ' ')
  echo
  echo "Não existe nenhuma outra pasta em src/. Não crie pasta nova no primeiro nível sem pedir."
fi

echo
cat "$LOCAL/cartoes/$key.md"
