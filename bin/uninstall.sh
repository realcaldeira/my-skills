#!/usr/bin/env bash
command -v node >/dev/null 2>&1 || { echo "falta a ferramenta node"; exit 1; }
exec node "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/install.mjs" --remover
