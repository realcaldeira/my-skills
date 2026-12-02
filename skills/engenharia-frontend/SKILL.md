---
name: engenharia-frontend
description: Guia de engenharia de software para front-end (React e TypeScript, vale para outros frameworks) que começa por fatos do repositório - biblioteca de estilo, dados, estado, rotas, formulário, i18n e testes lidos do package.json - e segue por componente, estado, acessibilidade, teste e desempenho, sem inventar biblioteca nem padrão. Use ao criar ou alterar tela, componente, hook, formulário, estilo ou teste de front-end, ao revisar código de front-end, ou quando pedirem "cria um componente", "faz essa tela", "refatora esse hook", "revisa esse front".
---

# Engenharia de front-end

## 1. Fatos antes de código

Leia o `package.json` (`dependencies`, `devDependencies`, `scripts`) e anote, por categoria, o que está instalado. Onde não houver nada, escreva `NÃO instalado`:

| Categoria | Procure por |
|---|---|
| Framework e build | `react`, `vue`, `@angular/core`, `next`; `vite`, `@rsbuild/core`, `webpack`, `@rspack/core` |
| Estilo | `styled-components`, `@emotion/styled`, `@stitches/react`, `tailwindcss`, `sass` |
| Componentes | `@mui/material`, `antd`, `@chakra-ui/react`, `@radix-ui/*`, pacote do design system da empresa |
| Dados do servidor e estado | `@tanstack/react-query`, `swr`, `@apollo/client`; `@reduxjs/toolkit`, `zustand`, `jotai` |
| Rotas, formulário e validação | `react-router-dom`; `react-hook-form`, `formik`; `zod`, `yup` |
| i18n e http | `react-intl`, `i18next`; `axios`, `ky` |
| Teste | `jest`, `vitest`, `@testing-library/react`, `msw`, `cypress`, `@playwright/test` |

Depois confira no `tsconfig.json` os valores de `strict`, `strictNullChecks` e os aliases em `paths`, e se os testes usam `.test.` ou `.spec.` (`rg --files src -g '*.test.*' | head -3`).

Regra: só importe biblioteca que apareceu nessa lista. Se existir uma skill ou cartão deste repositório, ele vale mais que este guia.

Atalho opcional: se a pasta `~/.my-skills-extras` existir, `~/.my-skills-extras/engenharia-frontend/stack.sh` imprime essa lista.

Depois ache um vizinho do mesmo tipo e copie o padrão dele:

```sh
rg -l "<termo do domínio>" src -g '*.tsx' | head -n 5
```

## 2. Decisões, na ordem

| Pergunta | Regra |
|---|---|
| Onde vai o arquivo? | Na pasta onde já existem arquivos do mesmo tipo. Não crie pasta de primeiro nível sem pedir. |
| Já existe componente parecido? | Procure no design system e em `src/components` antes de criar. Reuse ou estenda. |
| De onde vem o dado? | Dado do servidor fica na biblioteca de dados do servidor do repo, com cache e chave. Estado global só para estado de interface compartilhado. O resto é estado local. |
| Como estiliza? | Só com a biblioteca de estilo instalada e com tokens do tema. Nada de cor, espaçamento ou fonte em valor cru se existe token. |
| Tem texto visível? | Se o repo tem i18n, todo texto novo ganha chave. Nunca texto solto. |
| Qual o contrato da API? | O que está no contrato versionado ou no tipo existente. Campo que você não viu não existe: pergunte. |

## 3. Componente

- Props tipadas e mínimas; sem `any`. Valor derivado se calcula na renderização, não se guarda em estado.
- Um componente, uma responsabilidade. Lógica de dados em hook; o componente só apresenta.
- Efeito só para sincronizar com algo externo. Buscar dado, derivar valor e reagir a evento não são efeitos.
- Trate os estados: carregando, vazio, erro, sem permissão e sucesso.
- Lista tem `key` estável, nunca o índice quando a lista muda.

## 4. Acessibilidade (confira sempre)

- Elemento nativo antes de `div` com `onClick`: `button`, `a`, `label`, `input`.
- Todo controle tem nome acessível; imagem tem `alt`; ícone decorativo tem `aria-hidden`.
- Tudo alcançável e acionável por teclado, com foco visível. Modal prende e devolve o foco.
- Erro de formulário ligado ao campo e anunciado.

## 5. Teste

- Teste ao lado do arquivo, com o sufixo que o repo usa (`.test.` ou `.spec.`, visto no passo 1).
- Teste comportamento visto pelo usuário: busque por papel e nome (`getByRole`), interaja como o usuário, verifique o que aparece.
- Cubra o caminho feliz, vazio, erro e a regra de negócio. Simule a rede na fronteira, não o componente.
- Use o utilitário de renderização do repo, se existir, em vez de montar provedores à mão.

## 6. Desempenho, só com motivo

Meça antes. Divida código por rota, evite recriar objetos e funções passados a listas grandes, virtualize lista longa. Não espalhe memoização por precaução.

## 7. Fechar

Valide pela skill `validar-mudanca` no modo rápido; o completo só quando pedirem commit, PR ou validação completa. Diga o que ficou sem verificar.
