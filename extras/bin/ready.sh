#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
[ -f "$LOCAL/raizes.txt" ] || { echo "sem $LOCAL/raizes.txt: nada para conferir"; exit 2; }

printf '%-18s %-10s %-12s %-12s %s\n' "repo" "worktrees" "com cartão" "com deps" "validação"
while read -r base; do
  [ -d "$base" ] || continue
  for repo in "$base"/*/; do
    [ -d "$repo/.git" ] || continue
    key="$("$ROOT/bin/generate-card.sh" --key "$repo" 2>/dev/null)" || continue
    total=0
    cards=0
    deps=0
    kind="node"
    [ -f "$repo/package.json" ] || kind="dotnet"
    while read -r wt; do
      [ -d "$wt" ] || continue
      total=$((total + 1))
      "$ROOT/bin/generate-card.sh" "$wt" >/dev/null 2>&1 && cards=$((cards + 1))
      if [ "$kind" = "node" ]; then
        [ -d "$wt/node_modules" ] && deps=$((deps + 1))
      else
        [ -n "$(find "$wt" -maxdepth 4 -name project.assets.json -print -quit 2>/dev/null)" ] && deps=$((deps + 1))
      fi
    done < <(git -C "$repo" worktree list --porcelain | sed -n 's/^worktree //p')
    if [ "$deps" -eq "$total" ]; then
      level="completa"
    elif [ "$deps" -eq 0 ] && [ "$kind" = "dotnet" ]; then
      level="pacotes ainda não restaurados; o build vai tentar restaurar"
    elif [ "$deps" -eq 0 ]; then
      level="só regras do diff, imports e regras do repo"
    else
      level="completa em $deps de $total"
    fi
    printf '%-18s %-10s %-12s %-12s %s\n' "$key" "$total" "$cards" "$deps" "$level"
  done
done < "$LOCAL/raizes.txt"

echo
if [ -f "$HOME/.codex/hooks.json" ]; then
  echo "hooks: instalados em ~/.codex/hooks.json (confirme a aprovação em /hooks dentro do agente)"
else
  echo "hooks: NÃO instalados; rode node extras/instalar.mjs"
fi
if ls "${XDG_RUNTIME_DIR:-$HOME/.cache}/agent-skills-hooks"/payload-*.json >/dev/null 2>&1; then
  echo "hooks: já receberam chamada real do agente (há captura em disco)"
else
  echo "hooks: nenhuma chamada real capturada ainda (crie o arquivo DEBUG_CAPTURE para conferir)"
fi
[ -n "${SONAR_TOKEN:-}" ] && echo "sonar: SONAR_TOKEN definido" || echo "sonar: SONAR_TOKEN ausente; a skill usa o log do CI ou o painel do PR"
command -v jq >/dev/null 2>&1 && echo "jq: ok" || echo "jq: NÃO encontrado (os hooks e o sonar.sh precisam dele)"
exit 0
