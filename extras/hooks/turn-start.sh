#!/usr/bin/env bash
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$HERE/state.sh"

input="$(cat)"
save_payload inicio "$input"
cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
session="$(clear_session "$(printf '%s' "$input" | jq -r '.session_id // "sem-sessao"' 2>/dev/null)")"
[ -n "$cwd" ] && cd "$cwd" 2>/dev/null || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$top"
d="$(state_dir)" || exit 0
repo_state > "$d/$session.base"
echo 0 > "$d/$session.attempts"
echo 0 > "$d/$session.warnings"
rm -f "$d/$session.failed"
exit 0
