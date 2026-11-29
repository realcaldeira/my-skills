#!/usr/bin/env bash
set -uo pipefail
BASE="${1:-HEAD}"
git rev-parse --show-toplevel >/dev/null 2>&1 || { echo "rode dentro de um repositório git"; exit 2; }

added="$({
  git -c core.quotePath=false diff "$BASE" -U0 --no-color --src-prefix=a/ --dst-prefix=b/ 2>/dev/null | awk '
    /^\+\+\+ b\// { file = substr($0, 7); sub(/\t$/, "", file); next }
    /^\+\+\+ \/dev\/null/ { file = ""; next }
    /^@@ / { split($3, p, ","); n = substr(p[1], 2) + 0; next }
    /^\+/ { if (file != "") print file ":" n ":" substr($0, 2); n++ }
  '
  git ls-files --others --exclude-standard 2>/dev/null | while IFS= read -r f; do
    [ -f "$f" ] && awk -v file="$f" '{ print file ":" NR ":" $0 }' "$f"
  done
} | grep -E '^[^:]+\.(css|scss|sass|less|tsx|ts|jsx|js):' | grep -vE '^[^:]+\.(test|spec|stories)\.' | grep -vE '^[^:]*(tokens|theme)[^:/]*\.(json|ts|css|scss):' || true)"

colors="$(printf '%s\n' "$added" | grep -E ':[0-9]+:.*(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\()' | grep -vE 'var\(--[^)]*\)[[:space:]]*;?[[:space:]]*$' | cut -c1-170 || true)"
sizes="$(printf '%s\n' "$added" | grep -E ':[0-9]+:.*(margin|padding|gap|font-size|line-height|border-radius|letter-spacing|width|height|top|left|right|bottom|inset)[a-zA-Z-]*[[:space:]]*:[[:space:]]*[^;]*[0-9](px|rem|em|ch|vh|vw|vmin|vmax|svh|lvh|dvh|svw|lvw|dvw|cqw|cqh|cqi|cqb)\b' | grep -vE ':[[:space:]]*(0|1px|100%)[[:space:]]*;' | cut -c1-170 || true)"
unitless="$(printf '%s\n' "$added" | grep -E ':[0-9]+:.*(line-height|font-weight|z-index|lineHeight|fontWeight|zIndex)[[:space:]]*:[[:space:]]*[0-9.]+[[:space:]]*[;,]?[[:space:]]*(/[*/].*)?$' | cut -c1-170 || true)"
fonts="$(printf '%s\n' "$added" | grep -E ':[0-9]+:.*(font-family|fontFamily)[[:space:]]*:' | grep -vE 'var\(|theme' | cut -c1-170 || true)"

code=0
report() {
  [ -n "$2" ] || return 0
  code=1
  echo "VALOR CRU  $1 ($(printf '%s\n' "$2" | wc -l | tr -d ' ')):"
  printf '%s\n' "$2" | head -n 15 | sed 's/^/  /'
}
report "cor fora de token" "$colors"
report "medida fora de token" "$sizes"
report "fonte fora de token" "$fonts"
report "altura de linha, peso ou camada fora de token" "$unitless"
if [ "$code" -eq 0 ]; then
  echo "RESULTADO: OK, nenhuma cor, medida ou fonte crua nas linhas adicionadas"
else
  echo "RESULTADO: REVISAR. Troque cada valor pelo token do design system, ou diga por que não existe token."
fi
exit "$code"
