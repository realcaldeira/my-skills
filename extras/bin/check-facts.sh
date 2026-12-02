#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac

DIR="${1:?uso: check-facts.sh <pasta do repo> <arquivo.fatos>}"
FACTS="${2:?uso: check-facts.sh <pasta do repo> <arquivo.fatos>}"
failures=0
total=0

while IFS= read -r line || [ -n "$line" ]; do
  [ -z "$line" ] && continue
  verb="${line%% *}"
  rest="${line#* }"
  total=$((total + 1))
  ok=1
  case "$verb" in
    exists) [ -e "$DIR/$rest" ] || ok=0 ;;
    not-exists) [ ! -e "$DIR/$rest" ] || ok=0 ;;
    script) jq -e --arg s "$rest" '.scripts[$s] != null' "$DIR/package.json" >/dev/null 2>&1 || ok=0 ;;
    no-script) jq -e --arg s "$rest" '.scripts[$s] == null' "$DIR/package.json" >/dev/null 2>&1 || ok=0 ;;
    contains) file="${rest%% *}"; pattern="${rest#* }"; grep -qE -- "$pattern" "$DIR/$file" 2>/dev/null || ok=0 ;;
    not-contains) file="${rest%% *}"; pattern="${rest#* }"; [ -f "$DIR/$file" ] && ! grep -qE -- "$pattern" "$DIR/$file" || ok=0 ;;
    *) ok=0 ;;
  esac
  if [ "$ok" -eq 0 ]; then
    echo "FATO FALSO: $line"
    failures=$((failures + 1))
  fi
done < "$FACTS"

echo "fatos conferidos: $total, falsos: $failures"
[ "$failures" -eq 0 ]
