---
name: validar-mudanca
description: Valida uma mudança de código rodando os comandos do próprio repositório (formato, lint, tipos, testes relacionados, cobertura, build; Node/TypeScript e .NET), corrige o que falhar apontando arquivo e linha e termina com uma linha RESULTADO. Use sempre que precisar rodar lint, formatação, typecheck, testes ou build, antes de afirmar que algo funciona e antes de commitar - "valida", "roda os testes", "vê se passa", "checa o lint", "pode conferir".
---

# Validar mudança

Você roda os comandos do próprio repositório, lê só os erros e termina com uma linha `RESULTADO:`. Sem essa linha, não diga que passou.

## Ir até o fim

Pedido de fazer é pedido de terminar. Não pare no meio para perguntar "quer que eu continue?" ou "posso seguir?": valide, corrija e, se o pedido citar tela, siga para a skill `testar-em-tela`. Só pare por dado que não existe no repositório, pelo mesmo erro duas vezes ou antes de gravar fora da máquina (push, PR, deploy) sem pedido; nesse caso, escreva uma linha começando com `Parei porque:` com o motivo e o que falta.

## 1. O que mudou

```sh
git status --short
git diff --name-only HEAD
```

A lista de arquivos alterados e novos é o alvo do modo rápido. Arquivo que já estava quebrado antes da sua mudança não é seu: não conserte sem pedir.

## 2. Que ferramentas o repo tem

- Leia os `scripts` do `package.json` e o gerenciador pelo lockfile (`package-lock.json` npm, `yarn.lock` yarn, `pnpm-lock.yaml` pnpm). Só abra o nome do lockfile, nunca o conteúdo.
- Em .NET, ache a solução (`*.sln` ou `*.slnx`) e os projetos de teste (`*.UnitTests`, `*.Tests`).
- Sem dependências, só com prova: `ls node_modules/.bin` falhou (ou `dotnet --version` falhou). Aí não instale nada sem pedir, escreva `NÃO VERIFICADO: lint, tipos e testes (dependências não instaladas)` com o erro do `ls` e termine com `RESULTADO: PARCIAL`. Sem essa prova, rode as etapas.

## 3. Modo rápido (depois de cada edição)

Rode só o que o repo tem, nesta ordem, e só nos arquivos alterados. Cada comando grava o log num arquivo, mostra o código de saída e imprime só as linhas de erro, então o log nunca entra inteiro no contexto. Troque `npx` pelo gerenciador do repo (`yarn`, `pnpm exec`).

```sh
L="${TMPDIR:-/tmp}"
npx prettier --check <arquivos> > "$L/prettier.log" 2>&1; echo "prettier: código $?"; tail -20 "$L/prettier.log"
npx eslint <arquivos .ts .tsx .js .jsx> > "$L/eslint.log" 2>&1; echo "eslint: código $?"; head -40 "$L/eslint.log"
npm run -s typecheck > "$L/tsc.log" 2>&1; echo "typecheck: código $?"; grep -E "error TS" "$L/tsc.log" | head -40
npx jest --findRelatedTests <arquivos de src> --passWithNoTests > "$L/jest.log" 2>&1; echo "jest: código $?"; grep -E "●|FAIL|Tests:" "$L/jest.log" | head -60
```

- Sem o script `typecheck`: `npx tsc --noEmit` no lugar de `npm run -s typecheck`.
- Se o script `test` do repo define variáveis (ex.: `cross-env BABEL_ENV=test jest`), troque `npx jest` por `npm test --` com os mesmos argumentos.
- Vitest: `npx vitest related <arquivos> --run` no lugar do jest, com `tail -30` no log.
- .NET: `dotnet build <solução> -nologo -v q` com `grep -E ": error "`, depois `dotnet test <projeto de teste da camada> --no-build -nologo` com `tail -15`.
- PowerShell: troque `> "$L/x.log" 2>&1; echo "código $?"` por `*> "$env:TEMP\x.log"; "código $LASTEXITCODE"`, `tail -20` por `Get-Content ... -Tail 20` e `grep -E "x"` por `Select-String "x"`.

Passou só com **código 0**. Código diferente de 0 com filtro vazio: leia `tail -40` do log para ver o motivo. Etapa que você não rodou ou cujo código não viu não conta como OK.

## 4. Modo completo (só quando pedirem commit, PR ou validação completa)

Os scripts do repo para tudo: `lint`, `typecheck`, testes com cobertura (o script `test` ou `test:coverage`), `spec:coverage` se existir, e `build`. Em .NET, `dotnet build` e `dotnet test` da solução inteira. Leva minutos: rode uma vez, em primeiro plano.

## 5. Regras das linhas que você adicionou

Leia `git diff -U0` e confira só as linhas novas:

- Nenhuma supressão: `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as any`, `NOSONAR`, `#pragma warning disable`.
- Nenhum `.only`, `fit`, `fdescribe`, `debugger` ou `console.log` fora de teste.
- Nenhuma marca de conflito (`<<<<<<<`, `>>>>>>>`).
- Nenhum comentário novo no código (`//`, `/* */`, JSDoc, `{/* */}`), inclusive em teste, se as regras do usuário ou do repo proibirem.
- Nada que identifique agente ou ferramenta de automação (nome de agente ou de modelo, "gerado por", trailer de coautoria) em código, commit ou arquivo versionado.
- Todo import novo existe: pacote no `package.json`, ou arquivo no disco, ou alias do `tsconfig`. Na dúvida, siga a skill `auditar-assertividade`.
- Mudou `package.json`, lockfile, config de lint, de teste ou pipeline? Escreva `NÃO VERIFICADO: <arquivo> alterado` e confirme com o usuário se era para mexer.

## 6. Corrigir

- Erro de formato: `npx prettier --write <arquivo>` e rode de novo.
- Antes de cada correção escreva uma linha: "Causa: ... Correção: ... Arquivo: ...". Se o mesmo erro voltar duas vezes, pare e mostre o erro ao usuário.
- Cobertura abaixo do limite: escreva teste para o código novo. Nunca baixe o limite nem adicione exclusão.
- Nunca desligue regra para fazer passar.

## 7. Fechar com a linha RESULTADO

A última linha da validação é uma destas, com os comandos que rodaram de fato:

- `RESULTADO: OK (rápido): prettier, eslint, typecheck, jest relacionados`
- `RESULTADO: FALHA (rápido): typecheck, 2 erros em src/a.ts`
- `RESULTADO: PARCIAL (rápido): eslint e typecheck ok; NÃO VERIFICADO: testes (sem node_modules)`

Etapa que você não rodou não entra como OK. `PARCIAL` obriga a dizer ao usuário o que ficou de fora.
