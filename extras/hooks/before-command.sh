#!/usr/bin/env bash
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$HERE/state.sh"

input="$(cat)"
save_payload comando "$input"
cmd="$(printf '%s' "$input" | jq -r '.tool_input.command | if type == "array" then join(" ") elif type == "string" then . else empty end' 2>/dev/null | tr '\n' ';' | sed -E 's/;+$//')"
[ -z "$cmd" ] && exit 0
unquoted="$(printf '%s' "$cmd" | sed -E "s/'[^']*'//g; s/\"[^\"]*\"//g")"

deny() {
  echo "Comando bloqueado: $1" >&2
  exit 2
}

bare="$(printf '%s' "$cmd" | tr -d "\"'")"
push_seg="$(printf '%s' "$bare" | grep -oE 'git[[:space:]]([^;&|]*[[:space:]])?push[^;&|]*' | tr '\n' ' ')"
if printf '%s' "$bare" | grep -qE 'git[[:space:]]([^;&|]*[[:space:]])?push[[:space:]]([^;&|]*[[:space:]])?((--de[a-z]*|-[A-Za-z]*d[A-Za-z]*)[[:space:]]([^;&|]*[[:space:]])?(refs/heads/)?(main|master|develop)|:(refs/heads/)?(main|master|develop))([[:space:];&|)]|$)'; then
  deny "não apague main, master nem develop no remoto."
fi
if printf '%s' "$bare" | grep -qE 'git[[:space:]]([^;&|]*[[:space:]])?push[[:space:]]([^;&|]*[[:space:]])?--(mir[a-z]*|pru[a-z]*)([[:space:];&|)]|$)'; then
  deny "push com --mirror ou --prune pode apagar branches no remoto."
fi
if printf '%s' "$unquoted " | grep -qE '(^|[[:space:];&|(])(eval|(ba|z|da)?sh[[:space:]]+(-[a-z]+[[:space:]]+)*-[a-z]*c)[[:space:]]' && printf '%s' "$cmd" | grep -qE 'git[[:space:]]([^;&|]*[[:space:]])?(push|commit)'; then
  deny "não embrulhe git push ou git commit em eval, sh -c ou bash -c; rode o comando git direto."
fi
if printf '%s' "$cmd" | grep -qE 'git[[:space:]]([^;&|]*[[:space:]])?push([[:space:]][^;&|]*)?[$`]'; then
  deny "git push com variável ou substituição de comando não é permitido: escreva o remoto e a branch por extenso."
fi
if printf '%s' "$cmd" | grep -qE -- '(^|[[:space:];&|])GIT_CONFIG_[A-Z_]*=|-c[[:space:]]+alias\.|git[[:space:]]+config[[:space:]]([^;&|]*[[:space:]])?alias\.'; then
  deny "não crie alias nem sobrescreva a configuração do git pelo comando; use o comando git direto."
fi
if printf '%s' "$bare" | grep -qiE -- '(-c[[:space:]]*|git[[:space:]]+config[[:space:]]([^;&|]*[[:space:]])?)(remote\.[^[:space:]=]+\.(push|mirror|prune|pushurl)|push\.[a-z]+|branch\.[^[:space:]=]+\.pushremote)'; then
  deny "não mude a configuração de push do git (remote.*.push, mirror, prune ou push.*). Faça o push pela skill de entrega."
fi
if printf '%s' "$cmd" | grep -qiE -- 'core\.hooksPath|(^|[[:space:];&|])HUSKY=0|HUSKY_SKIP_HOOKS=|SKIP_HOOKS='; then
  deny "não desligue os hooks do git (core.hooksPath, HUSKY=0). Se o hook de commit falhar, corrija a causa."
fi
if { printf '%s' "$cmd" | grep -qE '(^|[^A-Za-z0-9_])git[[:space:]]' && printf '%s' "$cmd" | grep -qE -- '--no-v(e(r(i(fy?)?)?)?)?([[:space:]="'\'';&|)]|$)'; } || printf '%s' "$unquoted" | grep -qE -- 'git[[:space:]]([^;&|]*[[:space:]])?commit[[:space:]]([^;&|]*[[:space:]])?-[A-Za-z]*n[A-Za-z]*([[:space:];&|)]|$)'; then
  deny "não use --no-verify. Se o hook de commit falhar, corrija a causa."
fi
if [ -n "$push_seg" ] && printf '%s' "$push_seg" | grep -qE -- '--forc?e?([[:space:]=]|$)|[[:space:]]-[A-Za-z]*f[A-Za-z]*([[:space:])]|$)|[[:space:]]\+[^[:space:]]+'; then
  deny "push forçado só com --force-with-lease, e nunca em main, master ou develop."
fi
if printf '%s' "$push_seg" | grep -qE -- '--force-with-lease' && printf '%s' "$push_seg" | grep -qE '(^|[^A-Za-z0-9_/-])(refs/heads/)?(main|master|develop)($|[^A-Za-z0-9_/-])'; then
  deny "push forçado em main, master ou develop não é permitido."
fi
if printf '%s' "$cmd" | grep -qE 'git[[:space:]]+add([[:space:]]+[^;&|]*)?[[:space:]](-A|--all|\.)([[:space:];&|)]|$)'; then
  deny "adicione só os arquivos da tarefa, pelo caminho: git add <arquivo> <arquivo>."
fi
if printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])(cat|less|more|head|tail|sed|bat|grep|rg|awk|nl|wc)[[:space:]][^;&|]*(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)'; then
  deny "não leia lockfile. Para versão de pacote use: jq '.dependencies, .devDependencies' package.json"
fi
if printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])(cat|less|more|head|tail|sed|bat)([[:space:]]+[^;&|]*)?[[:space:]]["'"'"']?(\./)?(dist/|coverage/|reports/|([^[:space:];&|]*/)?debug\.json)'; then
  deny "não leia artefatos gerados (dist/, coverage/, reports/, debug.json)."
fi
if printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])(npm[[:space:]]+(run[[:space:]]+)?(test|coverage)|yarn[[:space:]]+(test|coverage)|pnpm[[:space:]]+(test|coverage)|(npx[[:space:]]+)?jest)[[:space:]]*($|[;&|])'; then
  deny "não rode a suíte inteira solta. Siga a skill validar-mudanca (testes relacionados no modo rápido) ou use ~/.my-skills-extras/validar-mudanca/validate.sh quick, que resume os erros."
fi
if printf '%s' "$cmd" | grep -qE 'git[[:space:]]+(commit|tag)' && printf '%s' "$cmd" | grep -qiE 'co-authored-by|generated with'; then
  deny "mensagem de commit sem trailer de coautoria e sem rodapé de ferramenta."
fi
exit 0
