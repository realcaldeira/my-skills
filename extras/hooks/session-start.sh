#!/usr/bin/env bash
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
. "$HERE/state.sh"

input="$(cat)"
save_payload sessao "$input"
cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
event="$(printf '%s' "$input" | jq -r '.hook_event_name // "SessionStart"' 2>/dev/null)"
session="$(clear_session "$(printf '%s' "$input" | jq -r '.session_id // "sem-sessao"' 2>/dev/null)")"
[ -n "$cwd" ] && cd "$cwd" 2>/dev/null || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
[ -f "$top/AGENTS.override.md" ] && exit 0
card="$("$ROOT/bin/generate-card.sh" "$top" 2>/dev/null)" || exit 0
[ -n "$card" ] || exit 0
d="$(state_dir)" || d=""
if [ "$event" = "UserPromptSubmit" ]; then
  [ -n "$d" ] && [ -f "$d/$session.card" ] && exit 0
fi
[ -n "$d" ] && : > "$d/$session.card"
jq -n --arg e "$event" --arg c "$card" '{hookSpecificOutput: {hookEventName: $e, additionalContext: ("Cartão deste repositório (fatos conferidos no código; vale acima do README e do AGENTS.md versionados):\n\n" + $c)}}'
