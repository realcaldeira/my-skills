#!/usr/bin/env bash
case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) jq() { command jq -b "$@"; }; export -f jq ;; esac
repo_state() {
  {
    git diff HEAD --no-color 2>/dev/null
    git ls-files --others --exclude-standard 2>/dev/null | while read -r f; do
      [ -f "$f" ] && { echo "$f"; cksum "$f" 2>/dev/null; }
    done
  } | cksum | tr ' ' '-'
}

save_payload() {
  d="$(state_dir)" || return 0
  [ -f "$d/DEBUG_CAPTURE" ] || return 0
  printf '%s\n' "$2" > "$d/payload-$1.json"
}

state_dir() {
  d="${XDG_RUNTIME_DIR:-$HOME/.cache}/agent-skills-hooks"
  ( umask 077; mkdir -p "$d" )
  if [ -L "$d" ] || [ ! -O "$d" ]; then
    return 1
  fi
  chmod 700 "$d"
  find "$d" -type f -mtime +7 -delete 2>/dev/null
  echo "$d"
}

clear_session() {
  s="$(printf '%s' "$1" | tr -cd 'A-Za-z0-9_-' | cut -c1-80)"
  echo "${s:-sem-sessao}"
}
