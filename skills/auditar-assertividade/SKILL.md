---
name: auditar-assertividade
description: Auditoria de assertividade antes de entregar - confere no disco cada citação arquivo:linha, cada import novo contra package.json, arquivos e aliases, a coerência entre o que a resposta afirma e o que foi rodado, e a higiene do diff; aplica um checklist SIM/NÃO e dá uma nota 0-100%. Use sempre que precisar checar se há alucinação, auditar uma mudança sensível, validar um plano técnico ou confirmar o nível de assertividade antes de responder.
---

# Auditar assertividade

Você confere com as suas próprias ferramentas (`rg`, leitura de arquivo, `git diff`). Nada aqui usa API externa.

Atalho opcional: se a pasta `~/.my-skills-extras` existir, `node ~/.my-skills-extras/auditar-assertividade/decide.mjs evaluate-turn --response "<resumo final>"` faz as quatro conferências abaixo de uma vez e imprime `DECISAO_LOCAL`.

## 1. As quatro conferências

### Citações (crítico)

Para cada `arquivo:linha` que a sua resposta cita:
- o arquivo existe (`ls <arquivo>`);
- a linha existe: o arquivo tem pelo menos essa quantidade de linhas e o trecho dela é o que você diz (`sed -n '<linha>p' <arquivo>`).

Citação que não confere: corrija ou tire da resposta.

### Imports novos (crítico)

Para cada `import` ou `require` que você adicionou (`git diff -U0`, linhas com `+`):

| Tipo | Prova de que existe |
|---|---|
| Relativo (`./`, `../`) | o arquivo existe com uma das extensões do repo, ou a pasta tem `index` |
| Alias (`@/`, `~/`, `@app/...`) | o alias está em `paths` ou `baseUrl` do `tsconfig.json`/`jsconfig.json`, ou em alias de config (`jest.config` `moduleNameMapper`, `rsbuild`, `webpack`, `vite`, `module-federation` `remotes`), e o arquivo existe no destino |
| Pacote | está em `dependencies`, `devDependencies` ou `peerDependencies` do `package.json` mais próximo, ou é módulo nativo do Node |
| Módulo virtual | existe `declare module '<nome>'` em um `.d.ts` do repo |

Sem nenhuma prova: o import é inventado. Troque pelo que existe ou pergunte. Pacote que está em `node_modules` mas não no `package.json` é dependência transitiva: avise, e só use se o repo já usa do mesmo jeito.

### Evidência (alto)

Se a resposta diz "passou", "validado" ou "testes ok", ela tem a linha `RESULTADO:` da skill `validar-mudanca` ou diz com todas as letras o que ficou `NÃO VERIFICADO`.

### Higiene do diff

- Crítico: `.only`, `fit`, `fdescribe`, marca de conflito (`<<<<<<<`, `>>>>>>>`).
- Alto: `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as any`, `NOSONAR`, `#pragma warning disable`.
- Médio: `debugger` ou `console.log` fora de teste.

## 2. Nota

Comece em 100. Cada achado crítico tira 35, alto tira 15, médio tira 5.

- `BLOQUEADO`: algum crítico, ou nota abaixo de 60. Não entregue: corrija e confira de novo.
- `ATENCAO`: algum alto ou médio. Entregue dizendo o que ficou.
- `APROVADO`: nada achado.

Escreva na resposta: `DECISAO_LOCAL: <decisão> | ASSERTIVIDADE: <nota>%`.

## 3. Checklist antes de mudança grande

Para mudança de contrato de API, arquitetura, regra de negócio, teste crítico ou mais de 3 arquivos, responda SIM ou NÃO. Cada SIM precisa de `arquivo:linha` visto nesta sessão; sem isso, vira NÃO.

1. **Alvo real?** Todo arquivo, símbolo, rota e prop que vou usar foi aberto nesta sessão.
2. **Contrato real?** Campos, tipos e enums batem com o contrato ou o código, sem campo chutado.
3. **Padrão do repo?** Uso o design system, a camada, a biblioteca e a pasta que o repo usa.
4. **Escopo mínimo?** Toco só no que foi pedido, sem refatorar nem formatar o resto.
5. **Prova executada?** A skill `validar-mudanca` rodou depois da última edição, ou declarei o que ficou `NÃO VERIFICADO`.

Algum NÃO: resolva antes de editar ou de concluir.

## 4. Confiança

- Alta (90 a 100%): tudo conferido e `RESULTADO: OK`.
- Média (60 a 89%): algo `NÃO VERIFICADO` ou aviso menor; diga o quê.
- Baixa (abaixo de 60%) ou `BLOQUEADO`: pare, corrija ou pergunte em uma linha.
