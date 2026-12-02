#!/usr/bin/env bash
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
. "$HERE/state.sh"
MAX_ATTEMPTS=3

input="$(cat)"
save_payload fim "$input"
cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
session="$(clear_session "$(printf '%s' "$input" | jq -r '.session_id // "sem-sessao"' 2>/dev/null)")"
[ -n "$cwd" ] && cd "$cwd" 2>/dev/null || exit 0
top="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$top"
"$ROOT/bin/generate-card.sh" --key "$top" >/dev/null 2>&1 || exit 0

d="$(state_dir)" || exit 0
last_message="$(printf '%s' "$input" | jq -r '.last_assistant_message // ""' 2>/dev/null)"
response_file="$d/$session.resp"
printf '%s' "$last_message" > "$response_file"

DECIDE="$ROOT/auditar-assertividade/decide.mjs"

if printf '%s' "$last_message" | grep -qiE "(quer|deseja|gostaria) que eu (continue|siga|prossiga)|posso (seguir|continuar|prosseguir)|(want|like) me to (continue|proceed|keep going)|shall i (continue|proceed)" && ! printf '%s' "$last_message" | grep -q 'Parei porque:'; then
  stops="$(cat "$d/$session.stops" 2>/dev/null || echo 0)"
  if [ "$stops" -lt 2 ]; then
    echo $((stops + 1)) > "$d/$session.stops"
    jq -n --arg r "Você terminou perguntando se pode continuar. Pedido de fazer é pedido de terminar: continue a tarefa agora, até o fim, incluindo validação e teste em tela se o pedido citou tela. Só pare por dado que não existe no repositório, o mesmo erro duas vezes ou gravação fora da máquina sem pedido; nesse caso, escreva uma linha começando com \"Parei porque:\" e o motivo." '{decision: "block", reason: $r}'
    exit 0
  fi
fi

code_excerpts() {
  refs="$(printf '%s\n' "$1" | grep -oE '[A-Za-z0-9_@./-]+\.(ts|tsx|js|jsx|mjs|cjs|cs)[:(][0-9]+' | sed -E 's/[:(]([0-9]+)$/ \1/' | awk '!seen[$0]++' | head -n 3)"
  [ -n "$refs" ] || return 0
  excerpts="$(printf '%s\n' "$refs" | while read -r ref_file ref_line; do
    ref_file="${ref_file#"$top"/}"
    [ -f "$ref_file" ] || continue
    [ "$ref_line" -ge 1 ] && [ "$ref_line" -le "$(awk 'END { print NR }' "$ref_file")" ] || continue
    from=$((ref_line > 3 ? ref_line - 3 : 1))
    printf -- '--- %s\n' "$ref_file"
    awk -v a="$from" -v b="$((ref_line + 3))" -v t="$ref_line" 'NR >= a && NR <= b { printf "%s%d: %s\n", (NR == t ? ">" : " "), NR, substr($0, 1, 160) }' "$ref_file"
  done)"
  [ -n "$excerpts" ] || return 0
  printf '\n\nTrechos do código nos pontos do erro (não precisa abrir de novo):\n%s' "$excerpts"
}

check_citations() {
  [ -f "$DECIDE" ] || return 0
  [ -n "$last_message" ] || return 0
  decision_out="$(node "$DECIDE" check-citations --repo "$top" --response-file "$response_file" 2>&1)"
  decision_code=$?
  if [ "$decision_code" -ne 0 ]; then
    warnings="$(cat "$d/$session.warnings" 2>/dev/null || echo 0)"
    if [ "$warnings" -lt 2 ]; then
      echo $((warnings + 1)) > "$d/$session.warnings"
      jq -n --arg r "O motor local de assertividade detectou citação de arquivo ou linha inexistente na sua resposta. Confira os caminhos e linhas reais no repositório e reescreva a resposta sem inventar referências:

$decision_out" '{decision: "block", reason: $r}'
      exit 0
    fi
  fi
  return 0
}

current="$(repo_state)"
[ -f "$d/$session.base" ] || { echo "$current" > "$d/$session.base"; check_citations; exit 0; }
if [ "$current" = "$(cat "$d/$session.base")" ]; then
  check_citations
  exit 0
fi
if [ -f "$d/$session.ok" ] && [ "$current" = "$(cat "$d/$session.ok")" ]; then
  check_citations
  exit 0
fi

if [ -f "$d/$session.failed" ] && [ "$current" = "$(cat "$d/$session.failed")" ]; then
  jq -n '{systemMessage: "A validação automática falhou e nada mudou desde então. O trabalho NÃO está validado."}'
  exit 0
fi
attempts="$(cat "$d/$session.attempts" 2>/dev/null || echo 0)"
if [ "$attempts" -ge "$MAX_ATTEMPTS" ]; then
  jq -n --arg m "A validação automática continuou falhando depois de $MAX_ATTEMPTS tentativas. O trabalho NÃO está validado." '{systemMessage: $m}'
  exit 0
fi

output="$("$ROOT/validar-mudanca/validate.sh" quick 2>&1)"
code=$?
if [ "$code" -eq 0 ] || [ "$code" -eq 2 ]; then
  if [ -f "$DECIDE" ]; then
    decision_out="$(node "$DECIDE" evaluate-turn --repo "$top" --response-file "$response_file" 2>&1)"
    decision_code=$?
    if [ "$decision_code" -ne 0 ]; then
      echo $((attempts + 1)) > "$d/$session.attempts"
      jq -n --arg r "O motor local de assertividade bloqueou o encerramento por risco objetivo de alucinação (citação inexistente, import fantasma ou higiene crítica). Corrija os itens abaixo e finalize novamente:

$decision_out$(code_excerpts "$decision_out")" '{decision: "block", reason: $r}'
      exit 0
    fi
  fi
  pending="$(printf '%s\n' "$output" | grep -E '^NÃO VERIFICADO|NADA VALIDADO' | head -n 6)"
  if [ -n "$pending" ] && ! printf '%s' "$last_message" | grep -qiE 'n[ãa]o (foi )?(verificad|validad)|sem valida' && [ "$(cat "$d/$session.warnings" 2>/dev/null || echo 0)" -lt 2 ]; then
    echo $(( $(cat "$d/$session.warnings" 2>/dev/null || echo 0) + 1 )) > "$d/$session.warnings"
    jq -n --arg r "Sua resposta não disse ao usuário o que ficou SEM verificar. Reescreva a resposta final citando, com estas palavras, o que não foi verificado:
$pending" '{decision: "block", reason: $r}'
    exit 0
  fi
  echo "$current" > "$d/$session.ok"
  exit 0
fi

echo $((attempts + 1)) > "$d/$session.attempts"
echo "$current" > "$d/$session.failed"
insistence=""
if [ "$attempts" -ge 1 ]; then
  insistence=" Esta já é a tentativa $((attempts + 1)): a correção anterior não resolveu. Não repita a mesma ideia. Abra o arquivo na linha indicada, leia o tipo ou a função envolvida e escreva a causa antes de editar. Se não souber a causa, pare e mostre o erro ao usuário."
fi
reason="A validação automática da sua mudança falhou. Antes de editar, escreva uma linha com a causa e a correção. Corrija exatamente o que está listado e termine de novo. Não desligue regra, não baixe limiar e não diga que passou.$insistence

$(printf '%s\n' "$output" | head -n 20)$(code_excerpts "$output")"
jq -n --arg r "$reason" '{decision: "block", reason: $r}'
exit 0
