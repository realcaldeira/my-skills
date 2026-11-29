---
name: validar-mudanca
description: Valida uma mudança de código com um comando só e saída curta, apontando arquivo e linha de cada erro (prettier, eslint, checagem de tipos, testes relacionados, cobertura, build; Node/TypeScript e .NET). Use sempre que precisar rodar lint, formatação, typecheck, testes ou build, antes de afirmar que algo funciona e antes de commitar - "valida", "roda os testes", "vê se passa", "checa o lint", "pode conferir".
compatibility: Requer bash, git, jq e node. Em projetos Node usa as ferramentas já instaladas em node_modules; em .NET usa o dotnet do PATH.
---

# Validar mudança

Rode a partir de qualquer pasta do repositório:

```sh
~/.codex/skills/validar-mudanca/scripts/validate.sh quick
~/.codex/skills/validar-mudanca/scripts/validate.sh quick src/a.test.ts
~/.codex/skills/validar-mudanca/scripts/validate.sh full
```

Passar um arquivo de teste roda só aquele teste. O mesmo script existe em `~/.claude/skills/` e `~/.agents/skills/`.

| Modo | Quando | O que roda |
|---|---|---|
| `quick` | depois de cada edição; `RESULTADO: OK (quick)` basta para encerrar a tarefa | prettier e eslint só nos arquivos alterados, checagem de tipos, testes relacionados aos arquivos |
| `full` | só quando pedirem commit, PR ou validação completa (leva minutos) | formato, lint, tipos, testes com cobertura, cobertura de spec e build, conforme os scripts que o projeto tiver |

Em .NET, `quick` roda o build da solução, checa avisos do analisador nos arquivos `.cs` alterados e executa os projetos `*.UnitTests` afetados (sem exigir Docker); `full` roda build e todos os testes da solução. Etapa sem ferramenta no projeto é pulada.

## Como ler a saída

- `OK etapa`: passou.
- `FALHA etapa`: abaixo vêm até 15 linhas no formato `arquivo:linha:coluna regra mensagem`. Corrija só essas linhas.
- `... mais N (log: caminho)`: há mais erros. Corrija os listados e rode de novo. Só abra o log se o erro não fizer sentido, e com busca, não inteiro.
- `NÃO VERIFICADO`: a etapa não pôde rodar. Repita isso na resposta ao usuário.
- `RESULTADO: OK` na última linha é a única prova de que passou. Sem essa linha, não diga que passou.
- `RESULTADO: PARCIAL`: o que rodou passou, mas algo ficou sem verificar. Diga exatamente o que ficou de fora; não diga que está tudo validado.

## Regras

- Não rode a suíte de testes, a cobertura nem o lint soltos para ler a saída inteira: use este script.
- Arquivo que já estava fora do formato antes da sua mudança não é listado: não o reformate. No `full`, formato e cobertura de spec que já falhavam antes da sua mudança saem como `OK` com a contagem entre parênteses; não tente consertar.
- Rode em primeiro plano com tempo limite de 10 minutos no `full`; não dispare outra cópia enquanto uma roda.
- Erro de formato: `npx prettier --write <arquivo>` e rode de novo.
- Cobertura abaixo do limiar: escreva teste para o código novo. Nunca baixe o limiar nem adicione exclusão.
- Nunca desligue regra (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `#pragma warning disable`) para fazer passar.
- Se as dependências não estiverem instaladas, pare e avise.

## Regras do diff

O script também lê só as linhas que você adicionou e acusa: supressão de regra, `.only` esquecido, `debugger` e `console.log`, marca de conflito e, se `~/.config/agent-skills/preferences.sh` pedir, comentário adicionado e termo proibido. Arquivo de configuração alterado (dependências, lint, testes, pipeline) sai como `NÃO VERIFICADO`: confirme com o usuário se era para mexer.

## Regras extras por repositório

Se existir `~/.config/agent-skills/validate.d/<chave>.sh` para o repositório (a chave vem de `~/.config/agent-skills/repos.txt`), o script roda esse arquivo no fim, com o modo e os arquivos como argumentos, e mostra a saída dele como a etapa "regras do repo".
