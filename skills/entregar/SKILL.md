---
name: entregar
description: Fecha uma entrega - confere o diff, commita com a identidade e a mensagem certas, junta em um commit se pedido, faz o push pela conta certa e abre o pull request na base certa (GitHub ou Azure DevOps). Use sempre que o usuário disser "pode commitar", "commita e faz o push", "sobe isso", "deixa tudo em um commit só", "squash", "abre o PR", "manda pra develop" ou equivalente.
compatibility: Requer git. PR pelo gh (GitHub) ou az repos (Azure DevOps).
---

# Entregar: commit, push e PR

Commit, push e PR só acontecem quando o usuário pede. "Commita e faz o push" não inclui abrir PR: pergunte no fim se é para abrir.

Se existir `~/.config/agent-skills/contexto.md`, leia antes: ele traz, por remote, o email de autor, a conta de push, a base do PR e o padrão de título. O que estiver lá vale mais que o padrão desta skill.

## 1. Descobrir onde estou

```sh
git remote get-url origin; git branch --show-current; git status --short
git branch -r | grep -E "origin/(main|master|develop)$"
git log --no-merges -10 --format=%s origin/HEAD
```

- Base do PR: a do contexto local; sem ele, `develop` se existir (gitflow), senão a padrão do repo. Hotfix sai da branch de produção e volta para ela.
- Se estiver em `main`, `master` ou `develop`, não commite ali: crie a branch no padrão das existentes (`git branch -r | head -30`).

## 2. Conferir antes de commitar

1. Rode a validação do projeto (skill `validar-mudanca`, modo `full`). Nunca use `--no-verify` para fugir de hook: se falhar, corrija.
2. Leia `git diff` e `git diff --staged` procurando: `console.log`, `debugger`, `it.only`, `describe.only`, mock ligado à força, URL de ambiente trocada, segredo ou token, arquivo que não é da tarefa.
3. Se o projeto ou o usuário proíbe comentários em código, liste os que você adicionou e remova:
   ```sh
   git diff --staged -U0 | grep -E "^\+" | grep -vE "^\+\+\+" | grep -E "(//|/\*|^\+\s*\*)" | grep -v "https\?://"
   ```
4. Se o usuário pediu revisão de código junto, rode a revisão do agente antes e só siga se não sobrar problema.

## 3. Identidade e rastros

```sh
git config user.email
git log --format='%h %an <%ae> | %cn <%ce> | %s' origin/<base>..HEAD
```

- O email tem que ser o esperado para o dono do remote. Se sair errado, não corrija fixando `user.email` no repo sem perguntar.
- Nada que identifique ferramenta de automação ou assistente em mensagem, código, branch ou arquivo versionado: sem trailer de coautoria, sem rodapé de "gerado por". Busque no diff antes de commitar.
- Achado que já existia antes da sua mudança não é seu: avise, não remova sem pedido.

## 4. Commit

- Se o repo usa ID de item na mensagem ou no título do PR e o usuário não deu, pergunte. Nunca invente ID.
- Mensagem curta, no idioma e no padrão do histórico do repo.
- `git add <arquivos da tarefa>`, nunca `git add -A` às cegas.

```sh
git commit -m "fix(scope): short description"
```

Para juntar tudo em um commit:

```sh
base=$(git merge-base HEAD origin/<base>)
git reset --soft "$base"
```

e commite de novo. Se a branch já estava no remoto, o push precisa de `--force-with-lease`. Só faça em branch sua; em branch compartilhada, pare e pergunte.

## 5. Push

- Confira qual conta está ativa (`gh auth status`) e se é a esperada para o remote. Conta errada: pare e avise, ou troque só se o contexto local mandar.
- `git push -u origin <branch>`. Nunca force push em `main`, `master` ou `develop`.

## 6. PR (só se pedido)

- Título no padrão do repo. Corpo pelo template (`.github/pull_request_template.md` ou `.azuredevops/pull_request_template.md`), preenchido de verdade, com o link do item e só o que foi feito marcado.
- Escreva o corpo em arquivo temporário e use `gh pr create --base <base> --title "..." --body-file <arquivo>` ou `az repos pr create ... --description "$(cat <arquivo>)"`.

## 7. Fechar

Responda com: commits (hash e assunto), branch, link do PR e estado dos checks (`gh pr checks <n>`).
