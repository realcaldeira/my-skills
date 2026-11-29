#!/usr/bin/env bash
command -v node >/dev/null 2>&1 || { echo "falta a ferramenta node (no macOS: brew install node; no Linux: sudo apt install nodejs)"; exit 1; }
exec node "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/install.mjs" "$@"
