#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac
usage() {
  echo "uso: sonar.sh <projectKey> <numero-do-pr> [host]"
  echo "     sonar.sh --from-dir <pasta com gate.json, issues.json, hotspots.json, measures.json>"
  exit 2
}
command -v jq >/dev/null 2>&1 || { echo "jq não encontrado"; exit 2; }
[ $# -ge 2 ] || usage

if [ "$1" = "--from-dir" ]; then
  DIR="$2"
  [ -d "$DIR" ] || usage
else
  KEY="$1"
  PR="$2"
  HOST="${3:-${SONAR_HOST_URL:-https://sonarcloud.io}}"
  [ -n "${SONAR_TOKEN:-}" ] || { echo "NÃO VERIFICADO  SONAR_TOKEN ausente no ambiente. Use o log do CI, o painel do PR ou peça as issues ao usuário."; exit 3; }
  DIR="$(mktemp -d "${TMPDIR:-/tmp}/sonar.XXXXXX")"
  fetch() {
    http="$(curl -sS -o "$DIR/$1.json" -w '%{http_code}' -u "$SONAR_TOKEN:" "$HOST/api/$2" 2>/dev/null || echo 000)"
    [ "$http" = "200" ] || { echo "NÃO VERIFICADO  $1: HTTP $http em $HOST/api/${2%%\?*}"; rm -f "$DIR/$1.json"; }
  }
  fetch gate "qualitygates/project_status?projectKey=$KEY&pullRequest=$PR"
  fetch issues "issues/search?componentKeys=$KEY&pullRequest=$PR&resolved=false&ps=500"
  fetch hotspots "hotspots/search?projectKey=$KEY&pullRequest=$PR&status=TO_REVIEW&ps=500"
  fetch measures "measures/component?component=$KEY&pullRequest=$PR&metricKeys=new_coverage,new_duplicated_lines_density,new_violations,new_lines_to_cover,new_uncovered_lines"
  echo "painel: $HOST/dashboard?id=$KEY&pullRequest=$PR"
fi

failed=0
if [ -f "$DIR/gate.json" ]; then
  gate="$(jq -r '.projectStatus.status // "?"' "$DIR/gate.json")"
  echo "GATE: $gate"
  [ "$gate" = "OK" ] || failed=1
  jq -r '.projectStatus.conditions[]? | select(.status != "OK") | "  FALHOU \(.metricKey): atual \(.actualValue // "?") limite \(.errorThreshold // "?")"' "$DIR/gate.json"
fi
if [ -f "$DIR/measures.json" ]; then
  jq -r '.component.measures[]? | "MEDIDA \(.metric): \(.period.value // .periods[0].value // .value // "?")"' "$DIR/measures.json"
fi
if [ -f "$DIR/issues.json" ]; then
  total="$(jq -r '.issues | length' "$DIR/issues.json")"
  echo "ISSUES: $total"
  jq -r '.issues | group_by(.rule) | sort_by(-length)[] | "  REGRA \(.[0].rule) (\(length)x, \(.[0].severity // .[0].impacts[0].severity // "?"))", (.[] | "    \(.component | sub("^[^:]*:"; "")):\(.line // 0) \(.message)")' "$DIR/issues.json" | cut -c1-200 > "$DIR/issues.txt"
  head -n 80 "$DIR/issues.txt"
  lines="$(wc -l < "$DIR/issues.txt" | tr -d ' ')"
  [ "$lines" -gt 80 ] && echo "  ... mais $((lines - 80)) linhas em $DIR/issues.txt; corrija as regras acima e rode de novo"
fi
if [ -f "$DIR/hotspots.json" ]; then
  echo "HOTSPOTS: $(jq -r '.hotspots | length' "$DIR/hotspots.json")"
  jq -r '.hotspots[]? | "  \(.component | sub("^[^:]*:"; "")):\(.line // 0) [\(.vulnerabilityProbability // "?") \(.securityCategory // "?")] \(.message)"' "$DIR/hotspots.json" | cut -c1-200 | head -n 20
fi
if [ ! -f "$DIR/gate.json" ] && [ ! -f "$DIR/issues.json" ]; then
  echo "RESULTADO: NADA VERIFICADO"
  exit 3
fi
if [ "$failed" -eq 0 ]; then echo "RESULTADO: GATE OK"; else echo "RESULTADO: GATE FALHOU. Corrija regra a regra, sem silenciar."; fi
exit "$failed"
