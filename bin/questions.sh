#!/usr/bin/env bash
set -euo pipefail
LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
FILE="$LOCAL/questionario/${1:-}.md"
if [ ! -f "$FILE" ]; then
  echo "uso: questions.sh <chave> [answers]"
  ls "$LOCAL/questionario" 2>/dev/null | sed 's/\.md$//'
  exit 2
fi
if [ "${2:-}" = "answers" ]; then
  sed -n '/^# Gabarito/,$p' "$FILE" | sed '1d'
else
  sed -n '/^# Perguntas/,/^# Gabarito/p' "$FILE" | sed '1d;$d'
fi
