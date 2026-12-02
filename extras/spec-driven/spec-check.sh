#!/usr/bin/env bash
set -uo pipefail
UNIT="${1:-}"
[ -n "$UNIT" ] && [ -d "$UNIT" ] || { echo "uso: spec-check.sh <specs/Unidade>"; exit 2; }
SPEC="$UNIT/spec.md"
[ -f "$SPEC" ] || { echo "FALHA  $SPEC não existe"; echo "RESULTADO: FALHOU"; exit 1; }
ROOT="$(git -C "$UNIT" rev-parse --show-toplevel 2>/dev/null || pwd)"
failed=0
fail() { echo "FALHA  $1"; failed=1; }
note() { echo "AVISO  $1"; }

status="$(grep -iE '^\|[[:space:]]*\*\*Status\*\*' "$SPEC" | head -n 1 | sed -E 's/^\|[^|]*\|[[:space:]]*//; s/[[:space:]]*\|[[:space:]]*$//' | tr '[:upper:]' '[:lower:]')"
case "$status" in
  draft|ready|"in progress"|done) echo "status: $status" ;;
  "") fail "linha Status não encontrada em $SPEC" ;;
  *) fail "Status inválido: '$status' (use draft, ready, in progress ou done)" ;;
esac

all_acs="$(grep -oE '^[[:space:]]*[-*] \*\*AC-[0-9]+:?\*\*:?.*' "$SPEC" | sed -E 's/^[[:space:]]*[-*] /- /' || true)"
active="$(printf '%s\n' "$all_acs" | grep -vE '^- \*\*AC-[0-9]+:?\*\*:?[[:space:]]*~~|\[deferred' | grep -oE 'AC-[0-9]+' | sort -t- -k2 -n -u || true)"
total="$(printf '%s\n' "$all_acs" | grep -c 'AC-' || true)"
active_count="$(printf '%s\n' "$active" | grep -c 'AC-' || true)"
echo "critérios: $total no total, $active_count ativos"
[ "$total" -gt 0 ] || fail "nenhum critério no formato '- **AC-n** ...' (ou '* **AC-n:** ...') em $SPEC"

open_questions="$(grep -n 'NEEDS CLARIFICATION' "$SPEC" | cut -c1-140 || true)"
if [ -n "$open_questions" ]; then
  count="$(printf '%s\n' "$open_questions" | wc -l | tr -d ' ')"
  if [ "$status" = "ready" ] || [ "$status" = "in progress" ] || [ "$status" = "done" ]; then
    fail "$count pergunta(s) aberta(s) com status '$status':"
  else
    note "$count pergunta(s) aberta(s):"
  fi
  printf '%s\n' "$open_questions" | awk -v pre="  $SPEC:" '{ print pre $0 }'
fi

if [ "$status" != "draft" ] && [ -n "$status" ]; then
  [ -f "$UNIT/plan.md" ] || fail "$UNIT/plan.md não existe e o status já é '$status'"
  [ -f "$UNIT/tasks.md" ] || fail "$UNIT/tasks.md não existe e o status já é '$status'"
fi

if [ -f "$UNIT/tasks.md" ]; then
  for ac in $active; do
    grep -qE "\b$ac\b" "$UNIT/tasks.md" || fail "$ac não aparece em nenhuma tarefa de $UNIT/tasks.md"
  done
  pending="$(grep -nE '^[[:space:]]*- \[ \]' "$UNIT/tasks.md" | cut -c1-120 || true)"
  if [ -n "$pending" ] && [ "$status" = "done" ]; then
    fail "tarefas abertas com status 'done':"
    printf '%s\n' "$pending" | awk -v pre="  $UNIT/tasks.md:" '{ print pre $0 }'
  fi
fi

if [ "$status" = "in progress" ] || [ "$status" = "done" ]; then
  scope="$(grep -iE '^\|[[:space:]]*\*\*Scope\*\*' "$SPEC" | head -n 1 | grep -oE '`[^`]+`' | tr -d '`' || true)"
  search=""
  for path in $scope; do
    [ -e "$ROOT/$path" ] && search="$search $ROOT/$path"
  done
  [ -n "$search" ] || { search="$ROOT/src"; note "Scope sem pasta existente; procurando testes em src/"; }
  unit_name="$(basename "$UNIT")"
  for ac in $active; do
    hit="$(grep -rlE "\[($unit_name/)?$ac\]" $search --include='*.test.*' --include='*.spec.*' --include='*.cy.*' 2>/dev/null | head -n 1 || true)"
    if [ -z "$hit" ]; then
      if [ "$status" = "done" ]; then fail "$ac sem teste marcado [$ac] no escopo"; else note "$ac ainda sem teste marcado [$ac]"; fi
    fi
  done
fi

if [ "$failed" -eq 0 ]; then echo "RESULTADO: OK"; else echo "RESULTADO: FALHOU. Corrija a spec antes de seguir para a próxima fase."; fi
exit "$failed"
