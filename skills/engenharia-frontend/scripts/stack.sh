#!/usr/bin/env bash
set -uo pipefail
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac
DIR="${1:-.}"
PKG="$DIR/package.json"
[ -f "$PKG" ] || { echo "sem package.json em $DIR"; exit 2; }
command -v jq >/dev/null 2>&1 || { echo "jq não encontrado"; exit 2; }

deps="$(jq -r '[(.dependencies // {}), (.devDependencies // {}), (.peerDependencies // {})] | add | to_entries[] | "\(.key) \(.value)"' "$PKG")"

pick() {
  label="$1"
  shift
  found=""
  for pattern in "$@"; do
    hit="$(printf '%s\n' "$deps" | grep -E "^$pattern " | head -n 4 | tr '\n' ';' | sed 's/;$//; s/;/, /g')"
    [ -n "$hit" ] && found="${found:+$found, }$hit"
  done
  if [ -n "$found" ]; then
    echo "$label: $found"
  else
    echo "$label: NÃO instalado"
  fi
}

echo "pacote: $(jq -r '.name // "?"' "$PKG")"
pick "framework" 'react' 'vue' '@angular/core' 'svelte' 'solid-js' 'next' 'nuxt'
pick "build" 'vite' '@rsbuild/core' 'webpack' '@rspack/core' 'esbuild' 'rollup' 'parcel'
pick "estilo" 'styled-components' '@emotion/styled' '@emotion/react' '@stitches/react' 'tailwindcss' 'sass' '@vanilla-extract/css' 'styled-jsx'
pick "componentes" '@mui/material' 'antd' '@chakra-ui/react' '@radix-ui/[a-z-]+' '@headlessui/react' '@mantine/core'
pick "dados do servidor" '@tanstack/react-query' 'swr' '@apollo/client' 'urql' '@reduxjs/toolkit'
pick "estado" '@reduxjs/toolkit' 'redux' 'zustand' 'jotai' 'mobx' 'recoil' 'pinia'
pick "rotas" 'react-router-dom' 'react-router' '@tanstack/react-router' 'vue-router'
pick "formulário" 'react-hook-form' 'formik' '@tanstack/react-form'
pick "validação" 'zod' 'yup' 'joi' 'valibot'
pick "i18n" 'react-intl' 'i18next' 'react-i18next' 'vue-i18n' '@lingui/core'
pick "http" 'axios' 'ky' 'graphql-request'
pick "teste" 'jest' 'vitest' '@testing-library/react' '@testing-library/user-event' 'cypress' '@playwright/test' 'msw'
pick "lint e formato" 'eslint' 'prettier' '@biomejs/biome' 'stylelint'
pick "typescript" 'typescript'

echo "scripts: $(jq -r '.scripts // {} | keys | join(", ")' "$PKG")"
if [ -d "$DIR/src" ]; then
  echo "pastas em src/: $(find "$DIR/src" -mindepth 1 -maxdepth 1 -type d -exec basename {} \; | sort | tr '\n' ' ')"
  tests="$(find "$DIR/src" -type f \( -name '*.test.*' -o -name '*.spec.*' \) 2>/dev/null | head -n 400)"
  echo "arquivos de teste: $(printf '%s\n' "$tests" | grep -c '\.test\.') com .test. e $(printf '%s\n' "$tests" | grep -c '\.spec\.') com .spec. (amostra de até 400)"
fi
for config in tsconfig.json jest.config.js jest.config.cjs jest.config.ts vitest.config.ts eslint.config.js eslint.config.mjs .eslintrc.json .eslintrc.js .prettierrc .prettierrc.json sonar-project.properties; do
  [ -f "$DIR/$config" ] && printf 'config: %s\n' "$config"
done
if [ -f "$DIR/tsconfig.json" ]; then
  node -e '
    const fs = require("fs");
    let raw;
    try { raw = fs.readFileSync(process.argv[1], "utf8"); } catch (e) { process.exit(0); }
    const text = raw.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || "").replace(/,(\s*[}\]])/g, "$1");
    let cfg;
    try { cfg = JSON.parse(text); } catch (e) { console.log("tsconfig: não consegui ler (JSON inválido)"); process.exit(0); }
    const co = cfg.compilerOptions || {};
    const show = (k) => `${k}=${Object.prototype.hasOwnProperty.call(co, k) ? String(co[k]) : "ausente"}`;
    console.log(`tsconfig: ${["strict", "strictNullChecks", "noImplicitAny"].map(show).join(" ")}`);
    const paths = Object.entries(co.paths || {}).slice(0, 6).map(([k, v]) => `${k} -> ${Array.isArray(v) ? v[0] : v}`);
    if (paths.length) console.log(`aliases: ${paths.join(", ")}`);
  ' "$DIR/tsconfig.json" 2>/dev/null
fi
exit 0
