#!/usr/bin/env bash
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/.."

PATTERN='gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{30,}|AIza[0-9A-Za-z_-]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.|-----BEGIN [A-Z ]*PRIVATE KEY-----|_authToken=[^$ ]{8,}|_auth=[^$ ]{8,}|(SONAR_TOKEN|AZURE_DEVOPS_EXT_PAT|NPM_TOKEN|REGISTRY_TOKEN|API_KEY|CLIENT_SECRET)=["'"'"']?[A-Za-z0-9+/_=-]{16,}|squ_[a-f0-9]{30,}|[a-z0-9]{52}'

findings="$( { git ls-files -co --exclude-standard 2>/dev/null || find . -type f -not -path './.git/*'; } | grep -v '^bin/scan-secrets.sh$' | tr '\n' '\0' | xargs -0 grep -nIE "$PATTERN" 2>/dev/null | cut -d: -f1,2 | sed 's/$/: valor omitido/')"

files="$( { git ls-files -co --exclude-standard 2>/dev/null || find . -type f -not -path './.git/*'; } | grep -iE '(^|/)(\.env(\..*)?|\.npmrc|auth\.json|cypress\.env\.json|.*\.pem|.*\.key|id_rsa.*)$' | grep -v '\.example$\|\.sample')"

LOCAL="${AGENT_SKILLS_LOCAL:-$HOME/.config/agent-skills}"
forbidden=""
if [ -f "$LOCAL/termos-proibidos.txt" ]; then
  forbidden="$( { git ls-files -co --exclude-standard 2>/dev/null || find . -type f -not -path './.git/*'; } | tr '\n' '\0' | xargs -0 grep -nIiE -f "$LOCAL/termos-proibidos.txt" 2>/dev/null | cut -d: -f1,2)"
fi

if [ -n "$findings" ] || [ -n "$files" ] || [ -n "$forbidden" ]; then
  echo "BLOQUEADO: possível segredo"
  [ -n "$findings" ] && echo "$findings"
  [ -n "$files" ] && echo "arquivo proibido: $files"
  [ -n "$forbidden" ] && echo "termo proibido:" && echo "$forbidden"
  exit 1
fi
echo "sem segredo nem termo proibido"
